import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import sharp from 'sharp';
import { distDir, readDistPage, visibleText } from './lib/html.mjs';

const site = 'https://isle-blu.github.io';
const base = '/portfolio/';
const siteName = '양덕관 포트폴리오';
const pages = [
  ['index.html', '', '양덕관 | 백엔드 개발자 포트폴리오', 'home', /쇼모아, Test Moa, PawMento.*Java · Spring Boot 백엔드 개발자/],
  ['projects/showmoa/index.html', 'projects/showmoa/', `쇼모아 | ${siteName}`, 'showmoa', /^공연 정보 통합 검색·찜 캘린더 서비스 · CTO · 백엔드$/],
  ['projects/test-moa/index.html', 'projects/test-moa/', `Test Moa | ${siteName}`, 'test-moa', /^개발자·테스터 연결 피드백 플랫폼 · 백엔드 · 프론트 공통$/],
  ['projects/pawmento/index.html', 'projects/pawmento/', `PawMento | ${siteName}`, 'pawmento', /^반려동물 추억 기록 플랫폼 · 백엔드$/],
  ['404.html', '404.html', `페이지를 찾을 수 없습니다 | ${siteName}`, 'home', /포트폴리오/],
];

test('S6 정적 페이지 5개에 제목, 설명, 공유 메타와 아이콘 링크가 있다', () => {
  for (const [file, path, title, image, description] of pages) {
    const page = readDistPage(file);
    const head = page.querySelector('head');
    const meta = (selector) => head.querySelector(`meta[${selector}]`)?.getAttribute('content');
    const og = (name) => meta(`property="og:${name}"`);

    assert.equal(visibleText(head.querySelector('title')), title, file);
    const actualDescription = meta('name="description"');
    assert.match(actualDescription ?? '', description, file);
    assert.equal(og('title'), title, file);
    assert.equal(og('description'), actualDescription, file);
    assert.equal(og('url'), `${site}${base}${path}`, file);
    assert.equal(og('image'), `${site}${base}og/${image}.jpg`, file);
    assert.equal(og('image:width'), '1200', file);
    assert.equal(og('image:height'), '630', file);
    assert.equal(og('type'), 'website', file);
    assert.equal(og('site_name'), siteName, file);
    assert.equal(og('locale'), 'ko_KR', file);
    assert.equal(meta('name="twitter:card"'), 'summary_large_image', file);
    assert.equal(head.querySelector('link[rel="icon"][type="image/svg+xml"]')?.getAttribute('href'), `${base}favicon.svg`, file);
    assert.equal(head.querySelector('link[rel="apple-touch-icon"]')?.getAttribute('href'), `${base}apple-touch-icon.png`, file);
    const logo = page.querySelector('header .logo');
    assert.equal(logo?.querySelector('img[alt=""]')?.getAttribute('src'), `${base}favicon.svg`, file);
    assert.equal(visibleText(logo), '양덕관', file);
  }
});

test('S6 배포용 공유 이미지 4개와 아이콘의 크기가 맞다', async () => {
  for (const name of ['home', 'showmoa', 'test-moa', 'pawmento']) {
    const { width, height, format } = await sharp(join(distDir, 'og', `${name}.jpg`)).metadata();
    assert.deepEqual([width, height, format], [1200, 630, 'jpeg'], name);
  }

  const touchIcon = await sharp(join(distDir, 'apple-touch-icon.png')).metadata();
  assert.deepEqual([touchIcon.width, touchIcon.height, touchIcon.format], [180, 180, 'png']);
  const favicon = readFileSync(join(distDir, 'favicon.svg'), 'utf8');
  assert.match(favicon, /viewBox="0 0 32 32"/);
  assert.match(favicon, /<path\b/);
  assert.doesNotMatch(favicon, /<text\b|font-family/);
});

test('S6 404 페이지 본문에서 포트폴리오 처음으로 돌아갈 수 있다', () => {
  const page = readDistPage('404.html');
  assert.equal(visibleText(page.querySelector('main h1')), '페이지를 찾을 수 없습니다');
  assert.equal(visibleText(page.querySelector(`main a[href="${base}"]`)), '포트폴리오 처음으로');
});
