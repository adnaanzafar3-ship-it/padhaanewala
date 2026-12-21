import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

import { afterEach, describe, expect, it, vi } from "vitest";

import robots from "@/app/robots";
import { LEGAL_NAV } from "@/lib/legal";
import { NOINDEX_ROUTES, SITEMAP_PAGES, SITEMAP_SLUG_SECTIONS } from "@/lib/nav";
import {
  DESCRIPTION_MAX,
  TITLE_MAX,
  breadcrumbLd,
  canonicalFor,
  clamp,
  collegeLd,
  eventLd,
  faqPageLd,
  ldGraph,
  pageMetadata,
  scholarshipLd,
  seoIssues,
  siteVerification,
} from "@/lib/seo";
import { buildSeoAuditCatalog } from "@/lib/seo-audit";
import {
  hasSubstantiveText,
  isSubstantiveBlogPost,
  isSubstantiveCollege,
  isSubstantiveCourse,
  isSubstantiveExam,
  isSubstantiveMockTest,
  isSubstantiveScholarship,
} from "@/lib/seo-quality";
import { SITE, SITE_URL } from "@/lib/site";
import type { BlogPost, College, Exam, MockTest, Scholarship } from "@/lib/types";

const APP_DIR = resolve(import.meta.dirname, "../app");

function routeFileFor(path: string): string {
  const dir = path === "/" ? APP_DIR : resolve(APP_DIR, path.slice(1));
  return resolve(dir, "page.tsx");
}

function readPageMetadataBlock(source: string): string | null {
  const match = /pageMetadata\(\{([\s\S]*?)\}\)/.exec(source);
  return match ? match[1] : null;
}

function extractField(block: string, field: "title" | "description" | "path"): string | null {
  const re = new RegExp(`${field}:\\s*(?:"([^"]*)"|'([^']*)'|\`([^\`]*)\`|([A-Za-z0-9_.]+))`);
  const m = re.exec(block);
  if (!m) return null;
  if (m[1] !== undefined) return m[1];
  if (m[2] !== undefined) return m[2];
  if (m[3] !== undefined) return m[3].replace(/\$\{[^}]*\}/g, "100");
  if (m[4] === "SITE.tagline") return SITE.tagline;
  return m[4];
}

describe("pageMetadata", () => {
  it("returns a complete metadata object with canonical, robots, OpenGraph and Twitter tags", () => {
    const meta = pageMetadata({
      title: "Explore Colleges",
      description: "Browse and compare colleges across India.",
      path: "/colleges",
    });

    expect(meta.title).toBe("Explore Colleges");
    expect(meta.description).toBe("Browse and compare colleges across India.");
    expect(meta.alternates?.canonical).toBe(canonicalFor("/colleges"));
    expect(meta.robots).toEqual({ index: true, follow: true });
    expect(meta.openGraph).toMatchObject({
      type: "website",
      locale: "en_IN",
      url: canonicalFor("/colleges"),
      siteName: SITE.name,
      title: "Explore Colleges",
      description: "Browse and compare colleges across India.",
    });
    expect(meta.twitter).toMatchObject({
      card: "summary_large_image",
      title: "Explore Colleges",
      description: "Browse and compare colleges across India.",
    });
  });

  it("passes openGraph.authors as string[] and top-level authors as objects for articles", () => {
    const meta = pageMetadata({
      title: "Sample Guide",
      description: "An answer-first guide for students.",
      path: "/blog/sample-guide",
      type: "article",
      publishedTime: "2026-01-15",
      authors: ["Editorial Team"],
    });

    expect(meta.authors).toEqual([{ name: "Editorial Team" }]);
    expect(meta.openGraph).toMatchObject({
      type: "article",
      publishedTime: "2026-01-15",
      authors: ["Editorial Team"],
    });
  });

  it("omits authors when none are provided on an article", () => {
    const meta = pageMetadata({
      title: "Exam Guide",
      description: "Dates and eligibility details.",
      path: "/exams/jee-main",
      type: "article",
    });

    expect(meta.authors).toBeUndefined();
    expect((meta.openGraph as Record<string, unknown>)?.authors).toBeUndefined();
  });

  it("sets robots correctly for noindex and nofollow combinations", () => {
    expect(
      pageMetadata({ title: "Login", description: "Sign in.", path: "/login", noindex: true }).robots,
    ).toEqual({ index: false, follow: true });

    expect(
      pageMetadata({
        title: "Private",
        description: "Hidden.",
        path: "/dashboard",
        noindex: true,
        nofollow: true,
      }).robots,
    ).toEqual({ index: false, follow: false });
  });

  it("clamps overlong title and description within budgets", () => {
    const longTitle = "A".repeat(TITLE_MAX + 25);
    const longDesc = "word ".repeat(50);
    const clampedTitle = clamp(longTitle, TITLE_MAX);
    const clampedDesc = clamp(longDesc, DESCRIPTION_MAX);

    expect(clampedTitle.length).toBeLessThanOrEqual(TITLE_MAX);
    expect(clampedDesc.length).toBeLessThanOrEqual(DESCRIPTION_MAX);
  });
});

