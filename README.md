# IT Nanbargal — website

The corporate site for IT Nanbargal, a software company in Chithode, Erode, Tamil Nadu.

Astro 7, static output with a single on-demand route, deployed to Vercel. Supabase backs the
certificate verification and nothing else.

```bash
npm install
cp .env.example .env     # fill in the Supabase values
npm run dev              # http://localhost:4321
npm run build            # astro check && astro build
```

---

## Content still outstanding

Everything below is deliberately unset rather than invented. Each renders as a visible,
obviously-unfinished placeholder so nothing ships looking complete when it isn't.
`pendingContent()` in `src/data/company.ts` returns the machine-readable list.

| Placeholder | Where it appears | Set it in |
|---|---|---|
| Projects delivered | Hero registration strip | `src/data/company.ts` → `metrics.projectsDelivered` |
| Students trained | Hero registration strip | `src/data/company.ts` → `metrics.studentsTrained` |
| Phone number | Contact page, schema | `src/data/company.ts` → `contact.phone` |
| WhatsApp number | Primary CTA, contact block | `src/data/company.ts` → `contact.whatsapp` |
| Email address | Contact page, footer, schema | `src/data/company.ts` → `contact.email` |
| Founder's name | **Required** by the Organization schema | `src/data/company.ts` → `founder.name` |
| Founder story | `/about` | `src/data/company.ts` → `founder.story` |
| Logo asset | Organization schema `logo` | `src/data/company.ts` → `logoPath` |
| Office latitude/longitude | `/about` map embed, LocalBusiness schema | `src/data/company.ts` → `geo` |
| Four service price bands | `/services`, home services rows | `src/content/services/*.md` → `priceFrom` |
| My Naturals screenshots | `/work`, `/work/my-naturals` | `src/components/WorkFeature.astro`, `src/pages/work/my-naturals.astro` |
| My Naturals branch addresses | `/work/my-naturals` | `src/pages/work/my-naturals.astro` → `branches` |
| My Naturals before/after figures | `/work/my-naturals` | `src/pages/work/my-naturals.astro` |
| Internship intake months and fees | `/internships` | `src/pages/internships.astro` → `facts` |
| Production product illustrations | `/work/my-naturals` | `src/components/ProductIllustration.astro` |

Until the hero figures land, the registration strip renders **two** cells (GSTIN and Udyam) rather
than four with two blanks — it is the most credibility-critical element on the site and the grid
reflows on its own when the numbers arrive.

The demo business names in the 3D stage (Vaigai Traders, Kongu Textiles, Amudham Stores, Thendral
Agencies) are invented, and the panels are labelled as sample data. Replace them only with real
clients who have given written permission.

---

## Known-good facts

```
Company:  IT Nanbargal
Address:  368/9E1 Gangapuram Road, Chithode, Erode 638102, Tamil Nadu
GSTIN:    33RDXPS2095Q1ZY
UDYAM:    UDYAM-TN-20-0215420
Products: NAYORA (nayora.app), TeleCRM, DocVault
Client:   My Naturals / Solan Kadai — three-branch millet & herbal shop, Erode
```

---

## Certificate verification

`/verify` is the only route that is not prerendered (`export const prerender = false`).

**Setup**

1. Create a Supabase project.
2. Run `supabase/schema.sql` (idempotent). Optionally `supabase/seed.sql` for local development —
   never against production.
3. Put `SUPABASE_URL`, `SUPABASE_ANON_KEY` and `VERIFY_IP_SALT` in the environment.
   Generate the salt with `openssl rand -hex 32`.

**The app uses the anon key only, never the service role key.** Row Level Security is therefore
what guarantees a revoked certificate reads as "no record", and a compromised deployment cannot
read revoked rows, write certificates, or read the rate-limit table.

**Behaviour**

- The form is a `GET`, so a result is linkable, shareable and back-button-safe.
  `?number=ITN-2026-0148` pre-fills and runs the check.
- Lookups ignore case and punctuation. `ITN-2026-0148`, `itn 2026 0148` and `ITN—2026—0148` all
  resolve to the same stored `number_key`.
- Rate limited to 20 checks per IP per 5 minutes, counted in Postgres because Vercel function
  instances do not share memory. Only a salted SHA-256 of the address is stored.
- Revoked certificates are reported exactly as not-found.
- Works with JavaScript disabled: the card is server-rendered in its final state and the flip is a
  CSS animation, not a scripted class change.

**Issuing certificates** happens through the service role (Supabase dashboard or a separate admin
tool). Store `number` in its printed form; `number_key` is generated automatically.

---

## Project shape

```
src/
  content.config.ts     collection schemas (services, products, work)
  content/              marketing content as markdown
  data/company.ts       every company fact and every content placeholder
  data/stage.ts         3D stage sample data — GST computed, never typed in
  data/og.ts            per-route Open Graph copy
  lib/certificates.ts   server-side lookup and rate limiting
  components/Stage.astro  the 3D stage, desktop and mobile
  styles/tokens.css     design tokens, font faces, shared type roles
supabase/               schema.sql and seed.sql
og-fonts/, og-assets/   build-time inputs for OG cards — never served to a browser
scripts/                one-off generators; their output is committed
```

