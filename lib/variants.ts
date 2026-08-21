/**
 * Query-variant pages.
 *
 * The strategy in one line: we will never outrank iLovePDF for "compress pdf",
 * but nobody properly serves "compress pdf to 500kb" — so each specific query
 * gets its own real page, pre-configured, with copy written for that exact
 * situation.
 *
 * Two rules, both non-negotiable:
 *
 *  1. NO TEMPLATED COPY. Every `intro` and every FAQ answer below is written
 *     for its own page. Twenty pages generated from one string with the number
 *     swapped is textbook thin content — Google collapses them into one result
 *     and often demotes the lot. The uniqueness is the entire point.
 *
 *  2. NO INVENTED SPECS. Where a page cites a form requirement it is described
 *     as "commonly required" and the user is told to check their own portal.
 *     Exam bodies change these between sessions, and a confidently wrong number
 *     on a page someone trusts is worse than no page at all.
 */

export interface VariantPreset {
  targetKb?: number;
  widthPx?: number;
  heightPx?: number;
  mode?: 'signature' | 'photo' | 'free';
  pdfAction?: 'split' | 'delete' | 'rotate';
  /** Which way the converter opens. Both directions stay reachable. */
  direction?: 'to-pdf' | 'to-images';
  imageFormat?: 'image/jpeg' | 'image/png';
}

export interface VariantFaq {
  q: string;
  a: string;
}

export interface ToolVariant {
  /** Root-level URL segment: kaamdost.in/<slug> */
  slug: string;
  /** Which tool component renders this page. */
  tool:
    | 'image-compress'
    | 'pdf-compress'
    | 'photo-signature'
    | 'pdf-pages'
    | 'convert';
  h1: string;
  seoTitle: string;
  metaDescription: string;
  keywords: string[];
  preset: VariantPreset;
  intro: string;
  faq: VariantFaq[];
}

// ---------------------------------------------------------------------------
// PDF size targets
// ---------------------------------------------------------------------------

