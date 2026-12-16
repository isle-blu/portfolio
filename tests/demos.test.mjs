import assert from 'node:assert/strict';
import test from 'node:test';
import { readDistPage, visibleText } from './lib/html.mjs';

const projects = {
  showmoa: [
    ['demo-home', '홈 인기 순위와 장르'],
    ['demo-detail', '공연 상세'],
    ['demo-search', '공연 검색'],
    ['demo-map', '공연장 지도'],
  ],
  'test-moa': [
    ['demo-browse', '모집 글 둘러보기'],
    ['demo-feedback', '피드백 쓰기'],
    ['demo-chat', '실시간 채팅'],
    ['demo-developer', '개발자 프로젝트 관리'],
  ],
  pawmento: [
    ['diary-calendar', '일기와 달력'],
    ['memory-garden', '기억의 정원'],
    ['postcard', '기억 엽서'],
    ['community', '커뮤니티 글'],
  ],
};

for (const [slug, expected] of Object.entries(projects)) {
  test(`${slug} 소개에 시연 4개와 동작 줄이기용 정지 이미지를 순서대로 표시한다`, () => {
    const page = readDistPage(`projects/${slug}/index.html`);
    const demos = page.querySelector('#overview .overview-section > .overview.split + .demos');
    assert.equal(visibleText(demos?.querySelector('h3')), '시연');

    const grid = demos.querySelector('.demo-grid');
    const web = slug === 'test-moa';
    assert.equal(grid.classList.contains('web'), web);
    const [width, height] = web ? ['960', '600'] : ['360', '720'];
    const figures = grid.querySelectorAll('figure');
    assert.deepEqual(figures.map((figure) => visibleText(figure.querySelector('figcaption'))), expected.map(([, caption]) => caption));

    for (const [index, [name]] of expected.entries()) {
      const source = figures[index].querySelector('picture > source');
      const image = figures[index].querySelector('picture > img');
      assert.equal(source?.getAttribute('media'), '(prefers-reduced-motion: reduce)', name);
      assert.equal(source.getAttribute('srcset'), `/portfolio/images/${slug}/${name}-still.webp`);
      assert.equal(image?.getAttribute('src'), `/portfolio/images/${slug}/${name}.webp`);
      assert.equal(image.getAttribute('width'), width);
      assert.equal(image.getAttribute('height'), height);
      assert.equal(image.getAttribute('loading'), 'lazy');
      assert.ok(image.getAttribute('alt')?.trim(), name);
    }
  });
}
