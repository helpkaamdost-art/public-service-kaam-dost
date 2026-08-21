/**
 * Lazy loader for pdf-lib.
 *
 * pdf-lib is roughly 400KB of JavaScript. Importing it at module scope pulls
 * that into the initial bundle of every page that so much as mentions a PDF —
 * which measured at just over 1MB of first-load JS on the compress page before
 * this existed. Someone arriving mid-form on a phone connection does not wait
 * for that.
 *
 * Loading it on first use costs a few hundred milliseconds at the moment the
 * user actually picks a file, which is time they are spending anyway.
 */

type PdfLibModule = typeof import('pdf-lib');

let cached: Promise<PdfLibModule> | null = null;

export function loadPdfLib(): Promise<PdfLibModule> {
  if (!cached) cached = import('pdf-lib');
  return cached;
}
