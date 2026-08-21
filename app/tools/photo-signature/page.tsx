import type { Metadata } from 'next';
import Link from 'next/link';
import ToolShell from '@/components/ToolShell';
import PhotoSignature from '@/components/tools/PhotoSignature';
import { getTool } from '@/lib/tools';
import { toolMetadata } from '@/lib/seo';
import { VARIANTS } from '@/lib/variants';

const tool = getTool('photo-signature')!;

export const metadata: Metadata = toolMetadata(tool);

const relatedPages = VARIANTS.filter((v) => v.tool === 'photo-signature');

export default function Page() {
  return (
    <ToolShell tool={tool}>
      <PhotoSignature />

      <section className="mt-8">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Common requirements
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
          Why dimensions and file size have to be done together
        </h2>
        <p>
          Most forms specify both — 200×230 pixels <em>and</em> under 50KB. Doing
          them in two separate tools fails either way round: resize after
          compressing and the re-encode blows the size budget; compress before
          resizing and you spend the budget on pixels that get thrown away. The
          order that works is crop, then resize, then search for the quality that
          fits. That is what happens here in one pass.
        </p>

        <h3 className="pt-2 font-semibold text-slate-900">
          Photo and signature are cropped differently
        </h3>
        <p>
          A photo is scaled to <strong>fill</strong> the frame and the overflow is
          cropped, so a face has no white bars beside it. A signature is fitted
          <strong> whole</strong> with white padding, because cropping the tail off a
          descender ruins it. Switching the type changes this behaviour.
        </p>

        <h3 className="pt-2 font-semibold text-slate-900">
          Capturing a signature that survives compression
        </h3>
        <p>
          Sign in black or dark blue ink on plain unlined white paper, then
          photograph it straight on in even daylight. Avoid ruled paper — the lines
          survive compression and end up looking like part of the signature. The
          whitespace trim then crops to the ink, which is usually where most of the
          file size saving comes from.
        </p>

        <h3 className="pt-2 font-semibold text-slate-900">
          About the presets
        </h3>
        <p>
          The sizes offered are ones many Indian exam and banking portals ask for,
          but every one of them varies between forms and between years. Treat them
          as a convenient starting point and always check the requirement printed on
          your own form — the fields stay editable for exactly that reason.
        </p>
      </section>
    </ToolShell>
  );
}
