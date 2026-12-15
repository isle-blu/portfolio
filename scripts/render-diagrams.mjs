import { spawnSync } from 'node:child_process';
import { accessSync, constants, mkdirSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = fileURLToPath(new URL('../', import.meta.url));
const executable = resolve(projectRoot, 'node_modules/.bin/mmdc');

function main() {
  try {
    accessSync(executable, constants.X_OK);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    throw new Error('mmdc를 찾을 수 없다. 로컬에서 npm install 후 npm run diagrams를 실행한다.');
  }

  const inputDir = resolve(projectRoot, 'diagrams');
  const outputDir = resolve(projectRoot, 'public/diagrams');
  const inputs = readdirSync(inputDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.mmd'))
    .map((entry) => entry.name).sort();
  if (inputs.length) mkdirSync(outputDir, { recursive: true });

  for (const file of inputs) {
    const output = resolve(outputDir, file.replace(/\.mmd$/, '.svg'));
    const result = spawnSync(executable, ['-i', resolve(inputDir, file), '-o', output], {
      cwd: projectRoot,
      stdio: 'inherit',
    });
    if (result.error) throw result.error;
    if (result.status !== 0) {
      throw new Error(`${file} 렌더링이 종료 코드 ${result.status ?? result.signal}(으)로 끝났다`);
    }
  }
  console.log(`생성한 SVG ${inputs.length}개`);
}

try {
  main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
