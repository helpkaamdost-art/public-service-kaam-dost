import Script from 'next/script';
import { ANALYTICS_ENABLED, UMAMI_ID, UMAMI_SRC } from '@/lib/analytics';

/**
 * Loads the analytics script, and only when one is configured.
 *
 * <p>Returning null when {@code NEXT_PUBLIC_UMAMI_ID} is unset matters for more
 * than tidiness: it means local development and anyone who clones the repo
 * sends nothing anywhere, with no configuration required and no accidental
 * traffic polluting the real numbers.
 *
 * <p>{@code afterInteractive} deliberately, not {@code beforeInteractive}. The
 * script is small, but it is not why anyone came here — the tools should be
 * usable first. Measuring the site must not slow the site.
 *
 * <p>{@code data-do-not-track} makes the script honour the browser's Do Not
 * Track setting. It costs a handful of visits in the dashboard and keeps the
 * promise on the privacy page literally true.
 */
export default function Analytics() {
  if (!ANALYTICS_ENABLED) return null;

  return (
    <Script
      src={UMAMI_SRC}
      data-website-id={UMAMI_ID}
      data-do-not-track="true"
      strategy="afterInteractive"
    />
  );
}
