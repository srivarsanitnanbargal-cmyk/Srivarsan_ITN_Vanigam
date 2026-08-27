/**
 * Copy for the per-route Open Graph cards (§12).
 *
 * Deliberately not reusing each page's meta description: a search snippet wants
 * 150-160 characters, an OG card wants about 90 before it starts wrapping into
 * an unreadable block. Different medium, different length.
 *
 * Keys match the `ogSlug` passed to the layout on each page.
 */
export const ogPages: Record<string, { title: string; description: string }> = {
  default: {
    title: 'IT Nanbargal',
    description: 'Software company in Chithode, Erode, Tamil Nadu.',
  },
  home: {
    title: 'We build software in Erode.',
    description: 'Billing, CRM and people software for Indian businesses — and custom software for companies that need their own.',
  },
  products: {
    title: 'Software we own and sell.',
    description: 'NAYORA, TeleCRM and DocVault — with the real status on each.',
  },
  nayora: {
    title: 'NAYORA',
    description: 'GST billing, telecalling CRM, people and payroll, and a website builder. Launching soon.',
  },
  services: {
    title: 'Four things, priced openly.',
    description: 'Business websites, custom software, SaaS product development, and support.',
  },
  work: {
    title: 'Built, shipped, in use.',
    description: 'Client work delivered by IT Nanbargal in Erode, Tamil Nadu.',
  },
  'my-naturals': {
    title: 'My Naturals',
    description: 'A fast, illustrated catalogue site for a three-branch millet and herbal shop in Erode.',
  },
  internships: {
    title: 'We train students, and we stand behind it.',
    description: 'Software training in Erode. Every certificate carries a number anyone can check.',
  },
  verify: {
    title: 'Check a certificate.',
    description: 'Type the number printed on an IT Nanbargal certificate to see exactly what we issued.',
  },
  about: {
    title: 'A software company in Chithode.',
    description: 'GSTIN 33RDXPS2095Q1ZY · UDYAM-TN-20-0215420 · Erode, Tamil Nadu.',
  },
  contact: {
    title: "Tell us what you're trying to fix.",
    description: 'Describe the problem, not the software you think you need. We reply within a working day.',
  },
};
