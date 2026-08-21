'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { trackTool } from '@/lib/analytics';
import { formatBytes } from '@/lib/compress';
import {
  DPI_PRESETS,
  pageFileName,
  pdfToImages,
  type ImageFormat,
  type RenderedPage,
} from '@/lib/pdfToImages';
import { createZip } from '@/lib/zip';
import DropZone from './DropZone';

/**
 * PDF to JPG or PNG.
 *
 * <p>Two details drive the layout. Results are shown as a grid of real
 * previews, because "did it come out sideways" is the question people actually
 * have and a list of filenames cannot answer it. And the download is a single
 * ZIP by default: browsers throttle rapid successive downloads, so offering
 * thirty separate ones as the primary action quietly loses most of them.
 */
export default function PdfToImages({
  defaultFormat = 'image/jpeg',
}: {
  defaultFormat?: ImageFormat;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [dpi, setDpi] = useState(150);
  const [format, setFormat] = useState<ImageFormat>(defaultFormat);
  const [pages, setPages] = useState<RenderedPage[]>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<[number, number]>([0, 0]);
  const [error, setError] = useState<string | null>(null);

  // Preview URLs have to be revoked by hand or the blobs stay alive for the
  // lifetime of the tab — which on a 200-page document is a lot of memory.
  const urls = useRef<string[]>([]);

  const releasePreviews = useCallback(() => {
    urls.current.forEach((url) => URL.revokeObjectURL(url));
    urls.current = [];
  }, []);

  useEffect(() => releasePreviews, [releasePreviews]);

  const chooseFile = useCallback(
    (next: File | null) => {
      releasePreviews();
      setPages([]);
      setError(null);

      if (!next) {
        setFile(null);
        return;
      }
      if (next.type !== 'application/pdf' && !next.name.toLowerCase().endsWith('.pdf')) {
        setError('That is not a PDF. Choose a .pdf file to convert into images.');
        setFile(null);
        return;
      }
      setFile(next);
    },
    [releasePreviews],
  );

  const baseName = file ? file.name.replace(/\.pdf$/i, '') : 'document';

  async function convert() {
    if (!file) return;

    releasePreviews();
    setPages([]);
    setBusy(true);
    setError(null);

    try {
      const rendered = await pdfToImages(file, {
        dpi,
        format,
        quality: 0.9,
        onProgress: (done, total) => setProgress([done, total]),
      });

      urls.current = rendered.map((p) => p.previewUrl);
      setPages(rendered);

      trackTool('pdf-to-images', {
        count: rendered.length,
        format: format === 'image/png' ? 'png' : 'jpg',
        // Which resolution people actually pick tells us whether 150 DPI is
        // the right default or just the one sitting in the middle.
        dpi,
      });
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : 'Could not read this PDF. It may be password-protected or damaged.',
      );
    } finally {
      setBusy(false);
      setProgress([0, 0]);
    }
  }

  function triggerDownload(blob: Blob, name: string) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  async function downloadZip() {
    setBusy(true);
    try {
      const entries = await Promise.all(
        pages.map(async (page) => ({
          name: pageFileName(baseName, page.pageNumber, pages.length, format),
          data: new Uint8Array(await page.blob.arrayBuffer()),
        })),
      );
      triggerDownload(createZip(entries), `${baseName}-images.zip`);
    } catch {
      setError('Could not build the archive. Try downloading pages individually.');
    } finally {
      setBusy(false);
    }
  }

  const totalBytes = pages.reduce((sum, p) => sum + p.blob.size, 0);
  const activePreset = DPI_PRESETS.find((p) => p.dpi === dpi);

  return (
    <div className="space-y-5">
      <DropZone
        accept="application/pdf,.pdf"
        file={file}
        onSelect={(files) => chooseFile(files[0] ?? null)}
        idleTitle="Drop a PDF here, or click to choose"
        idleHint="Every page becomes a separate image"
      />

      {file && (
        <div className="card space-y-4">
          <div>
            <span className="label">Resolution</span>
            <div className="flex flex-wrap gap-2">
              {DPI_PRESETS.map((preset) => (
                <button
                  key={preset.dpi}
                  type="button"
                  onClick={() => setDpi(preset.dpi)}
                  className={`chip ${
                    dpi === preset.dpi
                      ? 'border-brand-600 bg-brand-600 text-white'
                      : 'border-slate-300 bg-surface text-slate-700 hover:border-brand-500'
                  }`}
                >
                  {preset.label} · {preset.dpi} DPI
                </button>
              ))}
            </div>
            {activePreset && (
              <p className="mt-1.5 text-xs text-slate-500">{activePreset.hint}</p>
            )}
          </div>

          <div>
            <span className="label">Format</span>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ['image/jpeg', 'JPG'],
                  ['image/png', 'PNG'],
                ] as [ImageFormat, string][]
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setFormat(value)}
                  className={`chip ${
                    format === value
                      ? 'border-brand-600 bg-brand-600 text-white'
                      : 'border-slate-300 bg-surface text-slate-700 hover:border-brand-500'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-xs text-slate-500">
              {format === 'image/png'
                ? 'PNG keeps every pixel exactly, which suits pages of text and line drawings. Expect files several times larger than JPG.'
                : 'JPG is the right default. Pages with photographs or scans compress well and the loss is not visible at these resolutions.'}
            </p>
          </div>

          <button
            type="button"
            onClick={convert}
            disabled={busy}
            className="btn-primary w-full sm:w-auto"
          >
            {busy && progress[1] > 0
              ? `Converting page ${progress[0]} of ${progress[1]}…`
              : busy
                ? 'Working…'
                : 'Convert to images'}
          </button>
        </div>
      )}

      {error && (
        <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {pages.length > 0 && (
        <>
          <div className="card flex flex-wrap items-center gap-2">
            <span className="mr-auto text-sm text-slate-600">
              <strong className="text-slate-900">
                {pages.length} image{pages.length === 1 ? '' : 's'}
              </strong>{' '}
              · {formatBytes(totalBytes)} total
            </span>
            <button
              type="button"
              onClick={downloadZip}
              disabled={busy}
              className="btn-primary"
            >
              Download all as ZIP
            </button>
          </div>

          <div className="card">
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {pages.map((page) => (
                <li key={page.pageNumber} className="flex flex-col">
                  <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-100 p-1">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={page.previewUrl}
                      alt={`Page ${page.pageNumber}`}
                      className="mx-auto h-36 w-auto bg-surface object-contain"
                    />
                  </div>
                  <div className="mt-1.5 flex items-baseline justify-between gap-2">
                    <span className="text-xs font-medium text-slate-700">
                      Page {page.pageNumber}
                    </span>
                    <span className="text-xs tabular-nums text-slate-400">
                      {formatBytes(page.blob.size)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    {page.width} × {page.height}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      triggerDownload(
                        page.blob,
                        pageFileName(baseName, page.pageNumber, pages.length, format),
                      )
                    }
                    className="mt-1 w-full rounded border border-slate-200 py-1 text-xs text-slate-600 hover:bg-slate-50"
                  >
                    Download
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <p className="text-xs text-slate-500">
            Each page was rendered at {dpi} DPI. Text in these images is a picture
            of the words rather than the words themselves — that is what
            converting to an image means, so keep the original PDF if you need to
            search or copy from it later.
          </p>
        </>
      )}
    </div>
  );
}
