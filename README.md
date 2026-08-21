# KaamDost

Free browser-based tools that hit the **exact file size** a form asks for.
Nothing is uploaded — every tool runs on the user's own device.

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript · Tailwind · pdf-lib · pdf.js
**Status:** builds clean · 39 unit tests passing · 45 routes prerendered as static HTML

```bash
npm install
npm run dev      # http://localhost:3000
npm run build
npm test         # 27 unit tests, no test framework needed
```

---

## The strategy

We are not going to outrank iLovePDF for "compress pdf". They have a decade of
domain authority and we have none.

But nobody properly serves **"compress pdf to 500kb"**, and that is a real query
with real volume. So the site is built as one page per exact search phrase.

Two kinds of page, because people search two ways. Some know the number:

```
/compress-pdf-to-200kb        /compress-image-to-20kb
/compress-pdf-to-500kb        /signature-resize-to-10kb
/compress-pdf-to-1mb          /passport-size-photo-maker
```

Others describe the problem and would never think to look for a KB figure:

```
/pdf-too-big-to-email                  /decrease-image-quality
/compress-pdf-without-losing-quality   /reduce-image-size-in-kb
/compress-scanned-pdf                  /reduce-photo-size
```

Thirty of these, each prerendered, each pre-configured to its target, each with
copy written for that specific situation. `lib/variants.ts` is the registry;
`app/[variant]/page.tsx` renders them.

The second group matters more than it looks. Those phrasings have less
competition precisely because they are awkward, and the intent behind them is
sharper — someone typing "pdf too big to email" has a problem we solve
completely, not a vague interest in PDF software.

**The one rule that makes this work: no templated copy.** Twenty pages generated
from one string with the number swapped is thin content — Google collapses them
into a single result and often demotes the lot. Every `intro` and every FAQ
answer in `variants.ts` is written for its own page. That writing *is* the moat,
not the code.

The same instinct drives the tools themselves: the land converter asks which
state you are in because a bigha is 27,000 sq ft in UP and 6,804 in Uttarakhand,
and every competing converter publishes one number and is wrong for most
visitors. Specificity is the whole strategy.

---

## The tools

| Route | What it does | The interesting part |
|---|---|---|
| `/tools/pdf-compress` | PDF to an exact KB target | Render → re-encode → rebuild, with a two-level search |
| `/tools/image-compress` | Image to an exact KB target | Binary search on quality, then dimension fallback |
| `/tools/photo-signature` | Exact pixels **and** exact KB | Whitespace trim, then fit, then quality search — in that order |
| `/tools/pdf-pages` | Split, delete, rotate | Page previews; kept pages copied losslessly |
| `/tools/image-to-pdf` | Images ⇄ PDF, merge PDFs | One dropdown switches direction; ZIP for multi-page output |
| `/tools/unit-converter` | Land area incl. bigha, katha | State-keyed local units |
| `/tools/emi-calculator` | EMI + amortisation | Last-instalment adjustment closes the balance at zero |
| `/tools/age-calculator` | Exact age | Calendar arithmetic, not millisecond division |

---

## Six problems worth reading the code for

### 1. Hitting an exact size — `lib/compress.ts`, `lib/pdfCompress.ts`

Canvas gives you a *quality* knob, not a *size* knob, and the quality→bytes curve
is different for every image. So the target has to be searched for:

1. **Binary search quality** at full resolution for the highest value that fits.
2. If even minimum quality overshoots, there are too many pixels to carry the
   detail — **downscale a step and repeat.**

Two decisions that matter:

- **Probe the floor first.** Encode once at minimum quality before searching. If
  that still overshoots, no quality search can help — skip straight to fewer
  pixels. Saves ~7 encodes per wasted resolution step.
- **Return the largest result under target, not the smallest possible.** A 49KB
  file for a 50KB limit beats a 12KB one. Most compressors get this backwards.

### 2. Why PDF compression rasterises — `lib/pdfCompress.ts`

