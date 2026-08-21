import Link from 'next/link';
import { TOOLS, CATEGORY_LABELS, SITE } from '@/lib/tools';
import { VARIANTS } from '@/lib/variants';

/**
 * The home page has two jobs, in this order:
 *
 *  1. Show what the site does, clearly enough to pick a tool without reading.
 *  2. Link to every landing page, so crawlers reach them and nothing is orphaned.
 *
 * These used to be the other way round, with twenty size shortcuts stacked above
 * the tools. That was solving a problem that mostly does not exist: someone who
 * searches "compress pdf to 200kb" lands on /compress-pdf-to-200kb directly and
 * never sees this page at all. The people who do see it arrived by the front
 * door and want to know what this is — and were instead met with twenty
 * near-identical pills to choose between.
 *
 * So the tool cards come first, and the landing pages sit at the bottom as a
 * plain index. Same links, same crawl paths, none of the noise.
 */

const bySlug = (slugs: string[]) =>
  slugs
    .map((slug) => VARIANTS.find((v) => v.slug === slug))
    .filter((v): v is NonNullable<typeof v> => Boolean(v));

/** Short labels — "200KB" reads faster in a list than "Compress PDF to 200KB". */
const INDEX_GROUPS: { heading: string; links: { slug: string; label: string }[] }[] = [
  {
    heading: 'By file size',
    links: [
      { slug: 'compress-pdf-to-100kb', label: 'PDF to 100KB' },
      { slug: 'compress-pdf-to-200kb', label: 'PDF to 200KB' },
      { slug: 'compress-pdf-to-500kb', label: 'PDF to 500KB' },
      { slug: 'compress-pdf-to-1mb', label: 'PDF to 1MB' },
      { slug: 'compress-image-to-20kb', label: 'Image to 20KB' },
      { slug: 'compress-image-to-50kb', label: 'Image to 50KB' },
      { slug: 'compress-image-to-100kb', label: 'Image to 100KB' },
      { slug: 'signature-resize-to-20kb', label: 'Signature to 20KB' },
    ],
  },
  {
    heading: 'PDF problems',
    links: [
      { slug: 'reduce-pdf-file-size', label: 'Reduce PDF file size' },
      { slug: 'pdf-too-big-to-email', label: 'PDF too big to email' },
      { slug: 'compress-scanned-pdf', label: 'Compress a scanned PDF' },
      {
        slug: 'compress-pdf-without-losing-quality',
        label: 'Compress without losing quality',
      },
    ],
  },
  {
    heading: 'Images & photos',
    links: [
      { slug: 'reduce-image-size-in-kb', label: 'Reduce image size in KB' },
      { slug: 'decrease-image-quality', label: 'Decrease image quality' },
      { slug: 'compress-jpeg', label: 'Compress a JPEG' },
      { slug: 'reduce-photo-size', label: 'Reduce photo size' },
      { slug: 'passport-size-photo-maker', label: 'Passport size photo' },
      {
        slug: 'resize-photo-and-signature-for-online-form',
        label: 'Photo & signature for a form',
      },
    ],
  },
  {
    heading: 'Convert & organise',
    links: [
      { slug: 'jpg-to-pdf', label: 'JPG to PDF' },
      { slug: 'pdf-to-jpg', label: 'PDF to JPG' },
      { slug: 'pdf-to-png', label: 'PDF to PNG' },
      { slug: 'merge-pdf-files', label: 'Merge PDF files' },
      { slug: 'split-pdf', label: 'Split a PDF' },
      { slug: 'delete-pages-from-pdf', label: 'Delete pages from a PDF' },
      { slug: 'rotate-pdf', label: 'Rotate PDF pages' },
    ],
  },
];

/** Drops any link whose page has been removed, so the index cannot go stale. */
const INDEX = INDEX_GROUPS.map((group) => ({
  heading: group.heading,
  links: group.links.filter((l) => bySlug([l.slug]).length === 1),
})).filter((group) => group.links.length > 0);

export default function HomePage() {
  const popular = TOOLS.filter((t) => t.popular);
  const rest = TOOLS.filter((t) => !t.popular);

  return (
    <>
      <section className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          Free tools that hit the exact size your form asks for
        </h1>
        <p className="mt-3 max-w-2xl text-lg text-slate-600">
          Compress a PDF to 200KB. Get a photo under 50KB. Resize a signature to
          140×60. No signup, no watermark, no upload — every tool runs inside your
          browser.
        </p>
      </section>

      <section>
        <h2 className="sr-only">Tools</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {[...popular, ...rest].map((tool) => (
            <Link
              key={tool.slug}
              href={`/tools/${tool.slug}`}
              className="card transition hover:border-brand-500 hover:shadow-md"
            >
              <span className="text-xs font-semibold uppercase tracking-wide text-accent">
                {CATEGORY_LABELS[tool.category]}
              </span>
              <h3 className="mt-1.5 text-lg font-semibold text-slate-900">{tool.title}</h3>
              <p className="mt-1 text-sm text-slate-600">{tool.blurb}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-10 rounded-xl border border-slate-200 bg-surface p-6">
        <h2 className="text-lg font-semibold text-slate-900">
          Why {SITE.name} is different
        </h2>
        <dl className="mt-4 grid gap-5 sm:grid-cols-3">
          <div>
            <dt className="font-medium text-slate-900">Nothing is uploaded</dt>
            <dd className="mt-1 text-sm text-slate-600">
              Files are processed by your own device. There is no queue, no daily
              limit, and no server copy of your documents to worry about.
            </dd>
          </div>
          <div>
            <dt className="font-medium text-slate-900">It lands just under</dt>
            <dd className="mt-1 text-sm text-slate-600">
              Ask for 50KB and you get about 49KB, not 12KB. Staying near the limit
              keeps the most detail — most tools get this backwards.
            </dd>
          </div>
          <div>
            <dt className="font-medium text-slate-900">It tells you when it can&rsquo;t</dt>
            <dd className="mt-1 text-sm text-slate-600">
              If ten pages will not fit in 100KB, you get told that and why, rather
              than an unreadable file that the portal rejects anyway.
            </dd>
          </div>
        </dl>
      </section>

      <section className="mt-12 border-t border-slate-200 pt-8">
        <h2 className="text-lg font-semibold text-slate-900">
          Looking for something specific?
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-slate-600">
          Each of these is its own page, already set to the size or format named.
        </p>

        <div className="mt-6 grid gap-x-8 gap-y-7 sm:grid-cols-2 lg:grid-cols-4">
          {INDEX.map((group) => (
            <div key={group.heading}>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {group.heading}
              </h3>
              <ul className="mt-2.5 space-y-1.5">
                {group.links.map((link) => (
                  <li key={link.slug}>
                    <Link
                      href={`/${link.slug}`}
                      className="text-sm text-slate-600 underline-offset-2 hover:text-brand-700 hover:underline"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
