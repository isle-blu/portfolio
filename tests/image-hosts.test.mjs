import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import test from 'node:test';
import { distDir, listDistFiles, readDistPage } from './lib/html.mjs';

const siteRoot = new URL('https://isle-blu.github.io/portfolio/');

function pageUrl(file) {
  const path = file.split(sep).map(encodeURIComponent).join('/');
  return new URL(path.replace(/(^|\/)index\.html$/i, '$1'), siteRoot);
}

function* srcsetUrls(srcset) {
  let rest = srcset.replace(/^[,\t\n\f\r ]+/, '');
  while (rest) {
    const token = rest.match(/^[^\t\n\f\r ]+/)[0];
    const url = token.replace(/,+$/, '');
    if (url) yield url;

    rest = rest.slice(token.length);
    // URL 안에 쉼표가 있을 수 있어 후보 URL과 설명자를 따로 읽는다.
    if (url === token) {
      const separator = rest.match(/^(?:\([^)]*\)|[^,(])*,/);
      if (!separator) return;
      rest = rest.slice(separator[0].length);
    }
    rest = rest.replace(/^[,\t\n\f\r ]+/, '');
  }
}

const cssEscape = /\\(?:([\da-f]{1,6})(?:\r\n|[\t\n\f\r ])?|(\r\n|[\s\S]))/gi;

function decodeCss(value) {
  return value.replace(cssEscape, (_, hex, escaped) => {
    if (!hex) return /^[\r\n\f]/.test(escaped) ? '' : escaped;
    const code = Number.parseInt(hex, 16);
    return String.fromCodePoint(code > 0 && code <= 0x10ffff && (code < 0xd800 || code > 0xdfff) ? code : 0xfffd);
  });
}

function* cssUrls(css) {
  // CSS 문자열이나 주석 안에서 설명용으로 적은 url()은 URL 참조에서 제외한다.
  const tokens = /\/\*[\s\S]*?\*\/|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|(?<![\w-])url\(\s*(?:"((?:\\[\s\S]|[^"\\])*)"|'((?:\\[\s\S]|[^'\\])*)'|((?:\\[\s\S]|[^)\\])*?))\s*\)/gi;
  for (const [, doubleQuoted, singleQuoted, bare] of css.matchAll(tokens)) {
    const value = doubleQuoted ?? singleQuoted ?? bare;
    if (value !== undefined) yield decodeCss(value);
  }
}

test('배포 HTML과 CSS의 이미지 출처는 포트폴리오 호스트다', () => {
  const files = listDistFiles();
  const pages = files.filter((file) => file.toLowerCase().endsWith('.html'));
  assert.ok(pages.length, 'dist/에 검사할 HTML 파일이 없다');
  const violations = [];

  function check(value, base, file, attribute) {
    if (!value?.trim()) return;
    let url;
    try {
      url = new URL(value, base);
    } catch {
      violations.push(`dist/${file} ${attribute}의 URL 형식이 올바르지 않다 (${value})`);
      return;
    }
    if (url.hostname !== siteRoot.hostname) {
      violations.push(`dist/${file} ${attribute}의 이미지 출처가 다르다 (${url.href})`);
    }
  }

  for (const file of pages) {
    const page = readDistPage(file);
    const base = new URL(page.querySelector('base[href]')?.getAttribute('href') ?? pageUrl(file), pageUrl(file));
    for (const image of page.querySelectorAll('img[src]')) {
      check(image.getAttribute('src'), base, file, 'img[src]');
    }
    for (const element of page.querySelectorAll('img[srcset], source[srcset]')) {
      for (const url of srcsetUrls(element.getAttribute('srcset'))) check(url, base, file, `${element.rawTagName}[srcset]`);
    }
    for (const element of page.querySelectorAll('[style]')) {
      for (const url of cssUrls(element.getAttribute('style'))) check(url, base, file, 'style 속성');
    }
    for (const element of page.querySelectorAll('style')) {
      for (const url of cssUrls(element.rawText)) check(url, base, file, 'style 요소');
    }
  }

  for (const file of files.filter((name) => name.toLowerCase().endsWith('.css'))) {
    const css = readFileSync(resolve(distDir, file), 'utf8');
    for (const url of cssUrls(css)) check(url, pageUrl(file), file, 'CSS url()');
  }

  assert.deepEqual(violations, [], '포트폴리오 외부 이미지 참조가 있다');
});