const PDF_VARIANTS: ToolVariant[] = [
  {
    slug: 'compress-pdf-to-100kb',
    tool: 'pdf-compress',
    h1: 'Compress PDF to 100KB',
    seoTitle: 'Compress PDF to 100KB Online — Free, No Upload',
    metaDescription:
      'Reduce any PDF to under 100KB directly in your browser. No signup, no watermark, and the file never leaves your device.',
    keywords: ['compress pdf to 100kb', 'reduce pdf size 100kb', 'pdf 100kb converter'],
    preset: { targetKb: 100 },
    intro:
      '100KB is one of the tightest limits you will meet, and it is usually attached to a single-page upload — a caste or income certificate, a marksheet, one page of an application. Multi-page documents rarely survive it with readable text. If your PDF is more than two pages, split it first and upload the pages separately where the form allows it.',
    faq: [
      {
        q: 'My 10-page PDF will not reach 100KB. Is something broken?',
        a: 'No — 10KB per page is below what legible scanned text needs. The tool will tell you the smallest size it could reach rather than silently producing an unreadable file. Splitting the document and compressing each page on its own is the realistic path.',
      },
      {
        q: 'Will the text still be selectable?',
        a: 'Not at this size. Reaching 100KB requires re-encoding each page as an image, which removes the text layer. For a document that a human will read, that is fine. For one that gets parsed automatically, ask for a higher limit.',
      },
    ],
  },
  {
    slug: 'compress-pdf-to-200kb',
    tool: 'pdf-compress',
    h1: 'Compress PDF to 200KB',
    seoTitle: 'Compress PDF to 200KB Online — Free Browser Tool',
    metaDescription:
      'Bring a PDF under the 200KB limit used by many Indian application portals. Runs offline in your browser — nothing is uploaded.',
    keywords: ['compress pdf to 200kb', 'pdf size reducer 200kb', 'reduce pdf below 200kb'],
    preset: { targetKb: 200 },
    intro:
      '200KB is the most common document limit on Indian recruitment and university portals. It is generous enough that a two or three page scan usually survives with readable text, which is why so many forms settle on it. Most PDFs that fail this limit are failing because they were scanned at 600 DPI when 200 would have done.',
    faq: [
      {
        q: 'Why is my scanned PDF so much bigger than a typed one?',
        a: 'A typed PDF stores letters as instructions. A scan stores a photograph of the page, often at a resolution far higher than anyone will read it at. That is why a one-page scan can be 4MB while a 40-page typed document is 300KB.',
      },
      {
        q: 'The portal rejected my file even though it is under 200KB.',
        a: 'Check the page-count and dimension rules too. Several portals cap size and pages and require A4. Some also reject files whose name contains spaces or special characters.',
      },
    ],
  },
  {
    slug: 'compress-pdf-to-300kb',
    tool: 'pdf-compress',
    h1: 'Compress PDF to 300KB',
    seoTitle: 'Compress PDF to 300KB — Free Online PDF Size Reducer',
    metaDescription:
      'Shrink a PDF to fit a 300KB upload limit without losing readability. Free, no account, processed entirely on your device.',
    keywords: ['compress pdf to 300kb', 'pdf 300kb', 'reduce pdf file size 300kb'],
    preset: { targetKb: 300 },
    intro:
      '300KB is a comfortable limit. Most three to five page scans reach it while staying clearly legible, and you rarely need to drop resolution far enough to blur small print. If your file is only slightly over, the tool will barely touch the quality — it aims to land just under your limit rather than crushing the file as small as it can.',
    faq: [
      {
        q: 'Does compressing twice make the file smaller?',
        a: 'It makes it worse. Each pass re-encodes an already-degraded image, so you lose detail without a matching size gain. Always start again from the original.',
      },
      {
        q: 'Can I compress a PDF that has a password?',
        a: 'Only if it opens without one. A PDF that demands a password before it will display cannot be read by the browser, so it cannot be compressed here. Remove the password first using the software that applied it.',
      },
    ],
  },
  {
    slug: 'compress-pdf-to-500kb',
    tool: 'pdf-compress',
    h1: 'Compress PDF to 500KB',
    seoTitle: 'Compress PDF to 500KB Online Free — No Upload Needed',
    metaDescription:
      'Reduce a PDF to under 500KB in your browser. Handles multi-page scans well and keeps text readable. No signup or watermark.',
    keywords: ['compress pdf to 500kb', 'reduce pdf to 500kb', 'pdf compressor 500kb'],
    preset: { targetKb: 500 },
    intro:
      '500KB is roughly where a ten-page scanned document stops being a fight. At this limit you can usually keep enough resolution that stamps, signatures and small footnote text stay legible — the things that get an application sent back when they blur. It is the limit most bank and insurance document uploads use.',
    faq: [
      {
        q: 'How many pages fit in 500KB?',
        a: 'For a typical scan, ten to fifteen pages remain readable. Pages that are mostly text compress well; pages with photographs, coloured letterheads or watermark backgrounds cost several times more each.',
      },
      {
        q: 'Should I scan in colour or black and white?',
        a: 'Greyscale is usually the sweet spot for documents — far smaller than colour, and unlike pure black-and-white it does not destroy faint pen strokes or light stamps. Only scan in colour when the colour itself carries meaning.',
      },
    ],
  },
  {
    slug: 'compress-pdf-to-1mb',
    tool: 'pdf-compress',
    h1: 'Compress PDF to 1MB',
    seoTitle: 'Compress PDF to 1MB Online — Free and Private',
    metaDescription:
      'Get a PDF under the 1MB limit while keeping it sharp. Works entirely in your browser with no upload and no file size cap.',
    keywords: ['compress pdf to 1mb', 'reduce pdf size to 1mb', 'pdf under 1mb'],
    preset: { targetKb: 1024 },
    intro:
      'A 1MB ceiling is forgiving enough that quality is rarely the problem — the usual culprit is a phone-camera scan, where every page is a 4MB photograph. Compressing to 1MB typically costs you nothing you would notice on screen, and the result still prints cleanly.',
    faq: [
      {
        q: 'Is 1MB the same as 1000KB or 1024KB?',
        a: 'It depends who is asking. This tool uses 1MB = 1024KB, which is what most upload validators check. If a portal is strict about 1000KB, set a custom target of 1000 instead.',
      },
      {
        q: 'My file is 1.1MB and I only need to lose a little.',
        a: 'That is the easy case. The tool searches for the highest quality that still fits, so a file just over the line comes out visually identical to the original.',
      },
    ],
  },
  {
    slug: 'compress-pdf-to-2mb',
    tool: 'pdf-compress',
    h1: 'Compress PDF to 2MB',
    seoTitle: 'Compress PDF to 2MB — Free Online Tool, No Signup',
    metaDescription:
      'Reduce a large PDF to fit a 2MB email or upload limit. Browser-based, private, and free with no page limit.',
    keywords: ['compress pdf to 2mb', 'reduce pdf to 2mb', 'pdf email attachment size'],
    preset: { targetKb: 2048 },
    intro:
      '2MB is usually an email or portal attachment ceiling rather than a form requirement, so the goal is simply to get under it without visible loss. Long scanned reports and photo-heavy documents are the ones that need this; text-only PDFs almost never exceed it in the first place.',
    faq: [
      {
        q: 'Would splitting the PDF be better than compressing it?',
        a: 'Often, yes. If the recipient only needs certain pages, sending those pages at full quality beats sending everything degraded. Use the page tool to pull out what matters first.',
      },
      {
        q: 'Why did my file barely shrink?',
        a: 'It was probably already efficiently encoded — a PDF exported directly from Word or a modern scanner app has little slack. There is no compression left to find in a file that is already optimal.',
      },
    ],
  },

  // --- phrasing and intent variants, not size targets -----------------------

  {
    slug: 'reduce-pdf-file-size',
    tool: 'pdf-compress',
    h1: 'Reduce PDF File Size',
    seoTitle: 'Reduce PDF File Size Online — Free, Nothing Uploaded',
    metaDescription:
      'Make a PDF smaller without sending it anywhere. Choose the exact size you need in KB or MB and the file is rebuilt in your browser.',
    keywords: [
      'reduce pdf file size',
      'pdf size reducer',
      'make pdf smaller',
      'shrink pdf online',
    ],
    preset: { targetKb: 500 },
    intro:
      'Before compressing, it is worth knowing why the file is large, because the fix differs. A PDF full of typed text is almost never the problem — those are tiny. Size comes from three places: scanned pages stored as photographs, embedded images at higher resolution than anyone will view them, and fonts embedded in full rather than subset. Only the first two can be fixed from a browser, and both are fixed the same way: fewer pixels, encoded more efficiently.',
    faq: [
      {
        q: 'How much smaller can I expect it to get?',
        a: 'A phone-camera scan often drops by 90% with no visible change, because it was stored at a resolution far beyond what anyone reads at. A PDF exported from Word may not shrink at all — there is nothing wasteful in it to remove. The tool tells you the result either way rather than pretending.',
      },
      {
        q: 'Is there a file size limit?',
        a: 'No server limit, because there is no server. The practical ceiling is your device memory — each page is rendered before being re-encoded, so a 500-page document on an older phone may run out of room. Splitting it first is the workaround.',
      },
    ],
  },
  {
    slug: 'compress-pdf-without-losing-quality',
    tool: 'pdf-compress',
    h1: 'Compress a PDF Without Losing Quality',
    seoTitle: 'Compress PDF Without Losing Quality — The Honest Version',
    metaDescription:
      'Truly lossless PDF compression exists, but it saves less than most sites imply. Try the lossless pass first, then decide if you need more.',
    keywords: [
      'compress pdf without losing quality',
      'lossless pdf compression',
      'reduce pdf size without quality loss',
    ],
    preset: { targetKb: 500 },
    intro:
      'This deserves a straight answer, because most pages promising it are not giving one. Genuinely lossless PDF compression is real — you can strip metadata, drop orphaned objects and re-serialise the file more tightly — but on a normal document it recovers a few percent, not the 80% people arrive here hoping for. Anything beyond that means re-encoding the images inside, which is by definition a loss. Start with the lossless pass below. If it gets you under your limit, stop there.',
    faq: [
      {
        q: 'So is "lossless PDF compression" a lie?',
        a: 'Not a lie, but usually oversold. It is real and it is worth trying first — files exported by badly behaved software can carry a surprising amount of dead weight. It just will not turn 8MB into 200KB. Any tool that does that has re-encoded your images, whether or not it says so.',
      },
      {
        q: 'What actually gets lost when I compress further?',
        a: 'Two things. Fine detail in the images, which you may not notice at all if the source was over-scanned. And the text layer, which stops being selectable or searchable, because each page becomes a picture of itself. The second one matters more and is the one nobody mentions.',
      },
      {
        q: 'How do I keep the text searchable?',
        a: 'Use the lossless pass, or ask for a higher size limit. Once a page is rasterised the text can only come back through OCR, which is a fresh guess at the characters rather than the original data. Better not to lose it in the first place.',
      },
    ],
  },
  {
    slug: 'compress-scanned-pdf',
    tool: 'pdf-compress',
    h1: 'Compress a Scanned PDF',
    seoTitle: 'Compress Scanned PDF Online — Free Scanner Output Reducer',
    metaDescription:
      'Scanned documents are photographs of pages, which is why they are huge. Shrink one to any target size, with a greyscale option that helps a lot.',
    keywords: [
      'compress scanned pdf',
      'reduce scanned document size',
      'scanned pdf too large',
      'scan size reducer',
    ],
    preset: { targetKb: 500 },
    intro:
      'A scanned PDF is not really a document — it is a stack of photographs with a PDF wrapper. That single fact explains everything about it: why one page can outweigh a hundred typed ones, why the text cannot be selected, and why it compresses so dramatically. Most scans arrive here at 300 or 600 DPI in full colour when 150 DPI greyscale would be indistinguishable to the person reading it. Turning on greyscale below is usually the biggest single win.',
    faq: [
      {
        q: 'Will greyscale make my document look worse?',
        a: 'For a black-ink-on-white-paper document, almost never, and it typically cuts the size by half or more. The exception is anything where colour carries meaning — a stamp that must be shown as red, a highlighted passage, a colour photograph on an identity card. Leave it off for those.',
      },
      {
        q: 'My scan is sideways and huge. Which do I fix first?',
        a: 'Rotate first, then compress. Rotating is a lossless change written into the page object, so doing it afterwards would mean re-saving a file you had just carefully tuned to a size limit.',
      },
      {
        q: 'Should I re-scan at a lower setting instead?',
        a: 'If the original is still to hand, yes — that is strictly better than compressing. Scanning at 150–200 DPI in greyscale produces a small file with no degradation at all, because the detail was never captured and then thrown away.',
      },
    ],
  },
  {
    slug: 'pdf-too-big-to-email',
    tool: 'pdf-compress',
    h1: 'PDF Too Big to Email',
    seoTitle: 'PDF Too Big to Email? Shrink It Here — Free, No Upload',
    metaDescription:
      'Attachment bounced or refused to send? Get your PDF safely under the limit, allowing for the encoding overhead most people forget.',
    keywords: [
      'pdf too big to email',
      'pdf attachment too large',
      'reduce pdf for email',
      'email attachment size limit',
    ],
    preset: { targetKb: 5120 },
    intro:
      'There is a detail behind most bounced attachments that almost nobody mentions: email cannot carry raw binary, so every attachment is re-encoded on the way out and grows by roughly a third. A 24MB file arrives at the server as about 32MB and fails a 25MB limit it appeared to pass. Whatever ceiling you have been given, aim comfortably below it — the 5MB default here clears essentially every corporate mail server.',
    faq: [
      {
        q: 'What are the actual limits?',
        a: 'Gmail and Outlook.com are commonly cited at 25MB and 20MB, but the number that stops you is usually the recipient\'s server, not yours, and corporate systems are often set to 10MB. Since you cannot see their setting, sending small is the only reliable strategy.',
      },
      {
        q: 'Would a shared link be better?',
        a: 'For anything genuinely large, yes — upload it to a drive and send the link. Attachments are copied into every mailbox they touch, which is why administrators cap them. A link also lets you fix a mistake without sending a correction.',
      },
      {
        q: 'It sent fine but the recipient says it never arrived.',
        a: 'Large attachments are a common trigger for spam filtering and quarantine, especially from an unfamiliar sender. A smaller file is less likely to be held. If it keeps happening, send a link and ask them to confirm.',
      },
    ],
  },
];

