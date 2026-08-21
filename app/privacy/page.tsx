import type { Metadata } from 'next';
import { SITE } from '@/lib/tools';

/**
 * A privacy page matters more here than on most sites.
 *
 * <p>Every landing page claims "nothing is uploaded". That is an unusually
 * strong claim, it is the main reason to choose this over the established
 * alternatives, and a claim with no page behind it reads as marketing. This
 * page exists to say precisely what is and is not true, including the parts
 * that are less flattering — a theme preference is stored, and a host will see
 * request logs.
 *
 * <p>It is also a practical requirement: ad networks and most listing
 * directories will not accept a site without one.
 */

export const metadata: Metadata = {
  title: 'Privacy',
  description:
    'What KaamDost does and does not collect. Files are processed inside your browser and are never uploaded to a server.',
  alternates: { canonical: `${SITE.url}/privacy` },
};

const UPDATED = 'August 2026';

export default function PrivacyPage() {
  return (
    <article className="max-w-2xl">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
        Privacy
      </h1>
      <p className="mt-2 text-sm text-slate-500">Last updated {UPDATED}</p>

      <div className="mt-8 space-y-8 leading-relaxed text-slate-600">
        <section>
          <h2 className="text-lg font-semibold text-slate-900">
            Your files are never uploaded
          </h2>
          <p className="mt-2">
            Every tool on this site — compressing a PDF, resizing a photo,
            converting between formats — runs entirely inside your browser using
            your own device&rsquo;s processor. Your file is read from your disk,
            worked on in memory, and written back as a download.
          </p>
          <p className="mt-3">
            It is never transmitted to us, because there is nowhere for it to go:
            this site has no server that accepts files, no database and no
            storage. That is also why there is no queue, no daily limit and no
            file size cap.
          </p>
          <p className="mt-3">
            You can verify this rather than take our word for it. Open your
            browser&rsquo;s developer tools, switch to the Network tab, and run any
            tool — you will see no request carrying your file. Disconnecting from
            the internet after the page has loaded works too: the tools keep
            functioning.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-slate-900">
            What is stored on your device
          </h2>
          <p className="mt-2">
            One thing: if you switch between light and dark mode, that choice is
            saved in your browser&rsquo;s local storage so the site remembers it next
            time. It never leaves your device and you can clear it along with your
            browsing data.
          </p>
          <p className="mt-3">
            No accounts, no tracking cookies, no advertising identifiers.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-slate-900">
            What our host can see
          </h2>
          <p className="mt-2">
            Being straightforward about this: like every website, the server that
            delivers these pages records ordinary request logs — the page
            requested, a timestamp, your IP address and your browser&rsquo;s user agent.
            That is how the web works and it applies to the pages themselves, not
            to anything you process with the tools.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-slate-900">
            Metadata is removed as a side effect
          </h2>
          <p className="mt-2">
            When an image is compressed or resized it is re-encoded, and that
            drops the metadata a camera writes — including GPS coordinates,
            device model and timestamp. This is usually welcome when attaching a
            photo to an application, but worth knowing if you were relying on that
            information: keep your original file.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-slate-900">
            If this ever changes
          </h2>
          <p className="mt-2">
            Should analytics or advertising be added later, this page will say so
            plainly and the date above will change. The commitment that your files
            are processed on your own device is not something we intend to alter —
            it is the reason the site is built the way it is.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-slate-900">Contact</h2>
          <p className="mt-2">
            Questions, bug reports, or a form whose size limit we do not handle
            well — write to{' '}
            <a
              href={`mailto:${SITE.email}`}
              className="font-medium text-accent hover:underline"
            >
              {SITE.email}
            </a>
            .
          </p>
        </section>
      </div>
    </article>
  );
}
