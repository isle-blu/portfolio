import assert from 'node:assert/strict';
import test from 'node:test';
import { listDistFiles, readDistPage, visibleText } from './lib/html.mjs';

test('메인 소개에 보이는 소개 문장과 필수 값이 있다', () => {
  const profile = readDistPage('index.html').querySelector('[data-section="profile"]');
  assert.ok(profile, '메인 페이지에 소개 구역이 없다');

  assert.equal(visibleText(profile.querySelector('h1#profile-name')), '양덕관');
  const tagline = profile.querySelector('p.tag');
  assert.equal(visibleText(tagline), '팀이 같은 기준으로 검증하고 배포하도록 돕습니다');
  assert.deepEqual(tagline.querySelectorAll('span').map(visibleText), ['팀이 같은 기준으로', '검증하고 배포하도록', '돕습니다']);
  const text = visibleText(profile);
  assert.ok(text.includes('Java · Spring Boot 백엔드 개발자'), '소개 구역에서 직무가 보이지 않는다');
  for (const value of [
    '1998.10.09', 'deokkwan.y@gmail.com', '한양대학교', '소프트웨어마에스트로 13기',
    '멋쟁이사자처럼', 'TOPCIT LEVEL3', 'OPIC IM2',
  ]) {
    assert.ok(text.includes(value), `소개 구역에서 "${value}"가 보이지 않는다`);
  }
});

test('기술 스택은 4묶음에 13개 스킬을 각각 한 번씩 보여 준다', () => {
  const groups = readDistPage('index.html').querySelectorAll('main > [data-section="skills"] [data-skill-group]');
  const visibleGroups = groups.map((group) => ({
    area: visibleText(group.querySelector('h3')),
    skills: group.querySelectorAll('ul > li').map(visibleText),
  }));

  assert.deepEqual(visibleGroups, [
    { area: '언어 · 백엔드', skills: ['Java', 'Spring Boot', 'JPA/Hibernate', 'REST API'] },
    { area: '데이터베이스', skills: ['PostgreSQL'] },
    { area: '인프라 · 배포', skills: ['Docker', 'GitHub Actions', 'Nginx', 'Linux', 'AWS'] },
    { area: '테스트 · 운영 · 협업', skills: ['JUnit5', 'Grafana', 'Git/GitHub'] },
  ]);
});

test('상세 페이지의 문제해결 문구에 PR 번호와 뒤 문장이 남아 있다', () => {
  for (const [slug, phrase] of [
    ['test-moa', 'PR #185의 CI가 통과해'],
    ['pawmento', 'PR #808의 CI에서'],
  ]) {
    const section = readDistPage(`projects/${slug}/index.html`).querySelector('#troubleshooting');
    assert.ok(visibleText(section).includes(phrase), `${slug} 상세 페이지에 "${phrase}" 문구가 없다`);
  }
});

test('모든 공개 HTML의 상단 메뉴에 블로그와 포트폴리오 링크가 있다', () => {
  const pages = listDistFiles().filter((file) => file.toLowerCase().endsWith('.html'));
  assert.ok(pages.length > 0, 'dist/에 검사할 HTML 페이지가 없다');

  for (const file of pages) {
    const navs = readDistPage(file).querySelectorAll('nav');
    assert.ok(navs.some((nav) => {
      const links = nav.querySelectorAll('a[href]').map((link) => link.getAttribute('href'));
      return links.includes('https://isle-blu.github.io/') && links.includes('/portfolio/');
    }), `dist/${file}의 nav에 블로그와 포트폴리오 링크가 함께 있어야 한다`);
  }
});
