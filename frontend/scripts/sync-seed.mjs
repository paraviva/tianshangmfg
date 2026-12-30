import { copyFileSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const src = resolve(root, '../wp-headless/content-seed');
const dest = resolve(root, 'src/data');
mkdirSync(dest, { recursive: true });

const files = readdirSync(src).filter((f) => f.endsWith('.json'));
for (const file of files) {
  copyFileSync(resolve(src, file), resolve(dest, file));
}
console.log(`[sync:seed] Copied ${files.length} seed files to src/data`);
