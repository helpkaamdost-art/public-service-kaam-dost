import type { Metadata } from 'next';
import Link from 'next/link';
import ToolShell from '@/components/ToolShell';
import PdfPages from '@/components/tools/PdfPages';
import { getTool } from '@/lib/tools';
import { toolMetadata } from '@/lib/seo';
import { VARIANTS } from '@/lib/variants';

const tool = getTool('pdf-pages')!;

export const metadata: Metadata = toolMetadata(tool);

const relatedPages = VARIANTS.filter((v) => v.tool === 'pdf-pages');

export default function Page() {
  return (
    <ToolShell tool={tool}>
      <PdfPages />

      <section className="mt-8">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Related
        </h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {relatedPages.map((variant) => (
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
          Removing pages beats compressing them
        </h2>
        <p>
          Before reaching for a compressor, look at what the document actually
          contains. A blank scanner page, a duplicate, an instruction sheet nobody
          needs — each one costs real file size, and deleting it costs nothing in
          quality. Getting under a limit by dropping three blank pages is always
          better than getting there by blurring twelve good ones.
        </p>

        <h3 className="pt-2 font-semibold text-slate-900">
          Nothing here is re-compressed
        </h3>
        <p>
          Pages are copied at the object level rather than re-rendered, so every page
          you keep is byte-for-byte the content of the original. The only change
          written into the file is the rotation you set.
        </p>

        <h3 className="pt-2 font-semibold text-slate-900">
          Why rotating in a PDF reader does not stick
        </h3>
        <p>
          Most readers rotate the view without altering the file, so the next person
          to open it sees the page sideways again. The rotation has to be written
          into the page object itself to persist — which is what happens when you
          download from here.
        </p>

        <h3 className="pt-2 font-semibold text-slate-900">
          Splitting for upload limits
        </h3>
        <p>
          When a portal caps size per file but allows several attachments, splitting
          beats compressing. Three clean five-page files will always be more readable
          than one fifteen-page file crushed into the same total budget.
        </p>
      </section>
    </ToolShell>
  );
}
