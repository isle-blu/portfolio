import assert from 'node:assert/strict';
import test from 'node:test';
import { readDistPage, visibleText } from './lib/html.mjs';

test('S4 PawMento 소개에 시연 4개와 동작 줄이기용 정지 이미지를 순서대로 표시한다', () => {
  const page = readDistPage('projects/pawmento/index.html');
  const demos = page.querySelector('#overview .overview-section > .overview.split + .demos');
  assert.equal(visibleText(demos?.querySelector('h3')), '시연');

  const figures = demos.querySelectorAll('figure');
  const expected = [
    ['diary-calendar', '일기와 달력'],
    ['memory-garden', '기억의 정원'],
    ['postcard', '기억 엽서'],
    ['community', '커뮤니티 글'],
  ];
  assert.deepEqual(figures.map((figure) => visibleText(figure.querySelector('figcaption'))), expected.map(([, caption]) => caption));

  for (const [index, [name]] of expected.entries()) {
    const source = figures[index].querySelector('picture > source');
    const image = figures[index].querySelector('picture > img');
    assert.equal(source?.getAttribute('media'), '(prefers-reduced-motion: reduce)', name);
    assert.equal(source.getAttribute('srcset'), `/portfolio/images/pawmento/${name}-still.webp`);
    assert.equal(image?.getAttribute('src'), `/portfolio/images/pawmento/${name}.webp`);
    assert.equal(image.getAttribute('width'), '360');
    assert.equal(image.getAttribute('height'), '720');
    assert.equal(image.getAttribute('loading'), 'lazy');
    assert.ok(image.getAttribute('alt')?.trim(), name);
  }
});

test('S4 쇼모아와 Test Moa 상세에는 시연 블록이 없다', () => {
  for (const slug of ['showmoa', 'test-moa']) {
    const page = readDistPage(`projects/${slug}/index.html`);
    assert.equal(page.querySelector('.demos'), null, slug);
  }
});