// ---------------------------------------------------------------------------
// Image size targets
// ---------------------------------------------------------------------------

const IMAGE_VARIANTS: ToolVariant[] = [
  {
    slug: 'compress-image-to-20kb',
    tool: 'image-compress',
    h1: 'Compress Image to 20KB',
    seoTitle: 'Compress Image to 20KB Online — Free Photo Size Reducer',
    metaDescription:
      'Reduce any JPG or PNG to under 20KB for exam and government form uploads. Runs in your browser — your photo is never uploaded.',
    keywords: ['compress image to 20kb', 'photo 20kb', 'resize image to 20kb for form'],
    preset: { targetKb: 20 },
    intro:
      '20KB is a photograph limit, not a document one. It turns up on exam application forms for the candidate photo, and it is tight enough that the source matters: a cropped headshot reaches 20KB looking fine, while a full-length photo cropped down by the portal will look rough. Crop to head and shoulders before compressing, not after.',
    faq: [
      {
        q: 'My face looks blocky at 20KB.',
        a: 'The image almost certainly has more pixels than 20KB can carry. Crop tightly to head and shoulders first — fewer pixels means each one gets more data, and a tight 400×500 crop looks far better than a full photo squeezed to the same size.',
      },
      {
        q: 'Does the form also specify pixel dimensions?',
        a: 'Frequently. Many exam portals give both a size range and exact pixel dimensions. If yours does, use the photo and signature tool instead — it hits both at once.',
      },
    ],
  },
  {
    slug: 'compress-image-to-50kb',
    tool: 'image-compress',
    h1: 'Compress Image to 50KB',
    seoTitle: 'Compress Image to 50KB — Free Online, No Watermark',
    metaDescription:
      'Bring a photo under 50KB for online form uploads without visible quality loss. Free, private, no account required.',
    keywords: ['compress image to 50kb', 'reduce photo size to 50kb', 'jpg 50kb'],
    preset: { targetKb: 50 },
    intro:
      '50KB is the most requested photo size on Indian application forms, and it is a genuinely workable one — a properly cropped passport-style photo at 50KB still shows facial detail clearly. Most people only struggle because they upload a 4MB phone photo straight from the camera roll.',
    faq: [
      {
        q: 'JPG or PNG for a form photo?',
        a: 'JPG, essentially always. PNG is lossless, which means a photograph stored as PNG is many times larger for no visible benefit, and some portals reject PNG outright. Keep PNG for logos and screenshots.',
      },
      {
        q: 'Will the tool go well under 50KB?',
        a: 'No, and that is deliberate. It searches for the largest file that still fits your limit, so you get something close to 49KB rather than 12KB. Staying near the ceiling keeps the most detail.',
      },
    ],
  },
  {
    slug: 'compress-image-to-100kb',
    tool: 'image-compress',
    h1: 'Compress Image to 100KB',
    seoTitle: 'Compress Image to 100KB Online Free — No Upload',
    metaDescription:
      'Resize and compress any image to under 100KB in your browser. Supports JPG, PNG and WebP with no signup or watermark.',
    keywords: ['compress image to 100kb', 'photo 100kb', 'reduce jpg to 100kb'],
    preset: { targetKb: 100 },
    intro:
      '100KB is roomy for a form photo and tight for a document scan, which is why it shows up in both contexts. At this size a photograph keeps its detail almost entirely; a scanned page of text will need its resolution dropped, so check the small print is still readable before you submit.',
    faq: [
      {
        q: 'Can I compress several images at once?',
        a: 'Not yet — one at a time. Batch handling is worth building, but doing it properly means running the search in a worker so the page stays responsive, rather than freezing the tab on the fifth file.',
      },
      {
        q: 'Does compressing remove EXIF data like location?',
        a: 'Yes. Re-encoding through the canvas drops all metadata, including GPS coordinates and camera model. That is a useful side effect when you are attaching a photo to a public application.',
      },
    ],
  },
  {
    slug: 'compress-image-to-200kb',
    tool: 'image-compress',
    h1: 'Compress Image to 200KB',
    seoTitle: 'Compress Image to 200KB — Free Online Image Compressor',
    metaDescription:
      'Reduce photos to under 200KB while keeping them sharp. Entirely browser-based, so nothing is sent to a server.',
    keywords: ['compress image to 200kb', 'reduce image size 200kb', 'photo under 200kb'],
    preset: { targetKb: 200 },
    intro:
      '200KB is enough that a high-resolution photo stays genuinely sharp — this is the limit where compression stops being a compromise. It commonly appears for document photographs: a picture of a marksheet or certificate rather than a scan of one.',
    faq: [
      {
        q: 'Photograph of a document, or a scan?',
        a: 'A scan every time, if you have the option. Scans are evenly lit, square to the page and compress far better. A photo carries shadows, perspective distortion and background, all of which cost file size and none of which the reader wants.',
      },
      {
        q: 'What resolution should I aim for?',
        a: 'For anything read on screen, 150 DPI is plenty and 300 DPI is the practical ceiling for print. Scanning at 600 DPI produces a file four times larger than 300 with no visible improvement on a certificate.',
      },
    ],
  },
  {
    slug: 'compress-image-to-500kb',
    tool: 'image-compress',
    h1: 'Compress Image to 500KB',
    seoTitle: 'Compress Image to 500KB Online — Free and Private',
    metaDescription:
      'Get any image under 500KB with almost no visible quality loss. Free browser tool, no upload, no watermark.',
    keywords: ['compress image to 500kb', 'reduce photo to 500kb', 'image under 500kb'],
    preset: { targetKb: 500 },
    intro:
      '500KB is generous enough that compression is effectively invisible — you are trimming waste rather than sacrificing quality. This limit usually comes from email attachments, website uploads or portals that accept full-resolution document photographs.',
    faq: [
      {
        q: 'Should I use WebP instead of JPG here?',
        a: 'For a website, yes — WebP is roughly 25% smaller at matching quality. For any form or portal upload, stick with JPG. Support is not universal and a rejected file costs you far more than the saved bytes.',
      },
      {
        q: 'My image is 480KB already. Is there any point?',
        a: 'Little. If you are already under the limit, leave it alone. Compressing a file that already fits only loses information for no gain.',
      },
    ],
  },
  {
    slug: 'compress-image-to-1mb',
    tool: 'image-compress',
    h1: 'Compress Image to 1MB',
    seoTitle: 'Compress Image to 1MB Online — Free, No Quality Loss Visible',
    metaDescription:
      'Bring a large photo under 1MB while keeping it sharp enough to print. Free browser tool with no upload and no watermark.',
    keywords: ['compress image to 1mb', 'photo under 1mb', 'reduce image to 1mb'],
    preset: { targetKb: 1024 },
    intro:
      'At 1MB you are not really compressing a photograph so much as removing the excess. A modern phone writes 4–8MB per shot because it captures far more detail than any screen displays, and cutting that to 1MB is invisible at normal viewing size while still holding up to a 6×4 print. This is the limit worth using whenever a form or website allows it.',
    faq: [
      {
        q: 'Will a 1MB photo still print well?',
        a: 'At postcard size, yes, comfortably. For a large print the constraint is pixel dimensions rather than file size — 1MB of well-encoded JPEG at 2000×1500 prints far better than 1MB at 6000×4000, because the second is spread too thin.',
      },
      {
        q: 'Why is my PNG screenshot bigger than a photo?',
        a: 'PNG stores every pixel exactly, which is ideal for sharp edges and text but wasteful for photographic detail. Saving a photograph as PNG can easily produce a file ten times larger than the equivalent JPEG with nothing gained.',
      },
    ],
  },

  // --- phrasing and intent variants, not size targets -----------------------

  {
    slug: 'reduce-image-size-in-kb',
    tool: 'image-compress',
    h1: 'Reduce Image Size in KB',
    seoTitle: 'Reduce Image Size in KB Online — Type the Exact Number',
    metaDescription:
      'Enter the exact KB limit your form asks for and get a file that lands just under it. Free, private, works on JPG, PNG and WebP.',
    keywords: [
      'reduce image size in kb',
      'image size reducer in kb',
      'resize image in kb online',
      'photo size reducer kb',
    ],
    preset: { targetKb: 100 },
    intro:
      'Most compressors hand you a quality slider and let you guess. That is backwards for anyone filling in a form, because the form specifies kilobytes and the slider does not. Type your number below and the tool searches for the setting that produces it — trying a quality, measuring the result, and narrowing down until it lands just under your limit rather than far beneath it.',
    faq: [
      {
        q: 'Why does a quality slider not give me a size?',
        a: 'Because the relationship between the two changes with every image. Quality 70 on a plain portrait might be 40KB; on a photo of leaves, where every pixel differs from its neighbour, the same setting can be 400KB. The only way to hit a size is to encode, measure and adjust — which is what happens here.',
      },
      {
        q: 'It gave me 96KB when I asked for 100KB. Why not exactly 100?',
        a: 'JPEG size moves in steps, not smoothly, so an exact byte count is not reachable. Landing just under is deliberate — going over would fail the upload, and going far under would throw away detail you were allowed to keep.',
      },
      {
        q: 'Can I go the other way and increase the size?',
        a: 'Not meaningfully. Padding a file to look bigger does not add back detail that was never there. If a form demands a minimum size, the real fix is a higher-resolution original.',
      },
    ],
  },
  {
    slug: 'decrease-image-quality',
    tool: 'image-compress',
    h1: 'Decrease Image Quality to Reduce File Size',
    seoTitle: 'Decrease Image Quality Online — Free Quality Reducer',
    metaDescription:
      'Lower an image\'s quality to make the file smaller, without guessing at a slider. Say what size you need and the quality is worked out for you.',
    keywords: [
      'decrease image quality',
      'reduce image quality online',
      'lower image quality',
      'image quality reducer',
    ],
    preset: { targetKb: 100 },
    intro:
      'Quality and file size are two ends of the same lever, and it is worth being clear about which one you actually care about. Almost nobody wants a lower-quality image for its own sake — they want a smaller file, and quality is what they are willing to spend to get it. So rather than dropping you at a slider, this asks what size you need and then finds the highest quality that fits. You get the same outcome having given away as little as possible.',
    faq: [
      {
        q: 'What does the JPEG quality number actually mean?',
        a: 'It controls how aggressively fine detail is discarded before the image is stored. High values keep almost everything; low values throw away the subtle variations your eye is least likely to miss. It is not a percentage of anything — quality 50 is not "half as good", and the scale is not comparable between different encoders.',
      },
      {
        q: 'At what point does it start looking bad?',
        a: 'Below about 60 you begin to see it: blocky patches in smooth areas like sky or skin, and coloured fringing around sharp edges and text. Photographs tolerate this far better than screenshots, which is why text-heavy images should be PNG.',
      },
      {
        q: 'Does saving repeatedly make it worse?',
        a: 'Yes, and this catches people out. Every JPEG save discards detail again, so an image opened and re-saved a few times degrades noticeably even at high quality. Always work from the original rather than compressing an already-compressed file.',
      },
    ],
  },
  {
    slug: 'compress-jpeg',
    tool: 'image-compress',
    h1: 'Compress a JPEG File',
    seoTitle: 'Compress JPEG Online Free — No Upload, No Watermark',
    metaDescription:
      'Make a JPG or JPEG smaller by an exact amount, in your browser. Handles the recompression trade-off honestly.',
    keywords: ['compress jpeg', 'compress jpg', 'jpeg compressor', 'jpg size reducer'],
    preset: { targetKb: 100 },
    intro:
      'A JPEG is already compressed, which makes this a slightly different job from compressing a PNG or a raw photo. You are not squeezing an uncompressed file for the first time; you are decoding one that has already lost something and encoding it again with a tighter budget. That works well and is what everyone does — but it is why starting from the original matters, and why a file that has been through this several times looks progressively rougher.',
    faq: [
      {
        q: 'Is JPG different from JPEG?',
        a: 'No, they are the same format. The three-letter extension is a leftover from when filenames were limited to eight characters plus three. Any tool or portal that accepts one accepts the other.',
      },
      {
        q: 'Can I recover quality that has already been lost?',
        a: 'No. JPEG compression is one-way — the discarded detail is not stored anywhere. Upscaling or sharpening afterwards invents plausible-looking pixels rather than restoring the real ones.',
      },
      {
        q: 'What about progressive JPEG?',
        a: 'A progressive JPEG loads in increasingly sharp passes rather than top to bottom, and is often slightly smaller. It is a good default for websites. Some older form validators are fussy about it, so this tool outputs the standard baseline form.',
      },
    ],
  },
  {
    slug: 'reduce-photo-size',
    tool: 'image-compress',
    h1: 'Reduce Photo Size',
    seoTitle: 'Reduce Photo Size Online — Free Phone Photo Shrinker',
    metaDescription:
      'Phone photos are far larger than they need to be. Cut one down to any size you choose, with nothing uploaded to a server.',
    keywords: [
      'reduce photo size',
      'photo size reducer',
      'make photo smaller',
      'compress photo online',
    ],
    preset: { targetKb: 200 },
    intro:
      'A photo straight off a phone is usually between 3 and 8MB, and very little of that is doing useful work. The camera captures at twelve megapixels or more because sensor resolution sells phones, not because anyone views images at that size — a full-screen photo on a laptop is under two megapixels. Cutting the file to a fraction of its original size typically changes nothing you can see on any screen you will actually use.',
    faq: [
      {
        q: 'Does this change the photo in my gallery?',
        a: 'No. The original file is never modified. You get a new, smaller copy downloaded to your device, and the photo you started with stays exactly as it was.',
      },
      {
        q: 'Does it strip the location data?',
        a: 'Yes. Re-encoding drops all the metadata a camera writes, including GPS coordinates, the device model and the timestamp. Worth knowing in both directions — it is a privacy gain when sharing, and a loss if you were relying on that information.',
      },
      {
        q: 'My photo is a screenshot and it looks blotchy after compressing.',
        a: 'Screenshots are mostly flat colour and sharp text, which is exactly what JPEG handles worst. Keep screenshots as PNG — the file is often smaller anyway, and the text stays crisp.',
      },
    ],
  },
];

