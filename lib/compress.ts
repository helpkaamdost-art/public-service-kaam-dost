/**
 * Compress an image to a target file size, in the browser.
 *
 * The problem: canvas gives you a quality knob (0–1), not a size knob, and the
 * quality→bytes curve is non-linear and different for every image. So we search.
 *
 * Strategy — two nested loops, cheapest first:
 *
 *   1. At full resolution, binary-search JPEG quality for the HIGHEST quality
 *      that still lands under the target. Typically 7 encodes.
 *   2. If even minimum quality overshoots, the image has too many pixels to
 *      carry the detail. Downscale dimensions a step and repeat.
 *
 * We deliberately return the largest result under the target rather than the
 * smallest possible one — a 49KB file for a 50KB limit looks better than 12KB.
 */

export const SIZE_PRESETS = [20, 50, 100, 200, 500] as const;

/** Progressive downscale steps. Each retry drops linear dimensions further. */
const SCALE_STEPS = [1, 0.85, 0.7, 0.6, 0.5, 0.4, 0.32, 0.25, 0.18, 0.12];

const MIN_QUALITY = 0.05;
const MAX_QUALITY = 0.95;
const QUALITY_ITERATIONS = 7; // 0.9 range / 2^7 ≈ 0.007 precision

export interface CompressOptions {
  targetBytes: number;
  /** JPEG is the safe default; WebP is ~25% smaller but not accepted by all portals. */
  mimeType?: 'image/jpeg' | 'image/webp';
  /** Cap on output dimensions before compression starts. */
  maxDimension?: number;
  onProgress?: (attempt: number) => void;
}

export interface CompressResult {
  blob: Blob;
  bytes: number;
  width: number;
  height: number;
  quality: number;
  /** Linear scale applied to the original dimensions. 1 = untouched. */
  scale: number;
  attempts: number;
  /** False when even the most aggressive settings could not reach the target. */
  hitTarget: boolean;
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Canvas encoding failed'))),
      mimeType,
      quality,
    );
  });
}

/** Decodes a File into a bitmap, falling back to <img> on older Safari. */
async function loadBitmap(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === 'function') {
    try {
      return await createImageBitmap(file);
    } catch {
      // fall through to the <img> path
    }
  }
  const url = URL.createObjectURL(file);
  try {
    return await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Could not read this image file'));
      img.src = url;
    });
  } finally {
    // Revoke on the next tick so decoding has definitely finished.
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }
}

function drawAt(
  source: ImageBitmap | HTMLImageElement,
  width: number,
  height: number,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D is unavailable in this browser');

  // JPEG has no alpha channel. Without this, transparent PNG areas render black.
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export async function compressToTarget(
  file: File,
  options: CompressOptions,
): Promise<CompressResult> {
  const {
    targetBytes,
    mimeType = 'image/jpeg',
    maxDimension = 4000,
    onProgress,
  } = options;

  if (targetBytes <= 0) throw new Error('Target size must be greater than zero');

  const bitmap = await loadBitmap(file);
  const naturalW = 'width' in bitmap ? bitmap.width : 0;
  const naturalH = 'height' in bitmap ? bitmap.height : 0;

  // Clamp very large photos up front — a 6000px source wastes encode cycles.
  const clamp = Math.min(1, maxDimension / Math.max(naturalW, naturalH));
  const baseW = naturalW * clamp;
  const baseH = naturalH * clamp;

  let attempts = 0;
  let fallback: CompressResult | null = null;

  for (const scale of SCALE_STEPS) {
    const canvas = drawAt(bitmap, baseW * scale, baseH * scale);

    // Probe the floor first. If minimum quality still overshoots at this size,
    // no amount of quality search will help — go straight to fewer pixels.
    attempts++;
    onProgress?.(attempts);
    const floor = await canvasToBlob(canvas, mimeType, MIN_QUALITY);

    if (floor.size > targetBytes) {
      // Remember the smallest thing we managed, in case nothing ever fits.
      if (!fallback || floor.size < fallback.bytes) {
        fallback = {
          blob: floor,
          bytes: floor.size,
          width: canvas.width,
          height: canvas.height,
          quality: MIN_QUALITY,
          scale,
          attempts,
          hitTarget: false,
        };
      }
      continue;
    }

    // The target is reachable at this resolution. Find the best quality under it.
    let lo = MIN_QUALITY;
    let hi = MAX_QUALITY;
    let best = { blob: floor, quality: MIN_QUALITY };

    for (let i = 0; i < QUALITY_ITERATIONS; i++) {
      const mid = (lo + hi) / 2;
      attempts++;
      onProgress?.(attempts);
      const candidate = await canvasToBlob(canvas, mimeType, mid);

      if (candidate.size <= targetBytes) {
        best = { blob: candidate, quality: mid }; // under budget — try to go higher
        lo = mid;
      } else {
        hi = mid; // over budget — pull back
      }
    }

    return {
      blob: best.blob,
      bytes: best.blob.size,
      width: canvas.width,
      height: canvas.height,
      quality: best.quality,
      scale,
      attempts,
      hitTarget: true,
    };
  }

  if (!fallback) throw new Error('Compression failed unexpectedly');
  return { ...fallback, attempts };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
