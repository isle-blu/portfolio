import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { parseFrontmatter } from 'astro/markdown';
import { parse } from 'node-html-parser';
import { stringify } from 'yaml';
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
  const original = parseFrontmatter(readFileSync(file, 'utf8'));
  const withOneComparisonPath = (key) => (data) => {
    const item = data.troubleshooting[0];
    delete item.before;
    delete item.after;
    item[key] = '/portfolio/images/placeholder.svg';
  };

  function build(update, body = original.content) {
    const data = structuredClone(original.frontmatter);
    update?.(data);
    writeFileSync(file, `---\n${stringify(data, { lineWidth: 0 })}---\n${body}`);
    const result = spawnSync(process.execPath, ['node_modules/astro/bin/astro.mjs', 'build', '--config', 'astro.fixture.config.mjs'], {
      cwd: fixture,
      env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1', NO_COLOR: '1' },
      encoding: 'utf8',
      timeout: 30_000,
    });
    if (result.error) throw result.error;
    return { status: result.status, output: result.stdout + result.stderr };
  }

  function readPage() {
    return parse(readFileSync(join(fixture, 'dist/projects/test-moa/index.html'), 'utf8'), {
      blockTextElements: { script: true, style: true, noscript: true },
    });
  }

  const failures = [
    ['S2 HTTP 서비스 주소 거부', (data) => { data.site = 'http://test-moa.newlecture.com'; }, /site/i],
    ['S2 localhost 서비스 주소 거부', (data) => { data.site = 'https://localhost:4321'; }, /site.*localhost/i],
    ['S2 127.0.0.1 서비스 주소 거부', (data) => { data.site = 'https://127.0.0.1'; }, /site.*127\.0\.0\.1/i],
    ['S7 트러블슈팅 키 누락', (data) => { delete data.troubleshooting; }, /troubleshooting/i],
    ['S21 항목이 130자', (data) => { data.cover.summary = '가'.repeat(130); }, /cover\.summary/i],
    ['S21 본문에 문단 존재', undefined, /body.*마크다운 본문/i, '\n프로젝트에 본문 문단을 작성했다.\n'],
    ['S21 트러블슈팅이 한 건', (data) => { data.troubleshooting = data.troubleshooting.slice(0, 1); }, /troubleshooting/i],
    ['S21 트러블슈팅이 네 건', (data) => {
      const entries = data.troubleshooting;
      entries.push(...structuredClone(entries.slice(0, 4 - entries.length)));
    }, /troubleshooting/i],
    ['S21 배운 점 누락', (data) => { delete data.troubleshooting[0].learned; }, /troubleshooting.*learned/i],
    ['S21 표지 항목이 빈 문자열', (data) => { data.cover.metric = ''; }, /cover\.metric/i],
    ['S21 프로젝트에 정의 밖 키 추가', (data) => { data.unexpected = '추가 키'; }, /unexpected/i],
    ['GitHub 외부의 퍼머링크 거부', (data) => {
      data.features[0].snippet.permalink = 'https://example.com/source.java#L42-L88';
    }, /features.*snippet\.permalink/i],
    ['before만 지정하면 빠진 after 경로를 표시한다', withOneComparisonPath('before'), /troubleshooting\.0\.after.*전후 그림은 두 경로를 함께 지정해야 한다/i],
    ['after만 지정하면 빠진 before 경로를 표시한다', withOneComparisonPath('after'), /troubleshooting\.0\.before.*전후 그림은 두 경로를 함께 지정해야 한다/i],
  ];

  for (const [name, update, message, body] of failures) {
    await t.test(name, () => {
      const { status, output } = build(update, body);
      assert.equal(status, 1, output);
      assert.match(output, /test-moa\.md/i);
      assert.match(output, message);
    });
  }

  await t.test('S1 서비스 주소를 생략하면 서비스 링크 없이 저장소 링크를 표시한다', () => {
    const { status, output } = build((data) => { delete data.site; });
    assert.equal(status, 0, output);
    const home = parse(readFileSync(join(fixture, 'dist/index.html'), 'utf8'));
    const card = home.querySelector('[data-card="test-moa"]');
    const cardLinks = card.querySelectorAll('a.more');
    const detailLinks = readPage().querySelectorAll('#overview dl .project-links a');
    assert.deepEqual(cardLinks.map((link) => link.text.trim()), ['GitHub', '상세 보기']);
    assert.deepEqual(detailLinks.map((link) => link.text.trim()), ['GitHub']);
    assert.ok([...cardLinks, ...detailLinks].every((link) => link.getAttribute('href')?.trim()));
  });

  await t.test('그림을 생략한 상세 페이지는 글과 코드만 전체 폭에 표시한다', () => {
    const { status, output } = build((data) => {
      for (const feature of data.features) delete feature.flowchart;
      for (const item of data.troubleshooting) {
        delete item.before;
        delete item.after;
      }
    });
    assert.equal(status, 0, output);
    const html = readPage();
    const features = html.querySelectorAll('#features article');
    const troubleshooting = html.querySelectorAll('#troubleshooting article');
    assert.ok(features.length > 0);
    assert.ok(troubleshooting.length > 0);
    for (const article of features) {
      assert.ok(article.querySelector('li')?.text.trim());
      assert.ok(article.querySelector('pre code')?.text.trim());
      assert.equal(article.querySelectorAll('figure, img, .pair').length, 0);
    }
    for (const article of troubleshooting) {
      assert.ok(article.querySelector('dd')?.text.trim());
      assert.equal(article.querySelectorAll('figure, img, .comparison, .pair').length, 0);
    }
  });

  await t.test('S21 긴 코드, 다이어그램 경로와 GitHub 퍼머링크가 빌드된다', () => {
    const diagram = `long-${'a'.repeat(125)}.svg`;
    const diagramPath = `/portfolio/images/${diagram}`;
    const code = `// ${'a'.repeat(130)}`;
    const commit = '0123456789abcdef0123456789abcdef01234567';
    const permalink = `https://github.com/example/test-moa/blob/${commit}/backend/src/main/java/com/example/portfolio/collaboration/realtime/notification/sse/connection/LongLivedServerSentEventSubscriptionController.java#L42-L88`;
    assert.ok(permalink.length >= 160);
    cpSync(join(fixture, 'public/images/placeholder.svg'), join(fixture, 'public/images', diagram));
    const { status, output } = build((data) => {
      data.features[0].snippet.code = code;
      data.features[0].snippet.permalink = permalink;
      data.architecture.diagram = diagramPath;
    });
    assert.equal(status, 0, output);
    const html = readPage();
    const feature = html.querySelector('#features article');
    assert.equal(feature.querySelector('pre code').text, code);
    assert.equal(feature.querySelector('a').getAttribute('href'), permalink);
    assert.equal(html.querySelector('#architecture figure img').getAttribute('src'), diagramPath);
  });
});