// ---------------------------------------------------------------------------
// Signature and passport photo
// ---------------------------------------------------------------------------

const PHOTO_VARIANTS: ToolVariant[] = [
  {
    slug: 'signature-resize-to-10kb',
    tool: 'photo-signature',
    h1: 'Resize Signature to 10KB',
    seoTitle: 'Resize Signature to 10KB Online — Free Form Tool',
    metaDescription:
      'Trim, resize and compress a scanned signature to under 10KB for exam form uploads. Automatic whitespace removal included.',
    keywords: ['signature resize 10kb', 'signature 10kb converter', 'sign size reducer'],
    preset: { targetKb: 10, mode: 'signature' },
    intro:
      'Signature uploads are usually capped far tighter than photos, and 10KB is about as small as it gets. The good news is that a signature is mostly white space, which compresses to almost nothing — the tool trims the blank margin around your writing first, so the file size goes into the strokes rather than the paper.',
    faq: [
      {
        q: 'Why does trimming the white border matter so much?',
        a: 'A photographed signature is typically 80% empty paper. Those pixels cost file size and push the actual signature down to a tiny fraction of the frame. Cropping to the ink alone often halves the size before any compression happens.',
      },
      {
        q: 'How should I capture the signature?',
        a: 'Sign in black or dark blue ink on plain unlined white paper, then photograph it straight on in even daylight. Avoid shadows and avoid ruled paper — the lines survive compression and look like part of the signature.',
      },
    ],
  },
  {
    slug: 'signature-resize-to-20kb',
    tool: 'photo-signature',
    h1: 'Resize Signature to 20KB',
    seoTitle: 'Resize Signature to 20KB — Free Online Signature Tool',
    metaDescription:
      'Convert a photographed signature to a clean file under 20KB with exact pixel dimensions. Free and fully offline.',
    keywords: ['signature 20kb', 'resize signature for form', 'signature size converter'],
    preset: { targetKb: 20, mode: 'signature' },
    intro:
      'A 20KB signature limit is common on banking and recruitment portals, and it is comfortable — you can keep enough resolution that thin pen strokes survive. Many of these forms also specify pixel dimensions alongside the size, so set both here rather than fixing them in two separate tools.',
    faq: [
      {
        q: 'The form wants specific pixel dimensions as well.',
        a: 'Set them in the width and height fields. The tool resizes to your exact dimensions first and then searches for the quality that meets your size limit, so both conditions are satisfied together.',
      },
      {
        q: 'My signature came out grey and faint.',
        a: 'That is usually the source photo rather than the compression — a pencil signature or a photo taken in dim light. Re-do it with a dark pen in good light. Artificially darkening a faint scan tends to produce blotchy edges.',
      },
    ],
  },
  {
    slug: 'signature-resize-to-50kb',
    tool: 'photo-signature',
    h1: 'Resize Signature to 50KB',
    seoTitle: 'Resize Signature to 50KB Online — Free, No Signup',
    metaDescription:
      'Prepare a scanned signature under 50KB with clean edges and exact dimensions. Browser-based and completely private.',
    keywords: ['signature 50kb', 'signature image resize', 'upload signature form size'],
    preset: { targetKb: 50, mode: 'signature' },
    intro:
      '50KB is a relaxed signature limit, which means you can keep the scan sharp enough that it still looks like ink rather than a fax. If your form allows this much, use it — a crisp signature is less likely to be queried by whoever reviews the application.',
    faq: [
      {
        q: 'Can I upload a signature made on a touchscreen?',
        a: 'Yes, and it usually compresses beautifully because it is clean lines on pure white with no paper texture. Check first that the form accepts a digital signature — some explicitly require a scan of a physical one.',
      },
      {
        q: 'Should the background be transparent?',
        a: 'No. Transparency requires PNG, which is larger, and most portals expect JPG with a white background. A plain white background is the safe choice.',
      },
    ],
  },
  {
    slug: 'passport-size-photo-maker',
    tool: 'photo-signature',
    h1: 'Passport Size Photo Maker',
    seoTitle: 'Passport Size Photo Maker Online — Free 35×45mm Tool',
    metaDescription:
      'Crop any photo to passport dimensions and an exact file size. Free, browser-based, and your photo is never uploaded.',
    keywords: ['passport size photo maker', 'passport photo online', '35x45 mm photo'],
    preset: { widthPx: 413, heightPx: 531, targetKb: 50, mode: 'photo' },
    intro:
      'The Indian passport photo standard is 35×45mm, which works out to roughly 413×531 pixels at 300 DPI — the default loaded here. Crop so the face fills most of the frame with a little space above the head, on a plain light background. Different applications vary these rules, so check the specific requirement before you submit.',
    faq: [
      {
        q: 'Where do 413×531 pixels come from?',
        a: '35mm and 45mm converted at 300 DPI. 35mm is 1.378 inches, which at 300 pixels per inch gives 413. If your form states dimensions in pixels rather than millimetres, enter those instead — they take priority.',
      },
      {
        q: 'Can this remove the background?',
        a: 'No. Background removal needs a segmentation model and doing it badly leaves halos around hair that look worse than the original. Take the photo against a plain light wall instead.',
      },
    ],
  },
  {
    slug: 'resize-photo-and-signature-for-online-form',
    tool: 'photo-signature',
    h1: 'Resize Photo and Signature for an Online Form',
    seoTitle: 'Resize Photo and Signature for Online Form — Free Tool',
    metaDescription:
      'Meet both the pixel dimensions and the KB limit an application form asks for, in one pass. Free, browser-based, nothing uploaded.',
    keywords: [
      'photo and signature resize for form',
      'resize photo for online form',
      'signature size for application form',
      'form photo dimensions kb',
    ],
    preset: { widthPx: 200, heightPx: 230, targetKb: 50, mode: 'photo' },
    intro:
      'Application forms almost always specify two things at once — exact pixel dimensions and a file size range — and that is what makes them awkward. Doing it in two separate tools fails whichever order you try: resize after compressing and the re-encode blows past your limit, compress before resizing and you spend the budget on pixels that get thrown away. The order that works is crop, then resize, then search for quality, which is what happens here in a single pass. Switch between photo and signature mode below; the requirements are usually different for each.',
    faq: [
      {
        q: 'What dimensions should I use?',
        a: 'Whatever your form states — the values loaded here are a common starting point, not a standard. Exam bodies change these between sessions and no two portals agree, so read the instruction page for your specific application rather than trusting any number found elsewhere, including ours.',
      },
      {
        q: 'The form gives a range, like 20KB to 50KB. Which end?',
        a: 'Aim near the top. A minimum size exists to stop people uploading something unreadably small, so 48KB against a 50KB ceiling satisfies both ends and keeps the most detail. The tool targets just under your limit for exactly this reason.',
      },
      {
        q: 'Why does the signature need different settings from the photo?',
        a: 'They are different shapes and different content. A signature is wide and short, is mostly blank paper, and benefits from having that blank margin trimmed away first. A photo is portrait, fills its frame, and should be cropped rather than trimmed. Switching modes changes both the aspect handling and the trimming behaviour.',
      },
    ],
  },
];