describe("seoIssues", () => {
  it("passes a clean route", () => {
    expect(
      seoIssues({
        path: "/colleges",
        title: "Explore Colleges",
        description: "Browse and compare colleges across India.",
      }),
    ).toEqual([]);
  });

  it("flags empty and over-budget metadata and invalid canonical paths", () => {
    expect(seoIssues({ path: "/bad", title: "", description: "ok" })).toHaveLength(1);
    expect(
      seoIssues({ path: "/bad", title: "x".repeat(TITLE_MAX + 1), description: "ok" }),
    ).toHaveLength(1);
    expect(seoIssues({ path: "/bad", title: "ok", description: "" })).toHaveLength(1);
    expect(
      seoIssues({ path: "/bad", title: "ok", description: "x".repeat(DESCRIPTION_MAX + 1) }),
    ).toHaveLength(1);
    expect(seoIssues({ path: "colleges", title: "ok", description: "ok" })).toHaveLength(1);
  });
});

describe("structured data helpers", () => {
  const baseExam: Exam = {
    id: "jee-main",
    slug: "jee-main",
    name: "Joint Entrance Examination Main",
    shortName: "JEE Main",
    level: "UG",
    conductingBody: "NTA",
    type: "Engineering",
    overview: "National-level engineering entrance examination.",
    eligibility: "Class 12 PCM",
    fees: "₹1,000",
    pattern: ["Computer Based Test"],
    questionCount: 75,
    duration: "3 hours",
    marking: "+4",
    negativeMarking: "-1",
    dates: [{ label: "Tentative exam", date: "Expected January 2027", tentative: true }],
    stage: "Registration Open",
    website: "https://jeemain.nta.nic.in/",
    coursesAccepted: [],
    collegesAccepting: [],
    faqs: [],
  };

  it("preserves canonical exam URL in eventLd even when exam.website is present", () => {
    const node = eventLd(baseExam);
    expect(node.url).toBe(`${SITE_URL}/exams/jee-main`);
    expect(node.sameAs).toBe("https://jeemain.nta.nic.in/");
    expect(node.startDate).toBeUndefined();
  });

  it("emits startDate in eventLd only for confirmed ISO dates", () => {
    const node = eventLd({
      ...baseExam,
      dates: [{ label: "Session 1", date: "2027-01-22", tentative: false }],
    });
    expect(node.startDate).toBe("2027-01-22");
  });

  it("points scholarshipLd url to the detail page rather than the listing", () => {
    const scholarship: Scholarship = {
      id: "nsp merit-1",
      name: "NSP Merit Scholarship",
      provider: "Government of India",
      amount: "₹50,000/year",
      eligibility: "Merit students",
      deadline: "2026-10-31",
      renewable: true,
      tags: ["Merit"],
      color: "purple",
      documents: [],
      applicationProcess: [],
    };
    const node = scholarshipLd(scholarship);
    expect(node.url).toBe(`${SITE_URL}/scholarships/${encodeURIComponent(scholarship.id)}`);
    expect(node.url).not.toBe(`${SITE_URL}/scholarships`);
    expect(node.funder).toEqual({ "@type": "Organization", name: "Government of India" });
    expect(scholarshipLd({ ...scholarship, provider: "—" }).funder).toBeUndefined();
  });

  it("omits aggregateRating in collegeLd unless both rating and reviewCount are positive", () => {
    const baseCollege = {
      name: "Sample College",
      slug: "sample-college",
      tagline: "Engineering excellence",
      overview: "Overview text",
      city: "Bengaluru",
      state: "Karnataka",
      pincode: "560100",
      rating: 4.5,
      reviewCount: 0,
      courses: [],
    } as unknown as College;

    expect(collegeLd(baseCollege).aggregateRating).toBeUndefined();
    expect(collegeLd({ ...baseCollege, reviewCount: 12 }).aggregateRating).toEqual({
      "@type": "AggregateRating",
      ratingValue: 4.5,
      reviewCount: 12,
    });
  });

  it("wraps non-null nodes into a single @graph", () => {
    const graph = ldGraph([
      breadcrumbLd([{ name: "Home", path: "/" }]),
      faqPageLd([]),
      breadcrumbLd([
        { name: "Home", path: "/" },
        { name: "Exams", path: "/exams" },
      ]),
    ]);
    expect(graph["@context"]).toBe("https://schema.org");
    expect(graph["@graph"]).toHaveLength(1);
  });
});

