/**
 * Image preparation for form uploads: exact pixel dimensions AND an exact file
 * size, in one pass.
 *
 * Most tools solve one or the other. Doing them separately fails, because
 * resizing after compressing re-encodes and blows the size budget, while
 * compressing before resizing wastes the budget on pixels that get thrown away.
 * The order that works is: crop, then resize, then search for quality.
 */

/** 35×45mm and friends are specified in mm; portals validate in pixels. */
export const DPI = 300;

export function mmToPx(mm: number, dpi = DPI): number {
  return Math.round((mm / 25.4) * dpi);
}

export interface DimensionPreset {
  id: string;
  label: string;
  widthPx: number;
  heightPx: number;
  targetKb: number;
  mode: 'photo' | 'signature';
  note: string;
}

/**
 * Commonly requested combinations. Every one of these varies between exams and
 * between years, which is why each carries a note and why the fields stay
 * editable — a preset is a starting point, not an authority.
 */
export const DIMENSION_PRESETS: DimensionPreset[] = [
  {
    id: 'passport-35x45',
    label: 'Passport photo 35×45mm',
    widthPx: mmToPx(35),
    heightPx: mmToPx(45),
    targetKb: 50,
    mode: 'photo',
    note: '35×45mm at 300 DPI. The standard Indian passport and visa photo size.',
  },
  {
    id: 'exam-photo',
    label: 'Exam photo 200×230',
    widthPx: 200,
    heightPx: 230,
    targetKb: 50,
    mode: 'photo',
    note: 'A widely used candidate-photo size on banking and recruitment portals.',
  },
  {
    id: 'exam-signature',
    label: 'Signature 140×60',
    widthPx: 140,
    heightPx: 60,
    targetKb: 20,
    mode: 'signature',
    note: 'The signature counterpart to the 200×230 photo on the same portals.',
  },
  {
    id: 'square-profile',
    label: 'Square 600×600',
    widthPx: 600,
    heightPx: 600,
    targetKb: 100,
    mode: 'photo',
    note: 'Profile photos and any form that asks for a square image.',
  },
];

export interface PreparedImage {
  blob: Blob;
  width: number;
  height: number;
  bytes: number;
  quality: number;
  hitTarget: boolean;
  /** True when a signature was cropped to its ink. */
  trimmed: boolean;
}

function newCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas;
}

function context2d(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('Canvas 2D is unavailable in this browser');
  return context;
}

async function loadBitmap(file: File): Promise<ImageBitmap> {
  return createImageBitmap(file);
}

/**
 * Crops a signature down to the ink.
 *
 * A photographed signature is mostly blank paper — often 80% of the frame. Those
 * pixels cost file size and shrink the actual writing to a fraction of the
 * output. Finding the bounding box of everything darker than the threshold and
 * cropping to it typically halves the size before any compression happens.
 *
 * The threshold is deliberately lenient (240 of 255) so that faint pen strokes
 * and light grey paper texture are treated differently — paper photographed in
 * normal light lands well above it.
 */
export function trimToContent(
  source: HTMLCanvasElement,
  threshold = 240,
  paddingPx = 6,
): HTMLCanvasElement {
  const context = context2d(source);
  const { width, height } = source;
  const { data } = context.getImageData(0, 0, width, height);

  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const offset = (y * width + x) * 4;
      const luma = 0.299 * data[offset] + 0.587 * data[offset + 1] + 0.114 * data[offset + 2];

      if (luma < threshold) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  // Nothing dark enough found — a blank or very faint scan. Return it as-is
  // rather than cropping to a meaningless one-pixel box.
  if (maxX < 0 || maxY < 0) return source;

  const left = Math.max(0, minX - paddingPx);
  const top = Math.max(0, minY - paddingPx);
  const right = Math.min(width, maxX + paddingPx + 1);
  const bottom = Math.min(height, maxY + paddingPx + 1);

  const cropped = newCanvas(right - left, bottom - top);
  const croppedContext = context2d(cropped);
  croppedContext.fillStyle = '#ffffff';
  croppedContext.fillRect(0, 0, cropped.width, cropped.height);
  croppedContext.drawImage(source, left, top, right - left, bottom - top,
    0, 0, cropped.width, cropped.height);

  return cropped;
}

