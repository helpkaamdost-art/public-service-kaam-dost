'use client';

import { useCallback, useRef, useState } from 'react';
import { trackTool } from '@/lib/analytics';
import { buildPdf, classify, type PageSize, type PdfItem } from '@/lib/pdf';
import { formatBytes } from '@/lib/compress';

let counter = 0;
const nextId = () => `item-${counter++}`;

export default function PdfBuilder() {
  const [items, setItems] = useState<PdfItem[]>([]);
  const [pageSize, setPageSize] = useState<PageSize>('fit');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<[number, number]>([0, 0]);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const addFiles = useCallback((list: FileList | null) => {
    if (!list) return;
    setError(null);

    const accepted: PdfItem[] = [];
    const rejected: string[] = [];

    Array.from(list).forEach((file) => {
      const kind = classify(file);
      if (kind) accepted.push({ id: nextId(), file, kind, rotation: 0 });
      else rejected.push(file.name);
    });

    if (rejected.length) {
      setError(`Skipped ${rejected.length} unsupported file(s): ${rejected.join(', ')}`);
    }
    setItems((prev) => [...prev, ...accepted]);
  }, []);

  function move(index: number, delta: number) {
    setItems((prev) => {
      const next = [...prev];
      const target = index + delta;
      if (target < 0 || target >= next.length) return prev;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function rotate(id: string) {
    setItems((prev) =>
      prev.map((it) =>
        it.id === id
          ? { ...it, rotation: (((it.rotation ?? 0) + 90) % 360) as 0 | 90 | 180 | 270 }
          : it,
      ),
    );
  }

  function remove(id: string) {
    setItems((prev) => prev.filter((it) => it.id !== id));
  }

  async function handleExport() {
    setBusy(true);
    setError(null);
    try {
      const blob = await buildPdf(items, {
        pageSize,
        onProgress: (done, total) => setProgress([done, total]),
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `kaamdost-${Date.now()}.pdf`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);

      trackTool('build-pdf', {
        count: items.length,
        // Merging PDFs and converting photos land on the same tool but are
        // different jobs, and the split decides which one to write pages for.
        direction: items.every((it) => it.kind === 'pdf') ? 'merge' : 'images',
        format: pageSize,
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not build the PDF');
    } finally {
      setBusy(false);
      setProgress([0, 0]);
    }
  }

  const totalBytes = items.reduce((sum, it) => sum + it.file.size, 0);

  return (
    <div className="space-y-5">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          addFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        className={`cursor-pointer rounded-xl border-2 border-dashed p-8 text-center transition ${
          dragging
            ? 'border-brand-500 bg-brand-50'
            : 'border-slate-300 bg-surface hover:border-brand-500'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*,application/pdf"
          multiple
          className="hidden"
          onChange={(e) => {
            addFiles(e.target.files);
            e.target.value = ''; // allow re-adding the same file
          }}
        />
        <p className="font-medium text-slate-900">
          Drop images and PDFs here, or click to choose
        </p>
        <p className="mt-1 text-sm text-slate-500">
          Mix both freely — they combine in the order shown below
        </p>
      </div>

      {items.length > 0 && (
        <div className="card">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold text-slate-900">
              {items.length} file{items.length > 1 ? 's' : ''}
            </h2>
            <span className="text-sm text-slate-500">{formatBytes(totalBytes)}</span>
          </div>

          <ul className="divide-y divide-slate-100">
            {items.map((item, i) => (
              <li key={item.id} className="flex items-center gap-3 py-2.5">
                <span className="w-6 shrink-0 text-sm tabular-nums text-slate-400">
                  {i + 1}
                </span>
                <span
                  className={`shrink-0 rounded px-1.5 py-0.5 text-xs font-medium ${
                    item.kind === 'pdf'
                      ? 'bg-red-50 text-red-700'
                      : 'bg-emerald-50 text-emerald-700'
                  }`}
                >
                  {item.kind === 'pdf' ? 'PDF' : 'IMG'}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm text-slate-800">
                  {item.file.name}
                  {item.rotation ? (
                    <span className="ml-2 text-xs text-slate-400">
                      {item.rotation}°
                    </span>
                  ) : null}
                </span>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => move(i, -1)}
                    disabled={i === 0}
                    aria-label="Move up"
                    className="rounded px-2 py-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    onClick={() => move(i, 1)}
                    disabled={i === items.length - 1}
                    aria-label="Move down"
                    className="rounded px-2 py-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                  >
                    ↓
                  </button>
                  {item.kind === 'image' && (
                    <button
                      type="button"
                      onClick={() => rotate(item.id)}
                      aria-label="Rotate 90 degrees"
                      className="rounded px-2 py-1 text-slate-500 hover:bg-slate-100"
                    >
                      ⟳
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => remove(item.id)}
                    aria-label="Remove"
                    className="rounded px-2 py-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  >
                    ✕
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="card space-y-4">
        <div>
          <span className="label">Page size for images</span>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ['fit', 'Fit to image'],
                ['a4-portrait', 'A4 portrait'],
                ['a4-landscape', 'A4 landscape'],
              ] as [PageSize, string][]
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setPageSize(value)}
                className={`chip ${
                  pageSize === value
                    ? 'border-brand-600 bg-brand-600 text-white'
                    : 'border-slate-300 bg-surface text-slate-700 hover:border-brand-500'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="mt-1.5 text-xs text-slate-500">
            &ldquo;Fit to image&rdquo; keeps every pixel and gives each page the
            photo&rsquo;s own shape. Choose A4 when the result has to be printed.
            Pages inside existing PDFs are never resized.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExport}
          disabled={items.length === 0 || busy}
          className="btn-primary w-full sm:w-auto"
        >
          {busy
            ? `Building… ${progress[0]}/${progress[1]}`
            : `Export PDF (${items.length} file${items.length === 1 ? '' : 's'})`}
        </button>
      </div>

      {error && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          {error}
        </p>
      )}
    </div>
  );
}
