'use client';

import { useEffect, useRef, useState } from 'react';
import { trackTool } from '@/lib/analytics';
import { formatBytes } from '@/lib/compress';
import {
  compressLossless,
  compressPdfToTarget,
  type PdfCompressProgress,
  type PdfCompressResult,
} from '@/lib/pdfCompress';
import DropZone from './DropZone';

const KB = 1024;
const PRESETS = [100, 200, 300, 500, 1024, 2048];

function presetLabel(kb: number): string {
  return kb >= 1024 ? `${kb / 1024} MB` : `${kb} KB`;
}

export default function PdfCompressor({ defaultTargetKb = 200 }: { defaultTargetKb?: number }) {
  const [file, setFile] = useState<File | null>(null);
  const [targetKb, setTargetKb] = useState(defaultTargetKb);
  const [customKb, setCustomKb] = useState(PRESETS.includes(defaultTargetKb) ? '' : String(defaultTargetKb));
  const [greyscale, setGreyscale] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<PdfCompressProgress | null>(null);
  const [result, setResult] = useState<PdfCompressResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const downloadUrl = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (downloadUrl.current) URL.revokeObjectURL(downloadUrl.current);
    };
  }, []);

  function selectFile(next: File | null) {
    setError(null);
    setResult(null);
    setProgress(null);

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
  }

  function publish(res: PdfCompressResult) {
    if (downloadUrl.current) URL.revokeObjectURL(downloadUrl.current);
    downloadUrl.current = URL.createObjectURL(res.blob);
    setResult(res);
  }

  async function run(mode: 'target' | 'lossless') {
    if (!file) return;
    setBusy(true);
    setError(null);
    setResult(null);

    try {
      const res =
        mode === 'lossless'
          ? await compressLossless(file)
          : await compressPdfToTarget(file, {
              targetBytes: targetKb * KB,
              greyscale,
              onProgress: setProgress,
            });
      publish(res);

      trackTool('compress-pdf', {
        targetKb: mode === 'lossless' ? undefined : targetKb,
        hitTarget: res.hitTarget,
        count: res.pageCount,
        // Worth separating: if most people end up on the lossless button, the
        // default is wrong. If nobody finds it, it is hidden too well.
        direction: mode,
      });
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : 'Could not read this PDF. It may be password-protected or damaged.',
      );
    } finally {
      setBusy(false);
      setProgress(null);
    }
  }

  function download() {
    if (!result || !downloadUrl.current || !file) return;
    const base = file.name.replace(/\.pdf$/i, '');
    const a = document.createElement('a');
    a.href = downloadUrl.current;
    a.download = result.textFlattened ? `${base}-${targetKb}kb.pdf` : `${base}-optimised.pdf`;
    a.click();
  }

  const reduction = result ? Math.round((1 - result.bytes / result.originalBytes) * 100) : 0;

  return (
    <div className="space-y-5">
      <DropZone
        accept="application/pdf,.pdf"
        file={file}
        onSelect={(files) => selectFile(files[0] ?? null)}
        idleTitle="Drop a PDF here, or click to choose"
        idleHint="Any size, any number of pages · nothing is uploaded"
      />

      <div className="card space-y-4">
        <div>
          <span className="label">Target size</span>
          <div className="flex flex-wrap gap-2">
            {PRESETS.map((kb) => (
              <button
                key={kb}
                type="button"
                onClick={() => {
                  setTargetKb(kb);
                  setCustomKb('');
                }}
                className={`chip ${
                  targetKb === kb && !customKb
                    ? 'border-brand-600 bg-brand-600 text-white'
                    : 'border-slate-300 bg-surface text-slate-700 hover:border-brand-500'
                }`}
              >
                {presetLabel(kb)}
              </button>
            ))}
            <input
              type="number"
              min={10}
              placeholder="Custom KB"
              value={customKb}
              onChange={(e) => {
                setCustomKb(e.target.value);
                const n = Number(e.target.value);
                if (n > 0) setTargetKb(n);
              }}
              className="input w-32"
              aria-label="Custom target size in KB"
            />
          </div>
        </div>

        <label className="flex cursor-pointer items-start gap-2.5">
          <input
            type="checkbox"
            checked={greyscale}
            onChange={(e) => setGreyscale(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-brand-600"
          />
          <span className="text-sm">
            <span className="font-medium text-slate-800">Convert to greyscale</span>
            <span className="block text-slate-500">
              Often halves the size of a text document. Do not use it if colour
              carries meaning — a coloured stamp or signature, for instance.
            </span>
          </span>
        </label>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => run('target')}
            disabled={!file || busy}
            className="btn-primary"
          >
            {busy ? 'Working…' : `Compress to ${presetLabel(targetKb)}`}
          </button>
          <button
            type="button"
            onClick={() => run('lossless')}
            disabled={!file || busy}
            className="btn-ghost"
            title="Strips metadata and re-serialises without touching page content"
          >
            Try lossless first
          </button>
        </div>

        <p className="text-xs text-slate-500">
          <strong>Try lossless first</strong> keeps your text selectable but usually
          saves only a few percent. Use it when the document has to stay
          machine-readable, and fall back to a target size when it does not.
        </p>
      </div>

      {busy && progress && (
        <div className="card">
          <div className="mb-2 flex justify-between text-sm">
            <span className="font-medium text-slate-800">{progress.detail}</span>
            <span className="text-slate-500">{Math.round(progress.ratio * 100)}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-brand-600 transition-all duration-200"
              style={{ width: `${Math.max(4, progress.ratio * 100)}%` }}
            />
          </div>
        </div>
      )}

      {error && (
        <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {result && (
        <div className="card">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                {result.hitTarget ? 'Done' : 'Closest possible'}
              </h2>
              <p className="mt-0.5 text-sm text-slate-600">
                {formatBytes(result.originalBytes)} →{' '}
                <strong>{formatBytes(result.bytes)}</strong>
                {reduction > 0 && ` · ${reduction}% smaller`}
              </p>
            </div>
            <button type="button" onClick={download} className="btn-primary">
              Download
            </button>
          </div>

          {!result.hitTarget && result.textFlattened && (
            <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
              {result.pageCount} pages will not fit in {presetLabel(targetKb)} while
              staying readable — that is under{' '}
              {Math.round((targetKb * KB) / result.pageCount / 1024)}KB per page. This
              is the smallest achievable. Try greyscale, or split the document and
              upload it in parts.
            </p>
          )}

          {!result.hitTarget && !result.textFlattened && (
            <p className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">
              This PDF was already efficiently stored, so the lossless pass found
              almost nothing to remove. Use a target size if you need it smaller.
            </p>
          )}

          {result.textFlattened && (
            <p className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">
              <strong>Text in this file is now part of the image.</strong> It will
              look and print correctly but can no longer be selected, copied or
              searched. That is unavoidable at this size — it is how the file gets
              small enough.
            </p>
          )}

          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <Stat label="Pages" value={String(result.pageCount)} />
            <Stat label="Per page" value={formatBytes(Math.round(result.bytes / result.pageCount))} />
            {result.textFlattened && (
              <>
                <Stat label="Render scale" value={`${Math.round(result.scale * 100)}%`} />
                <Stat label="Quality" value={String(Math.round(result.quality * 100))} />
              </>
            )}
          </dl>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-slate-500">{label}</dt>
      <dd className="font-medium text-slate-900">{value}</dd>
    </div>
  );
}
