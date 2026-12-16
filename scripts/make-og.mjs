import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import config from '../astro.config.mjs';
import { profile } from '../src/data/profile.ts';

const requireFromAstro = createRequire(import.meta.resolve('astro/config'));
const { parseFrontmatter } = requireFromAstro('@astrojs/internal-helpers/frontmatter');
const publicDir = new URL('../public/', import.meta.url);
const projectsDir = new URL('../src/content/projects/', import.meta.url);
const ogDir = new URL('og/', publicDir);
const base = config.base.replace(/\/?$/, '/');
const { host } = new URL(config.site);
const width = 1200;
const height = 630;
const background = '#0f1115';
const foreground = '#e8eaed';
const muted = '#a4abb5';
const font = 'Apple SD Gothic Neo, Noto Sans KR, sans-serif';

function escapeXml(text) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

const mark = `
  <rect width="32" height="32" rx="7.5" fill="#347cf0"/>
  <circle cx="23.2" cy="9.2" r="2.6" fill="#f2f4f6"/>
  <path d="M5.5 20c3.2 0 4.8-7.5 9.1-7.5 2.9 0 4.2 4.5 6.6 4.5 2.1 0 3.6 1.5 5.3 3z" fill="#f2f4f6"/>
  <path d="M6.5 24.5c3.2-1.8 6.3-1.8 9.5 0s6.3 1.8 9.5 0" fill="none" stroke="#d5e5ff" stroke-width="2.3" stroke-linecap="round"/>`;

const home = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" font-family="${font}">
  <rect width="100%" height="100%" fill="${background}"/>
  <svg x="80" y="80" width="80" height="80" viewBox="0 0 32 32">${mark}</svg>
  <text x="80" y="284" fill="${foreground}" font-size="80" font-weight="700">${escapeXml(profile.name)}</text>
  <text x="80" y="352" fill="${muted}" font-size="36">${escapeXml(profile.role)}</text>
  <text x="80" y="550" fill="${muted}" font-size="24">${escapeXml(host + base.replace(/\/$/, ''))}</text>
</svg>`;
const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">${mark}\n</svg>\n`;
const touchIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180">
  <rect width="100%" height="100%" fill="${background}"/>
  <svg x="30" y="30" width="120" height="120" viewBox="0 0 32 32">${mark}</svg>
</svg>`;

await mkdir(ogDir, { recursive: true });
await sharp(Buffer.from(home)).jpeg({ quality: 85 }).toFile(fileURLToPath(new URL('home.jpg', ogDir)));
console.log('public/og/home.jpg (1200×630)');

for (const file of (await readdir(projectsDir)).filter((name) => name.endsWith('.md')).sort()) {
  const slug = file.slice(0, -3);
  const { frontmatter } = parseFrontmatter(await readFile(new URL(file, projectsDir), 'utf8'));
  const cover = frontmatter.cover?.image;
  if (!cover?.startsWith(`${base}images/`)) {
    throw new Error(`${file}: cover.image는 ${base}images/ 아래의 경로여야 합니다.`);
  }
  const coverFile = fileURLToPath(new URL(cover.slice(base.length), publicDir));
  await sharp(coverFile)
    .resize(width, height, { fit: 'contain', background })
    .flatten({ background })
    .jpeg({ quality: 85 })
    .toFile(fileURLToPath(new URL(`${slug}.jpg`, ogDir)));
  console.log(`public/og/${slug}.jpg (1200×630)`);
}

await writeFile(new URL('favicon.svg', publicDir), favicon);
console.log('public/favicon.svg (32×32)');
await sharp(Buffer.from(touchIcon)).png().toFile(fileURLToPath(new URL('apple-touch-icon.png', publicDir)));
console.log('public/apple-touch-icon.png (180×180)');
