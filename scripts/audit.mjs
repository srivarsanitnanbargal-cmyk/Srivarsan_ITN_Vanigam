/**
 * Re-runs the §10 quality gates that a browser can check: accessibility
 * (axe, WCAG 2.1 A/AA + best practice), horizontal overflow from 360px up,
 * visible keyboard focus, and rendering with JavaScript disabled.
 *
 * Worth re-running after filling in any of the content placeholders listed in
 * the README — new copy is the usual way a contrast or overflow regression
 * gets in.
 *
 *   npm run build
 *   npx astro dev &                      # serves /verify
 *   node scripts/audit.mjs               # defaults below
 *   node scripts/audit.mjs --static=http://localhost:4322 --dev=http://localhost:4321
 *
 * Lighthouse is not wired in here; run it directly against a compressed
 * production build:
 *   npx lighthouse http://localhost:4322/ --only-categories=performance,accessibility,best-practices,seo
 */
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';

const arg = (n, d) => (process.argv.find((a) => a.startsWith(`--${n}=`)) || `=${d}`).split('=').slice(1).join('=');
const STATIC = arg('static', 'http://127.0.0.1:4322');
const DEV = arg('dev', 'http://127.0.0.1:4321');
const EXE = process.env.CHROMIUM_PATH || undefined;

const STATIC_ROUTES = ['/', '/products/', '/products/nayora/', '/services/', '/work/',
  '/work/my-naturals/', '/internships/', '/about/', '/contact/', '/nope'];
const VERIFY = ['/verify', '/verify?number=ITN-2026-0148', '/verify?number=NOT-A-NUMBER'];
const WIDTHS = [360, 390, 430, 560, 768, 1024, 1280, 1440];

const axeSource = readFileSync(new URL('../node_modules/axe-core/axe.min.js', import.meta.url), 'utf8');

/** Fail with something readable rather than a page.goto stack trace. */
async function preflight(url, what) {
  try {
    const res = await fetch(url, { redirect: 'manual' });
    if (res.status >= 500) throw new Error(`HTTP ${res.status}`);
  } catch (err) {
    console.error(`Cannot reach ${what} at ${url} — ${err.message}\n`);
    console.error('  Start both servers first:');
    console.error('    npm run build');
    console.error('    npx http-server dist/client -p 4322 &   # static routes');
    console.error('    npx astro dev &                          # /verify');
    process.exit(2);
  }
}
await preflight(STATIC + '/', 'the static build');
await preflight(DEV + '/verify', 'the dev server (for /verify)');

const browser = await chromium.launch(EXE ? { executablePath: EXE } : {});
let failures = 0;

/** Scroll the whole page so lazy reveals fire, without fighting smooth scrolling. */
const settle = async (p) => {
  await p.addStyleTag({ content: 'html{scroll-behavior:auto !important}' });
  await p.evaluate(async () => {
    const h = document.documentElement.scrollHeight;
    for (let y = 0; y < h; y += 400) {
      window.scrollTo({ top: y, behavior: 'instant' });
      await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 15)));
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
    await new Promise((r) => setTimeout(r, 350));
  });
};

const all = [...STATIC_ROUTES.map((r) => STATIC + r), ...VERIFY.map((r) => DEV + r)];
const label = (u) => u.replace(STATIC, '').replace(DEV, '') || '/';

console.log('— accessibility (axe, WCAG 2.1 A/AA + best practice) —');
{
  const seen = new Set();
  for (const url of all) {
    for (const width of [390, 1440]) {
      const p = await browser.newPage({ viewport: { width, height: 900 } });
      await p.goto(url, { waitUntil: 'networkidle' });
      await settle(p);
      await p.evaluate(axeSource);
      const { violations } = await p.evaluate(() =>
        window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] } })
      );
      for (const v of violations) {
        for (const n of v.nodes) {
          const key = `${v.id}|${(n.target || []).join(' ')}`;
          if (seen.has(key)) continue;
          seen.add(key);
          failures++;
          console.log(`  FAIL ${v.id} @ ${label(url)}@${width}  ${(n.html || '').slice(0, 80)}`);
        }
      }
      await p.close();
    }
  }
  if (!seen.size) console.log('  ok — no violations');
}

console.log('— horizontal overflow —');
{
  let bad = 0;
  for (const url of [...STATIC_ROUTES.map((r) => STATIC + r), DEV + VERIFY[1]]) {
    for (const width of WIDTHS) {
      const p = await browser.newPage({ viewport: { width, height: 900 } });
      await p.goto(url, { waitUntil: 'networkidle' });
      await settle(p);
      const [sw, iw] = await p.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
      if (sw > iw) { console.log(`  FAIL ${label(url)} @${width}px scrollWidth=${sw}`); bad++; failures++; }
      await p.close();
    }
  }
  if (!bad) console.log(`  ok — none from ${WIDTHS[0]}px to ${WIDTHS.at(-1)}px`);
}

console.log('— visible keyboard focus —');
for (const FOCUS_WIDTH of [1440, 390]) {
  let bad = 0, total = 0;
  for (const url of [...STATIC_ROUTES.map((r) => STATIC + r), DEV + VERIFY[0]]) {
    const p = await browser.newPage({ viewport: { width: FOCUS_WIDTH, height: 900 } });
    await p.goto(url, { waitUntil: 'networkidle' });
    if (FOCUS_WIDTH <= 1050) {
      // open the mobile menu so its links are measured too
      await p.evaluate(() => { const d = document.querySelector('.navmenu'); if (d) d.open = true; });
    }
    const res = await p.evaluate(() => {
      const out = [];
      const els = [...document.querySelectorAll('a[href],button,summary,input,select,textarea,[tabindex]:not([tabindex="-1"])')]
        // Elements that render no box cannot be focused or seen. The nav holds
        // one copy of its links for wide viewports and one inside the mobile
        // disclosure, and exactly one of those is display:none at any width.
        .filter((el) => el.getClientRects().length > 0);
      for (const el of els) {
        el.focus();
        const cs = getComputedStyle(el);
        if (!(cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0)) {
          out.push(el.tagName + '.' + String(el.className).slice(0, 40));
        }
      }
      return { count: els.length, bad: out };
    });
    total += res.count; bad += res.bad.length;
    res.bad.forEach((x) => console.log(`  FAIL no focus ring: ${label(url)} ${x}`));
    failures += res.bad.length;
    await p.close();
  }
  console.log(`  ${bad ? 'FAIL' : 'ok'} @${FOCUS_WIDTH}px — ${total - bad}/${total} interactive elements show a focus ring`);
}

console.log('— renders with JavaScript disabled —');
{
  let noJsBad = 0;
  const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  for (const url of all) {
    const p = await ctx.newPage();
    await p.goto(url, { waitUntil: 'load' });
    const s = await p.evaluate(() => ({
      hidden: [...document.querySelectorAll('.rise')].filter((e) => +getComputedStyle(e).opacity < 0.99).length,
      chars: document.body.innerText.replace(/\s+/g, ' ').trim().length,
    }));
    const ok = s.hidden === 0 && s.chars > 300;
    if (!ok) { console.log(`  FAIL ${label(url)} hidden=${s.hidden} text=${s.chars}ch`); failures++; noJsBad++; }
    await p.close();
  }
  await ctx.close();
  console.log(noJsBad ? `  ${noJsBad} page(s) failed` : '  ok — every page renders its content');
}

await browser.close();
console.log(failures ? `\n${failures} failure(s)` : '\nall browser-checkable gates pass');
process.exit(failures ? 1 : 0);
