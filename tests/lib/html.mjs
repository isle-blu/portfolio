import { readFileSync, readdirSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NodeType, parse } from 'node-html-parser';

export const projectRoot = fileURLToPath(new URL('../../', import.meta.url));
export const distDir = resolve(projectRoot, 'dist');

export function listDistFiles() {
  return readdirSync(distDir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(distDir, resolve(entry.parentPath, entry.name)));
}

export function readDistPage(file) {
  return parse(readFileSync(resolve(distDir, file), 'utf8'), { comment: true });
}

const blockTags = new Set([
  'address', 'article', 'aside', 'blockquote', 'br', 'dd', 'div', 'dl', 'dt', 'figcaption',
  'figure', 'footer', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'header', 'hr', 'li',
  'main', 'nav', 'ol', 'p', 'pre', 'section', 'table', 'td', 'th', 'tr', 'ul',
]);

function isHidden(element) {
  const tag = element.rawTagName?.toLowerCase();
  const style = element.getAttribute('style')?.replace(/\/\*[\s\S]*?\*\//g, '') ?? '';
  return tag === 'script' || tag === 'style'
    || element.hasAttribute('hidden')
    || element.classList.contains('sr-only')
    || /(?:^|;)\s*display\s*:\s*none\s*(?:!\s*important\s*)?(?:;|$)/i.test(style);
}

function collectText(node) {
  if (node.nodeType === NodeType.TEXT_NODE) return node.text;
  if (node.nodeType !== NodeType.ELEMENT_NODE || isHidden(node)) return '';

  const text = node.childNodes.map(collectText).join('');
  return blockTags.has(node.rawTagName?.toLowerCase()) ? ` ${text} ` : text;
}

export function visibleText(element) {
  for (let ancestor = element?.parentNode; ancestor; ancestor = ancestor.parentNode) {
    if (isHidden(ancestor)) return '';
  }
  return element ? collectText(element).replace(/\s+/g, ' ').trim() : '';
}
