# BlogSlot Editorial — Complete AI-Powered Editorial Blogging Platform

A full-stack, modern, editorial-grade blogging and knowledge discovery platform built with **Next.js 15 (App Router, JavaScript)**, **React**, **Tailwind CSS**, **PostgreSQL (Neon + Prisma)**, **Better Auth**, **Tiptap**, **Recharts**, and a **centralized free-tier AI gateway** (Google Gemini + Groq + OpenRouter fallback).

---

## Core Architecture & Features Implemented

- **Open Public Reading (Zero Login Wall)**: Home, Explore Blogs (live advanced search & filters), Trending (6 transparent anti-manipulation tabs), Special Topics, 16+ Subject Categories with dedicated pages, Discover, Compare Articles, Deep Analysis Studio, About Us, and full Article pages.
- **Flagship Reading Experience**: Reading progress indicator, estimated reading time, sticky Table of Contents, font-size switcher (`S/M/L/XL`), Distraction-Free Focus Mode, browser Text-to-Speech player, Print-friendly stylesheet, Copy Link & Share, Likes, Cross-Device + Guest Local Bookmarks, Nested Comments, Interactive Historical Timelines, Searchable Glossary, References, Previous/Next + Related Reading, and "Report Incorrect Information".
- **Special Editorial Content Formatting**: Underlined key facts, highlighted discoveries, and 9 structured callout boxes (*Important Fact, Interesting Discovery, Important Definition, Did You Know?, Research Finding, Key Takeaways, Important Statistics, Warning Box, Context & Information*).
- **AI-Powered Ecosystem (Free-Tier Optimized)**:
  - **Summarize with AI**: Short & Detailed modes cached in PostgreSQL per `(articleId, updatedAt, mode, locale)` to save tokens.
  - **Ask AI While Reading**: Contextual slide-over Q&A drawer with frontend & backend text preprocessing (`src/lib/preprocess.js` preserves headings, paragraphs, and code blocks verbatim while stripping redundant whitespace) and 6-turn session memory.
  - **Deep Analysis Studio**: 12-section structured analytical briefing visually separating **Established Knowledge** from **AI Analytical Synthesis** with strict anti-fabrication rules.
  - **Labeled AI Translation**: Preserves original author prose while caching clearly badged translations.
  - **Centralized Gateway & Guards**: Env-controlled primary (`gemini`) + automatic fallback (`groq` / `openrouter`), token/input limits, Upstash Redis sliding-window rate limits (with local fallback), and graceful HTTP `429`/`503` UI handling.
- **Human-Only Secure Admin Studio (`/admin`)**:
  - Server-side `requireAdmin()` verification against PostgreSQL on every page and `/api/admin/*` route.
  - Custom Tiptap Rich-Text Editor with all 9 callout boxes, tables, code blocks, Cloudinary signed image uploads, References/Glossary/Timeline builders, Draft/Schedule/Publish/Unpublish/Preview lifecycle, Category & Tag manager, Correction Reports queue, Recharts Analytics, and one-click "Clear Sample Data" button.
- **Email Notification System**: Double opt-in verification, one-click unsubscribe, category/frequency/pause controls, Brevo/Resend/Console adapter, `EmailDispatchLog` duplicate prevention, and `CRON_SECRET`-protected scheduled publishing & weekly digest routes (paired with `.github/workflows/cron-scheduler.yml`).
- **SEO, i18n, Theme & Performance**: Dynamic `sitemap.xml`, `robots.txt`, `manifest.webmanifest`, `Article`/`BreadcrumbList`/`WebSite` JSON-LD schemas, canonical/OG/Twitter metadata, `next-intl` English + Hindi UI dictionaries, zero-FOUC Light/Dark/System theme, `next/font`, and AVIF/WebP image optimization.

---

## Step-by-Step Local Setup

### 1. Install Dependencies (Node.js 20.11+ recommended)
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.local.example` to `.env.local` (never commit `.env.local`):
```bash
cp .env.local.example .env.local
```

Obtain free-tier credentials (no credit card required for any core service):
1. **Neon PostgreSQL (`DATABASE_URL`, `DIRECT_URL`)**: Create a free project at https://neon.tech
2. **Better Auth Secret (`BETTER_AUTH_SECRET`)**: Run `openssl rand -base64 32`
3. **Google Gemini API (`GEMINI_API_KEY`)**: Get a free key at https://aistudio.google.com/apikey
4. **Groq API (`GROQ_API_KEY`, optional fallback)**: Get a free key at https://console.groq.com/keys
5. **Cloudinary (optional image uploads)**: Create a free account at https://console.cloudinary.com
6. **Brevo or Resend (optional live emails)**: Set `EMAIL_PROVIDER="console"` locally to inspect email previews in your terminal, or configure `BREVO_API_KEY` (300/day free) / `RESEND_API_KEY` (100/day, 3K/mo free).
7. **Upstash Redis (optional serverless rate limits)**: https://console.upstash.com (if blank, local in-memory rate limiting runs automatically).

### 3. Initialize Database & Seed Sample Data
```bash
npm run db:generate
npm run db:push
npm run db:seed
```

### 4. Activate Your Admin Account
1. Start the app: `npm run dev`
2. Open `http://localhost:3000/sign-up` and register with your chosen `ADMIN_SEED_EMAIL` (default `admin@BlogSlot Editorial.local` — or any email you prefer).
3. Promote your account to `ADMIN` once in Prisma Studio (`npm run db:studio` → `users` table → set `role = ADMIN`), then visit `http://localhost:3000/admin`.

### 5. Run Tests & Production Lighthouse Check
```bash
npm run test:unit
npm run build
npm run start
```
Then run Chrome DevTools **Lighthouse** against `http://localhost:3000` and `http://localhost:3000/blog/how-jwst-decodes-the-early-universe` in an Incognito window to verify your Performance, Accessibility, Best Practices, and SEO scores.
