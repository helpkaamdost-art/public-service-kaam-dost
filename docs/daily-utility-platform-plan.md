# Daily Utility Platform — Project Plan

**Working name:** KaamDost (or DailyDesk / SahiKaam — pick later)
**Goal:** Portfolio + learning project. Real users are a bonus, not the success metric.
**Stack:** Java 21 · Spring Boot 3.5 · PostgreSQL 16 + PostGIS · React/Next.js
**Timeline:** ~12 weeks part-time (solo)

---

## 1. The concept

One site, two halves that feed each other:

| Half | What it is | Why it's there |
|---|---|---|
| **Tools** | Free browser-based utilities people use daily | Traffic magnet. Zero backend. Ships in week 2. |
| **Local services** | Find verified electricians, plumbers, tutors, print shops near you | The real engineering. This is what gets you hired. |

### The connecting idea (this is the important part)

Don't bolt two unrelated products together. Connect them by **intent**.

Someone searching "resize photo to 50KB" is usually filling a government/exam form. Someone using an EMI calculator is about to take a loan. Both are *"I have a task to finish today"* moments — the same moment where they might also need a person nearby.

So each tool page ends with a contextual handoff:

```
Tool used                    →  Suggested local service
─────────────────────────────────────────────────────────
Image resize to 50KB         →  Cyber café / form-filling shop
PDF merge / image → PDF      →  Print & xerox shop
EMI calculator               →  Loan agent / DSA
Land unit converter (gaj)    →  Property dealer / surveyor
```

That's a real funnel, and it's a great answer to *"why did you build this?"* in an interview.

---

## 2. Honest reality check

Read this before you get attached to the idea.

- **Free-tool sites are brutally saturated.** There are sites advertising "500+ tools" and "190+ tools, no signup." You will not out-SEO them. Build the tools because they're fast to ship and pleasant to use — not because they'll bring traffic.
- **The local marketplace is where the value is.** Geo search, ranking, verification, moderation — that's real backend engineering. Tool pages are just JavaScript functions.
- **Marketplaces have a cold-start problem.** Zero providers = useless site. Plan for this (see §7).
- **Do not scrape JustDial or Google Maps** for provider data. Legal risk, and it poisons an otherwise clean portfolio piece.
- **Scope creep is the #1 killer.** 5 tools, not 50. 5 categories, not 50. 1 city, not all of India.

Market context (for your README, not for your expectations): India's hyperlocal services market was ~$1.4B in 2022, projected ~$4.6B by 2028 (~19.6% CAGR). Urban Company and JustDial dominate metros; tier-2/3 towns are genuinely underserved. Your town is a legitimate wedge.

---

## 3. MVP scope — lock this and don't move it

### 5 tools (all client-side, no server)

1. **Image compress/resize to exact KB** — 20KB / 50KB / 100KB / 200KB presets. Highest daily demand in India (exam forms, govt portals).
2. **Image → PDF + PDF merge** — `pdf-lib` in the browser.
3. **EMI + SIP calculator** — with amortisation table and a chart.
4. **Age / date difference calculator** — trivial to build, surprisingly high search volume.
5. **Land + unit converter** — include Indian units: gaj, bigha, katha, cent, decimal, sq ft. This is a real gap most tool sites handle badly.

> **Privacy angle worth advertising:** all tools run in the browser. Nothing uploads. Say so on every tool page — it's a genuine differentiator and it costs you nothing in server bills.

### 5 service categories

1. Electrician
2. Plumber
3. AC / appliance repair
4. Tutor (home tuition)
5. Cyber café / printing / form-filling ← *directly connected to your tools*

### 1 city

Start with your own city. You can physically verify providers, which no competitor plan can claim.

### Explicitly OUT of MVP

Payments · in-app chat · booking/scheduling · mobile app · multi-language · provider subscriptions · AI anything.

---

## 4. Technical architecture

### Stack

