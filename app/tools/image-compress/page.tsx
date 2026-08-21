import type { Metadata } from 'next';
import ToolShell from '@/components/ToolShell';
import { getTool } from '@/lib/tools';
import { toolMetadata } from '@/lib/seo';
import ImageCompressor from './ImageCompressor';

const tool = getTool('image-compress')!;

export const metadata: Metadata = toolMetadata(tool);

export default function Page() {
  return (
    <ToolShell tool={tool}>
      <ImageCompressor />

      <section className="mt-8 space-y-4 text-sm text-slate-600">
        <h2 className="text-lg font-semibold text-slate-900">
          How to compress a photo to an exact size
        </h2>
        <ol className="list-decimal space-y-1.5 pl-5">
          <li>Choose your image — JPG, PNG, WebP or HEIC-converted files all work.</li>
          <li>
            Pick the size the form asks for. 20KB and 50KB are the most common
            limits on Indian exam and government portals.
          </li>
          <li>
            Download the result. The tool aims to land just under your limit, not
            far below it, so the photo stays as sharp as the limit allows.
          </li>
        </ol>

        <h3 className="pt-2 font-semibold text-slate-900">
          Why does my photo lose sharpness?
        </h3>
        <p>
          A file size limit is a hard ceiling on information. If a 4MB photo has to
          fit in 50KB, roughly 98% of that information has to go. This tool reduces
          JPEG quality first and only shrinks the dimensions when quality alone
          cannot get there — that ordering keeps the most detail.
        </p>

        <h3 className="pt-2 font-semibold text-slate-900">
          Are my photos uploaded anywhere?
        </h3>
        <p>
          No. The compression runs in your browser using the canvas API. Your image
          never travels over the network, which is worth caring about when the photo
          is attached to an identity document.
        </p>
      </section>
    </ToolShell>
  );
}