A PDF has no quality dial. Real reduction means re-encoding the images inside it,
and there is no way to reach into an arbitrary PDF's object graph from the
browser — pdf-lib can copy and arrange pages, not rewrite their contents. So each
page is rendered via pdf.js, re-encoded as JPEG, and a new PDF is assembled.

Every browser-based PDF compressor does this. The difference here is that the UI
**says so**: text stops being selectable, and there is a "Try lossless first"
button for documents that must stay machine-readable. A tool that silently
destroys the text layer is worse than one that explains the trade-off.

### 3. Dimensions and file size have to be solved together — `lib/photo.ts`

Forms specify both — 200×230 pixels *and* under 50KB. Doing them in two tools
fails either way round: resize after compressing and the re-encode blows the
budget; compress before resizing and you spend the budget on pixels that get
thrown away. The order that works is **crop → resize → search quality**.

Signatures get a whitespace trim first. A photographed signature is typically 80%
blank paper; cropping to the ink often halves the size before any compression.

### 4. Keeping 1.6MB of libraries off the critical path — `lib/pdflib.ts`, `lib/pdfjs.ts`

pdf-lib (~400KB) and pdf.js (~1.2MB) were being pulled into the initial bundle,
putting first-load JS on the compress page at **1,004KB**. Both are now behind
dynamic imports that resolve on first use — the moment the user picks a file,
which is time they are spending anyway.

| Route | Before | After |
|---|---|---|
| `/tools/pdf-compress` | 1,004 KB | **573 KB** (177 KB gzip) |
| `/compress-pdf-to-200kb` | 1,004 KB | **591 KB** (181 KB gzip) |

Every route now sits at 171–186 KB gzipped, which is framework baseline.

### 5. Eighty lines instead of a 100KB dependency — `lib/zip.ts`

Converting a 30-page PDF produces 30 images, and triggering 30 downloads does
not work: browsers throttle rapid successive downloads and silently drop most
of them. The user gets eleven files and no explanation. One archive is the
answer.

JSZip does this in three lines and costs roughly 100KB — a poor trade on a site
whose whole argument is that it loads fast on a phone. The alternative is short
because the hard part is not needed: ZIP's complexity is deflate, and we are
archiving JPEGs and PNGs, which are already compressed. Deflating them again
saves under 1% for real CPU time. Every entry is **stored** uncompressed, which
leaves header layout and a CRC-32.

The interesting part is how it is tested. Nine tests check our bytes against our
own reading of the spec — and if we misread the spec, they agree with the
mistake. So two more hand the archive to Python's `zipfile` and assert that
every CRC verifies and that binary content comes back byte-identical. Only the
independent implementation can catch a shared assumption.

### 6. Dark mode without touching 350 class names — `globals.css`, `tailwind.config.ts`

The obvious approach is a `dark:` variant on every colour utility. There were
about 350 of them, which is 350 chances to miss one, and a permanent tax on
every component written afterwards.

Instead the palette resolves through CSS custom properties, so `slate-900`
*is* a variable and dark mode is one block of CSS. Two consequences:

- **The scale inverts rather than darkening.** `slate-900` is near-black in
  light and near-white in dark, because it is used for headings and headings
  must contrast with the page either way. Read the numbers as prominence, not
  darkness.
- **Values are RGB channels, not hex**, which is what keeps alpha modifiers
  like `bg-slate-900/70` working.

Three things genuinely must not follow the swap, and each has its own token:
the sample code block (dark in both themes), the checkerboard behind
transparent images, and the page-number badge that sits on a white PDF
thumbnail — inverting that one would have put white text on white paper.

The first paint problem is separate. Every page is prerendered, so the HTML is
written before we know what the visitor prefers; deciding in React means the
page paints light, hydrates, then turns dark. A 362-byte blocking script in
`<head>` sets the class while the document is still parsing, which is the only
approach that actually removes the flash.

**Contrast is verified, not eyeballed.** Computing WCAG ratios across both
themes caught two real failures: brand text at 2.83:1 on dark cards, and — a
pre-existing bug — Tailwind's own `slate-400` at 2.56:1 on white, used for
file sizes and dimensions. The brand one could not be fixed by adjusting one
value, because `bg-brand-600` needs to be dark enough for white text while
`text-brand-600` needs to be light enough to read on a dark card. Those pull
opposite ways, so brand-coloured text got its own `accent` token. All 32 pairs
now pass AA.