```
Frontend   Next.js 14 (App Router) + TypeScript + Tailwind
           └─ SSR/SSG needed for SEO — a plain React SPA will not rank
Backend    Java 21 · Spring Boot 3.5 · Spring Security 6 · JWT
Data       PostgreSQL 16 + PostGIS · Flyway migrations · Redis (cache + rate limit)
Infra      Docker Compose · GitHub Actions CI
Deploy     Frontend → Vercel · Backend → Render/Railway · DB → Neon or Supabase
```

**On Next.js:** your React skills transfer directly. The addition is file-based routing and server components. Worth the ~1 week learning cost because SEO is structurally impossible without SSR, and "I know why SSR matters" is a good interview signal.

**Deliberately NOT using:** microservices, Kafka, Elasticsearch, Kubernetes. A well-built monolith is more impressive than a badly-built distributed system. Mention them in the README as "considered and rejected because —" with reasons. That reads as judgment, not ignorance.

### Data model (core tables)

```
users               id, email, phone, password_hash, role, status, created_at
                    role ∈ {USER, PROVIDER, ADMIN}

providers           id, user_id, business_name, slug, bio, phone_verified,
                    verification_status, avg_rating, review_count,
                    location GEOGRAPHY(POINT,4326), service_radius_km

service_categories  id, name, slug, icon, parent_id
provider_services   provider_id, category_id, price_from, price_unit

reviews             id, provider_id, user_id, rating, body, status,
                    lead_id (nullable — proves the reviewer actually contacted them)

leads               id, provider_id, user_id, category_id, source_tool,
                    message, status, created_at
                    └─ source_tool ties tool usage → marketplace conversion

tool_events         id, tool_slug, session_id, city, created_at   (anonymous analytics)
audit_log           actor_id, action, entity, entity_id, payload, created_at
```

### Six problems worth solving well

These are what you'll talk about in interviews. Each one is a README section.

