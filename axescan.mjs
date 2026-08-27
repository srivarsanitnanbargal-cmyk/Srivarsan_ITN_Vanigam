import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
const axe = readFileSync('node_modules/axe-core/axe.min.js', 'utf8');
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' });
const pages = [
  ['/', 4322], ['/products/', 4322], ['/products/nayora/', 4322], ['/services/', 4322],
  ['/work/', 4322], ['/work/my-naturals/', 4322], ['/internships/', 4322], ['/about/', 4322],
  ['/contact/', 4322], ['/nope', 4322],
  ['/verify', 4321], ['/verify?number=ITN-2026-0148', 4321], ['/verify?number=NOPE', 4321],
];
const seen = new Map();
for (const [path, port] of pages) {
  for (const w of [390, 1440]) {
    const p = await b.newPage({ viewport: { width: w, height: 900 } });
    await p.goto(`http://127.0.0.1:${port}${path}`, { waitUntil: 'networkidle' });
    await p.addStyleTag({ content: 'html{scroll-behavior:auto !important}' });
    await p.evaluate(async () => { const h=document.documentElement.scrollHeight;
      for (let y=0;y<h;y+=400){window.scrollTo({top:y,behavior:'instant'}); await new Promise(r=>requestAnimationFrame(()=>setTimeout(r,15)));}
      window.scrollTo({top:0,behavior:'instant'}); await new Promise(r=>setTimeout(r,400)); });
    await p.evaluate(axe);
    const res = await p.evaluate(async () => await window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21a','wcag21aa','best-practice'] },
    }));
    for (const v of res.violations) {
      const key = v.id;
      if (!seen.has(key)) seen.set(key, { impact: v.impact, help: v.help, nodes: new Map() });
      for (const n of v.nodes) {
        const sig = (n.target || []).join(' ') + ' :: ' + (n.any?.[0]?.message || n.all?.[0]?.message || '').split('\n')[0];
        if (!seen.get(key).nodes.has(sig)) seen.get(key).nodes.set(sig, { where: `${path}@${w}`, html: (n.html||'').slice(0,90), msg: (n.any?.[0]?.message||n.all?.[0]?.message||'').slice(0,150) });
      }
    }
    await p.close();
  }
}
if (!seen.size) console.log('axe: NO VIOLATIONS across all pages at 390px and 1440px');
for (const [id, v] of seen) {
  console.log(`\n### ${id} (${v.impact}) — ${v.help}   [${v.nodes.size} distinct]`);
  [...v.nodes.values()].slice(0, 12).forEach(n => console.log(`   ${n.where.padEnd(34)} ${n.html}\n      ${n.msg}`));
}
await b.close();
