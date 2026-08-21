# Putting the site online

Everything here is free. No credit card is needed at any step.

Roughly 40 minutes end to end, most of which is waiting.

---

## Step 1 — Put the code on GitHub

GitHub stores your code online. Vercel (step 2) reads from it, and every time
you push a change the site updates itself.

1. Go to [github.com/new](https://github.com/new) and create a repository named
   `kaamdost`. Leave it **empty** — do not tick "Add a README", because this
   project already has one.
2. GitHub shows you a page with commands. You only need these, run from the
   project folder:

```bash
git remote add origin https://github.com/YOUR-USERNAME/kaamdost.git
git push -u origin main
```

**Public or private?** Either works. Public is fine — there are no passwords or
keys in this repository, and it doubles as a portfolio piece someone can read.

> Your commits are labelled with your email address, which is visible on a
> public repository. If you would rather it were not, GitHub can give you a
> private `@users.noreply.github.com` address under
> *Settings → Emails → Keep my email addresses private*.

---

## Step 2 — Deploy on Vercel (free)

Vercel runs the site. The free "Hobby" plan is genuinely free and is what this
project is built for.

1. Go to [vercel.com](https://vercel.com) and sign up **with your GitHub
   account** — that way it can see your repository.
2. Click **Add New → Project**, find `kaamdost`, click **Import**.
3. Change nothing. Vercel recognises Next.js on its own.
4. Click **Deploy** and wait a couple of minutes.

You get an address like `kaamdost.vercel.app`. That is a real, working,
shareable website.

**You do not need to set anything for the address to be correct.** The code
falls back to whatever address Vercel gives you, so your canonical tags and
sitemap are right straight away.

### If you buy a domain later

A `.in` domain costs roughly ₹800–1,500 a year from Hostinger, GoDaddy or
Cloudflare. Once you have one:

1. In Vercel: **Project → Settings → Domains → Add**, then follow its
   instructions to point the domain at Vercel.
2. In Vercel: **Settings → Environment Variables**, add
   `NEXT_PUBLIC_SITE_URL` = `https://yourdomain.in` (no trailing slash).
3. Redeploy. The variable is read at build time, so the existing deployment
   will not pick it up on its own.

---

## Step 3 — Turn on the visitor counter

Umami shows you how many people visit and — the part that actually matters —
how many finish a job.

1. Sign up free at [cloud.umami.is](https://cloud.umami.is).
2. **Settings → Websites → Add website.** Name it `KaamDost` and give it your
   Vercel address as the domain.
3. It shows a **Website ID** — a long string of letters and numbers. Copy it.
4. In Vercel: **Settings → Environment Variables**, add
   `NEXT_PUBLIC_UMAMI_ID` = the ID you copied.
5. Redeploy.

Free tier is 100,000 events a month, which is far more than a new site will use.

### Reading the dashboard

Two numbers, and the gap between them is the whole point.

- **Views** — how many people opened a page.
- **Events** — how many actually finished a job. `compress-image`,
  `compress-pdf`, `pdf-to-images` and so on.

If a page gets 500 views and 12 events, people are arriving and giving up.
That page has a problem — it is confusing, too slow on a phone, or broken —
and the counter is how you find out instead of never hearing about it.

Each event also carries the target size people asked for and whether the tool
hit it. A high failure rate on one size is a signal to fix the tool or rewrite
the page's expectations.

---

## Step 4 — Tell Google the site exists

Without this, nothing gets found. This is the step that makes all 32 landing
pages worth having.

1. Go to [search.google.com/search-console](https://search.google.com/search-console).
2. Add a property → choose **URL prefix** → enter your full address.
3. Choose the **HTML tag** verification method. It shows a tag containing
   `content="..."`. Copy just the part inside the quotes.
4. In Vercel: add `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` = that string. Redeploy.
5. Back in Search Console, click **Verify**.
6. Go to **Sitemaps** in the left menu and submit: `sitemap.xml`

### Then wait

This is the part nobody tells you. Google takes **days to several weeks** to
index a brand-new site, and longer to rank it. Nothing is broken if you see
zero traffic in week one — that is simply how it goes for a domain with no
history.

Check the **Performance** tab after a few weeks. It shows the actual phrases
people typed to reach you, which is the single most useful thing for deciding
which page to write next.

---

## Making changes after launch

```bash
git add -A
git commit -m "describe what changed"
git push
```

Vercel rebuilds and deploys automatically, usually within two minutes.

---

## Quick reference

| Setting | Needed? | Where it comes from |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Only with your own domain | You choose it |
| `NEXT_PUBLIC_UMAMI_ID` | For visitor stats | cloud.umami.is |
| `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` | For Search Console | Google gives it to you |

All three are set in **Vercel → Settings → Environment Variables**, and each
needs a redeploy to take effect.
