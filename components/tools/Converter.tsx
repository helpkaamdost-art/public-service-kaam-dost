'use client';

import { useState } from 'react';
import PdfBuilder from '@/app/tools/image-to-pdf/PdfBuilder';
import type { ImageFormat } from '@/lib/pdfToImages';
import PdfToImages from './PdfToImages';

/**
 * Direction switch for the two halves of the same job.
 *
 * <p>Converting is inherently two-way, and people arrive knowing only which
 * way round they need it. Putting both behind one control means someone who
 * lands on the wrong page is one click from the right tool rather than back in
 * the search results.
 *
 * <p>Each landing page still opens on its own direction via
 * {@code defaultDirection}, so the page matches the query that brought them
 * there — the dropdown is a correction, not a first decision to make.
 *
 * <p>Switching is intentionally destructive: the underlying components
 * unmount, so files and results are dropped. Carrying a half-built PDF across
 * into a tool that takes one PDF has no sensible meaning, and pretending
 * otherwise would be more confusing than starting clean.
 */

export type Direction = 'to-pdf' | 'to-images';

const OPTIONS: { value: Direction; label: string; caption: string }[] = [
  {
    value: 'to-pdf',
    label: 'Images to PDF',
    caption: 'Combine JPG or PNG files — and existing PDFs — into one document',
  },
  {
    value: 'to-images',
    label: 'PDF to images',
    caption: 'Turn every page of a PDF into a separate JPG or PNG',
  },
];

export default function Converter({
  defaultDirection = 'to-pdf',
  defaultFormat = 'image/jpeg',
}: {
  defaultDirection?: Direction;
  defaultFormat?: ImageFormat;
}) {
  const [direction, setDirection] = useState<Direction>(defaultDirection);
  const active = OPTIONS.find((o) => o.value === direction) ?? OPTIONS[0];

  return (
    <div className="space-y-5">
      <div className="card">
        <label htmlFor="convert-direction" className="label">
          Which way?
        </label>
        <select
          id="convert-direction"
          value={direction}
          onChange={(e) => setDirection(e.target.value as Direction)}
          className="w-full rounded-lg border border-slate-300 bg-surface px-3 py-2.5 text-base font-medium text-slate-900 shadow-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/30 sm:max-w-sm"
        >
          {OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <p className="mt-1.5 text-xs text-slate-500">{active.caption}</p>
      </div>

      {direction === 'to-pdf' ? (
        <PdfBuilder />
      ) : (
        <PdfToImages defaultFormat={defaultFormat} />
      )}
    </div>
  );
}
