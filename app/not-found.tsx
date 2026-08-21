import Link from 'next/link';
import { CATEGORY_LABELS, TOOLS } from '@/lib/tools';

/**
 * Custom 404.
 *
 * <p>Worth having because {@code dynamicParams = false} on the variant route
 * means any near-miss URL lands here — someone typing
 * {@code /compress-pdf-200kb} instead of {@code /compress-pdf-to-200kb}, or
 * following a stale link. Next's default page is a bare "404" with no way
 * onward, which sends a visitor who was one character from what they wanted
 * back to the search results.
 *
 * <p>Listing the tools costs nothing and recovers most of them.
 */
export default function NotFound() {
  return (
    <div className="max-w-2xl">
      <p className="text-sm font-semibold uppercase tracking-wide text-accent">
        404
      </p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
        That page does not exist
      </h1>
      <p className="mt-3 leading-relaxed text-slate-600">
        The address may have a typo, or the page may have been renamed. Every
        tool is listed below, and all of them are free with nothing uploaded.
      </p>

      <ul className="mt-8 grid gap-3 sm:grid-cols-2">
        {TOOLS.map((tool) => (
          <li key={tool.slug}>
            <Link
              href={`/tools/${tool.slug}`}
              className="card block transition hover:border-brand-500 hover:shadow-md"
            >
              <span className="text-xs font-semibold uppercase tracking-wide text-accent">
                {CATEGORY_LABELS[tool.category]}
              </span>
              <span className="mt-1 block font-semibold text-slate-900">
                {tool.title}
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <p className="mt-8 text-sm text-slate-500">
        Looking for a specific file size?{' '}
        <Link href="/" className="font-medium text-accent hover:underline">
          The home page lists every size and format
        </Link>{' '}
        we have a page for.
      </p>
    </div>
  );
}
