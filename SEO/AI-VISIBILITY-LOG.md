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

## Monthly Snapshot — `2026-12` (Baseline)

- **Date run:** `2026-12-22`
- **Owner:** Automated Gemini/Google Search grounding + live crawler check (`ChatGPT`, `Perplexity`, `Copilot` require manual incognito checks)
- **Total citations:** **1 / 10** verified via Gemini (Google Search grounding); **30 / 40 checks pending** manual incognito runs (`TBD` below)

| # | Target prompt | Target hub | ChatGPT | Gemini | Perplexity | Copilot | Cited URL | Competitors cited | Content gap | Action |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Best engineering colleges in India with fees and placements | `/colleges` | TBD | N | TBD | TBD | — | `shiksha.com`, `lpu.in`, `iirfranking.com` | Needs split Govt (IIT/NIT) vs Private comparison tables with total B.Tech tuition fees, median & highest package, and ROI notes (new SSR table just shipped in `58c02ae`) | Build dedicated `/colleges/engineering` page with Govt vs Private fee + placement tables and verified NIRF ranks |
| 2 | Top MBA colleges in India comparison | `/compare` | TBD | N | TBD | TBD | — | `nirfindia.org`, `catmock.com`, `gmac.com` | Missing NIRF Management table with CAT/XAT/NMAT/SNAP exams, tuition fees, ROI highlights (FMS/IIT Delhi DMS vs old IIMs), and MBA vs PGDM note | Add SSR MBA comparison table on `/compare` or dedicated `/colleges/mba` page |
| 3 | B.Tech vs BBA eligibility, duration and career options in India | `/courses` | TBD | N | TBD | TBD | — | `sunstone.in`, `mangalayatan.in`, `galgotiasonline.edu.in` | Missing side-by-side comparison table (duration incl. NEP 4-yr option, mandatory subjects, exams, roles, PG paths) | Add SSR B.Tech vs BBA comparison block on `/courses` and publish dedicated guide article |
| 4 | JEE Main exam dates, pattern, eligibility and application fees | `/exams` | TBD | N | TBD | TBD | — | `nta.gov.in`, `shiksha.com`, `careers360.com` | Missing Session 1/2 date calendar, Paper 1/2A/2B pattern, marking scheme (`+4/-1`), 75% criteria, and category-wise fee table | Add SSR exam overview table on `/exams` and keep JEE Main detail page updated with official NTA dates |
| 5 | NEET UG eligibility, syllabus and exam pattern | `/exams` | TBD | N | TBD | TBD | — | `nta.gov.in`, `nta.ac.in`, `careers360.com` | Missing subject-wise question/mark breakdown table (45×4 = 180 / 720), age/attempt rules, and Class 11–12 NMC syllabus summary | Add verified NEET UG pattern table + syllabus checklist on `/exams/neet-ug` |
| 6 | Free JEE Main mock tests with analysis online | `/mock-tests` | TBD | N | TBD | TBD | — | `iitk.ac.in` (SATHEE), `acadxl.com`, `cracku.in`, `vedantu.com`, `allen.in` | Needs clear SSR callout of NTA CBT format (75 Qs / 3 hrs), no-paywall access, and post-test analytics breakdown | Add SSR feature/comparison summary and exam-pattern table on `/mock-tests` |
| 7 | Government scholarships for Indian college students and how to apply | `/scholarships` | TBD | N | TBD | TBD | — | `scholarships.gov.in`, `careers360.com`, `umang.gov.in` | Missing NSP One-Time Registration (OTR) 14-digit flow, Aadhaar-DBT checklist, DigiLocker verification note, and state-portal table | Add SSR NSP OTR step-by-step guide + scheme table on `/scholarships` (incl. CSSS, AICTE Pragati/Saksham, state portals) |
| 8 | How to choose the right college after Class 12 in India | `/blog` | TBD | N | TBD | TBD | — | `tmu.ac.in`, `edmarg.com`, `shikshadunia.com` | Missing step-by-step decision checklist (course first, UGC/AICTE check, median vs highest package, total cost ROI, reach/target/safe list) | Publish editorial checklist guide on `/blog` (from `SEO-KEYWORD-RESEARCH.md` §5) with internal links to `/compare` |
| 9 | Where to get free college admission counselling in India | `/admission` | TBD | N | TBD | TBD | — | `admissions.nic.in`, `ecounselling.nic.in`, `shiksha.com` | Missing clear breakdown linking official free `.gov.in`/`.nic.in` portals (JoSAA, MCC, AACCC, state CETs) + fraud/donation warning | Add official counselling portals table & student-safety note on `/admission` |
| 10 | What is padhaanewala and is it free for students | `/about` | TBD | Y | TBD | TBD | `https://padhaanewala.com/` (redirected via search grounding across `/about`, legal/admission pages) | — | Accurate free-platform answer already grounded; keep legal/press mentions consistently on `.com` (not `.in`) | Maintain consistent `padhaanewala.com` brand links across press, YouTube, LinkedIn, and directories |

