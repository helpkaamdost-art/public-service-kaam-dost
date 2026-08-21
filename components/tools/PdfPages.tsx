'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { trackTool } from '@/lib/analytics';
import { formatBytes } from '@/lib/compress';
import { loadPdfLib } from '@/lib/pdflib';
import { openPdf } from '@/lib/pdfjs';
import DropZone from './DropZone';

/** Above this, thumbnails are rendered on demand rather than all at once. */
const EAGER_THUMBNAIL_LIMIT = 40;

interface PageState {
  index: number; // 0-based, matches pdf-lib page indices
  keep: boolean;
  rotation: 0 | 90 | 180 | 270;
  thumbnail: string | null;
}

export default function PdfPages({
  action = 'delete',
}: {
  action?: 'split' | 'delete' | 'rotate';
}) {
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState<PageState[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Object URLs for thumbnails, revoked when the file changes or on unmount.
  const thumbUrls = useRef<string[]>([]);

  const releaseThumbnails = useCallback(() => {
    thumbUrls.current.forEach((url) => URL.revokeObjectURL(url));
    thumbUrls.current = [];
  }, []);

  useEffect(() => releaseThumbnails, [releaseThumbnails]);

  const loadFile = useCallback(
    async (next: File | null) => {
      releaseThumbnails();
      setError(null);
      setPages([]);

      if (!next) {
        setFile(null);
        return;
      }
      if (next.type !== 'application/pdf' && !next.name.toLowerCase().endsWith('.pdf')) {
        setError('That is not a PDF. Choose a .pdf file.');
        setFile(null);
        return;
      }

      setFile(next);
      setLoading(true);

      try {
        const buffer = await next.arrayBuffer();
        const pdf = await openPdf(buffer);

        const initial: PageState[] = Array.from({ length: pdf.pageCount }, (_, i) => ({
          index: i,
          keep: true,
          rotation: 0,
          thumbnail: null,
        }));
        setPages(initial);

        const eager = Math.min(pdf.pageCount, EAGER_THUMBNAIL_LIMIT);
        for (let i = 0; i < eager; i++) {
          setLoadingDetail(`Rendering previews ${i + 1} of ${eager}`);

          const canvas = await pdf.renderPage(i + 1, 0.3);
          const blob = await new Promise<Blob | null>((resolve) =>
            canvas.toBlob(resolve, 'image/jpeg', 0.7),
          );
          canvas.width = 0;
          canvas.height = 0;

          if (blob) {
            const url = URL.createObjectURL(blob);
            thumbUrls.current.push(url);
            setPages((prev) =>
              prev.map((p) => (p.index === i ? { ...p, thumbnail: url } : p)),
            );
          }
        }

        await pdf.destroy();
      } catch {
        setError('Could not read this PDF. It may be password-protected or damaged.');
        setFile(null);
      } finally {
        setLoading(false);
        setLoadingDetail('');
      }
    },
    [releaseThumbnails],
  );

  function toggleKeep(index: number) {
    setPages((prev) => prev.map((p) => (p.index === index ? { ...p, keep: !p.keep } : p)));
  }

  function rotate(index: number) {
    setPages((prev) =>
      prev.map((p) =>
        p.index === index
          ? { ...p, rotation: (((p.rotation + 90) % 360) as 0 | 90 | 180 | 270) }
          : p,
      ),
    );
  }

  function setAll(keep: boolean) {
    setPages((prev) => prev.map((p) => ({ ...p, keep })));
  }

  function rotateAll() {
    setPages((prev) =>
      prev.map((p) => ({
        ...p,
        rotation: (((p.rotation + 90) % 360) as 0 | 90 | 180 | 270),
      })),
    );
  }

  /** Builds a PDF from the given page indices, applying rotations. */
  async function build(indices: number[]): Promise<Blob> {
    if (!file) throw new Error('No file');

    const { PDFDocument, degrees } = await loadPdfLib();
    const source = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
    const out = await PDFDocument.create();
    out.setProducer('KaamDost');

    const copied = await out.copyPages(source, indices);

    copied.forEach((page, position) => {
      const state = pages.find((p) => p.index === indices[position]);
      if (state && state.rotation !== 0) {
        // Rotation is added to whatever the page already had — a scanner may
        // have written 90° in already, and overwriting it would undo that.
        const existing = page.getRotation().angle;
        page.setRotation(degrees((existing + state.rotation) % 360));
      }
      out.addPage(page);
    });

    const saved = await out.save();
    return new Blob([new Uint8Array(saved)], { type: 'application/pdf' });
  }

  function triggerDownload(blob: Blob, name: string) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  async function downloadCombined() {
    const kept = pages.filter((p) => p.keep).map((p) => p.index);
    if (kept.length === 0) {
      setError('Keep at least one page.');
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const blob = await build(kept);
      const base = file!.name.replace(/\.pdf$/i, '');
      triggerDownload(blob, `${base}-edited.pdf`);

      trackTool('edit-pdf-pages', {
        count: kept.length,
        direction: kept.length === pages.length ? 'rotate-only' : 'delete',
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not build the PDF');
    } finally {
      setBusy(false);
    }
  }

  async function downloadSeparately() {
    const kept = pages.filter((p) => p.keep).map((p) => p.index);
    if (kept.length === 0) {
      setError('Select at least one page.');
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const base = file!.name.replace(/\.pdf$/i, '');
      for (const index of kept) {
        const blob = await build([index]);
        triggerDownload(blob, `${base}-page-${index + 1}.pdf`);
        // Browsers throttle rapid successive downloads; spacing them out stops
        // the browser silently dropping all but the first.
        await new Promise((resolve) => setTimeout(resolve, 350));
      }

      trackTool('edit-pdf-pages', { count: kept.length, direction: 'split' });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not split the PDF');
    } finally {
      setBusy(false);
    }
  }

  const keptCount = pages.filter((p) => p.keep).length;

  return (
    <div className="space-y-5">
      <DropZone
        accept="application/pdf,.pdf"
        file={file}
        onSelect={(files) => loadFile(files[0] ?? null)}
        idleTitle="Drop a PDF here, or click to choose"
        idleHint="Preview every page, then keep, rotate or split"
      />

      {loading && (
        <p className="card text-sm text-slate-600">{loadingDetail || 'Reading document…'}</p>
      )}

      {error && (
        <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {pages.length > 0 && (
        <>
          <div className="card">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold text-slate-900">
                {keptCount} of {pages.length} pages selected
              </h2>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setAll(true)} className="btn-ghost text-xs">
                  Select all
                </button>
                <button type="button" onClick={() => setAll(false)} className="btn-ghost text-xs">
                  Clear
                </button>
                <button type="button" onClick={rotateAll} className="btn-ghost text-xs">
                  Rotate all
                </button>
              </div>
            </div>

            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
              {pages.map((page) => (
                <li key={page.index}>
                  <button
                    type="button"
                    onClick={() => toggleKeep(page.index)}
                    aria-pressed={page.keep}
                    className={`relative block w-full overflow-hidden rounded-lg border-2 bg-slate-100 p-1 transition ${
                      page.keep
                        ? 'border-brand-600'
                        : 'border-slate-200 opacity-40 hover:opacity-70'
                    }`}
                  >
                    {page.thumbnail ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={page.thumbnail}
                        alt={`Page ${page.index + 1}`}
                        style={{ transform: `rotate(${page.rotation}deg)` }}
                        className="mx-auto h-32 w-auto bg-surface object-contain transition-transform"
                      />
                    ) : (
                      <span className="flex h-32 items-center justify-center text-xs text-slate-400">
                        Page {page.index + 1}
                      </span>
                    )}

                    <span className="page-badge absolute left-1.5 top-1.5 rounded px-1.5 py-0.5 text-xs font-medium">
                      {page.index + 1}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => rotate(page.index)}
                    className="mt-1 w-full rounded border border-slate-200 py-1 text-xs text-slate-600 hover:bg-slate-50"
                  >
                    Rotate {page.rotation ? `(${page.rotation}°)` : ''}
                  </button>
                </li>
              ))}
            </ul>

            {pages.length > EAGER_THUMBNAIL_LIMIT && (
              <p className="mt-3 text-xs text-slate-500">
                Previews are shown for the first {EAGER_THUMBNAIL_LIMIT} pages only.
                Rendering hundreds of thumbnails would stall the browser; the
                remaining pages still work, they just show a number.
              </p>
            )}
          </div>

          <div className="card flex flex-wrap gap-2">
            <button
              type="button"
              onClick={downloadCombined}
              disabled={busy || keptCount === 0}
              className="btn-primary"
            >
              {busy ? 'Working…' : `Download ${keptCount} page${keptCount === 1 ? '' : 's'} as one PDF`}
            </button>
            <button
              type="button"
              onClick={downloadSeparately}
              disabled={busy || keptCount === 0}
              className="btn-ghost"
            >
              Download each page separately
            </button>
          </div>

          <p className="text-xs text-slate-500">
            Pages are copied at the object level, not re-rendered — every page you
            keep comes out identical to the original, at full quality. Only the
            rotation you set is written into the file.
            {file && ` Source: ${formatBytes(file.size)}.`}
          </p>
        </>
      )}
    </div>
  );
}
