import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { distDir, listDistFiles, projectRoot } from './lib/html.mjs';

function readForbiddenValues() {
  let json;
  try {
    json = readFileSync(resolve(projectRoot, 'private/contact.json'), 'utf8');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    json = readFileSync(resolve(projectRoot, 'contact.example.json'), 'utf8');
  }

  let contact;
  try {
    contact = JSON.parse(json);
  } catch {
    throw new Error('개인정보 검사에 사용할 연락처 JSON 형식이 올바르지 않다');
  }

  const isValue = (value) => typeof value === 'string' && value.trim().length > 0;
  assert.ok(
    isValue(contact?.phone) && Array.isArray(contact.forbidden) && contact.forbidden.every(isValue),
    '개인정보 검사에 사용할 phone과 forbidden 형식이 올바르지 않다',
  );
  return [contact.phone, ...contact.forbidden];
}

function readDistText(file) {
  const bytes = readFileSync(resolve(distDir, file));
  let encoding = 'utf-8';
  if (bytes[0] === 0xff && bytes[1] === 0xfe) encoding = 'utf-16le';
  if (bytes[0] === 0xfe && bytes[1] === 0xff) encoding = 'utf-16be';
  if (encoding === 'utf-8' && bytes.includes(0)) return null;

  try {
    return new TextDecoder(encoding, { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

test('배포 결과물의 텍스트 파일에 휴대전화 번호와 비공개 값이 없다', () => {
  const phonePattern = /(?<![0-9A-Za-z])01[016789][-. ]?\d{3,4}[-. ]?\d{4}(?![0-9A-Za-z])/;
  const forbiddenValues = readForbiddenValues();
  const phoneFiles = [];
  const forbiddenFiles = [];

  for (const file of listDistFiles()) {
    const text = readDistText(file);
    if (text === null) continue;
    if (phonePattern.test(text)) phoneFiles.push(file);
    if (forbiddenValues.some((value) => text.includes(value))) forbiddenFiles.push(file);
  }

  assert.deepEqual(phoneFiles, [], '휴대전화 번호 형식이 일치하는 배포 파일이 있다');
  assert.deepEqual(forbiddenFiles, [], '비공개 값 원문이 들어 있는 배포 파일이 있다');
});

test('공개 빌드에 PDF 전용 결합 페이지가 없다', () => {
  assert.equal(existsSync(resolve(distDir, 'print')), false, 'dist/print 경로가 있다');
  assert.equal(existsSync(resolve(distDir, 'print.html')), false, 'dist/print.html 파일이 있다');
});

test('Git 추적 파일에 비공개 경로와 PDF가 없다', () => {
  const trackedFiles = execFileSync('git', ['ls-files', '-z'], { cwd: projectRoot, encoding: 'utf8' });
  const blockedPaths = trackedFiles.split('\0').filter((file) =>
    /^(?:private|out|\.pdf-build)\//.test(file) || file.toLowerCase().endsWith('.pdf'),
  );
  assert.deepEqual(blockedPaths, [], '비공개 경로 또는 PDF가 Git에서 추적되고 있다');
});
