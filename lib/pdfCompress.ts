/**
 * Compress a PDF to a target file size, in the browser.
 *
 * ## Why this rasterises
 *
 * A PDF has no quality dial. Real size reduction means re-encoding the images
 * inside it, and there is no way to reach into an arbitrary PDF's object graph
 * from the browser and re-encode only its image XObjects — pdf-lib can copy and
 * arrange pages, not rewrite their contents.
 *
 * So each page is rendered to a canvas and re-encoded as a JPEG, then a new PDF
 * is assembled from those images. This is what every browser-based "compress
 * PDF" tool does, whether or not it admits it. The honest trade-off, stated in
 * the UI rather than buried:
 *
 *   - It reliably hits any target size.
 *   - Text stops being selectable or searchable.
 *
 * For a document a human will read or print, that is a fair trade. For one that
 * gets parsed by software, it is not — hence {@link estimateLosslessSize},
 * which reports what a metadata-only pass would achieve so the user can decide.
 *
 * ## The search
 *
 * Same two-level structure as the image compressor, for the same reason — you
 * control quality and resolution, not bytes:
 *
 *   1. Render every page at a scale, then binary-search JPEG quality across the
 *      whole document for the highest value that fits.
 *   2. If even minimum quality overshoots, the pages carry more pixels than the
 *      budget allows. Drop the render scale and repeat.
 *
 * Rendering is by far the expensive step, so pages are rendered once per scale
 * and only re-encoded between quality iterations.
 */

import { loadPdfLib } from './pdflib';
import { openPdf } from './pdfjs';

/** Render scales, descending. 1.0 ≈ 72 DPI, 2.0 ≈ 144 DPI. */
const SCALE_STEPS = [2.0, 1.6, 1.3, 1.0, 0.85, 0.7, 0.55, 0.45, 0.35, 0.25];

const MIN_QUALITY = 0.25;
const MAX_QUALITY = 0.92;
const QUALITY_ITERATIONS = 6;

export interface PdfCompressOptions {
  targetBytes: number;
  /** Greyscale drops colour information — a large saving on text documents. */
  greyscale?: boolean;
  onProgress?: (progress: PdfCompressProgress) => void;
}

export interface PdfCompressProgress {
  phase: 'reading' | 'rendering' | 'searching' | 'assembling';
  /** 0–1, approximate. Used to drive the progress bar. */
  ratio: number;
  detail: string;
}

export interface PdfCompressResult {
  blob: Blob;
  bytes: number;
  originalBytes: number;
  pageCount: number;
  scale: number;
  quality: number;
  hitTarget: boolean;
  /** True when text was rasterised, which is currently always. */
  textFlattened: boolean;
}

function canvasToBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Page encoding failed'))),
      'image/jpeg',
      quality,
    );
  });
}

/** In-place desaturation using the standard luma weights. */
function toGreyscale(canvas: HTMLCanvasElement): void {
  const context = canvas.getContext('2d');
  if (!context) return;

  const image = context.getImageData(0, 0, canvas.width, canvas.height);
  const pixels = image.data;

  for (let i = 0; i < pixels.length; i += 4) {
    const luma = 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2];
    pixels[i] = luma;
    pixels[i + 1] = luma;
    pixels[i + 2] = luma;
  }

  context.putImageData(image, 0, 0);
}

/**
 * Picks a starting render scale from the per-page budget.
 *
 * Starting at the top of the ladder every time means a 20-page document
 * targeting 200KB renders at 144 DPI first — slow, and guaranteed to fail. This
 * skips the passes that cannot possibly succeed.
 */
function initialScaleIndex(targetBytes: number, pageCount: number): number {
  const perPage = targetBytes / Math.max(1, pageCount);

  if (perPage > 150_000) return 0;
  if (perPage > 70_000) return 1;
  if (perPage > 35_000) return 2;
  if (perPage > 18_000) return 3;
  if (perPage > 9_000) return 4;
  return 5;
}

async function assemble(pages: Blob[]): Promise<Blob> {
  const { PDFDocument } = await loadPdfLib();
  const out = await PDFDocument.create();
  out.setProducer('KaamDost');

  for (const pageBlob of pages) {
    const bytes = await pageBlob.arrayBuffer();
    const image = await out.embedJpg(bytes);
    const page = out.addPage([image.width, image.height]);
    page.drawImage(image, { x: 0, y: 0, width: image.width, height: image.height });
  }

  const saved = await out.save();
  return new Blob([new Uint8Array(saved)], { type: 'application/pdf' });
}

