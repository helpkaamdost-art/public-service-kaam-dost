/**
 * Tool registry — the single source of truth.
 *
 * Drives the home page, per-page SEO metadata and the sitemap. Adding a tool is
 * one entry here plus one page file.
 *
 * The local-services handoff that used to live here is gone. It was a solution
 * looking for a problem: someone searching "compress pdf to 200kb" wants that
 * done in ten seconds, not a directory of electricians. Everything now points
 * at doing the job faster.
 */

export type ToolCategory = 'image' | 'pdf' | 'forms' | 'finance' | 'everyday' | 'convert';

export interface Tool {
  slug: string;
  title: string;
  /** <=60 chars, used as the <title>. */
  seoTitle: string;
  /** ~150 chars, used as the meta description. */
  description: string;
  /** One line on the home page card. */
  blurb: string;
  category: ToolCategory;
  keywords: string[];
  /** Surfaced first on the home page. */
  popular?: boolean;
}

export const TOOLS: Tool[] = [
  {
    slug: 'pdf-compress',
    title: 'Compress PDF to Exact Size',
    seoTitle: 'Compress PDF to 100KB, 200KB, 500KB or 1MB — Free',
    description:
      'Reduce a PDF to an exact size limit — 100KB, 200KB, 500KB, 1MB or any custom target. Runs in your browser, nothing is uploaded.',
    blurb: 'Hit an exact KB limit for portal and email uploads.',
    category: 'pdf',
    popular: true,
    keywords: [
      'compress pdf',
      'reduce pdf size',
      'pdf size reducer online',
      'compress pdf to 200kb',
      'decrease pdf size',
    ],
  },
  {
    slug: 'image-compress',
    title: 'Compress Image to Exact KB',
    seoTitle: 'Compress Image to 20KB, 50KB, 100KB, 200KB — Free',
    description:
      'Resize and compress any JPG or PNG to an exact file size — 20KB, 50KB, 100KB or 200KB. Runs entirely in your browser.',
    blurb: 'Exact KB targets for exam and government form uploads.',
    category: 'image',
    popular: true,
    keywords: [
      'compress image to 50kb',
      'image compressor',
      'reduce photo size for form',
      'resize photo to 20kb',
    ],
  },
  {
    slug: 'photo-signature',
    title: 'Photo & Signature for Forms',
    seoTitle: 'Passport Photo & Signature Resizer — Exact Size & KB',
    description:
      'Prepare a photo or signature at exact pixel dimensions and an exact file size in one step. Automatic whitespace trimming for signatures.',
    blurb: 'Exact dimensions and exact KB, in one pass.',
    category: 'forms',
    popular: true,
    keywords: [
      'passport size photo maker',
      'signature resize for form',
      'photo 200x230 20kb',
      'exam photo signature size',
    ],
  },
  {
    slug: 'pdf-pages',
    title: 'Split, Delete & Rotate PDF Pages',
    seoTitle: 'Split PDF, Delete Pages & Rotate Online — Free',
    description:
      'Preview every page, then keep, remove, rotate or split. Pages are copied at full quality with no re-compression.',
    blurb: 'Preview pages, then keep, drop, rotate or split.',
    category: 'pdf',
    popular: true,
    keywords: ['split pdf', 'delete pages from pdf', 'rotate pdf', 'extract pdf pages'],
  },
  {
    slug: 'image-to-pdf',
    title: 'Image ⇄ PDF Converter',
    seoTitle: 'JPG to PDF & PDF to JPG Converter — Free, No Upload',
    description:
      'Convert images into a PDF or a PDF back into images, merge PDFs, and pick your own resolution. Switch direction with one dropdown.',
    blurb: 'Both directions: images into a PDF, or a PDF into images.',
    category: 'pdf',
    popular: true,
    keywords: [
      'jpg to pdf',
      'pdf to jpg',
      'image to pdf converter',
      'pdf to image',
      'merge pdf free',
      'combine pdf files',
    ],
  },
  {
    slug: 'unit-converter',
    title: 'Land & Unit Converter',
    seoTitle: 'Land Area Converter — Bigha, Gaj, Katha, Cent to Sq Ft',
    description:
      'Convert between bigha, katha, gaj, cent, marla, kanal, acre, hectare and square feet. Bigha and katha adjust by state.',
    blurb: 'Bigha, gaj, katha, cent — with state-wise values.',
    category: 'convert',
    keywords: ['bigha to square feet', 'gaj to square feet', 'land area converter india'],
  },
  {
    slug: 'emi-calculator',
    title: 'EMI Calculator',
    seoTitle: 'EMI Calculator — Home, Car & Personal Loan EMI',
    description:
      'Calculate your loan EMI with a full month-by-month amortisation schedule. See exactly how much of every payment is interest.',
    blurb: 'Monthly EMI plus the full amortisation schedule.',
    category: 'finance',
    keywords: ['emi calculator', 'home loan emi calculator', 'loan amortisation schedule'],
  },
  {
    slug: 'age-calculator',
    title: 'Age Calculator',
    seoTitle: 'Age Calculator — Exact Age in Years, Months & Days',
    description:
      'Find your exact age in years, months and days, total days lived, and the countdown to your next birthday.',
    blurb: 'Exact age, plus days until your next birthday.',
    category: 'everyday',
    keywords: ['age calculator', 'how old am i', 'date difference calculator'],
  },
];

/**
 * The public address of the site.
 *
 * <p>This is baked into every canonical tag, the sitemap, robots.txt and all
 * the JSON-LD at build time, which makes a wrong value actively harmful rather
 * than merely untidy: a canonical tag pointing at a domain we do not control
 * tells Google to index that one instead, and every page here becomes
 * invisible.
 *
 * <p>Hence the order below. An explicit setting wins. Failing that, Vercel
 * supplies the project's real production domain as an environment variable, so
 * forgetting to configure anything still yields a correct address rather than
 * a hopeful guess. Only a local build falls through to localhost — which is
 * obviously wrong, and obviously wrong is much safer here than plausibly
 * wrong, because a plausible mistake ships.
 */
function resolveSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, '');

  const vercel =
    process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL ??
    process.env.VERCEL_PROJECT_PRODUCTION_URL ??
    process.env.NEXT_PUBLIC_VERCEL_URL ??
    process.env.VERCEL_URL;
  if (vercel) return `https://${vercel.replace(/^https?:\/\//, '').replace(/\/+$/, '')}`;

  return 'http://localhost:3000';
}

export const SITE = {
  name: 'KaamDost',
  tagline: 'Everyday tools that finish the job.',
  url: resolveSiteUrl(),
  email: 'helpkaamdost@gmail.com',
} as const;

export function getTool(slug: string): Tool | undefined {
  return TOOLS.find((t) => t.slug === slug);
}

export const CATEGORY_LABELS: Record<ToolCategory, string> = {
  image: 'Images',
  pdf: 'PDF',
  forms: 'Forms',
  finance: 'Money',
  everyday: 'Everyday',
  convert: 'Converters',
};
