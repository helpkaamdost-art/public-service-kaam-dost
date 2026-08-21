/**
 * Build a PDF from a mixed, ordered list of images and existing PDFs.
 *
 * Everything happens client-side. Two constraints shape the code:
 *
 *   1. pdf-lib can only embed JPEG and PNG. Anything else (WebP, AVIF, BMP)
 *      goes through a canvas re-encode first.
 *   2. Merging is a page copy, not a file concat — `copyPages` rebuilds the
 *      object graph so cross-references stay valid.
 *
 * pdf-lib itself is loaded on demand; see lib/pdflib.ts for why.
 */

import type { PDFImage, PDFPage } from 'pdf-lib';
import { loadPdfLib } from './pdflib';

export type PageSize = 'fit' | 'a4-portrait' | 'a4-landscape';

/** A4 in PDF points (1pt = 1/72 inch). */
const A4 = { width: 595.28, height: 841.89 };

export interface PdfItem {
  id: string;
  file: File;
  kind: 'image' | 'pdf';
  /** Clockwise rotation applied to image items only. */
  rotation?: 0 | 90 | 180 | 270;
}

export interface BuildOptions {
  pageSize: PageSize;
  /** Margin in points, applied to A4 pages only. */
  margin?: number;
  onProgress?: (done: number, total: number) => void;
}

export function classify(file: File): 'image' | 'pdf' | null {
  if (file.type === 'application/pdf') return 'pdf';
  if (file.type.startsWith('image/')) return 'image';
  return null;
}

/** Re-encodes anything pdf-lib cannot embed natively into a PNG. */
async function toEmbeddable(
  file: File,
): Promise<{ bytes: ArrayBuffer; type: 'jpg' | 'png' }> {
  if (file.type === 'image/jpeg') {
    return { bytes: await file.arrayBuffer(), type: 'jpg' };
  }
  if (file.type === 'image/png') {
    return { bytes: await file.arrayBuffer(), type: 'png' };
  }

  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D is unavailable in this browser');
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();

  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Image conversion failed'))),
      'image/png',
    ),
  );
  return { bytes: await blob.arrayBuffer(), type: 'png' };
}

export async function buildPdf(
  items: PdfItem[],
  options: BuildOptions,
): Promise<Blob> {
  const { pageSize, margin = 24, onProgress } = options;
  if (items.length === 0) throw new Error('Add at least one file');

  const { PDFDocument, degrees } = await loadPdfLib();

  const out = await PDFDocument.create();
  out.setProducer('KaamDost');
  out.setCreationDate(new Date());

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    onProgress?.(i, items.length);

    if (item.kind === 'pdf') {
      const src = await PDFDocument.load(await item.file.arrayBuffer(), {
        ignoreEncryption: true,
      });
      const copied = await out.copyPages(src, src.getPageIndices());
      copied.forEach((p) => out.addPage(p));
      continue;
    }

    const { bytes, type } = await toEmbeddable(item.file);
    const image = type === 'jpg' ? await out.embedJpg(bytes) : await out.embedPng(bytes);

    const rotation = item.rotation ?? 0;
    const swapped = rotation === 90 || rotation === 270;
    const imgW = swapped ? image.height : image.width;
    const imgH = swapped ? image.width : image.height;

    if (pageSize === 'fit') {
      // Page takes the image's own dimensions — no letterboxing, no cropping.
      const page = out.addPage([imgW, imgH]);
      drawCentred(page, image, rotation, degrees, 0, 0, imgW, imgH);
    } else {
      const [pw, ph] =
        pageSize === 'a4-portrait' ? [A4.width, A4.height] : [A4.height, A4.width];
      const page = out.addPage([pw, ph]);

      const availW = pw - margin * 2;
      const availH = ph - margin * 2;
      const scale = Math.min(availW / imgW, availH / imgH);
      const drawW = imgW * scale;
      const drawH = imgH * scale;

      drawCentred(
        page, image, rotation, degrees,
        (pw - drawW) / 2, (ph - drawH) / 2, drawW, drawH,
      );
    }
  }

  onProgress?.(items.length, items.length);
  const saved = await out.save();
  return new Blob([new Uint8Array(saved)], { type: 'application/pdf' });
}

/**
 * pdf-lib rotates around the bottom-left corner, so a rotated image needs its
 * origin shifted to stay inside the intended box.
 *
 * <p>`degrees` is passed in rather than imported, because pdf-lib is only
 * available after the dynamic import completes.
 */
function drawCentred(
  page: PDFPage,
  image: PDFImage,
  rotation: number,
  degrees: (angle: number) => ReturnType<typeof import('pdf-lib').degrees>,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  switch (rotation) {
    case 90:
      page.drawImage(image, { x: x + w, y, width: h, height: w, rotate: degrees(90) });
      break;
    case 180:
      page.drawImage(image, { x: x + w, y: y + h, width: w, height: h, rotate: degrees(180) });
      break;
    case 270:
      page.drawImage(image, { x, y: y + h, width: h, height: w, rotate: degrees(270) });
      break;
    default:
      page.drawImage(image, { x, y, width: w, height: h });
  }
}