1. **Geo search** — PostGIS `ST_DWithin` with a GiST index. Show a before/after `EXPLAIN ANALYZE` proving the index changed the plan from Seq Scan to Index Scan. Recruiters love a measured number.
2. **Ranking** — providers within radius, scored on distance + rating (Bayesian-averaged so a single 5★ doesn't beat 40 reviews at 4.6★) + response rate + recency. Write the formula down and defend it.
3. **Review integrity** — a review requires a prior `lead` record. One review per user per provider. Ties into the schema above.
4. **Provider verification** — a state machine: `PENDING → PHONE_VERIFIED → DOCS_SUBMITTED → APPROVED / REJECTED`, with an admin queue. Model it explicitly, don't use a boolean.
5. **Rate limiting + abuse** — Redis token bucket on lead submission and review posting. Prevents the obvious spam vector.
6. **Programmatic SEO** — generate `/{city}/{category}` pages (5 categories × N localities) with `generateStaticParams`, a dynamic `sitemap.xml`, and `LocalBusiness` JSON-LD schema. This is the single highest-leverage SEO work.

### Security baseline

JWT access (15 min) + rotating refresh (7 days, httpOnly cookie) · BCrypt · method-level `@PreAuthorize` · CORS allowlist · phone OTP for providers · no PII in logs · rate-limited auth endpoints.

### Observability (cheap, and interviewers ask)

Spring Boot Actuator (`/health`, `/metrics`) · structured JSON logging with a correlation ID per request · a `/actuator/prometheus` endpoint even if nothing scrapes it yet. Half a day of work, and it lets you say "yes, it's instrumented" without hedging.

---

## 5. Build phases

| Phase | Weeks | Deliverable | Ship it? |
|---|---|---|---|
| **0 — Lock scope** | 1 | Wireframes, final tool/category list, DB schema on paper, repo + CI skeleton | — |
| **1 — Tools** | 2–3 | All 5 tools live on Vercel. Static. No backend. | ✅ **Deploy** |
| **2 — Backend core** | 4–6 | Spring Boot + Postgres + Flyway, auth/JWT, provider CRUD, seed data, Swagger | — |
| **3 — Search** | 7–9 | PostGIS geo search, ranking, listing + detail pages, reviews, lead capture | ✅ **Deploy** |
| **4 — Dashboards** | 10–11 | Provider dashboard (leads, profile, analytics), admin moderation queue | — |
| **5 — Polish** | 12 | SEO pages, sitemap, JSON-LD, tests, README, 3-min demo video | ✅ **Deploy** |

**Rule: deploy at the end of every phase.** A half-finished thing that's live beats a complete thing on localhost. Every phase end should produce a URL you can paste into a job application.

### Testing (do this as you go, not at the end)

Unit tests on ranking + geo logic · integration tests with Testcontainers (real Postgres, not H2 — H2 doesn't do PostGIS) · one Playwright E2E: search → view provider → submit lead. Aim ~60% coverage on service layer. Testcontainers on your CV is a real differentiator.

---

## 6. Portfolio positioning

The project itself matters less than how you present it. Budget real time for this.

- **README is the product.** Architecture diagram, the six problems from §4 with your reasoning, screenshots, live link, local setup in one `docker compose up`.
- **3-minute demo video.** Loom or screen recording. Most hiring managers won't clone your repo; almost all will watch 3 minutes.
- **Commit history should look real.** Small, frequent, descriptive commits over 12 weeks tells a much better story than 4 giant dumps.
- **Write one technical blog post** — "Geo search in Postgres with PostGIS: from Seq Scan to 12ms" is a great post and doubles as an interview script.
- **Include the decision log.** A `DECISIONS.md` with "chose monolith over microservices because X" / "chose Postgres FTS over Elasticsearch because Y" is rare and reads as seniority.

---

## 7. Risks and how to handle them

| Risk | Mitigation |
|---|---|
| **Cold start — no providers** | Manually onboard 15–25 real providers in your own town (free listing, you build their page). If that's not feasible, seed realistic demo data and label it clearly as demo — an obviously-fake marketplace that admits it is fine; one pretending otherwise is not. |
| **Scope creep** | Scope is locked in §3. New ideas go in a `BACKLOG.md`, not into the sprint. |
| **Losing momentum around week 6** | Phase 1 ships in week 3. Having something live early is the main defence against quitting. |
| **Tool SEO goes nowhere** | Expected. Success = the engineering and the portfolio artefact, not traffic. |
| **Legal — provider data** | Only self-submitted listings or explicit written consent. No scraping. Add a takedown contact. |
| **Legal — user data** | Publish a privacy policy. Collect minimum PII. India's DPDP Act applies once real users exist. |

---

## 8. Immediate next steps

1. Pick the name and check `.in` / `.com` availability.
2. Sketch 6 wireframes on paper: home, tool page, search results, provider detail, provider dashboard, admin queue.
3. Create the repo with a monorepo layout: `/frontend`, `/backend`, `/infra`, `/docs`.
4. Write the DB schema as a Flyway `V1__init.sql` before writing any Java. Schema first, always.
5. Build tool #1 (image compress to exact KB) end to end and deploy it. Momentum beats planning.

---

## Sources

- [Free Online Image & PDF Tools — FreeConverto](https://freeconverto.com/)
- [Toolixy — 190+ Free Online Tools](https://toolixy.online/)
- [FreeToolr — 500+ Free Online Tools](https://freetoolr.com/)
- [Inside India's hyperlocal market — Invest India](https://www.investindia.gov.in/team-india-blogs/inside-indias-hyper-hyperlocal-market)
- [Hyperlocal Marketplace Development Guide 2026 — Aalpha](https://www.aalpha.net/blog/hyperlocal-marketplace-development/)
- [Top Urban Company Competitors in India 2026 — Dutibook](https://dutibook.com/blog/top-urban-clap-competitors-in-india-2026)
- [Top 10 Full Stack Portfolio Projects for 2026 — Nucamp](https://www.nucamp.co/blog/top-10-full-stack-portfolio-projects-for-2026-that-actually-get-you-hired)
- [Java Full Stack Portfolio Projects That Get You Hired — AlgoVentra](https://algoventra.com/blog/java-full-stack-portfolio-projects)
