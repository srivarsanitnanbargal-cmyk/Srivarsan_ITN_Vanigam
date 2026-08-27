import { chromium } from 'playwright';
const EXE = '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
const S = 'http://127.0.0.1:4322', D = 'http://127.0.0.1:4321';
const statics = ['/', '/products/', '/products/nayora/', '/services/', '/work/', '/work/my-naturals/', '/internships/', '/about/', '/contact/', '/nope'];

console.log('=== NO JAVASCRIPT: every page must render its content ===');
{
  const b = await chromium.launch({ executablePath: EXE });
  const ctx = await b.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
  for (const r of [...statics.map(x => S + x), `${D}/verify`, `${D}/verify?number=ITN-2026-0148`]) {
    const p = await ctx.newPage();
    await p.goto(r, { waitUntil: 'load' });
    const s = await p.evaluate(() => {
      const hidden = [...document.querySelectorAll('.rise')].filter(e => +getComputedStyle(e).opacity < 0.99).length;
      const txt = document.body.innerText.replace(/\s+/g, ' ').trim();
      return { rise: document.querySelectorAll('.rise').length, hidden, chars: txt.length,
               h1: (document.querySelector('h1')||{}).innerText || null,
               noJsClass: document.documentElement.classList.contains('no-js') };
    });
    const ok = s.hidden === 0 && s.chars > 300;
    console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${r.replace(S,'').replace(D,'') .padEnd(30)} rise=${s.rise} hidden=${s.hidden} text=${s.chars}ch no-js=${s.noJsClass}`);
    await p.close();
  }
  await b.close();
}

console.log('\n=== PREFERS-REDUCED-MOTION ===');
{
  const b = await chromium.launch({ executablePath: EXE });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  await p.goto(S + '/', { waitUntil: 'networkidle' });
  await p.waitForTimeout(120);
  const s = await p.evaluate(() => {
    const rise = [...document.querySelectorAll('.rise')];
    const hidden = rise.filter(e => +getComputedStyle(e).opacity < 0.99).length;
    // move the mouse-parallax inputs and confirm the panels do not take inline transforms
    const panels = [...document.querySelectorAll('.panel')].map(e => e.style.transform || '(stylesheet)');
    const cap = document.querySelector('.rise');
    return { riseHidden: hidden, panels, scrollBehavior: getComputedStyle(document.documentElement).scrollBehavior,
             transition: cap ? getComputedStyle(cap).transitionDuration : null };
  });
  await p.mouse.move(200, 200); await p.mouse.move(1200, 700); await p.waitForTimeout(400);
  const after = await p.evaluate(() => [...document.querySelectorAll('.panel')].map(e => e.style.transform || '(stylesheet)'));
  console.log(`  rise elements still hidden : ${s.riseHidden} (want 0)`);
  console.log(`  html scroll-behavior       : ${s.scrollBehavior} (want auto)`);
  console.log(`  .rise transition-duration  : ${s.transition}`);
  console.log(`  panel transforms after mouse move: ${JSON.stringify(after)}`);
  await b.close();
}

console.log('\n=== VISIBLE KEYBOARD FOCUS ON EVERY INTERACTIVE ELEMENT ===');
{
  const b = await chromium.launch({ executablePath: EXE });
  let bad = 0, total = 0;
  for (const r of [...statics.map(x => S + x), `${D}/verify`]) {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
    await p.goto(r, { waitUntil: 'networkidle' });
    const res = await p.evaluate(() => {
      const out = [];
      const els = [...document.querySelectorAll('a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])')];
      for (const el of els) {
        el.focus();
        const cs = getComputedStyle(el);
        const hasOutline = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0;
        if (!hasOutline) out.push((el.tagName + '.' + String(el.className)).slice(0, 50) + ' :: ' + (el.textContent||'').trim().slice(0,25));
      }
      return { count: els.length, bad: out };
    });
    total += res.count; bad += res.bad.length;
    if (res.bad.length) console.log(`  ${r.replace(S,'').replace(D,'')}: ${res.bad.length}/${res.count} WITHOUT focus ring`), res.bad.slice(0,5).forEach(x => console.log('      ' + x));
    await p.close();
  }
  console.log(`  ${bad === 0 ? 'ok' : 'FAIL'} — ${total - bad}/${total} interactive elements show a visible focus ring`);
  await b.close();
}