**Fonts** are self-hosted from `@fontsource`, latin subset, weight axis only. `npm run sync-fonts`
(automatic on `dev` and `build`) copies the five files we serve into `public/fonts`. The
optical-size axis costs about 72 KB more per style for a difference most readers never see.

`public/fonts/itn-rupee.woff2` is a 1.1 KB single-glyph font. **DM Mono has no rupee glyph in any
subset**, and the type system puts every price in mono, so without it the ₹ fell back to a system
face beside the mono digits. Rebuild with `python3 scripts/build-rupee-font.py`.

`→ ✓ ✕` are inline SVG (`src/components/Icon.astro`), not characters: none of the three families
contain them, and some platforms resolve them to an emoji face.

---

## Quality gates

Measured against the production build served with brotli, Lighthouse default mobile throttling
(simulated slow 4G + 4× CPU).

| Route | Perf | A11y | Best practices | SEO | LCP | CLS | Weight |
|---|---|---|---|---|---|---|---|
| `/` | 99 | 100 | 100 | 100 | 2.1 s | 0.004 | 246 KB |
| `/products/` | 100 | 100 | 100 | 100 | 1.7 s | 0 | 134 KB |
| `/products/nayora/` | 100 | 100 | 100 | 100 | 1.5 s | 0 | 135 KB |
| `/services/` | 100 | 100 | 100 | 100 | 1.5 s | 0 | 138 KB |
| `/work/` | 100 | 100 | 100 | 100 | 1.7 s | 0 | 134 KB |
| `/work/my-naturals/` | 100 | 100 | 100 | 100 | 1.5 s | 0 | 142 KB |
| `/internships/` | 100 | 100 | 100 | 100 | 1.7 s | 0 | 135 KB |
| `/about/` | 100 | 100 | 100 | 100 | 1.7 s | 0 | 136 KB |
| `/contact/` | 100 | 100 | 100 | 100 | 1.7 s | 0 | 130 KB |
| `/verify` | — | 100 | — | — | — | — | ~133 KB |

- **Page weight**: every route is well under the 500 KB budget. Home is heaviest at 246 KB because
  it is the only page that renders serif italic (63 KB for the word "Erode" in the hero).
- **LCP**: nine of ten routes are under the 2 s target. Home is at 2.1 s under Lighthouse's
  simulated-4G model; the observed trace on the same run puts it at ~240 ms (92 ms TTFB + 148 ms
  render delay). Removing the font preloads, preloading only the sans, `content-visibility: auto`
  on below-fold sections, and switching to non-inlined stylesheets were each measured and none
  moved the simulated figure; two made FCP worse. The current configuration is the best measured.
- **Accessibility**: zero axe violations (WCAG 2.1 A/AA plus best-practice) across all 13 page
  states at 390 px and 1440 px. 211/211 interactive elements show a visible focus ring.
- **No JavaScript**: every page renders its full content, including `/verify` submitting and
  showing a result.
- **Reduced motion**: scroll reveal, mouse parallax and the certificate flip are all disabled;
  panels take no inline transforms.
- **Responsive**: no horizontal overflow on any route from 360 px to 1440 px. Below 1050 px the
  primary navigation moves into a `<details>` disclosure rather than disappearing — it opens,
  navigates and closes with JavaScript disabled, since a mobile site whose navigation depends on JS
  fails the no-JS gate in the way that matters most. Every tap target is at least 24×24 px (WCAG
  2.5.8), with 44 px rows in the menu and footer; inline links inside a sentence are exempt and are
  left alone. Mono label roles come up a step below 820 px, and the certificate input is 16 px on
  mobile because iOS Safari zooms the page when a focused input is smaller. The gutter token folds
  in `env(safe-area-inset-*)` so content clears the display cutout in landscape, and the sticky
  nav's `backdrop-filter` is dropped below 820 px — blurring on every scroll frame is a known
  source of jank on the low-end Android hardware most of this site's traffic runs on.
- `astro check`: 0 errors, 0 warnings, 0 hints.

**Re-running the gates.** `npm run audit` re-checks accessibility, overflow, focus and the
no-JavaScript path against a running build — worth doing after filling in any placeholder, since
new copy is the usual way a contrast or overflow regression gets in:

```bash
npm run build
npx http-server dist/client -p 4322 &   # or any static server, ideally with compression
npx astro dev &                          # serves /verify
npm run audit
```

Lighthouse is deliberately not a dependency; run it directly when you want the performance numbers:

```bash
npx lighthouse http://localhost:4322/ --only-categories=performance,accessibility,best-practices,seo
```

Note the on-black text scale in `tokens.css`. The prototype's greys (`#4E4E4E` to `#7A7A7A`) ran
between 2.2:1 and 4.3:1 against the dark surfaces and were unreadable for low-vision users; the
floor for those backgrounds is `#7D7D7D`, and each step of the current scale clears 4.5:1.

---

## Deployment

Vercel, with the `@astrojs/vercel` adapter. Set `SUPABASE_URL`, `SUPABASE_ANON_KEY` and
`VERIFY_IP_SALT` as environment variables. Everything except `/verify` is prerendered and served
from the CDN.