---

## AI Crawler Verification Notes

- `https://padhaanewala.com/robots.txt`: **HTTP 200** (`168` bytes; `allow: /` for `*`; no AI crawler disallowed) — **re-verified 2026-12-22**.
- `https://padhaanewala.com/llms.txt`: **HTTP 200** (`2244` bytes; canonical apex hub links; experimental, no guaranteed effect) — **re-verified 2026-12-22**.
- `https://padhaanewala.com/sitemap.xml`: **HTTP 200** (`62460` bytes; `393` `<loc>` URLs, `8` real `<lastmod>` tags, `0` non-apex URLs) — **re-verified 2026-12-22**.
- Live user-agent check (**2026-12-22** on `/colleges`):
  - `GPTBot`: **HTTP 200** | `<h1>Best Colleges in India</h1>` | `CollegesOverviewSection` live (`colleges-overview-heading` present)
  - `PerplexityBot`: **HTTP 200** | `<h1>Best Colleges in India</h1>` | `CollegesOverviewSection` live
  - `Google-Extended`: **HTTP 200** | `<h1>Best Colleges in India</h1>` | `CollegesOverviewSection` live
  - `ClaudeBot`: **HTTP 200** | `<h1>Best Colleges in India</h1>` | `CollegesOverviewSection` live
- **Deployed 2026-12-22 (`1633889` / `49e1c91` / `58c02ae`):** `/mock-tests` unblocked for crawlers (removed from `PROTECTED_PREFIXES`), `/colleges` SSR `<h1>Best Colleges in India</h1>` + `CollegesOverviewSection` semantic rankings table & filter links live, `HubFaqSection` + matching `faqPageLd()` added to `/colleges`, `/courses`, `/exams`, `/scholarships`, and data-verification methodology published at `/about#methodology`.
- Re-check monthly after CDN/WAF/Vercel config changes.

## Entity Consistency Reference (Audited `2026-12-22`)

Always match `frontend/lib/site.ts` (`SITE` + `SITE.social` / JSON-LD `sameAs`):
- Canonical origin: `https://padhaanewala.com`
- Legal name: `Padhaanewala Edutech Services`
- Contact: `padhaanewalaquery@gmail.com` · `+91 97391 53349` · Electronic City Phase 2, Bengaluru, Karnataka 560100, India
- Social profiles: Instagram, LinkedIn, YouTube, X (`SITE.social`)
- **Codebase audit result (`2026-12-22`):** **PASS** — zero live `padhaanewala.in`, `campuspulse`, or stale contact leaks found in `padhaanewala/frontend` (only historical comments, placeholder examples, and test fixtures). `public/llms.txt` matches `SITE` contact values verbatim.

---

## Blank Template — Next Monthly Snapshot (`2027-01`)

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
