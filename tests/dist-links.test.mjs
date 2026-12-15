import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { relative, resolve, sep } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { parse } from 'node-html-parser';

const distDir = fileURLToPath(new URL('../dist', import.meta.url));
const siteRoot = new URL('https://isle-blu.github.io/portfolio/');
const siteRootWithoutSlash = siteRoot.pathname.slice(0, -1);

test('빌드 결과의 포트폴리오 링크는 실제 파일과 앵커를 가리킨다', () => {
  assert.ok(
    statSync(distDir, { throwIfNoEntry: false })?.isDirectory(),
    'npm run build 먼저',
  );

  const htmlEntries = readdirSync(distDir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith('.html'));
  assert.ok(htmlEntries.length > 0, 'dist/에 검사할 HTML 파일이 없다');

  for (const entry of htmlEntries) {
    const pagePath = resolve(entry.parentPath, entry.name);
    const pageFile = relative(distDir, pagePath);
    const page = parse(readFileSync(pagePath, 'utf8'));
    const pageUrlPath = pageFile.split(sep).map(encodeURIComponent).join('/');
    const pageUrl = new URL(pageUrlPath.replace(/(^|\/)index\.html$/, '$1'), siteRoot);

    for (const element of page.querySelectorAll('[href], [src]')) {
      for (const attribute of ['href', 'src']) {
        const value = element.getAttribute(attribute);
        if (value === undefined) continue;

        const reference = `${pageFile}: ${attribute}="${value}"`;
        const targetUrl = new URL(value, pageUrl);

        if (targetUrl.protocol === 'mailto:' || targetUrl.protocol === 'tel:') continue;
        if (targetUrl.origin !== siteRoot.origin) continue;

        const pathname = targetUrl.pathname === siteRootWithoutSlash ? siteRoot.pathname : targetUrl.pathname;
        if (!pathname.startsWith(siteRoot.pathname)) continue;

        const relativePath = decodeURIComponent(pathname.slice(siteRoot.pathname.length));
        const targetFile = pathname.endsWith('/') ? `${relativePath}index.html` : relativePath;
        const targetPath = resolve(distDir, targetFile);
        assert.ok(
          targetPath.startsWith(distDir + sep) && statSync(targetPath, { throwIfNoEntry: false })?.isFile(),
          `${reference} → dist/${targetFile} 파일이 없다`,
        );

        if (targetUrl.hash) {
          const id = decodeURIComponent(targetUrl.hash.slice(1));
          const targetPage = targetPath === pagePath ? page : parse(readFileSync(targetPath, 'utf8'));
          assert.ok(
            targetPage.querySelectorAll('[id]').some((node) => node.getAttribute('id') === id),
            `${reference} → dist/${targetFile}에 id="${id}"가 없다`,
          );
        }
      }
    }
  }
});
