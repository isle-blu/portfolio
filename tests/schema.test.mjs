import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { projectRoot } from './lib/html.mjs';

test('프로젝트 콘텐츠 규칙을 Astro 빌드에서 검사한다', async (t) => {
  const fixture = mkdtempSync(join(tmpdir(), 'portfolio-schema-'));
  t.after(() => rmSync(fixture, { recursive: true, force: true }));
  for (const file of ['package.json', 'astro.config.mjs', 'src', 'public']) {
    cpSync(join(projectRoot, file), join(fixture, file), { recursive: true });
  }
  symlinkSync(join(projectRoot, 'node_modules'), join(fixture, 'node_modules'), 'dir');
  writeFileSync(join(fixture, 'astro.fixture.config.mjs'), `
import config from './astro.config.mjs';

export default { ...config, cacheDir: './.astro-cache', vite: { ...config.vite, cacheDir: './.vite-cache' } };
`);

  const file = join(fixture, 'src/content/projects/test-moa.md');
  const original = readFileSync(file, 'utf8');
  const [frontmatter, troubleshooting] = original.trimEnd().slice(0, -3).split('\ntroubleshooting:\n');
  assert.ok(troubleshooting, '검사할 트러블슈팅 원본이 없다');
  const entries = troubleshooting.trimEnd().split(/(?=^  - title: )/m);
  assert.ok(entries.length >= 2 && entries.length <= 3, '검사 원본의 트러블슈팅은 두세 건이어야 한다');
  const withEntries = (items) => `${frontmatter}\ntroubleshooting:\n${items.map((item) => item.trimEnd()).join('\n')}\n---\n`;

  function build(source) {
    assert.notEqual(source, original, '검사할 원본을 수정하지 않았다');
    writeFileSync(file, source);
    const result = spawnSync(process.execPath, ['node_modules/astro/bin/astro.mjs', 'build', '--config', 'astro.fixture.config.mjs'], {
      cwd: fixture,
      env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1', NO_COLOR: '1' },
      encoding: 'utf8',
      timeout: 30_000,
    });
    if (result.error) throw result.error;
    return { status: result.status, output: result.stdout + result.stderr };
  }

  const failures = [
    ['S7 트러블슈팅 키 누락', `${frontmatter}\n---\n`, /troubleshooting/i],
    ['S21 항목이 130자', original.replace(/^  summary: .+$/m, `  summary: ${'가'.repeat(130)}`), /cover\.summary/i],
    ['S21 본문에 문단 존재', `${original}\n프로젝트에 본문 문단을 작성했다.\n`, /body.*마크다운 본문/i],
    ['S21 트러블슈팅이 한 건', withEntries(entries.slice(0, 1)), /troubleshooting/i],
    ['S21 트러블슈팅이 네 건', withEntries([...entries, ...entries].slice(0, 4)), /troubleshooting/i],
    ['S21 배운 점 누락', original.replace(/^    learned: .+\n/m, ''), /troubleshooting.*learned/i],
    ['S21 표지 항목이 빈 문자열', original.replace(/^  metric: .+$/m, '  metric: ""'), /cover\.metric/i],
    ['S21 프로젝트에 정의 밖 키 추가', original.replace(/^order: \d+$/m, '$&\nunexpected: 추가 키'), /unexpected/i],
    ['GitHub 외부의 퍼머링크 거부', original.replace(/^      permalink: .+$/m, '      permalink: https://example.com/source.java#L42-L88'), /features.*snippet\.permalink/i],
  ];

  for (const [name, source, message] of failures) {
    await t.test(name, () => {
      const { status, output } = build(source);
      assert.equal(status, 1, output);
      assert.match(output, /test-moa\.md/i);
      assert.match(output, message);
    });
  }

  await t.test('S21 긴 코드, 다이어그램 경로와 GitHub 퍼머링크가 빌드된다', () => {
    const diagram = `long-${'a'.repeat(125)}.svg`;
    const commit = '0123456789abcdef0123456789abcdef01234567';
    const permalink = `https://github.com/example/test-moa/blob/${commit}/backend/src/main/java/com/example/portfolio/collaboration/realtime/notification/sse/connection/LongLivedServerSentEventSubscriptionController.java#L42-L88`;
    assert.ok(permalink.length >= 160);
    cpSync(join(fixture, 'public/images/placeholder.svg'), join(fixture, 'public/images', diagram));
    const source = original
      .replace(/^      code: .+$/m, `      code: '// ${'a'.repeat(130)}'`)
      .replace(/^  diagram: .+$/m, `  diagram: /portfolio/images/${diagram}`)
      .replace(/^      permalink: .+$/m, `      permalink: ${permalink}`);
    const { status, output } = build(source);
    assert.equal(status, 0, output);
  });
});
