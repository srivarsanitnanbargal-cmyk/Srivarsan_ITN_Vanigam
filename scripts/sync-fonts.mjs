/**
 * Copies the exact font files we serve out of @fontsource into public/fonts.
 *
 * Why not import the @fontsource CSS directly: those stylesheets declare every
 * subset (latin, latin-ext, vietnamese) and every axis. Browsers only download
 * the subsets they need, but the build still emits all of them, and we lose
 * control over which axis ships. We use the weight-only ("wght") axis rather
 * than the optical-size ("opsz") axis: opsz costs ~72 KB more per style for a
 * difference most readers will never see, and the budget in §10 is 500 KB.
 *
 * Run automatically via the `prebuild` / `predev` npm scripts.
 */
import { copyFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'public', 'fonts');

const FILES = [
  ['@fontsource-variable/newsreader/files/newsreader-latin-wght-normal.woff2', 'newsreader-latin-wght-normal.woff2'],
  ['@fontsource-variable/newsreader/files/newsreader-latin-wght-italic.woff2', 'newsreader-latin-wght-italic.woff2'],
  ['@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2', 'dm-sans-latin-wght-normal.woff2'],
  ['@fontsource/dm-mono/files/dm-mono-latin-400-normal.woff2', 'dm-mono-latin-400-normal.woff2'],
  ['@fontsource/dm-mono/files/dm-mono-latin-500-normal.woff2', 'dm-mono-latin-500-normal.woff2'],
];

await mkdir(out, { recursive: true });
let total = 0;
for (const [from, to] of FILES) {
  const src = join(root, 'node_modules', from);
  await copyFile(src, join(out, to));
  const { size } = await (await import('node:fs/promises')).stat(join(out, to));
  total += size;
  console.log(`  ${to.padEnd(42)} ${(size / 1024).toFixed(1)} KB`);
}
console.log(`  ${'total'.padEnd(42)} ${(total / 1024).toFixed(1)} KB`);
