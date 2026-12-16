import assert from 'node:assert/strict';
import test from 'node:test';
import { listDistFiles, readDistPage, visibleText } from './lib/html.mjs';

test('메인 소개에 보이는 소개 문장과 필수 값이 있다', () => {
  const profile = readDistPage('index.html').querySelector('[data-section="profile"]');
  assert.ok(profile, '메인 페이지에 소개 구역이 없다');

  const text = visibleText(profile);
  for (const phrase of ['팀이 안심하고 자주 배포하는', '기반을 만듭니다', 'Java · Spring Boot 백엔드 개발자']) {
    assert.ok(text.includes(phrase), `소개 구역에서 "${phrase}"가 보이지 않는다`);
  }
  for (const value of [
    '1998.10.09', 'deokkwan.y@gmail.com', '한양대학교', '소프트웨어마에스트로 13기',
    '멋쟁이사자처럼', 'TOPCIT LEVEL3', 'OPIC IM2',
  ]) {
    assert.ok(text.includes(value), `소개 구역에서 "${value}"가 보이지 않는다`);
  }
});

test('기술 스택은 7개 영역에 13개 스킬을 각각 한 번씩 보여 준다', () => {
  const groups = readDistPage('index.html').querySelectorAll('[data-section="profile"] [data-profile-stack] > div');
  const visibleGroups = groups.filter((group) => visibleText(group)).map((group) => ({
    area: visibleText(group.querySelector('dt')),
    skills: group.querySelectorAll('dd li').map(visibleText).filter(Boolean),
  }));

  assert.deepEqual(visibleGroups, [
    { area: '언어', skills: ['Java'] },
    { area: '백엔드', skills: ['Spring Boot', 'JPA/Hibernate', 'REST API'] },
    { area: '데이터베이스', skills: ['PostgreSQL'] },
    { area: '인프라·배포', skills: ['Docker', 'GitHub Actions', 'Nginx', 'Linux', 'AWS'] },
    { area: '모니터링', skills: ['Grafana'] },
    { area: '테스트', skills: ['JUnit5'] },
    { area: '협업', skills: ['Git/GitHub'] },
  ]);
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
