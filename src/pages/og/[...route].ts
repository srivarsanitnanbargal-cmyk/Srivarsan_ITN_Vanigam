import { OGImageRoute } from 'astro-og-canvas';
import { ogPages } from '../../data/og';

/**
 * Per-route Open Graph cards, drawn at build time (§12).
 *
 * Typographic rather than photographic, matching §2's ban on stock imagery:
 * warm paper, a green rule down the leading edge, the company's serif voice for
 * the headline and DM Sans for the line beneath.
 *
 * The TTFs come from og-fonts/, which sits outside public/ on purpose —
 * CanvasKit cannot read woff2, but a browser should never be sent these files.
 * See scripts/build-og-fonts.py.
 */
export const { getStaticPaths, GET } = await OGImageRoute({
  pages: ogPages,
  getImageOptions: (_path, page: (typeof ogPages)[string]) => ({
    title: page.title,
    description: page.description,
    bgGradient: [[245, 243, 237]],
    // The mark identifies who the card is from — the point of a shared preview.
    // Built by scripts/build-og-mark.mjs; see og-assets/.
    logo: { path: './og-assets/mark.png', size: [430] },
    border: { color: [74, 155, 32], width: 18, side: 'inline-start' },
    padding: 84,
    font: {
      title: {
        families: ['Newsreader 16pt 16pt'],
        weight: 'Normal',
        color: [20, 21, 15],
        size: 70,
        lineHeight: 1.06,
      },
      description: {
        families: ['DM Sans 9pt'],
        weight: 'Normal',
        color: [93, 96, 83],
        size: 31,
        lineHeight: 1.4,
      },
    },
    fonts: ['./og-fonts/newsreader-latin.ttf', './og-fonts/dm-sans-latin.ttf'],
  }),
});
