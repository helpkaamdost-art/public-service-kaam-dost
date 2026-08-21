'use client';

import { useRef, useState } from 'react';
import { formatBytes } from '@/lib/compress';

/**
 * Shared file picker. Every tool needs the same drag-drop behaviour, and
 * duplicating it four times is how the fourth copy ends up subtly broken.
 *
 * Keyboard accessible on purpose: a div with an onClick is invisible to anyone
 * navigating by tab, which quietly excludes screen-reader users from the whole
 * site.
 */
export default function DropZone({
  accept,
  multiple = false,
  file,
  fileCount,
  onSelect,
  idleTitle,
  idleHint,
}: {
  accept: string;
  multiple?: boolean;
  file?: File | null;
  fileCount?: number;
  onSelect: (files: File[]) => void;
  idleTitle: string;
  idleHint: string;
}) {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function open() {
    inputRef.current?.click();
  }

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={idleTitle}
      onClick={open}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          open();
        }
      }}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        onSelect(Array.from(e.dataTransfer.files ?? []));
      }}
      className={`cursor-pointer rounded-xl border-2 border-dashed p-8 text-center transition
        focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 ${
          dragging
            ? 'border-brand-500 bg-brand-50'
            : 'border-slate-300 bg-surface hover:border-brand-500'
        }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        className="hidden"
        onChange={(e) => {
          onSelect(Array.from(e.target.files ?? []));
          e.target.value = ''; // allows re-selecting the same file
        }}
      />

      {file ? (
        <div>
          <p className="font-medium text-slate-900">{file.name}</p>
          <p className="mt-1 text-sm text-slate-500">
            {formatBytes(file.size)} · click to change
          </p>
        </div>
      ) : fileCount ? (
        <div>
          <p className="font-medium text-slate-900">
            {fileCount} file{fileCount === 1 ? '' : 's'} selected
          </p>
          <p className="mt-1 text-sm text-slate-500">click to add more</p>
        </div>
      ) : (
        <div>
          <p className="font-medium text-slate-900">{idleTitle}</p>
          <p className="mt-1 text-sm text-slate-500">{idleHint}</p>
        </div>
      )}
    </div>
  );
}
