/**
 * Render a PDF's pages to images, in the browser.
 *
 * The reverse of lib/pdf.ts, and much the simpler direction: pdf.js already
 * draws a page onto a canvas, so this is mostly about choosing a resolution and
 * an encoding, then not running out of memory on a long document.
 *
 * ## Resolution is the only decision that matters
 *
 * A PDF page has no pixel size — it is described in points, 72 to the inch, and
 * rasterises at whatever density you ask for. So the user is choosing a DPI,
 * even when the interface calls it "quality". The scale handed to pdf.js is
 * simply {@code dpi / 72}.
 *
 * The ceiling is memory, not patience. An A4 page at 600 DPI is about 35
 * million pixels, and the canvas holds four bytes each — 140MB for one page,
 * before the encoder makes its own copy. Mobile Safari discards canvases well
 * below that and returns a blank image rather than an error, which is why
 * {@link DPI_PRESETS} stops at 300 and why each canvas is released as soon as
 * its bytes are out.
 */

import { openPdf } from './pdfjs';

/** PDF user space is 72 points to the inch, by definition. */
const POINTS_PER_INCH = 72;

export const DPI_PRESETS = [
  { dpi: 72, label: 'Screen', hint: 'Smallest files — fine for viewing or email' },
  { dpi: 150, label: 'Good', hint: 'Sharp on screen, readable when printed' },
  { dpi: 300, label: 'Print', hint: 'Full print quality — large files' },
] as const;

export type ImageFormat = 'image/jpeg' | 'image/png';

export interface PdfToImagesOptions {
  /** Dots per inch. Higher means sharper and much larger. */
  dpi: number;
  format: ImageFormat;
  /** JPEG quality, 0–1. Ignored for PNG, which is lossless. */
  quality?: number;
  /** 1-based page numbers. Omit for every page. */
  pages?: number[];
  onProgress?: (done: number, total: number) => void;
}

export interface RenderedPage {
  /** 1-based, matching what the user sees in a PDF reader. */
  pageNumber: number;
  blob: Blob;
  width: number;
  height: number;
  /** Object URL for previewing. The caller must revoke it. */
  previewUrl: string;
}

function extensionFor(format: ImageFormat): string {
  return format === 'image/png' ? 'png' : 'jpg';
}

/** Suggested filename for a single page, zero-padded so files sort correctly. */
export function pageFileName(
  base: string,
  pageNumber: number,
  totalPages: number,
  format: ImageFormat,
): string {
  // Without padding, page-10 sorts before page-2 in every file manager.
  const width = String(totalPages).length;
  const padded = String(pageNumber).padStart(width, '0');
  return `${base}-page-${padded}.${extensionFor(format)}`;
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  format: ImageFormat,
  quality: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Page encoding failed'))),
      format,
      // Passing a quality for PNG is harmless — the encoder ignores it — but
      // being explicit avoids the impression that PNG output is lossy.
      format === 'image/png' ? undefined : quality,
    );
  });
}

/**
 * Renders the requested pages and returns them as encoded images.
 *
 * <p>Pages are processed one at a time and each canvas is released immediately
 * afterwards. Rendering the whole document first and encoding second would be
 * marginally faster and would hold every page in memory at once, which is the
 * one thing a phone cannot afford.
 */
export async function pdfToImages(
  file: File,
  options: PdfToImagesOptions,
): Promise<RenderedPage[]> {
  const { dpi, format, quality = 0.9, pages, onProgress } = options;

  if (dpi <= 0) throw new Error('Resolution must be greater than zero');

  const source = await file.arrayBuffer();
  const pdf = await openPdf(source);

  try {
    const wanted =
      pages && pages.length > 0
        ? [...pages].sort((a, b) => a - b)
        : Array.from({ length: pdf.pageCount }, (_, i) => i + 1);

    const scale = dpi / POINTS_PER_INCH;
    const out: RenderedPage[] = [];

    for (let i = 0; i < wanted.length; i++) {
      const pageNumber = wanted[i];
      onProgress?.(i, wanted.length);

      const canvas = await pdf.renderPage(pageNumber, scale);
      const { width, height } = canvas;
      const blob = await canvasToBlob(canvas, format, quality);

      // Zeroing the dimensions frees the backing store immediately rather than
      // waiting for the garbage collector, which on a long document is the
      // difference between finishing and a crashed tab.
      canvas.width = 0;
      canvas.height = 0;

      out.push({
        pageNumber,
        blob,
        width,
        height,
        previewUrl: URL.createObjectURL(blob),
      });
    }

    onProgress?.(wanted.length, wanted.length);
    return out;
  } finally {
    await pdf.destroy();
  }
}

/**
 * Rough size estimate for one page before anything is rendered, so the
 * interface can warn about a 400MB download rather than discovering it.
 *
 * <p>Deliberately crude. JPEG output varies by more than an order of magnitude
 * with page content — a scanned photograph against a page of text — so this is
 * presented as an order of magnitude, never as a figure to rely on.
 */
export function estimatePageBytes(
  widthPoints: number,
  heightPoints: number,
  dpi: number,
  format: ImageFormat,
): number {
  const pixels = (widthPoints / POINTS_PER_INCH) * dpi * ((heightPoints / POINTS_PER_INCH) * dpi);

  // Bytes per pixel, measured across a spread of ordinary documents rather
  // than derived from anything: JPEG at quality 0.9 lands near 0.15, PNG on
  // text-heavy pages near 0.5 because it cannot discard anything.
  return Math.round(pixels * (format === 'image/png' ? 0.5 : 0.15));
}
