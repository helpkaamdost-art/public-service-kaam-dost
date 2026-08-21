'use client';

import { useEffect, useRef, useState } from 'react';
import { trackTool } from '@/lib/analytics';
import { formatBytes } from '@/lib/compress';
import {
  DIMENSION_PRESETS,
  prepareImage,
  type PreparedImage,
} from '@/lib/photo';
import DropZone from './DropZone';

export default function PhotoSignature({
  defaultMode = 'photo',
  defaultTargetKb,
  defaultWidthPx,
  defaultHeightPx,
}: {
  defaultMode?: 'photo' | 'signature';
  defaultTargetKb?: number;
  defaultWidthPx?: number;
  defaultHeightPx?: number;
}) {
  const fallback =
    DIMENSION_PRESETS.find((p) => p.mode === defaultMode) ?? DIMENSION_PRESETS[0];

  const [file, setFile] = useState<File | null>(null);
  const [mode, setMode] = useState<'photo' | 'signature'>(defaultMode);
  const [width, setWidth] = useState(defaultWidthPx ?? fallback.widthPx);
  const [height, setHeight] = useState(defaultHeightPx ?? fallback.heightPx);
  const [targetKb, setTargetKb] = useState(defaultTargetKb ?? fallback.targetKb);
  const [trim, setTrim] = useState(true);

  const [result, setResult] = useState<PreparedImage | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const previewUrl = useRef<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
    };
  }, []);

  function selectFile(next: File | null) {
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
      setError('That file is not an image. Choose a JPG or PNG.');
      setFile(null);
      return;
    }
    setFile(next);
  }

  function applyPreset(id: string) {
    const preset = DIMENSION_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    setMode(preset.mode);
    setWidth(preset.widthPx);
    setHeight(preset.heightPx);
    setTargetKb(preset.targetKb);
  }

  async function run() {
    if (!file) return;
    setBusy(true);
    setError(null);

    try {
      const prepared = await prepareImage(file, {
        widthPx: width,
        heightPx: height,
        targetKb,
        mode,
        trimWhitespace: trim,
      });

      if (previewUrl.current) URL.revokeObjectURL(previewUrl.current);
      previewUrl.current = URL.createObjectURL(prepared.blob);
      setPreview(previewUrl.current);
      setResult(prepared);

      // The requested dimensions are not sent: they belong to the form the
      // user is filling in, and combined with a timestamp they start to
      // describe a person rather than a feature.
      trackTool('photo-signature', {
        targetKb,
        hitTarget: targetKb ? prepared.blob.size <= targetKb * 1024 : undefined,
        direction: mode,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not process this image');
    } finally {
      setBusy(false);
    }
  }

  function download() {
    if (!result || !preview || !file) return;
    const base = file.name.replace(/\.[^.]+$/, '');
    const a = document.createElement('a');
    a.href = preview;
    a.download = `${base}-${width}x${height}-${targetKb}kb.jpg`;
    a.click();
  }

  const activePreset = DIMENSION_PRESETS.find(
    (p) => p.widthPx === width && p.heightPx === height && p.targetKb === targetKb,
  );

  return (
    <div className="space-y-5">
      <DropZone
        accept="image/*"
        file={file}
        onSelect={(files) => selectFile(files[0] ?? null)}
        idleTitle="Drop a photo or signature here"
        idleHint="JPG or PNG · processed on your device only"
      />

      <div className="card space-y-4">
        <div>
          <span className="label">Common presets</span>
          <div className="flex flex-wrap gap-2">
            {DIMENSION_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset.id)}
                className={`chip ${
                  activePreset?.id === preset.id
                    ? 'border-brand-600 bg-brand-600 text-white'
                    : 'border-slate-300 bg-surface text-slate-700 hover:border-brand-500'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
          {activePreset && (
            <p className="mt-1.5 text-xs text-slate-500">{activePreset.note}</p>
          )}
        </div>

        <div>
          <span className="label">Type</span>
          <div className="flex gap-2">
            {(
              [
                ['photo', 'Photo'],
                ['signature', 'Signature'],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setMode(value)}
                className={`chip ${
                  mode === value
                    ? 'border-brand-600 bg-brand-600 text-white'
                    : 'border-slate-300 bg-surface text-slate-700'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-xs text-slate-500">
            {mode === 'photo'
              ? 'A photo is cropped to fill the frame, so a face has no white bars beside it.'
              : 'A signature is fitted whole with white padding, so no stroke gets cut off.'}
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="label" htmlFor="width">
              Width (px)
            </label>
            <input
              id="width"
              type="number"
              min={1}
              value={width}
              onChange={(e) => setWidth(Math.max(1, Number(e.target.value)))}
              className="input"
            />
          </div>
          <div>
            <label className="label" htmlFor="height">
              Height (px)
            </label>
            <input
              id="height"
              type="number"
              min={1}
              value={height}
              onChange={(e) => setHeight(Math.max(1, Number(e.target.value)))}
              className="input"
            />
          </div>
          <div>
            <label className="label" htmlFor="size">
              Max size (KB)
            </label>
            <input
              id="size"
              type="number"
              min={1}
              value={targetKb}
              onChange={(e) => setTargetKb(Math.max(1, Number(e.target.value)))}
              className="input"
            />
          </div>
        </div>

        {mode === 'signature' && (
          <label className="flex cursor-pointer items-start gap-2.5">
            <input
              type="checkbox"
              checked={trim}
              onChange={(e) => setTrim(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-brand-600"
            />
            <span className="text-sm">
              <span className="font-medium text-slate-800">Trim blank space around the signature</span>
              <span className="block text-slate-500">
                Crops to the ink before resizing, so the writing fills the frame
                instead of sitting small in the middle of blank paper.
              </span>
            </span>
          </label>
        )}

        <button
          type="button"
          onClick={run}
          disabled={!file || busy}
          className="btn-primary w-full sm:w-auto"
        >
          {busy ? 'Processing…' : `Make ${width}×${height} at ${targetKb}KB`}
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
                {result.hitTarget ? 'Ready to upload' : 'Closest possible'}
              </h2>
              <p className="mt-0.5 text-sm text-slate-600">
                {result.width} × {result.height} px ·{' '}
                <strong>{formatBytes(result.bytes)}</strong>
                {result.trimmed && ' · blank space trimmed'}
              </p>
            </div>
            <button type="button" onClick={download} className="btn-primary">
              Download
            </button>
          </div>

          {!result.hitTarget && (
            <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
              {width}×{height} pixels cannot fit in {targetKb}KB even at the lowest
              quality. Either the form allows a larger file than you entered, or the
              dimensions are wrong — check the requirement again.
            </p>
          )}

          {preview && (
            <div className="checkerboard mt-4 inline-block rounded-lg border border-slate-200 p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={preview}
                alt="Prepared result"
                width={result.width}
                height={result.height}
                className="max-h-64 w-auto"
              />
            </div>
          )}

          <p className="mt-3 text-xs text-slate-500">
            Shown at actual proportions. Check the face or signature is not cut off
            before uploading — no tool can tell whether the crop landed well.
          </p>
        </div>
      )}
    </div>
  );
}
