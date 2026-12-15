import { mkdir, readFile, stat } from 'node:fs/promises';
import { parse, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = fileURLToPath(new URL('../', import.meta.url));
const sourceRoot = resolve(process.env.PORTFOLIO_SOURCE_ROOT || resolve(projectRoot, '../..'));
const sources = JSON.parse(await readFile(new URL('./image-sources.json', import.meta.url), 'utf8'));
const resize = { width: 1600, withoutEnlargement: true };

async function main() {
  let sharp;
  const written = [];
  for (const [slug, paths] of Object.entries(sources)) {
    const outputDir = resolve(projectRoot, 'public/images', slug);
    for (const path of paths) {
      const source = resolve(sourceRoot, path);
      const input = await stat(source).catch((error) => {
        if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return null;
        throw error;
      });
      if (!input?.isFile()) {
        console.warn(`원본 이미지를 찾을 수 없어 건너뜀: ${source}`);
        continue;
      }

      sharp ??= (await import('sharp')).default;
      await mkdir(outputDir, { recursive: true });
      const { name, ext } = parse(source);
      const animated = ext.toLowerCase() === '.gif';
      const output = resolve(outputDir, `${name}.webp`);
      const image = sharp(source, { animated });
      if (!animated) image.autoOrient();
      await image.resize(resize).webp().toFile(output);
      written.push(relative(projectRoot, output));

      if (animated) {
        const still = resolve(outputDir, `${name}-still.webp`);
        await sharp(source, { page: 0, pages: 1 }).resize(resize).webp().toFile(still);
        written.push(relative(projectRoot, still));
      }
    }
  }
  console.log(`생성한 WebP ${written.length}개`);
  for (const file of written) console.log(file);
}

main().catch((error) => {
  console.error(error.code === 'ERR_MODULE_NOT_FOUND'
    ? 'sharp를 불러올 수 없다. npm install 후 npm run images를 실행한다.'
    : error.message);
  process.exitCode = 1;
});
