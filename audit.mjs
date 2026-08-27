import { chromium } from 'playwright';
const EXE = '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const STATIC = 'http://127.0.0.1:4322';
const DEV = 'http://127.0.0.1:4321';
const routes = ['/', '/products/', '/products/nayora/', '/services/', '/work/', '/work/my-naturals/',
                '/internships/', '/about/', '/contact/', '/nope'];

const b = await chromium.launch({ executablePath: EXE });

console.log('=== PAGE WEIGHT (uncached, everything the browser fetched) ===');
for (const r of [...routes, null]) {
  const url = r === null ? `${DEV}/verify?number=ITN-2026-0148` : STATIC + r;
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage();
  let total = 0; const byType = {};
  p.on('response', async (resp) => {
    try {
      const buf = await resp.body();
      total += buf.length;
      const t = (resp.request().resourceType());
      byType[t] = (byType[t] || 0) + buf.length;
    } catch {}
  });
  await p.goto(url, { waitUntil: 'networkidle' });
  await p.evaluate(() => new Promise(r => setTimeout(r, 400)));
  const kb = (n) => (n / 1024).toFixed(1);
  const parts = Object.entries(byType).sort((a,c)=>c[1]-a[1]).map(([k,v]) => `${k} ${kb(v)}`).join(', ');
  const label = r === null ? '/verify?number=…' : r;
  const flag = total > 500 * 1024 ? '  *** OVER 500 KB ***' : '';
  console.log(`  ${label.padEnd(22)} ${kb(total).padStart(7)} KB   [${parts}]${flag}`);
  await ctx.close();
}

console.log('\n=== HEADING ORDER + LANDMARKS ===');
for (const r of [...routes, null]) {
  const url = r === null ? `${DEV}/verify?number=ITN-2026-0148` : STATIC + r;
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto(url, { waitUntil: 'networkidle' });
  const res = await p.evaluate(() => {
    const hs = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')]
      .filter(h => h.offsetParent !== null || getComputedStyle(h).position === 'absolute')
      .map(h => ({ lvl: +h.tagName[1], text: h.textContent.trim().slice(0, 30) }));
    const problems = [];
    const h1s = hs.filter(h => h.lvl === 1).length;
    if (h1s !== 1) problems.push(`${h1s} h1 elements`);
    let prev = 0;
    for (const h of hs) {
      if (prev && h.lvl > prev + 1) problems.push(`h${prev} -> h${h.lvl} ("${h.text}")`);
      prev = h.lvl;
    }
    const lm = {
      main: document.querySelectorAll('main').length,
      nav: document.querySelectorAll('nav').length,
      footer: document.querySelectorAll('footer').length,
      header: document.querySelectorAll('header').length,
    };
    if (lm.main !== 1) problems.push(`${lm.main} <main>`);
    const noAlt = [...document.querySelectorAll('img')].filter(i => !i.hasAttribute('alt')).length;
    if (noAlt) problems.push(`${noAlt} img without alt`);
    const badLinks = [...document.querySelectorAll('a')].filter(a => !a.textContent.trim() && !a.getAttribute('aria-label')).length;
    if (badLinks) problems.push(`${badLinks} link(s) with no accessible name`);
    const langOk = document.documentElement.lang === 'en';
    if (!langOk) problems.push('missing lang');
    return { problems, outline: hs.map(h => 'h' + h.lvl).join(' '), lm };
  });
  const label = r === null ? '/verify?number=…' : r;
  console.log(`  ${label.padEnd(22)} ${res.problems.length ? 'ISSUES: ' + res.problems.join('; ') : 'ok'}   [${res.outline}]`);
  await p.close();
}

console.log('\n=== HORIZONTAL OVERFLOW (360 -> 1440) ===');
let ovfBad = 0;
for (const r of routes) {
  for (const w of [360, 390, 430, 560, 768, 1024, 1280, 1440]) {
    const p = await b.newPage({ viewport: { width: w, height: 900 } });
    await p.goto(STATIC + r, { waitUntil: 'networkidle' });
    await p.addStyleTag({ content: 'html{scroll-behavior:auto !important}' });
    await p.evaluate(async () => { const h=document.documentElement.scrollHeight;
      for (let y=0;y<h;y+=400){window.scrollTo({top:y,behavior:'instant'}); await new Promise(r=>requestAnimationFrame(()=>setTimeout(r,20)));}
      window.scrollTo({top:0,behavior:'instant'}); await new Promise(r=>setTimeout(r,300)); });
    const o = await p.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
    if (o[0] > o[1]) { console.log(`  OVERFLOW ${r} @${w}px: ${o[0]} > ${o[1]}`); ovfBad++; }
    await p.close();
  }
}
if (!ovfBad) console.log('  none at any route/width');

await b.close();