describe("SITE_URL fallback", () => {
  const original = process.env.NEXT_PUBLIC_SITE_URL;

  afterEach(() => {
    if (original === undefined) {
      delete process.env.NEXT_PUBLIC_SITE_URL;
    } else {
      process.env.NEXT_PUBLIC_SITE_URL = original;
    }
    vi.resetModules();
  });

  it("falls back to https://padhaanewala.com when env var is empty or whitespace", async () => {
    process.env.NEXT_PUBLIC_SITE_URL = "   ";
    vi.resetModules();
    const { SITE_URL: loaded } = await import("@/lib/site");
    expect(loaded).toBe(`https://${SITE.domain}`);
  });

  it("strips trailing slashes from a configured origin", async () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://staging.padhaanewala.com///";
    vi.resetModules();
    const { SITE_URL: loaded } = await import("@/lib/site");
    expect(loaded).toBe("https://staging.padhaanewala.com");
  });
});

describe("SITEMAP_PAGES metadata enforcement", () => {
  it("every static route uses pageMetadata() and satisfies title/description budgets", () => {
    const issues: string[] = [];

    for (const page of SITEMAP_PAGES) {
      const file = routeFileFor(page.path);
      expect(existsSync(file), `Missing page file for ${page.path}: ${file}`).toBe(true);

      const source = readFileSync(file, "utf8");
      const block = readPageMetadataBlock(source);
      expect(block, `${page.path} must call pageMetadata()`).not.toBeNull();
      if (!block) continue;

      const title = extractField(block, "title") ?? "";
      const description = extractField(block, "description") ?? "";
      const path = extractField(block, "path") ?? "";

      expect(path, `${page.path} canonical path mismatch`).toBe(page.path);
      issues.push(...seoIssues({ path, title, description }));
    }

    expect(issues).toEqual([]);
  });
});