// ---------------------------------------------------------------------------
// Converting between images and PDFs
//
// All four share one component with a direction dropdown, so someone who lands
// on the wrong one is a click from the right tool rather than back in the
// search results. Each page still opens on its own direction.
// ---------------------------------------------------------------------------

const BUILD_VARIANTS: ToolVariant[] = [
  {
    slug: 'jpg-to-pdf',
    tool: 'convert',
    h1: 'JPG to PDF',
    seoTitle: 'JPG to PDF Converter — Free, No Upload, No Watermark',
    metaDescription:
      'Turn one photo or a whole set into a single PDF, in the order you choose. Runs in your browser, so nothing is uploaded.',
    keywords: ['jpg to pdf', 'image to pdf', 'photo to pdf converter', 'jpeg to pdf'],
    preset: { direction: 'to-pdf' },
    intro:
      'Most of the time this is asked for because a portal accepts a PDF and refuses a photograph, even though the content is identical. Add your images in the order you want them, choose whether each page should match its image or sit on an A4 sheet, and download. Nothing is re-compressed unless the format requires it, so a JPG goes in and comes out at the quality it arrived with.',
    faq: [
      {
        q: 'Can I mix photos and existing PDFs?',
        a: 'Yes. Add both and they are assembled in the order shown. Existing PDF pages are copied across at the object level rather than re-rendered, so they keep their text layer and their original quality.',
      },
      {
        q: 'Should I pick "fit to image" or A4?',
        a: 'A4 for anything that will be printed or submitted to a form — pages of uneven size look wrong and some portals reject them. Fit to image when you just want a container for the picture and printing is not the point.',
      },
      {
        q: 'My photos came out sideways.',
        a: 'Phone cameras record orientation as a metadata flag rather than rotating the actual pixels, and not every reader honours it. Use the rotate control on the affected images before building — that writes the rotation into the page for good.',
      },
    ],
  },
  {
    slug: 'merge-pdf-files',
    tool: 'convert',
    h1: 'Merge PDF Files',
    seoTitle: 'Merge PDF Files Online Free — Nothing Leaves Your Device',
    metaDescription:
      'Combine several PDFs into one, in any order, with no size limit and no upload. Pages are copied losslessly.',
    keywords: ['merge pdf files', 'combine pdf', 'join pdf online', 'pdf merger free'],
    preset: { direction: 'to-pdf' },
    intro:
      'Merging is not the file-concatenation it sounds like. A PDF is a graph of numbered objects that reference each other, so two files glued end to end produce a broken document — every reference in the second half points at the wrong place. What has to happen is that each page is copied into a fresh document and its references rebuilt, which is what happens here. The visible result is that quality is untouched: no page is re-rendered, so a merged file is exactly as sharp as its sources.',
    faq: [
      {
        q: 'Is there a limit on how many files I can merge?',
        a: 'No fixed limit, because there is no upload and no server queue. The constraint is your device memory — a few dozen ordinary documents is unremarkable, several hundred scanned ones may be too much for an older phone.',
      },
      {
        q: 'Will the merged file be searchable?',
        a: 'Each page keeps whatever it had. Pages that arrived with a real text layer stay selectable and searchable; pages that were scanned images stay images. Merging neither adds nor removes that.',
      },
      {
        q: 'Why is the merged file bigger than the sum of its parts?',
        a: 'Usually because each source embedded its own copy of the same fonts, and those copies are all carried across. It is a small overhead. If the total matters, compress the merged file afterwards rather than compressing each part first.',
      },
    ],
  },
  {
    slug: 'pdf-to-jpg',
    tool: 'convert',
    h1: 'PDF to JPG',
    seoTitle: 'PDF to JPG Converter — Free, No Upload, No Watermark',
    metaDescription:
      'Turn every page of a PDF into a JPG image and download them as one ZIP. Choose the resolution. Nothing is uploaded.',
    keywords: ['pdf to jpg', 'pdf to image', 'convert pdf to jpg free', 'pdf to jpeg'],
    preset: { direction: 'to-images', imageFormat: 'image/jpeg' },
    intro:
      'A PDF page has no pixel size — it is described in points and drawn at whatever density you ask for. So the only real decision here is resolution, and it is worth getting right: 72 DPI is fine for viewing, 150 is sharp on screen and still prints acceptably, 300 is full print quality and produces files several times larger. Every page comes back as a separate image, with a preview so you can check the orientation before downloading.',
    faq: [
      {
        q: 'Why do I get one image per page rather than one long image?',
        a: 'Because pages are what a PDF is made of, and stitching them into a single strip is almost never what people want — it prints badly and cannot be uploaded page by page. If you do need them joined, convert first and combine the images afterwards.',
      },
      {
        q: 'What resolution should I pick?',
        a: 'Start at 150 DPI. It is sharp on any screen, prints legibly, and keeps files a sensible size. Move to 300 only if the result is going to a printer and the detail matters; 72 if you just need something small to attach.',
      },
      {
        q: 'Can I search the text after converting?',
        a: 'No, and this is the real cost of converting. The text becomes a picture of the words, so it can no longer be selected, copied or searched. Keep the original PDF — converting produces new files and never touches what you started with.',
      },
      {
        q: 'How do I get all the pages at once?',
        a: 'Use the ZIP download. Browsers throttle rapid successive downloads and quietly drop most of them, so a fifty-page document downloaded page by page tends to arrive incomplete. One archive avoids that entirely.',
      },
    ],
  },
  {
    slug: 'pdf-to-png',
    tool: 'convert',
    h1: 'PDF to PNG',
    seoTitle: 'PDF to PNG Converter Online — Free and Lossless',
    metaDescription:
      'Convert PDF pages to PNG with no compression artefacts — the right choice for text, diagrams and anything with sharp edges.',
    keywords: ['pdf to png', 'convert pdf to png', 'pdf page to png', 'pdf to png free'],
    preset: { direction: 'to-images', imageFormat: 'image/png' },
    intro:
      'PNG is the right choice when the page is text, a diagram or a line drawing. JPEG works by discarding detail your eye is least likely to miss, which is a good bargain for photographs and a poor one for a sharp black letter on white — that is where it produces the faint coloured smudging around edges you may have noticed on converted documents. PNG stores every pixel exactly, so none of that happens. The trade is size: expect files several times larger than the JPG equivalent.',
    faq: [
      {
        q: 'PNG or JPG for a scanned document?',
        a: 'JPG, usually. A scan is a photograph of a page, complete with paper texture and uneven lighting, and PNG has to store all of that noise faithfully — often producing a file larger than the PDF it came from. PNG wins on pages that were generated digitally rather than scanned.',
      },
      {
        q: 'Does PNG support transparency here?',
        a: 'The format does, but these pages are rendered onto white first. A PDF page is transparent where nothing is drawn, and leaving that transparent produces an image that looks fine in a viewer and turns black the moment it is placed on a dark background.',
      },
      {
        q: 'My PNG files are enormous. What can I do?',
        a: 'Drop the resolution before changing format — halving the DPI quarters the pixel count and is usually invisible on screen. If they are still too large, the page content is photographic and JPG is the better format for it.',
      },
    ],
  },
];

