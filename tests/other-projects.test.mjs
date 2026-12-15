import assert from 'node:assert/strict';
import test from 'node:test';
import { readDistPage, visibleText } from './lib/html.mjs';

test('프로젝트 카드 뒤에 케어요정 한 건과 비어 있는 GitHub 칸을 표시한다', () => {
  const page = readDistPage('index.html');
  const sections = page.querySelectorAll('main > [data-section]')
    .map((section) => section.getAttribute('data-section'));
  const projects = sections.indexOf('projects');
  assert.ok(projects >= 0 && sections.indexOf('other-projects') > projects);

  const table = page.querySelector('[data-section="other-projects"] table');
  assert.ok(table, '그 밖의 프로젝트 표가 없다');
  const labels = ['기간', '프로젝트명', '주요 기술', '설명', 'GitHub'];
  assert.deepEqual(table.querySelectorAll('thead th').map(visibleText), labels);
  const rows = table.querySelectorAll('tbody tr');
  assert.equal(rows.length, 1);
  const cells = rows[0].querySelectorAll('td');
  assert.deepEqual(cells.map((cell) => cell.getAttribute('data-th')), labels);
  assert.deepEqual(cells.map(visibleText), [
    '2022-04 - 2022-12',
    '케어요정',
    'Java, Spring Boot, JPA, MariaDB',
    '요양시설 검색 플랫폼. N+1을 일괄 조회로 바꿔 검색 응답 27.2초 → 0.30초',
    '',
  ]);
  assert.equal(cells[4].querySelectorAll('a').length, 0);
  assert.equal(table.querySelectorAll('a[href]').filter((link) => {
    const href = link.getAttribute('href').trim();
    return href === '#' || href === '';
  }).length, 0);
});