describe("sitemap manifest & freshness (G5, G6)", () => {
  it("enumerates scholarships in SITEMAP_SLUG_SECTIONS", () => {
    expect(SITEMAP_SLUG_SECTIONS.map((s) => s.section)).toContain("scholarships");
    expect(SITEMAP_SLUG_SECTIONS.find((s) => s.section === "scholarships")?.pathPrefix).toBe(
      "/scholarships",
    );
  });

  it("never synthesises lastModified with new Date() in app/sitemap.ts", () => {
    const source = readFileSync(resolve(APP_DIR, "sitemap.ts"), "utf8");
    const codeOnly = source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
    expect(codeOnly).not.toMatch(/new\s+Date\s*\(/);
  });
});

describe("admin SEO audit catalogue (G2)", () => {
  it("derives its exact route inventory from SITEMAP_PAGES, LEGAL_NAV and NOINDEX_ROUTES", () => {
    const catalog = buildSeoAuditCatalog();
    const expected = Array.from(
      new Set([
        ...SITEMAP_PAGES.map((p) => p.path),
        ...LEGAL_NAV.map((l) => l.href),
        ...NOINDEX_ROUTES,
      ]),
    );
    expect(catalog.map((c) => c.path)).toEqual(expected);

    const issues = catalog.flatMap((entry) =>
      seoIssues({ path: entry.path, title: entry.title, description: entry.description }),
    );
    expect(issues).toEqual([]);
  });
});

describe("search console verification metadata (G3)", () => {
  it("omits verification metadata when env vars are unset or blank", () => {
    expect(siteVerification({})).toBeUndefined();
    expect(
      siteVerification({
        NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION: "   ",
        NEXT_PUBLIC_BING_SITE_VERIFICATION: "",
      }),
    ).toBeUndefined();
  });

  it("emits google and bing verification tokens when configured", () => {
    expect(
      siteVerification({
        NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION: "google-token",
        NEXT_PUBLIC_BING_SITE_VERIFICATION: "bing-token",
      }),
    ).toEqual({
      google: "google-token",
      other: { "msvalidate.01": "bing-token" },
    });
  });
});

describe("thin-page quality gate (G7)", () => {
  it("rejects blank and em-dash placeholder text", () => {
    expect(hasSubstantiveText("")).toBe(false);
    expect(hasSubstantiveText("   ")).toBe(false);
    expect(hasSubstantiveText("—")).toBe(false);
    expect(hasSubstantiveText("-")).toBe(false);
    expect(hasSubstantiveText("Real overview")).toBe(true);
  });

  it("classifies empty vs substantive records across all 6 catalogue sections", () => {
    expect(
      isSubstantiveCollege({
        overview: "",
        tagline: "—",
        courses: [],
        reviewCount: 0,
      } as unknown as College),
    ).toBe(false);
    expect(
      isSubstantiveCollege({
        overview: "Ranked engineering college.",
        tagline: "",
        courses: [],
        reviewCount: 0,
      } as unknown as College),
    ).toBe(true);

    expect(
      isSubstantiveCourse({
        slug: "x",
        name: "X",
        degree: "X",
        level: "UG",
        description: "",
        duration: "4 years",
        avgFeeYear: 0,
        hot: false,
      }),
    ).toBe(false);
    expect(
      isSubstantiveCourse({
        slug: "x",
        name: "X",
        degree: "X",
        level: "UG",
        description: "Covers software engineering.",
        duration: "4 years",
        avgFeeYear: 0,
        hot: false,
      }),
    ).toBe(true);

    expect(
      isSubstantiveExam({ overview: "", eligibility: "", pattern: [], dates: [] } as unknown as Exam),
    ).toBe(false);
    expect(
      isSubstantiveExam({ overview: "Entrance exam.", eligibility: "", pattern: [], dates: [] } as unknown as Exam),
    ).toBe(true);

    expect(
      isSubstantiveScholarship({
        eligibility: "—",
        amount: "",
        applicationProcess: [],
        documents: [],
      } as unknown as Scholarship),
    ).toBe(false);
    expect(
      isSubstantiveScholarship({
        eligibility: "Class 12 students",
        amount: "",
        applicationProcess: [],
        documents: [],
      } as unknown as Scholarship),
    ).toBe(true);

    expect(isSubstantiveBlogPost({ content: ["   "], excerpt: "" } as unknown as BlogPost)).toBe(
      false,
    );
    expect(
      isSubstantiveBlogPost({ content: ["Helpful guide."], excerpt: "" } as unknown as BlogPost),
    ).toBe(true);

    expect(isSubstantiveMockTest({ questionCount: 0 } as unknown as MockTest)).toBe(false);
    expect(isSubstantiveMockTest({ questionCount: 25 } as unknown as MockTest)).toBe(true);
  });
});

describe("AI crawler access & llms.txt (G9)", () => {
  it("keeps robots open for answer-engine crawlers", () => {
    const config = robots();
    const rules = Array.isArray(config.rules) ? config.rules : [config.rules];
    const wildcard = rules.find((r) => r.userAgent === "*");
    expect(wildcard?.allow).toBe("/");

    for (const bot of ["GPTBot", "PerplexityBot", "Google-Extended", "ClaudeBot"]) {
      const blocked = rules.some(
        (r) =>
          (r.userAgent === bot || (Array.isArray(r.userAgent) && r.userAgent.includes(bot))) &&
          (r.disallow === "/" || (Array.isArray(r.disallow) && r.disallow.includes("/"))),
      );
      expect(blocked, `${bot} must not be disallowed`).toBe(false);
    }
  });

  it("ships public/llms.txt with canonical apex links", () => {
    const llms = readFileSync(resolve(import.meta.dirname, "../public/llms.txt"), "utf8");
    expect(llms).toContain(`https://${SITE.domain}/sitemap.xml`);
    expect(llms).toContain(`https://${SITE.domain}/colleges`);
    expect(llms).toContain(`https://${SITE.domain}/exams`);
    expect(llms).not.toContain("www.padhaanewala.com");
    expect(llms).not.toContain("padhaanewala.in");
  });
});
