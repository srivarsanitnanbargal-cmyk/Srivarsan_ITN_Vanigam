import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
// `z` re-exported from 'astro:content' is deprecated in Astro 7 and goes away
// in Astro 8. 'astro/zod' is the same zod v4 instance Astro validates with.
import { z } from 'astro/zod';

/**
 * Only genuinely repeatable content lives in collections. Bespoke page prose
 * (the hero, the founder story, the internships programme) stays in .astro,
 * because putting a one-off layout into MDX buys indirection and nothing else.
 */

const services = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/services' }),
  schema: z.object({
    order: z.number(),
    name: z.string(),
    summary: z.string(),
    who: z.string(),
    engagement: z.string(),
    timeline: z.string(),
    /* TODO (§11): all four price bands are placeholders. `null` renders a
       visible "to be confirmed" chip rather than an invented number. Published
       pricing on this page is deliberate (§2) — only the figures are pending. */
    priceFrom: z.number().nullable(),
    priceSuffix: z.string().optional(),
  }),
});

const products = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/products' }),
  schema: z.object({
    order: z.number(),
    name: z.string(),
    /* Status is honest and load-bearing. A buyer can smell a fake "live" badge
       and it costs more trust than an honest one earns. */
    status: z.enum(['launching-soon', 'in-use', 'in-development']),
    statusLabel: z.string(),
    summary: z.string(),
    modules: z.array(z.string()).default([]),
    href: z.string().optional(),
    hrefLabel: z.string().optional(),
    external: z.boolean().default(false),
    lead: z.boolean().default(false),
  }),
});

const work = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/work' }),
  schema: z.object({
    order: z.number(),
    client: z.string(),
    sector: z.string(),
    summary: z.string(),
    stack: z.array(z.string()).default([]),
    status: z.string(),
    live: z.string().optional(),
    year: z.string(),
  }),
});

export const collections = { services, products, work };
