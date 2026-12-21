/**
 * Live SEO audit catalogue derived from `lib/nav.ts` and `lib/legal.ts` (G2).
 *
 * Replaces the hardcoded `STATIC_CATALOG_AUDIT` array that lived in
 * `SeoSection.tsx`. The **route list** comes strictly from:
 *   - `SITEMAP_PAGES`
 *   - `LEGAL_NAV`
 *   - `NOINDEX_ROUTES`
 *
 * Adding or removing a route in any of those manifests updates the admin SEO
 * audit automatically. Preview copy below is only default text for the SERP
 * simulator; it never decides which routes are audited.
 */

import { LEGAL_DOCS, LEGAL_NAV } from "./legal";
import { NOINDEX_ROUTES, SITEMAP_PAGES, type ChangeFrequency } from "./nav";
import { metaDescription, metaTitle } from "./seo";
import { SITE } from "./site";

export interface SeoAuditCatalogEntry {
  path: string;
  title: string;
  description: string;
  priority: number;
  changeFreq: ChangeFrequency;
}

const PREVIEW_COPY: Readonly<Record<string, { title: string; description: string }>> = {
  "/": {
    title: "Colleges in India: Fees, Cutoffs & Compare",
    description:
      "Search colleges across India by course, fees, entrance exam and placements. Compare them side by side and get free admission guidance.",
  },
  "/colleges": {
    title: "Best Colleges in India: Rankings, Fees & Cutoffs",
    description:
      "Compare best colleges in India by NIRF ranking, fees, placements, cutoffs and entrance exams. Filter by stream, city or state.",
  },
  "/courses": {
    title: "Explore Courses",
    description:
      "Browse degrees and specializations — B.Tech, MBA, BBA, B.Sc, Law, Pharmacy and more — offered by colleges across India.",
  },
  "/exams": {
    title: "Entrance Exams",
    description:
      "Explore major Indian entrance exams — JEE Main, NEET UG, CUET, BITSAT, GATE, CAT, CLAT and more. Check eligibility, dates, pattern and fees.",
  },
  "/mock-tests": {
    title: "Mock Tests",
    description:
      "Attempt free exam-style mock tests for JEE Main, NEET, CAT and more. Get instant score, percentile, topic-wise analysis and full solutions.",
  },
  "/ask-ai": {
    title: "Ask Padhaanewala AI",
    description:
      "Chat with Padhaanewala AI — your education assistant. Ask about colleges, courses, exams, scholarships and admission processes.",
  },
  "/scholarships": {
    title: "Scholarships",
    description:
      "Discover merit-based and need-based scholarships for Indian students — national schemes, private foundations and college-specific support.",
  },
  "/compare": {
    title: "Compare Colleges",
    description:
      "Compare up to 4 colleges side by side on fees, placements, ratings, hostels, accreditation and entrance exams.",
  },
  "/reviews": {
    title: "College Reviews",
    description:
      "Read and write reviews for colleges across India. See ratings for academics, placements, campus life and more from students and alumni.",
  },
  "/blog": {
    title: "Blog & Resources",
    description:
      "Articles and guides on admissions, NEET, AYUSH, scholarships, careers, exams and college guides from the Padhaanewala editorial team.",
  },
  "/admission": {
    title: "Get Admission Help",
    description:
      "Get free admission counselling from Padhaanewala. Fill in your details and our expert counsellors will contact you with a personalised admission plan.",
  },
  "/resources": {
    title: "Resources",
    description:
      "College admission guides, entrance exam tips, counselling strategies and career advice — all curated for Indian students.",
  },
  "/about": {
    title: "About",
    description:
      "Learn about Padhaanewala — our mission to help every Indian student find the right college, with transparency and data-driven discovery.",
  },
  "/contact": {
    title: "Contact Us",
    description:
      "Get in touch with the Padhaanewala team for admissions, scholarships, partnerships or feedback.",
  },
  "/login": {
    title: "Sign in or create an account",
    description:
      "Sign in to Padhaanewala or create a free account to save colleges, courses and scholarships across your devices.",
  },
  "/forgot-password": {
    title: "Reset your password",
    description: "Request a password reset link for your Padhaanewala account.",
  },
  "/reset-password": {
    title: "Choose a new password",
    description: "Set a new password for your Padhaanewala account.",
  },
  "/verify-email": {
    title: "Confirming your email",
    description: "Confirming the email address on your Padhaanewala account.",
  },
  "/add-college": {
    title: "Add Your College",
    description:
      "College owner or representative? Add your college to Padhaanewala. Every submission is reviewed by our team before it is published.",
  },
  "/suggest-college": {
    title: "Suggest Colleges For Me",
    description:
      "Answer a short questionnaire about your course, rank, budget and preferences to get a personalised shortlist of colleges.",
  },
};

function labelFromPath(path: string): string {
  const segment = path.split("/").filter(Boolean).pop() ?? "Home";
  return segment
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function buildSeoAuditCatalog(): SeoAuditCatalogEntry[] {
  const seen = new Set<string>();
  const catalog: SeoAuditCatalogEntry[] = [];

  const push = (entry: SeoAuditCatalogEntry) => {
    if (seen.has(entry.path)) return;
    seen.add(entry.path);
    catalog.push(entry);
  };

  for (const page of SITEMAP_PAGES) {
    const preview = PREVIEW_COPY[page.path];
    push({
      path: page.path,
      title: preview?.title ?? `${labelFromPath(page.path)} — ${SITE.name}`,
      description: preview?.description ?? SITE.description,
      priority: page.priority,
      changeFreq: page.changeFrequency,
    });
  }

  for (const legal of LEGAL_NAV) {
    const doc = LEGAL_DOCS.find((d) => d.slug === legal.slug);
    push({
      path: legal.href,
      title: metaTitle(legal.title),
      description: metaDescription(doc?.description ?? `${legal.title} for ${SITE.name}.`),
      priority: 0.2,
      changeFreq: "yearly",
    });
  }

  for (const path of NOINDEX_ROUTES) {
    const preview = PREVIEW_COPY[path];
    push({
      path,
      title: preview?.title ?? `${labelFromPath(path)} — ${SITE.name}`,
      description: preview?.description ?? SITE.description,
      priority: 0.1,
      changeFreq: "monthly",
    });
  }

  return catalog;
}
