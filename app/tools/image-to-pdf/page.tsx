import type { Metadata } from 'next';
import ToolShell from '@/components/ToolShell';
import Converter from '@/components/tools/Converter';
import { getTool } from '@/lib/tools';
import { toolMetadata } from '@/lib/seo';

const tool = getTool('image-to-pdf')!;

export const metadata: Metadata = toolMetadata(tool);

export default function Page() {
  return (
    <ToolShell tool={tool}>
      <Converter />

      <section className="mt-8 space-y-4 text-sm text-slate-600">
        <h2 className="text-lg font-semibold text-slate-900">
          Convert either way
        </h2>
        <p>
          The dropdown switches direction. <strong>Images to PDF</strong> takes any
          mix of photos and existing PDF files and combines them top to bottom in
          the order shown, so reorder with the arrows before exporting. Photos can
          be rotated in 90° steps if your phone saved them sideways.{' '}
          <strong>PDF to images</strong> goes the other way, rendering every page
          as a separate JPG or PNG at a resolution you choose.
        </p>

        <h3 className="pt-2 font-semibold text-slate-900">
          Does this reduce quality?
        </h3>
        <p>
          Building a PDF does not. JPEG and PNG images are embedded byte-for-byte
          with no re-encoding, and pages copied from existing PDFs keep their
          original content and resolution.
        </p>
        <p>
          Going the other way necessarily does, because a PDF page has no pixel
          size until you pick one. Choosing a higher resolution captures more
          detail at the cost of a much larger file, and the text stops being
          selectable either way — an image of a word is not the word.
        </p>

        <h3 className="pt-2 font-semibold text-slate-900">
          Is there a file size or page limit?
        </h3>
        <p>
          Only your device&rsquo;s memory. Since the work happens locally rather
          than on a server, there is no upload cap and no queue — but a few hundred
          large photos at once will make an older phone struggle.
        </p>

        <h3 className="pt-2 font-semibold text-slate-900">
          Can it open password-protected PDFs?
        </h3>
        <p>
          Only PDFs with owner restrictions but no open password. A PDF that asks
          for a password before it will display cannot be merged here.
        </p>
      </section>
    </ToolShell>
  );
}
