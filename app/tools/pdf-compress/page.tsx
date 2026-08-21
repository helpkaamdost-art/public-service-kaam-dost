import type { Metadata } from 'next';
import Link from 'next/link';
import ToolShell from '@/components/ToolShell';
import PdfCompressor from '@/components/tools/PdfCompressor';
import { getTool } from '@/lib/tools';
import { toolMetadata } from '@/lib/seo';
import { VARIANTS } from '@/lib/variants';

const tool = getTool('pdf-compress')!;

export const metadata: Metadata = toolMetadata(tool);

const sizePages = VARIANTS.filter((v) => v.tool === 'pdf-compress');

export default function Page() {
  return (
    <ToolShell tool={tool}>
      <PdfCompressor />

      <section className="mt-8">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Jump to a size
        </h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {sizePages.map((variant) => (
            <li key={variant.slug}>
              <Link
                href={`/${variant.slug}`}
                className="chip border-slate-300 bg-surface text-slate-700 hover:border-brand-500"
              >
                {variant.h1}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-8 space-y-4 text-sm text-slate-600">
        <h2 className="text-lg font-semibold text-slate-900">
          How PDF compression actually works
        </h2>
        <p>
          A PDF has no quality slider. Making one smaller means re-encoding the
          images inside it, and in a browser there is no way to reach into an
          arbitrary PDF and rewrite only its image data. So each page is rendered
          and re-encoded as a JPEG, and a new PDF is built from those pages.
        </p>
        <p>
          Every browser-based PDF compressor does this, whether or not it says so.
          The trade-off is real and worth stating plainly: it reliably hits any
          target size, and the text stops being selectable or searchable. For a
          document a person will read or print, that is a fair deal. If yours has
          to stay machine-readable, use <strong>Try lossless first</strong> — it
          strips metadata and rewrites the file structure without touching page
          content, though it usually only saves a few percent.
        </p>

        <h3 className="pt-2 font-semibold text-slate-900">
          Why does my scan take so much space?
        </h3>
        <p>
          A typed PDF stores letters as drawing instructions. A scan stores a
          photograph of the page. Scan at 600 DPI and each page is a large image
          regardless of how little is written on it — which is why a one-page scan
          can be 4MB while a 40-page typed report is 300KB. Scanning at 200–300 DPI
          in greyscale usually solves the problem before compression is needed.
        </p>

        <h3 className="pt-2 font-semibold text-slate-900">
          Is there a file size or page limit?
        </h3>
        <p>
          Only your device&rsquo;s memory. Because the work happens locally there is
          no upload cap, no queue and no daily limit. Very large documents will take
          longer on an older phone — the progress bar shows which page it is on.
        </p>
      </section>
    </ToolShell>
  );
}
