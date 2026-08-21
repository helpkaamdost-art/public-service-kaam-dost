/**
 * Lazy loader for pdf.js.
 *
 * pdf.js plus its worker is well over a megabyte. Importing it at module scope
 * would put that in the shared bundle and slow down every page on the site,
 * including the ones that never touch a PDF. Since the tools the user actually
 * came for are what get measured by Core Web Vitals, the library is loaded on
 * first use and cached for the rest of the session.
 */

type PdfJsModule = typeof import('pdfjs-dist');

let cached: Promise<PdfJsModule> | null = null;

export function loadPdfJs(): Promise<PdfJsModule> {
  if (cached) return cached;

  cached = import('pdfjs-dist').then((pdfjs) => {
    // The worker keeps parsing and rendering off the main thread. Without it,
    // pdf.js falls back to running inline and a large document freezes the tab
    // — which on a tool page reads as "the site is broken".
    pdfjs.GlobalWorkerOptions.workerSrc = new URL(
      'pdfjs-dist/build/pdf.worker.min.mjs',
      import.meta.url,
    ).toString();

    return pdfjs;
  });

  return cached;
}

export interface LoadedPdf {
  pageCount: number;
  /** Renders one 1-based page onto a fresh canvas at the given scale. */
  renderPage: (pageNumber: number, scale: number) => Promise<HTMLCanvasElement>;
  /** Natural size in PDF points, for laying out thumbnails before rendering. */
  pageSize: (pageNumber: number) => Promise<{ width: number; height: number }>;
  destroy: () => Promise<void>;
}

/**
 * Opens a PDF for rendering.
 *
 * <p>The ArrayBuffer is copied before being handed over: pdf.js transfers the
 * buffer to its worker, which detaches it on the main thread. Reusing the same
 * buffer afterwards — to also open it with pdf-lib, say — throws a confusing
 * "Cannot perform Construct on a detached ArrayBuffer".
 */
export async function openPdf(data: ArrayBuffer): Promise<LoadedPdf> {
  const pdfjs = await loadPdfJs();

  // The loading task, not the document proxy, owns teardown — the worker and
  // its transport hang off the task. Dropping the reference and only cleaning
  // up the document leaks a worker thread per file opened.
  const task = pdfjs.getDocument({ data: data.slice(0) });
  const doc = await task.promise;

  return {
    pageCount: doc.numPages,

    async pageSize(pageNumber: number) {
      const page = await doc.getPage(pageNumber);
      const viewport = page.getViewport({ scale: 1 });
      return { width: viewport.width, height: viewport.height };
    },

    async renderPage(pageNumber: number, scale: number) {
      const page = await doc.getPage(pageNumber);
      const viewport = page.getViewport({ scale });

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(viewport.width));
      canvas.height = Math.max(1, Math.floor(viewport.height));

      const context = canvas.getContext('2d');
      if (!context) throw new Error('Canvas 2D is unavailable in this browser');

      // PDF pages are transparent by default. Without a white fill, a page
      // re-encoded as JPEG comes out with a black background.
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({ canvasContext: context, viewport, canvas }).promise;
      page.cleanup();

      return canvas;
    },

    async destroy() {
      await task.destroy();
    },
  };
}
