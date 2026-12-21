# Padhaanewala — Monthly SEO & Growth Report Template

> **Privacy / legal gate (`lib/legal.ts`):** Do **not** install GA4, Meta Pixel, Hotjar, Clarity, Segment, Sentry, or any other third-party analytics SDK until Privacy Policy, DPDP Notice, Cookie Policy, and consent handling are updated **first**.
>
> **Rule:** Never enter estimated or placeholder numbers. Leave a cell blank or mark `N/A (not measured yet)` until real data is available.
>
> **Companion docs:** [SEO-IMPLEMENTATION-GUIDE.md](./SEO-IMPLEMENTATION-GUIDE.md) · [AI-VISIBILITY-LOG.md](./AI-VISIBILITY-LOG.md)
>
> **Status snapshot (2026-12-22, commits `4a6f636` / `1633889` / `49e1c91`):** Apex canonical & redirects live-verified (`https://padhaanewala.com`), `sitemap.xml` live (393 URLs, `200`). External actions still open before first report: **(1) G3** verify Search Console & Bing and submit `/sitemap.xml`; **(2) F4** set `NEXT_PUBLIC_GRIEVANCE_OFFICER_NAME`, `NEXT_PUBLIC_GRIEVANCE_OFFICER_PHONE`, and `APP_ENV=production` in Vercel Production (live `/legal/grievance` currently shows `To be designated`).

---

## Report Header

- **Month:** `YYYY-MM`
- **Owner:**
- **Published date:**

---

## 1. KPI Tree (available zero-tracker sources)

| KPI | Source available now | Previous month | This month | MoM change | Notes |
|---|---|---|---|---|---|
| Impressions | Google Search Console / Bing Webmaster Tools | | | | |
| Clicks | Google Search Console / Bing Webmaster Tools | | | | |
| CTR (%) | Google Search Console | | | | |
| Avg. position | Google Search Console | | | | |
| Engaged sessions | Server access logs (note: no client tracker) | | | | |
| Enquiries (total) | `GET /api/v1/admin/analytics/overview` / CRM `enquiries` | | | | |
| CPL (Cost per Lead) | Ad spend ÷ Enquiries | | | | |
| CAC (Customer Acquisition Cost) | Ad + sales spend ÷ Enrolled/Converted leads | | | | |
| Revenue | Finance / CRM closed-won | | | | |
| ROI / ROAS | Revenue ÷ Spend | | | | |
| LTV | Cohort / finance tracking | | | | |

---

## 2. Conversion Events Snapshot

| Event | Definition / source | Previous month | This month | Notes |
|---|---|---|---|---|
| Enquiry form (`website_admission_form`) | CRM `enquiries` table | | | |
| Contact form (`website_contact_form`) | CRM `enquiries` table | | | |
| Mock-test starts | `test_attempts` (`GET /api/v1/admin/analytics/overview`) | | | |
| Mock-test completions | `test_attempts` (`GET /api/v1/admin/analytics/overview`) | | | |
| Click-to-call (`tel:`) | Not tracked (no client tracker) | | | |
| WhatsApp FAB (`wa.me`) | Not tracked (no client tracker) | | | |

---

## 3. What Changed This Month

- **Code / technical SEO:**
- **Content published / refreshed:**
- **Links / digital PR / reviews:**

## 4. Impact (numbers only)

- **Top gaining pages (GSC clicks):**
- **Top losing pages (GSC clicks):**
- **Index coverage issues (GSC):**
- **AI visibility citations (from `AI-VISIBILITY-LOG.md`):**

## 5. Next Month Actions

| Priority | Action | Owner | Target page / hub | Due date |
|---|---|---|---|---|
| P0 | | | | |
| P1 | | | | |
| P2 | | | | |

---

## Quarterly Review (every 3 months — `YYYY Q#`)

- [ ] Re-run keyword & competitor research; identify top 10 new content opportunities.
- [ ] Refresh dates, fees, cutoffs, and deadlines on top 20 traffic pages.
- [ ] Crawl site for 404s, 5xxs, redirect chains, and orphan pages.
- [ ] Review Core Web Vitals (mobile LCP/INP/CLS) in PageSpeed Insights.
- [ ] Validate representative pages in Google Rich Results Test.
- [ ] Review `AI-VISIBILITY-LOG.md` trends across the quarter.
- [ ] Reallocate next quarter's SEO/content effort toward highest-converting hubs.
