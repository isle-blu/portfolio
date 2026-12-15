import { listDistFiles, readDistPage } from '../tests/lib/html.mjs';

const placeholderPhrases = [
  '6단계에서 작성',
  '기술 A를 고른 이유',
  '기술 B를 고른 이유',
  '기술 C를 고른 이유',
  '코드 링크는 6단계에서 작성',
  '코드 스니펫은 6단계에서',
];

const pages = listDistFiles().filter((file) => file.toLowerCase().endsWith('.html')).sort();
for (const file of pages) {
  const html = readDistPage(file);
  for (const node of html.querySelectorAll('script, style')) node.remove();
  const text = html.structuredText.replace(/\s+/g, ' ');

  for (const phrase of placeholderPhrases) {
    if (text.includes(phrase)) {
      console.error(`dist/${file}에 자리표시 문구가 있다. "${phrase}"`);
      process.exitCode = 1;
    }
  }
}