/**
 * Draws the source into an exact output box.
 *
 * - `cover` fills the box and crops the overflow — right for a face, which
 *   should not have white bars beside it.
 * - `contain` fits the whole image inside with white padding — right for a
 *   signature, where cropping off a descender ruins it.
 */
export function fitInto(
  source: HTMLCanvasElement | ImageBitmap,
  width: number,
  height: number,
  fit: 'cover' | 'contain',
): HTMLCanvasElement {
  const output = newCanvas(width, height);
  const context = context2d(output);

  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, width, height);
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';

  const sourceWidth = source.width;
  const sourceHeight = source.height;
  const scale =
    fit === 'cover'
      ? Math.max(width / sourceWidth, height / sourceHeight)
      : Math.min(width / sourceWidth, height / sourceHeight);

  const drawWidth = sourceWidth * scale;
  const drawHeight = sourceHeight * scale;

  context.drawImage(
    source as CanvasImageSource,
    (width - drawWidth) / 2,
    (height - drawHeight) / 2,
    drawWidth,
    drawHeight,
  );

  return output;
}

function canvasToBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Encoding failed'))),
      'image/jpeg',
      quality,
    );
  });
}

/**
 * Finds the highest JPEG quality whose output still fits the byte budget.
 *
 * Dimensions are fixed by this point — the form demands them — so quality is
 * the only variable left. If even the floor overshoots, the caller gets the
 * floor plus {@code hitTarget: false} rather than a silently oversized file.
 */
async function encodeWithinBudget(
  canvas: HTMLCanvasElement,
  targetBytes: number,
): Promise<{ blob: Blob; quality: number; hitTarget: boolean }> {
  let lo = 0.05;
  let hi = 0.95;

  const floor = await canvasToBlob(canvas, lo);
  if (floor.size > targetBytes) {
    return { blob: floor, quality: lo, hitTarget: false };
  }

  let best = { blob: floor, quality: lo };

  for (let i = 0; i < 8; i++) {
    const mid = (lo + hi) / 2;
    const candidate = await canvasToBlob(canvas, mid);

    if (candidate.size <= targetBytes) {
      best = { blob: candidate, quality: mid };
      lo = mid;
    } else {
      hi = mid;
    }
  }

  return { ...best, hitTarget: true };
}

export interface PrepareOptions {
  widthPx: number;
  heightPx: number;
  targetKb: number;
  mode: 'photo' | 'signature';
  /** Signatures only. Skip when the source is already tightly cropped. */
  trimWhitespace?: boolean;
}

export async function prepareImage(file: File, options: PrepareOptions): Promise<PreparedImage> {
  const { widthPx, heightPx, targetKb, mode, trimWhitespace = true } = options;

  if (widthPx < 1 || heightPx < 1) throw new Error('Dimensions must be at least 1 pixel');
  if (targetKb < 1) throw new Error('Target size must be at least 1 KB');

  const bitmap = await loadBitmap(file);

  // Stage everything on a white canvas first: transparent PNGs would otherwise
  // render their transparency as black once encoded to JPEG.
  let staged = newCanvas(bitmap.width, bitmap.height);
  const stagedContext = context2d(staged);
  stagedContext.fillStyle = '#ffffff';
  stagedContext.fillRect(0, 0, staged.width, staged.height);
  stagedContext.drawImage(bitmap, 0, 0);
  bitmap.close();

  let trimmed = false;
  if (mode === 'signature' && trimWhitespace) {
    const cropped = trimToContent(staged);
    trimmed = cropped !== staged;
    staged = cropped;
  }

  const fitted = fitInto(staged, widthPx, heightPx, mode === 'photo' ? 'cover' : 'contain');
  const encoded = await encodeWithinBudget(fitted, targetKb * 1024);

  return {
    blob: encoded.blob,
    width: widthPx,
    height: heightPx,
    bytes: encoded.blob.size,
    quality: encoded.quality,
    hitTarget: encoded.hitTarget,
    trimmed,
  };
}
