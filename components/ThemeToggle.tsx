'use client';

import { useEffect, useState } from 'react';

/**
 * Light/dark switch.
 *
 * <p>Three details make this behave the way people expect:
 *
 * <p><b>It starts on your system setting.</b> A visitor whose phone is in dark
 * mode should not be handed a white page and told to go and find a switch. The
 * stored preference only exists once someone has actually chosen, so
 * {@code null} means "follow the system" rather than "light".
 *
 * <p><b>It keeps following the system until you overrule it.</b> If no choice
 * has been stored, the OS switching to dark at sunset switches the page too.
 * After an explicit choice, that listener stops applying — you asked for light,
 * so light is what you get.
 *
 * <p><b>It renders a placeholder until mounted.</b> The server has no idea
 * which theme this browser wants, so rendering the real icon during SSR would
 * produce markup that disagrees with the client and React would complain. The
 * placeholder occupies the same space, so nothing shifts when it resolves.
 */

const STORAGE_KEY = 'kaamdost-theme';

type Theme = 'light' | 'dark';

function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle('dark', theme === 'dark');
  document.documentElement.style.colorScheme = theme;

  // Keeps the mobile browser's own chrome in step with the page.
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', theme === 'dark' ? '#0f172a' : '#f8fafc');
}

export default function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>('light');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // The inline script in the layout has already set the class before paint;
    // read back from it rather than recomputing and risking a disagreement.
    setTheme(document.documentElement.classList.contains('dark') ? 'dark' : 'light');
    setMounted(true);
  }, []);

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const onSystemChange = (event: MediaQueryListEvent) => {
      // An explicit choice outranks the system. Reading storage at event time
      // rather than closing over it means a choice made in another tab is
      // respected here too.
      let stored: string | null = null;
      try {
        stored = window.localStorage.getItem(STORAGE_KEY);
      } catch {
        // Private mode and blocked cookies both throw. Following the system is
        // a perfectly good fallback.
      }
      if (stored === 'light' || stored === 'dark') return;

      const next: Theme = event.matches ? 'dark' : 'light';
      setTheme(next);
      applyTheme(next);
    };

    media.addEventListener('change', onSystemChange);
    return () => media.removeEventListener('change', onSystemChange);
  }, []);

  function toggle() {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    applyTheme(next);

    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Storage can be unavailable. The theme still changes for this visit;
      // it simply will not be remembered, which is better than failing.
    }
  }

  if (!mounted) {
    // Same footprint as the button, so the header does not jump.
    return <span aria-hidden className="block h-9 w-9" />;
  }

  const goingDark = theme === 'light';

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={theme === 'dark'}
      aria-label={goingDark ? 'Switch to dark mode' : 'Switch to light mode'}
      title={goingDark ? 'Switch to dark mode' : 'Switch to light mode'}
      className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
    >
      {goingDark ? <MoonIcon /> : <SunIcon />}
    </button>
  );
}

/* Inline SVGs rather than an icon package — two glyphs is not worth a
   dependency, and these ship as part of the component's own markup. */

function MoonIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
      aria-hidden
    >
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
      aria-hidden
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </svg>
  );
}