---

## Architecture notes

**Server/client split.** Each page is a server component owning metadata,
JSON-LD, prose and FAQ, wrapping a client component that carries only tool logic.
SEO content ships in the static HTML; no marketing copy reaches the JS bundle.

**Two registries drive everything.** `lib/tools.ts` and `lib/variants.ts` feed the
home page, per-page metadata, internal links and the sitemap. A page cannot exist
without appearing in the sitemap, or linger in it after removal.

**Pure logic is separate from React.** `finance.ts`, `dates.ts` and `units.ts`
have no DOM or React imports, so they are tested with `node --test` and no build
step.

**Static by default.** All 31 routes prerender at build time. Variants are
self-canonical — canonicalising them to their parent tool would tell Google to
drop them, defeating the point.

## Considered and rejected

- **Server-side processing** (sharp, Ghostscript) — better compression ratios,
  but the privacy claim is the differentiator on pages where people upload
  identity documents. Not worth trading.
- **Word/Excel → PDF in the browser** — high search volume, but fidelity on real
  `.docx` files is poor. Tables and headers break. Shipping it badly costs more
  trust than not shipping it.
- **A local services marketplace** — built and parked in `backend/`. It was an
  idea in search of a user: someone searching "compress pdf to 200kb" wants that
  done in ten seconds, not a directory of electricians.
- **JSZip** — see above. ~100KB for a feature most visitors never touch, when
  store-only ZIP is eighty testable lines.
- **Jest or Vitest** — Node 22's runner handles TypeScript natively. One
  constraint worth knowing: it strips types rather than compiling them, so
  constructor parameter properties and enums do not run.
- **A charting library for the EMI donut** — that is one `<circle>` with a
  `stroke-dashoffset`. Recharts would have been ~90KB for it.

---

## Deploy

Step-by-step instructions, written for someone who has not done this before,
are in **[DEPLOY.md](./DEPLOY.md)**. The short version:

```bash
git push          # to GitHub
                  # then import the repo at vercel.com — free tier, no card
```

`NEXT_PUBLIC_SITE_URL` can be left unset. `SITE.url` falls back to the
production address Vercel supplies, so canonicals and the sitemap are correct
without configuration — which matters, because a canonical tag pointing at a
domain you do not own tells Google to index that one instead and takes the
whole site out of the results. Obviously wrong (`localhost`) is safer than
plausibly wrong, because plausibly wrong ships.

After deploying, submit `sitemap.xml` in Google Search Console. Prerendered
pages do nothing until they are discovered.

## Analytics

Off unless `NEXT_PUBLIC_UMAMI_ID` is set — no script loads, no requests are
made, and a clone of this repo sends nothing anywhere.

Umami rather than the obvious choice: Google Analytics is ~50KB on a site whose
pitch is that it loads fast, and sits awkwardly beside a privacy promise. Umami
is ~2KB, cookieless, honours Do Not Track, and — the deciding factor — includes
custom events on its free tier, which Vercel's own analytics reserves for paid
plans. Custom events are the whole point here.

**Page views alone would be misleading.** A page can look successful while
every visitor gives up on it. Each tool fires an event when a job *completes*,
so the gap between 500 views and 12 completions is visible — and that gap is the
only signal that a tool is confusing, too slow on a phone, or quietly broken.

`lib/analytics.ts` enforces the boundary: the event payload is a named
interface, not a loose record, so nothing derived from the user's file can be
added without a deliberate edit. Counts are bucketed. What is sent is what the
user *asked for* — the preset they picked, whether we hit it — never anything
about their document.

## Housekeeping

- `backend/` is the parked Spring Boot marketplace. It does not build as part of
  this project and has no effect on the site.
- `docs/` holds the original planning document, kept for history. It describes
  the marketplace direction that was later abandoned.
