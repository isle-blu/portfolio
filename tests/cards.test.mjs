import assert from 'node:assert/strict';
import test from 'node:test';
import { readDistPage, visibleText } from './lib/html.mjs';

const slugs = ['showmoa', 'test-moa', 'pawmento'];
const fields = ['summary', 'period', 'team', 'role', 'image', 'features', 'metric', 'troubleshooting', 'stack'];
const sections = ['overview', 'architecture', 'features', 'troubleshooting'];

test('메인 프로젝트 카드 3개가 같은 표지 항목을 순서대로 표시한다', () => {
  const page = readDistPage('index.html');
  assert.deepEqual(
    page.querySelectorAll('main > [data-section]').map((section) => section.getAttribute('data-section')),
    ['profile', 'skills', 'projects', 'other-projects'],
  );
  const cards = page.querySelectorAll('[data-section="projects"] [data-card]');
  assert.deepEqual(cards.map((card) => card.getAttribute('data-card')), slugs);

  for (const [index, card] of cards.entries()) {
    const slug = slugs[index];
    const slots = card.querySelectorAll('[data-field]');
    assert.deepEqual(slots.map((slot) => slot.getAttribute('data-field')), fields, `${slug} 표지 항목 순서`);
    for (const slot of slots) {
      const field = slot.getAttribute('data-field');
      if (field === 'image') {
        const image = slot.matches('img') ? slot : slot.querySelector('img');
        assert.ok(image?.getAttribute('src')?.trim(), `${slug}의 이미지 경로가 비어 있다`);
        assert.ok(image.getAttribute('alt')?.trim(), `${slug}의 대체 텍스트가 비어 있다`);
      } else {
        assert.ok(visibleText(slot), `${slug}의 ${field} 칸이 비어 있다`);
      }
    }

    const detailHref = `/portfolio/projects/${slug}/`;
    assert.ok(card.querySelector(`a[href="${detailHref}"]`), `${slug}의 상세 보기 링크가 없다`);
    assert.ok(
      card.querySelector(`[data-field="troubleshooting"] a[href="${detailHref}#troubleshooting-1"]`),
      `${slug}의 대표 트러블슈팅 링크가 없다`,
    );
  }
});

test('S1 카드와 상세에 서비스 및 저장소 링크를 표시한다', () => {
  const home = readDistPage('index.html');
  const expected = [
    ['showmoa', 'https://showmoa.vercel.app', [
      ['GitHub(백엔드)', 'https://github.com/dawn-guys/showmoa-backend'],
      ['GitHub(프론트엔드)', 'https://github.com/dawn-guys/showmoa-frontend'],
    ]],
    ['test-moa', 'https://test-moa.newlecture.com', [
      ['GitHub', 'https://github.com/likelion-backendschool-9th/test-moa'],
    ]],
    ['pawmento', 'https://pawmento.newlecture.com', [
      ['GitHub', 'https://github.com/likelion-backendschool-9th/pawmento'],
    ]],
  ];

  for (const [slug, site, repos] of expected) {
    const card = home.querySelector(`[data-card="${slug}"]`);
    const detail = readDistPage(`projects/${slug}/index.html`);
    const cardLinks = card.querySelectorAll('a.more');
    const projectLinks = detail.querySelectorAll('#overview dl .project-links a');
    const linkValues = (link) => [visibleText(link), link.getAttribute('href')];
    assert.deepEqual(cardLinks.map(linkValues), [
      ['서비스', site],
      ['GitHub', repos[0][1]],
      ['상세 보기', `/portfolio/projects/${slug}/`],
    ], slug);
    assert.deepEqual(projectLinks.map(linkValues), [['서비스', site], ...repos], slug);
    assert.ok([...card.querySelectorAll('a'), ...detail.querySelectorAll('a')].every((link) => link.getAttribute('href')?.trim()), slug);
    assert.ok([...cardLinks, ...projectLinks].every((link) => !link.hasAttribute('target')), slug);
  }
});

test('각 상세 페이지의 바로가기 4개가 같은 순서의 구역을 가리킨다', () => {
  for (const slug of slugs) {
    const page = readDistPage(`projects/${slug}/index.html`);
    const links = page.querySelectorAll('[data-jump] a');
    assert.deepEqual(links.map((link) => link.getAttribute('href')), sections.map((id) => `#${id}`), slug);
    assert.deepEqual(
      page.querySelectorAll('main > section').map((section) => section.getAttribute('id')),
      sections,
      slug,
    );
    const troubleshooting = page.querySelectorAll('#troubleshooting article');
    assert.deepEqual(
      troubleshooting.map((article) => article.getAttribute('id')),
      troubleshooting.map((_, index) => `troubleshooting-${index + 1}`),
      slug,
    );
  }
});
