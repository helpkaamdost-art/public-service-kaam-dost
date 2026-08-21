'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { trackTool } from '@/lib/analytics';
import {
  compressToTarget,
  formatBytes,
  SIZE_PRESETS,
  type CompressResult,
} from '@/lib/compress';
import DropZone from './DropZone';

const KB = 1024;

export default function ImageCompressor({ defaultTargetKb = 50 }: { defaultTargetKb?: number }) {
  const [file, setFile] = useState<File | null>(null);
  const [targetKb, setTargetKb] = useState<number>(defaultTargetKb);
  const [customKb, setCustomKb] = useState<string>(
    (SIZE_PRESETS as readonly number[]).includes(defaultTargetKb)
      ? ''
      : String(defaultTargetKb),
  );
  const [format, setFormat] = useState<'image/jpeg' | 'image/webp'>('image/jpeg');
  const [result, setResult] = useState<CompressResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const previewUrl = useRef<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
    };
  }, []);

  const selectFile = useCallback((next: File | null) => {
    setError(null);
    setResult(null);
    if (previewUrl.current) {
      URL.revokeObjectURL(previewUrl.current);
      previewUrl.current = null;
    }
    setPreview(null);

    if (!next) {
      setFile(null);
      return;
    }
    if (!next.type.startsWith('image/')) {
      setError('That file is not an image. Choose a JPG, PNG or WebP.');
      setFile(null);
      return;
    }
    setFile(next);
  }, []);

  async function handleCompress() {
    if (!file) return;
    setBusy(true);
    setError(null);
    setAttempt(0);

    try {
      const res = await compressToTarget(file, {
        targetBytes: targetKb * KB,
        mimeType: format,
        onProgress: setAttempt,
      });

      if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
      previewUrl.current = URL.createObjectURL(res.blob);
      setPreview(previewUrl.current);
      setResult(res);

      trackTool('compress-image', {
        targetKb,
        hitTarget: res.bytes <= targetKb * KB,
        format: format === 'image/webp' ? 'webp' : 'jpg',
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong');
    } finally {
      setBusy(false);
    }
  }

  function download() {
    if (!result || !preview || !file) return;
    const ext = format === 'image/webp' ? 'webp' : 'jpg';
    const base = file.name.replace(/\.[^.]+$/, '');
    const a = document.createElement('a');
    a.href = preview;
    a.download = `${base}-${targetKb}kb.${ext}`;
    a.click();
  }

  const reduction = result && file ? Math.round((1 - result.bytes / file.size) * 100) : 0;

  return (
    <div className="space-y-5">
      <DropZone
        accept="image/*"
        file={file}
        onSelect={(files) => selectFile(files[0] ?? null)}
        idleTitle="Drop an image here, or click to choose"
        idleHint="JPG, PNG or WebP · nothing is uploaded"
      />

      <div className="card space-y-4">
        <div>
          <span className="label">Target size</span>
          <div className="flex flex-wrap gap-2">
            {SIZE_PRESETS.map((kb) => (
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
                {kb} KB
              </button>
            ))}
            <input
              type="number"
              min={1}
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

        <div>
          <span className="label">Output format</span>
          <div className="flex gap-2">
            {(
              [
                ['image/jpeg', 'JPG'],
                ['image/webp', 'WebP'],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setFormat(value)}
                className={`chip ${
                  format === value
                    ? 'border-brand-600 bg-brand-600 text-white'
                    : 'border-slate-300 bg-surface text-slate-700'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-xs text-slate-500">
            WebP is around 25% smaller at the same quality, but many government
            portals only accept JPG. Use JPG when in doubt.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCompress}
          disabled={!file || busy}
          className="btn-primary w-full sm:w-auto"
        >
          {busy ? `Compressing… (pass ${attempt})` : `Compress to ${targetKb} KB`}
        </button>
      </div>

      {error && (
        <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {result && file && (
        <div className="card">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                {result.hitTarget ? 'Done' : 'Closest possible'}
              </h2>
              <p className="mt-0.5 text-sm text-slate-600">
                {formatBytes(file.size)} → <strong>{formatBytes(result.bytes)}</strong>
                {reduction > 0 && ` · ${reduction}% smaller`}
              </p>
            </div>
            <button type="button" onClick={download} className="btn-primary">
              Download
            </button>
          </div>

          {!result.hitTarget && (
            <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
              This image could not reach {targetKb} KB even at the lowest settings.
              The result above is the smallest achievable. Try cropping it first, or
              switch to WebP.
            </p>
          )}

          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <Stat label="Dimensions" value={`${result.width} × ${result.height}`} />
            <Stat label="Scale" value={`${Math.round(result.scale * 100)}%`} />
            <Stat label="Quality" value={String(Math.round(result.quality * 100))} />
            <Stat label="Encode passes" value={String(result.attempts)} />
          </dl>

          {preview && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={preview}
              alt="Compressed result"
              className="mt-4 max-h-80 w-auto rounded-lg border border-slate-200"
            />
          )}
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