// ---------------------------------------------------------------------------
// PDF page operations
// ---------------------------------------------------------------------------

const PDF_PAGE_VARIANTS: ToolVariant[] = [
  {
    slug: 'delete-pages-from-pdf',
    tool: 'pdf-pages',
    h1: 'Delete Pages from a PDF',
    seoTitle: 'Delete Pages from PDF Online — Free, No Upload',
    metaDescription:
      'Remove unwanted pages from a PDF in your browser. See page previews, pick what to drop, and download instantly.',
    keywords: ['delete pages from pdf', 'remove pdf pages', 'pdf page remover'],
    preset: { pdfAction: 'delete' },
    intro:
      'Removing pages is the fastest way to shrink a document you were about to compress. A blank scanner page, a duplicate, an instruction sheet nobody needs — each one costs real file size. Pages you keep are copied across untouched, at their original quality.',
    faq: [
      {
        q: 'Does deleting pages reduce the file size?',
        a: 'Yes, roughly in proportion to what you remove, because each page carries its own content. Dropping three blank scans from a twelve-page document is a genuine saving and costs nothing in quality.',
      },
      {
        q: 'Can I get the deleted pages back?',
        a: 'Not from the downloaded file — it is a new document containing only what you kept. Your original is untouched on your device, so keep it until you are sure.',
      },
    ],
  },
  {
    slug: 'split-pdf',
    tool: 'pdf-pages',
    h1: 'Split a PDF',
    seoTitle: 'Split PDF Online Free — Extract Pages, No Signup',
    metaDescription:
      'Split a PDF into separate files or pull out a page range. Runs entirely in your browser with no upload limit.',
    keywords: ['split pdf', 'extract pages from pdf', 'separate pdf pages'],
    preset: { pdfAction: 'split' },
    intro:
      'Splitting is what to reach for when a portal caps file size per upload but lets you attach several files. Rather than crushing a fifteen-page document into 200KB and making it unreadable, send it as three clean five-page files. Page quality is preserved exactly.',
    faq: [
      {
        q: 'Split into single pages, or a custom range?',
        a: 'Both work here. Select the pages you want for a single extracted file, or split every page into its own document. For form uploads, a range is usually what you want.',
      },
      {
        q: 'Do the split files keep the original quality?',
        a: 'Exactly. Pages are copied at the object level rather than re-rendered, so every split page is byte-for-byte the content of the original. No compression happens at all.',
      },
    ],
  },
  {
    slug: 'rotate-pdf',
    tool: 'pdf-pages',
    h1: 'Rotate PDF Pages',
    seoTitle: 'Rotate PDF Online Free — Fix Sideways Scanned Pages',
    metaDescription:
      'Rotate individual PDF pages or the whole document and save the change permanently. Free and fully browser-based.',
    keywords: ['rotate pdf', 'fix sideways pdf', 'turn pdf pages'],
    preset: { pdfAction: 'rotate' },
    intro:
      'Scanners frequently save pages sideways, and rotating the view in a PDF reader does not fix the file — the next person to open it sees it sideways again. This writes the rotation into the document itself, so it stays fixed everywhere. Individual pages can be rotated independently, which matters when a scan mixes portrait and landscape.',
    faq: [
      {
        q: 'Why did rotating in my PDF reader not stick?',
        a: 'Most readers rotate the view without changing the file, and some do not offer to save it. The rotation has to be written into each page object to persist, which is what happens here.',
      },
      {
        q: 'Can I rotate just one page?',
        a: 'Yes. Each page has its own control, so a document with one sideways page among twenty upright ones is a single click rather than a rebuild.',
      },
    ],
  },
];

export const VARIANTS: ToolVariant[] = [
  ...PDF_VARIANTS,
  ...IMAGE_VARIANTS,
  ...PHOTO_VARIANTS,
  ...PDF_PAGE_VARIANTS,
  ...BUILD_VARIANTS,
];

export function getVariant(slug: string): ToolVariant | undefined {
  return VARIANTS.find((v) => v.slug === slug);
}

/** Sibling pages for the same tool — internal links Google follows and users use. */
export function relatedVariants(current: ToolVariant, limit = 5): ToolVariant[] {
  return VARIANTS.filter((v) => v.tool === current.tool && v.slug !== current.slug).slice(0, limit);
}
