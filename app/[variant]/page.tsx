import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Converter from '@/components/tools/Converter';
import ImageCompressor from '@/components/tools/ImageCompressor';
import PdfCompressor from '@/components/tools/PdfCompressor';
import PdfPages from '@/components/tools/PdfPages';
import PhotoSignature from '@/components/tools/PhotoSignature';
import { breadcrumbJsonLd, faqJsonLd, variantJsonLd, variantMetadata } from '@/lib/seo';
import { SITE } from '@/lib/tools';
import { getVariant, relatedVariants, VARIANTS, type ToolVariant } from '@/lib/variants';

/**
 * One page per exact search query.
 *
 * <p>Lives at the root — {@code /compress-pdf-to-500kb} rather than
 * {@code /tools/pdf-compress/500kb}. Shorter URLs read better in results and
 * match the query more closely. Next resolves static segments before dynamic
 * ones, so {@code /tools/...}, {@code /sitemap.xml} and {@code /robots.txt}
 * still win over this catch-all.
 *
 * <p>Every variant is prerendered at build time, so a crawler gets complete
 * HTML with no JavaScript execution required.
 */

export function generateStaticParams() {
  return VARIANTS.map((variant) => ({ variant: variant.slug }));
}

/** Anything not in the registry 404s rather than rendering an empty shell. */
export const dynamicParams = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ variant: string }>;
}): Promise<Metadata> {
  const { variant: slug } = await params;
  const variant = getVariant(slug);
  return variant ? variantMetadata(variant) : {};
}

function renderTool(variant: ToolVariant) {
  const { preset } = variant;

  switch (variant.tool) {
    case 'pdf-compress':
      return <PdfCompressor defaultTargetKb={preset.targetKb ?? 200} />;

    case 'image-compress':
      return <ImageCompressor defaultTargetKb={preset.targetKb ?? 50} />;

    case 'photo-signature':
      return (
        <PhotoSignature
          defaultMode={preset.mode === 'signature' ? 'signature' : 'photo'}
          defaultTargetKb={preset.targetKb}
          defaultWidthPx={preset.widthPx}
          defaultHeightPx={preset.heightPx}
        />
      );

    case 'pdf-pages':
      return <PdfPages action={preset.pdfAction ?? 'delete'} />;

    case 'convert':
      return (
        <Converter
          defaultDirection={preset.direction ?? 'to-pdf'}
          defaultFormat={preset.imageFormat ?? 'image/jpeg'}
        />
      );

    default:
      return null;
  }
}

export default async function VariantPage({
  params,
}: {
  params: Promise<{ variant: string }>;
}) {
  const { variant: slug } = await params;
  const variant = getVariant(slug);

  if (!variant) notFound();

  const related = relatedVariants(variant);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(variantJsonLd(variant)) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd(variant.faq)) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            breadcrumbJsonLd([
              { name: 'Tools', url: SITE.url },
              { name: variant.h1, url: `${SITE.url}/${variant.slug}` },
            ]),
          ),
        }}
      />

      <nav className="mb-4 text-sm text-slate-500">
        <Link href="/" className="hover:text-accent">
          Tools
        </Link>
        <span className="mx-2 text-slate-300">/</span>
        <span className="text-slate-700">{variant.h1}</span>
      </nav>

      <header className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          {variant.h1}
        </h1>
        <p className="mt-3 max-w-2xl leading-relaxed text-slate-600">{variant.intro}</p>
      </header>

      {renderTool(variant)}

      <section className="mt-10">
        <h2 className="text-lg font-semibold text-slate-900">Questions people ask</h2>
        <dl className="mt-4 space-y-5">
          {variant.faq.map((item) => (
            <div key={item.q}>
              <dt className="font-medium text-slate-900">{item.q}</dt>
              <dd className="mt-1 text-sm leading-relaxed text-slate-600">{item.a}</dd>
            </div>
          ))}
        </dl>
      </section>

      {related.length > 0 && (
        <section className="mt-10 border-t border-slate-200 pt-6">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            {variant.preset.targetKb ? 'Other sizes' : 'Related pages'}
          </h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {related.map((other) => (
              <li key={other.slug}>
                <Link
                  href={`/${other.slug}`}
                  className="chip border-slate-300 bg-surface text-slate-700 hover:border-brand-500 hover:text-brand-700"
                >
                  {other.h1}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="mt-8 rounded-lg bg-slate-100 p-4 text-sm text-slate-600">
        <strong className="text-slate-800">Your file stays on your device.</strong>{' '}
        Everything here runs inside your browser — there is no upload, no queue and
        no server copy to worry about. It also means the tool keeps working if your
        connection drops mid-task.
      </p>
    </>
  );
}
