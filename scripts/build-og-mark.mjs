/**
 * Builds og-assets/mark.png — the wordmark drawn at the top of every Open Graph
 * card.
 *
 * Rendered in Chromium rather than assembled by hand so the letterforms are the
 * real Newsreader and DM Mono, at the same tracking as the nav. Transparent
 * background, so it sits on the card's paper.
 *
 * One-off developer tool; its output is committed. Re-run after a change to the
 * mark or the fonts:
 *
 *     node scripts/build-og-mark.mjs
 */
import { chromium } from 'playwright';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const b64 = async (p) => (await readFile(join(root, p))).toString('base64');

const serif = await b64('public/fonts/newsreader-latin-wght-normal.woff2');
const mono = await b64('public/fonts/dm-mono-latin-400-normal.woff2');

const html = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:N;src:url(data:font/woff2;base64,${serif}) format('woff2-variations');font-weight:200 800}
@font-face{font-family:M;src:url(data:font/woff2;base64,${mono}) format('woff2');font-weight:400}
html,body{margin:0;background:transparent}
#m{display:inline-flex;align-items:center;gap:16px;padding:6px}
.sq{width:52px;height:44px;border:3px solid #14150F;border-radius:10px;
    display:grid;place-items:center;font-family:N;font-size:24px;line-height:1;
    letter-spacing:-.02em;color:#14150F;padding-right:2px}
.nm{font-family:N;font-size:38px;letter-spacing:-.01em;color:#14150F;line-height:1}
.tag{font-family:M;font-size:15px;letter-spacing:.16em;text-transform:uppercase;color:#5D6053;
     border-left:1px solid #DBD7CA;padding-left:16px;margin-left:4px;line-height:1}
</style><div id="m"><span class="sq">IT</span><span class="nm">IT Nanbargal</span>
<span class="tag">Erode · Tamil&nbsp;Nadu</span></div>`;

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome',
});
const page = await browser.newPage({ deviceScaleFactor: 2 });
await page.setContent(html, { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
const el = await page.$('#m');
const buf = await el.screenshot({ omitBackground: true });
await mkdir(join(root, 'og-assets'), { recursive: true });
await writeFile(join(root, 'og-assets/mark.png'), buf);
const box = await el.boundingBox();
console.log(`wrote og-assets/mark.png  ${Math.round(box.width * 2)}x${Math.round(box.height * 2)} px  ${(buf.length / 1024).toFixed(1)} KB`);
await browser.close();
