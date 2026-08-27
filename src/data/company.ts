/**
 * Single source of truth for company facts.
 *
 * Anything the spec marks as a content placeholder (§11) is `null` here rather
 * than invented. Components render `null` as a visible, obviously-unfinished
 * placeholder instead of silently dropping the field, so nothing ships looking
 * finished when it isn't. `pendingContent()` at the bottom of this file
 * enumerates what is still outstanding; the README table is generated from it.
 */

/** A value that is deliberately not yet known. See §11. */
export type Pending<T> = T | null;

export const company = {
  name: 'IT Nanbargal',
  legalName: 'IT Nanbargal',
  tagline: 'Software company · Chithode, Erode · Tamil Nadu',
  domain: 'itnanbargal.com',
  url: 'https://itnanbargal.com',

  address: {
    street: '368/9E1 Gangapuram Road',
    locality: 'Chithode',
    city: 'Erode',
    postalCode: '638102',
    region: 'Tamil Nadu',
    country: 'IN',
    countryName: 'India',
  },

  registration: {
    gstin: '33RDXPS2095Q1ZY',
    udyam: 'UDYAM-TN-20-0215420',
  },

  /* TODO: real figures. Until these are set the hero registration strip
     renders two cells (GSTIN, UDYAM) instead of four, rather than showing
     blanks in the most credibility-critical element on the site. */
  metrics: {
    projectsDelivered: null as Pending<number>,
    studentsTrained: null as Pending<string>,
  },

  /* TODO: real contact details. Rendered as visible placeholders until set. */
  contact: {
    phone: null as Pending<string>,
    whatsapp: null as Pending<string>,
    email: null as Pending<string>,
  },

  /* TODO: founder's name is required by the Organization schema (§12) and is
     not in the known-good facts list. Story copy for /about also outstanding. */
  founder: {
    name: null as Pending<string>,
    story: null as Pending<string>,
  },

  /* TODO: no logo asset exists yet. Organization schema wants an absolute URL. */
  logoPath: null as Pending<string>,

  /* TODO: latitude/longitude for the /about map embed. */
  geo: {
    latitude: null as Pending<number>,
    longitude: null as Pending<number>,
  },

  openingHours: 'Mo-Sa 09:30-18:30',
  foundingYear: 2024,
} as const;

export const addressLines = [
  company.address.street,
  `${company.address.locality}, ${company.address.city} ${company.address.postalCode}`,
  `${company.address.region}, ${company.address.countryName}`,
];

/** `tel:` / `wa.me` / `mailto:` hrefs, or null when the number isn't known. */
export const contactHref = {
  phone: company.contact.phone
    ? `tel:${company.contact.phone.replace(/[^\d+]/g, '')}`
    : null,
  whatsapp: company.contact.whatsapp
    ? `https://wa.me/${company.contact.whatsapp.replace(/[^\d]/g, '')}`
    : null,
  email: company.contact.email ? `mailto:${company.contact.email}` : null,
};

/**
 * Everything still outstanding, for the README and for a build-time report.
 * Keep this in step with the fields above.
 */
export function pendingContent(): { field: string; why: string }[] {
  const out: { field: string; why: string }[] = [];
  const add = (field: string, why: string) => out.push({ field, why });

  if (company.metrics.projectsDelivered === null)
    add('metrics.projectsDelivered', 'Hero registration strip figure');
  if (company.metrics.studentsTrained === null)
    add('metrics.studentsTrained', 'Hero registration strip figure');
  if (company.contact.phone === null) add('contact.phone', 'Contact page, footer, schema');
  if (company.contact.whatsapp === null) add('contact.whatsapp', 'Primary CTA on the contact block');
  if (company.contact.email === null) add('contact.email', 'Contact page, footer, schema');
  if (company.founder.name === null) add('founder.name', 'Required by Organization schema (§12)');
  if (company.founder.story === null) add('founder.story', '/about founder section');
  if (company.logoPath === null) add('logoPath', 'Organization schema logo, OG image fallback');
  if (company.geo.latitude === null) add('geo.latitude / geo.longitude', '/about map embed, LocalBusiness schema');

  return out;
}
