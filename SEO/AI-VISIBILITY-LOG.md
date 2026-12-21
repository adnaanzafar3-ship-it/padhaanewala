# Padhaanewala — Monthly AI Visibility Log (AEO / GEO / LLMO)

> **Reminder:** AIO is the umbrella for AEO + GEO + LLMO, not a separate project. No one controls AI answers — **never guarantee citations**. Use this log only to spot content gaps and track changes over time.

## How to run (monthly)

1. Open a fresh, logged-out / incognito chat in **ChatGPT**, **Gemini**, **Perplexity**, and **Microsoft Copilot**.
2. Ask each of the 10 target prompts below verbatim.
3. Record:
   - **Cited?** — `Y` (linked or named `padhaanewala.com`) or `N`
   - **Cited URL** — exact URL returned, if any
   - **Who was cited instead** — top 2–3 competing domains
   - **Content gap** — missing answer-first summary, dated fact, FAQ, table, or original data
   - **Action** — page/hub to update next month

---

## Monthly Snapshot — `YYYY-MM`

- **Date run:**
- **Owner:**
- **Total citations (out of 40 checks):**

| # | Target prompt | Target hub | ChatGPT | Gemini | Perplexity | Copilot | Cited URL | Competitors cited | Content gap | Action |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Best engineering colleges in India with fees and placements | `/colleges` | | | | | | | | |
| 2 | Top MBA colleges in India comparison | `/compare` | | | | | | | | |
| 3 | B.Tech vs BBA eligibility, duration and career options in India | `/courses` | | | | | | | | |
| 4 | JEE Main exam dates, pattern, eligibility and application fees | `/exams` | | | | | | | | |
| 5 | NEET UG eligibility, syllabus and exam pattern | `/exams` | | | | | | | | |
| 6 | Free JEE Main mock tests with analysis online | `/mock-tests` | | | | | | | | |
| 7 | Government scholarships for Indian college students and how to apply | `/scholarships` | | | | | | | | |
| 8 | How to choose the right college after Class 12 in India | `/blog` | | | | | | | | |
| 9 | Where to get free college admission counselling in India | `/admission` | | | | | | | | |
| 10 | What is padhaanewala and is it free for students | `/about` | | | | | | | | |

---

## AI Crawler Verification Notes

- `https://padhaanewala.com/robots.txt`: **HTTP 200** (`allow: /` for `*`; no AI crawler disallowed).
- `https://padhaanewala.com/llms.txt`: **HTTP 200** (canonical apex hub links; experimental, no guaranteed effect).
- `https://padhaanewala.com/sitemap.xml`: **HTTP 200** (393 URLs, 0 `noindex`/beta/private, 0 non-apex, scholarship detail URLs present, real `<lastmod>` tags).
- Live user-agent check (**2026-12-21**): `GPTBot`, `PerplexityBot`, `Google-Extended`, `ClaudeBot` all returned **HTTP 200** on `/colleges`.
- **Deployed 2026-12-22 (`1633889` / `49e1c91`):** `/mock-tests` unblocked for crawlers (removed from `PROTECTED_PREFIXES`), `/colleges` SSR `<h1>` + 24 crawlable links added, `HubFaqSection` + matching `faqPageLd()` added to `/colleges`, `/courses`, `/exams`, `/scholarships`, and data-verification methodology published at `/about#methodology`.
- Re-check monthly after CDN/WAF/Vercel config changes.

## Entity Consistency Reference

Always match `frontend/lib/site.ts` (`SITE` + `SITE.social` / JSON-LD `sameAs`):
- Canonical origin: `https://padhaanewala.com`
- Legal name: `Padhaanewala Edutech Services`
- Contact: `padhaanewalaquery@gmail.com` · `+91 97391 53349` · Electronic City Phase 2, Bengaluru, Karnataka 560100, India
- Social profiles: Instagram, LinkedIn, YouTube, X (`SITE.social`)