export async function compressPdfToTarget(
  file: File,
  options: PdfCompressOptions,
): Promise<PdfCompressResult> {
  const { targetBytes, greyscale = false, onProgress } = options;
  if (targetBytes <= 0) throw new Error('Target size must be greater than zero');

  onProgress?.({ phase: 'reading', ratio: 0, detail: 'Opening document' });

  const source = await file.arrayBuffer();
  const pdf = await openPdf(source);
  const pageCount = pdf.pageCount;

  try {
    let best: { pages: Blob[]; total: number; scale: number; quality: number } | null = null;
    let smallestSeen: { pages: Blob[]; total: number; scale: number; quality: number } | null = null;

    const startIndex = initialScaleIndex(targetBytes, pageCount);

    for (let step = startIndex; step < SCALE_STEPS.length; step++) {
      const scale = SCALE_STEPS[step];

      // --- render every page once at this scale ---
      const canvases: HTMLCanvasElement[] = [];
      for (let pageNumber = 1; pageNumber <= pageCount; pageNumber++) {
        onProgress?.({
          phase: 'rendering',
          ratio: (pageNumber - 1) / pageCount,
          detail: `Rendering page ${pageNumber} of ${pageCount}`,
        });

        const canvas = await pdf.renderPage(pageNumber, scale);
        if (greyscale) toGreyscale(canvas);
        canvases.push(canvas);
      }

      const encodeAll = async (quality: number) => {
        const blobs: Blob[] = [];
        let total = 0;
        for (const canvas of canvases) {
          const blob = await canvasToBlob(canvas, quality);
          blobs.push(blob);
          total += blob.size;
        }
        return { blobs, total };
      };

      // --- probe the floor before searching ---
      onProgress?.({ phase: 'searching', ratio: 0.1, detail: 'Checking smallest possible size' });
      const floor = await encodeAll(MIN_QUALITY);

      // The assembled PDF carries a little structural overhead on top of the
      // page images. Budget for it so a file that measures 199KB of JPEG does
      // not save as 205KB and fail the limit it was built for.
      const overhead = 1_000 + pageCount * 400;

      if (floor.total + overhead > targetBytes) {
        if (!smallestSeen || floor.total < smallestSeen.total) {
          smallestSeen = {
            pages: floor.blobs, total: floor.total, scale, quality: MIN_QUALITY,
          };
        }
        // Too many pixels at this scale — go smaller.
        canvases.forEach((c) => {
          c.width = 0;
          c.height = 0;
        });
        continue;
      }

      // --- binary search quality ---
      let lo = MIN_QUALITY;
      let hi = MAX_QUALITY;
      best = { pages: floor.blobs, total: floor.total, scale, quality: MIN_QUALITY };

      for (let i = 0; i < QUALITY_ITERATIONS; i++) {
        const mid = (lo + hi) / 2;
        onProgress?.({
          phase: 'searching',
          ratio: 0.2 + (0.7 * (i + 1)) / QUALITY_ITERATIONS,
          detail: `Tuning quality (pass ${i + 1} of ${QUALITY_ITERATIONS})`,
        });

        const attempt = await encodeAll(mid);

        if (attempt.total + overhead <= targetBytes) {
          best = { pages: attempt.blobs, total: attempt.total, scale, quality: mid };
          lo = mid; // fits — try for better quality
        } else {
          hi = mid;
        }
      }

      canvases.forEach((c) => {
        c.width = 0;
        c.height = 0;
      });
      break;
    }

    const chosen = best ?? smallestSeen;
    if (!chosen) throw new Error('Could not compress this PDF');

    onProgress?.({ phase: 'assembling', ratio: 0.95, detail: 'Building the PDF' });
    const blob = await assemble(chosen.pages);

    return {
      blob,
      bytes: blob.size,
      originalBytes: file.size,
      pageCount,
      scale: chosen.scale,
      quality: chosen.quality,
      hitTarget: blob.size <= targetBytes,
      textFlattened: true,
    };
  } finally {
    await pdf.destroy();
  }
}

/**
 * What a lossless pass would achieve: strip metadata, drop unreferenced
 * objects, and let pdf-lib re-serialise with object streams.
 *
 * <p>Usually a few percent, occasionally much more on files exported by badly
 * behaved software. Offered so the user can try the non-destructive option
 * before accepting flattened text — a genuinely already-optimal file should be
 * left alone, not rasterised for a 2% gain.
 */
export async function compressLossless(file: File): Promise<PdfCompressResult> {
  const { PDFDocument } = await loadPdfLib();
  const source = await file.arrayBuffer();
  const doc = await PDFDocument.load(source, { ignoreEncryption: true, updateMetadata: false });

  doc.setTitle('');
  doc.setAuthor('');
  doc.setSubject('');
  doc.setKeywords([]);
  doc.setProducer('KaamDost');
  doc.setCreator('KaamDost');

  const saved = await doc.save({ useObjectStreams: true });
  const blob = new Blob([new Uint8Array(saved)], { type: 'application/pdf' });

  return {
    blob,
    bytes: blob.size,
    originalBytes: file.size,
    pageCount: doc.getPageCount(),
    scale: 1,
    quality: 1,
    hitTarget: blob.size < file.size,
    textFlattened: false,
  };
}
