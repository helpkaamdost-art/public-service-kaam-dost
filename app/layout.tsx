import type { Metadata } from 'next';
import Link from 'next/link';
import Analytics from '@/components/Analytics';
import ThemeToggle from '@/components/ThemeToggle';
import { SITE } from '@/lib/tools';
import './globals.css';

/**
 * Runs before the browser paints anything.
 *
 * Every page here is prerendered as static HTML, which means the markup is
 * written long before we know what this particular visitor prefers. Deciding
 * the theme in React instead would mean the page paints light, hydrates, and
 * *then* turns dark — the white flash that gives away every badly built dark
 * mode, and it is worst on exactly the slow connections this site targets.
 *
 * A blocking script in <head> is the standard fix and the only one that
 * genuinely works: it sets the class while the document is still parsing, so
 * the first paint is already correct. It is deliberately tiny, and wrapped in
 * try/catch because localStorage throws outright in some privacy modes rather
 * than returning null.
 */
const NO_FLASH_SCRIPT = `
(function () {
  try {
    var stored = localStorage.getItem('kaamdost-theme');
    var dark = stored === 'dark' || (stored !== 'light' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches);
    if (dark) {
      document.documentElement.classList.add('dark');
      document.documentElement.style.colorScheme = 'dark';
    }
  } catch (e) {}
})();
`;

/**
 * Google Search Console's verification code, however it was pasted in.
 *
 * <p>Search Console hands you a complete HTML tag and says "copy this". The
 * setting here wants only the code inside it, because Next builds the tag
 * itself — so the natural thing to do produces a tag nested inside a tag, and
 * verification fails with no useful explanation.
 *
 * <p>Rather than document a trap, accept both forms. If the value looks like a
 * meta tag, take the {@code content} attribute out of it; otherwise use it as
 * given. Surrounding whitespace and stray quotes go too, since those come free
 * with any copy and paste.
 *
 * <p>This is the cheaper side of a bad trade: a few lines here, against someone
 * staring at "verification failed" with no idea which of the two plausible
 * things they did was wrong.
 */
function googleVerification(): string | undefined {
  const raw = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim();
  if (!raw) return undefined;

  const fromTag = raw.match(/content\s*=\s*["']([^"']+)["']/i);
  const code = (fromTag ? fromTag[1] : raw).trim().replace(/^["']|["']$/g, '');

  return code.length > 0 ? code : undefined;
}

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: `${SITE.name} — Free Everyday Tools`,
    template: `%s | ${SITE.name}`,
  },
  description:
    'Free browser-based tools for everyday tasks — image compression, PDF conversion, EMI and land unit calculators. Nothing is uploaded to a server.',
  openGraph: {
    type: 'website',
    siteName: SITE.name,
    locale: 'en_IN',
  },
  robots: { index: true, follow: true },
  other: { 'theme-color': '#f8fafc' },
  verification: googleVerification()
    ? { google: googleVerification() }
    : undefined,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: the inline script adds `class="dark"` before
    // React sees the document, so the client's <html> legitimately differs from
    // the server's. This silences that one expected mismatch and nothing else.
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: NO_FLASH_SCRIPT }} />
      </head>
      <body className="flex min-h-screen flex-col">
        <header className="border-b border-slate-200 bg-surface">
          <nav className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
            <Link
              href="/"
              className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-900"
            >
              {/*
                The mark is an image; the wordmark stays as text. The supplied
                horizontal logo has near-black lettering, which would vanish
                against a dark page — and text also stays crisp at any zoom and
                costs nothing to load. Width and height are set so the header
                does not shift as the image arrives.
              */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo-mark.png"
                alt=""
                width={36}
                height={28}
                className="h-7 w-auto"
              />
              <span>
                Kaam<span className="text-accent">Dost</span>
              </span>
            </Link>
            {/*
              A greyed-out "Services" item used to sit here, labelled "coming
              soon". It pointed at the marketplace that has since been parked,
              so it was advertising something that is not coming — and a
              disabled item in a two-item nav is half the navigation doing
              nothing.
            */}
            <div className="flex items-center gap-1 text-sm">
              <Link
                href="/"
                className="rounded-lg px-3 py-1.5 text-slate-600 hover:bg-slate-100"
              >
                All tools
              </Link>
              <ThemeToggle />
            </div>
          </nav>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>

        <footer className="border-t border-slate-200 bg-surface">
          <div className="mx-auto max-w-5xl px-4 py-6 text-sm text-slate-500">
            <p className="font-medium text-slate-700">
              Every tool here runs inside your browser.
            </p>
            <p className="mt-1">
              Your files never leave your device — there is no upload, and no server
              copy to delete.
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
              <Link href="/privacy" className="hover:text-accent hover:underline">
                Privacy
              </Link>
              <a
                href={`mailto:${SITE.email}`}
                className="hover:text-accent hover:underline"
              >
                {SITE.email}
              </a>
            </div>

            <p className="mt-4 text-xs text-slate-400">
              © {new Date().getFullYear()} {SITE.name}. {SITE.tagline}
            </p>
          </div>
        </footer>

        <Analytics />
      </body>
    </html>
  );
}
