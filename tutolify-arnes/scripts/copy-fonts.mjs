import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const target = path.join(root, 'public', 'fonts');
await fs.mkdir(target, { recursive: true });
for (const [family, weights] of [['inter', [400, 500, 600]], ['cormorant-garamond', [500, 600]]]) {
  for (const weight of weights) {
    const file = `${family}-latin-${weight}-normal.woff2`;
    await fs.copyFile(path.join(root, 'node_modules', '@fontsource', family, 'files', file), path.join(target, file));
  }
  await fs.copyFile(path.join(root, 'node_modules', '@fontsource', family, 'LICENSE'), path.join(target, `${family}-LICENSE.txt`));
}
console.log('Fuentes locales preparadas.');
