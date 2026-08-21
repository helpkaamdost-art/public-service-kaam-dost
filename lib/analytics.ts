/**
 * Usage counting.
 *
 * ## What this is allowed to know
 *
 * This site's entire argument is that your files never leave your device. That
 * claim has to survive contact with analytics, so there is a hard rule here:
 * **nothing derived from the user's file is ever sent.** No filename, no
 * contents, no dimensions of somebody's passport photo.
 *
 * What is sent is what the user *asked for* — which tool, what target size they
 * picked from our own presets, how many pages, and whether we managed it. All
 * of that is our behaviour, not their data.
 *
 * ## Why the "did it finish" event matters more than page views
 *
 * Page views alone are misleading. A page can look successful while every
 * visitor gives up on it. The interesting number is the gap: 500 people opened
 * the 200KB page and 12 actually got a file out. That gap is the only signal
 * that a tool is confusing, too slow on a phone, or quietly broken — and it is
 * invisible without an event fired at the point the job completes.
 *
 * ## Umami rather than the obvious choice
 *
 * Google Analytics is free and would work. It is also ~50KB on a site whose
 * pitch is that it loads fast, and it sits awkwardly next to a privacy promise.
 * Umami is roughly 2KB, sets no cookies, collects no personal data, and — the
 * deciding factor — includes custom events on its free tier, which Vercel's own
 * analytics reserves for paid plans.
 */

/** Set NEXT_PUBLIC_UMAMI_ID to switch tracking on. Unset = no script, no calls. */
export const UMAMI_ID = process.env.NEXT_PUBLIC_UMAMI_ID ?? '';

export const UMAMI_SRC =
  process.env.NEXT_PUBLIC_UMAMI_SRC ?? 'https://cloud.umami.is/script.js';

export const ANALYTICS_ENABLED = UMAMI_ID.length > 0;

/** Event names, kept in one place so the dashboard cannot drift from the code. */
export type ToolEvent =
  | 'compress-image'
  | 'compress-pdf'
  | 'photo-signature'
  | 'edit-pdf-pages'
  | 'build-pdf'
  | 'pdf-to-images';

/**
 * Properties are deliberately restricted to a fixed shape.
 *
 * <p>A loose `Record<string, unknown>` would make it trivial for a later change
 * to pass a filename through without anyone noticing in review. Naming the
 * permitted fields means adding a new one is a deliberate act.
 */
export interface ToolEventData {
  /** The limit the user chose, from our presets — not a property of their file. */
  targetKb?: number;
  /** Whether we actually hit it. The honest half of the funnel. */
  hitTarget?: boolean;
  /** Page or file count, bucketed below rather than sent exactly. */
  count?: number;
  /** Output format, where the tool offers a choice. */
  format?: string;
  /** Which side of a two-way tool was used. */
  direction?: string;
  /** Render resolution, for the PDF-to-image direction. */
  dpi?: number;
}

interface UmamiApi {
  track: (event: string, data?: Record<string, string | number | boolean>) => void;
}

/**
 * Counts are bucketed. "How many pages do people convert" is answerable from
 * ranges; the exact page count of one person's document is a detail about
 * their document, and we have no use for it.
 */
function bucket(n: number): string {
  if (n <= 1) return '1';
  if (n <= 5) return '2-5';
  if (n <= 20) return '6-20';
  if (n <= 50) return '21-50';
  return '50+';
}

/**
 * Records that a job finished.
 *
 * <p>Silent and safe by default: no script loaded, an ad blocker, or a thrown
 * error all end in the same place — nothing recorded and the tool carrying on.
 * Analytics must never be the reason someone's compression fails.
 */
export function trackTool(event: ToolEvent, data: ToolEventData = {}): void {
  if (typeof window === 'undefined' || !ANALYTICS_ENABLED) return;

  const umami = (window as unknown as { umami?: UmamiApi }).umami;
  if (!umami?.track) return;

  const payload: Record<string, string | number | boolean> = {};
  if (data.targetKb !== undefined) payload.target_kb = data.targetKb;
  if (data.hitTarget !== undefined) payload.hit_target = data.hitTarget;
  if (data.count !== undefined) payload.count = bucket(data.count);
  if (data.format) payload.format = data.format;
  if (data.direction) payload.direction = data.direction;
  if (data.dpi !== undefined) payload.dpi = data.dpi;

  try {
    umami.track(event, payload);
  } catch {
    // Blocked, offline, or the script changed shape. Not worth a broken tool.
  }
}
