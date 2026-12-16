import assert from 'node:assert/strict';
import test from 'node:test';
import { readDistPage, visibleText } from './lib/html.mjs';

const slugs = ['showmoa', 'test-moa', 'pawmento'];
const fields = ['summary', 'period', 'team', 'role', 'image', 'features', 'contribution', 'troubleshooting', 'stack'];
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
    assert.ok(!card.querySelector('[data-field="metric"]'), `${slug} 카드에 대표 수치가 표시된다`);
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

test('S3 카드와 상세 개요에서 서비스 기능과 내 담당을 구분한다', () => {
  const home = readDistPage('index.html');
  const expected = {
    showmoa: ['API 설계', 'KOPIS 데이터 수집·동기화', '실행 환경·설정', '서버 배포·운영', '모니터링·성능 측정'],
    'test-moa': ['실시간 채팅', '프론트 공통·배포'],
    pawmento: ['커뮤니티(글·댓글·좋아요·북마크)', '신고와 글 숨김', 'AI 엽서'],
  };
  for (const slug of slugs) {
    const card = home.querySelector(`[data-card="${slug}"]`);
    const contribution = card.querySelector('[data-field="contribution"]');
    assert.equal(visibleText(card.querySelector('[data-field="features"]').parentNode.querySelector('small')), '서비스 기능', slug);
    assert.equal(visibleText(contribution.parentNode.querySelector('small')), '내 담당', slug);
    assert.equal(visibleText(contribution), expected[slug].join(', '), slug);

    const detail = readDistPage(`projects/${slug}/index.html`);
    const terms = detail.querySelectorAll('#overview .kv > dt');
    const service = terms.findIndex((term) => visibleText(term) === '서비스 기능');
    assert.ok(service >= 0, slug);
    const label = terms[service + 1];
    assert.equal(visibleText(label), '내 담당', slug);
    const description = label.nextElementSibling;
    assert.equal(description?.rawTagName, 'dd', slug);
    assert.deepEqual(description.querySelectorAll('ul > li').map(visibleText), expected[slug], slug);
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
