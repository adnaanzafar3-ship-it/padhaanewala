import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

import { afterEach, describe, expect, it, vi } from "vitest";

import robots from "@/app/robots";
import { LEGAL_NAV } from "@/lib/legal";
import {
  BETA_HIDDEN_ROUTES,
  NOINDEX_ROUTES,
  PRIVATE_ROUTES,
  ROBOTS_DISALLOW,
  SITEMAP_PAGES,
  SITEMAP_SLUG_SECTIONS,
} from "@/lib/nav";
import {
  DESCRIPTION_MAX,
  TITLE_MAX,
  blogPostingLd,
  breadcrumbLd,
  canonicalFor,
  clamp,
  collegeLd,
  courseMetaLd,
  eventLd,
  faqPageLd,
  isAbsoluteCanonicalUrl,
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
    expect(seoIssues({ path: "/colleges?city=delhi", title: "ok", description: "ok" })).toHaveLength(
      1,
    );
    expect(seoIssues({ path: "/colleges#fees", title: "ok", description: "ok" })).toHaveLength(1);
  });

  it("validates absolute canonical override URLs", () => {
    expect(isAbsoluteCanonicalUrl("https://example.com/article")).toBe(true);
    expect(isAbsoluteCanonicalUrl("http://example.com/article")).toBe(true);
    expect(isAbsoluteCanonicalUrl("/relative/path")).toBe(false);
    expect(isAbsoluteCanonicalUrl("javascript:alert(1)")).toBe(false);
    expect(isAbsoluteCanonicalUrl("")).toBe(false);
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

  it("emits ISO datePublished/dateModified and up to 110-char headline in blogPostingLd", () => {
    const longTitle =
      "How to Choose the Right Engineering College in India: A Complete Student Guide for 2026-27 Admissions";
    const post: BlogPost = {
      id: "1",
      slug: "choose-engineering-college",
      title: longTitle,
      category: "Admissions",
      excerpt: "Practical checklist for comparing engineering colleges.",
      content: ["Detailed guide."],
      author: "Editorial Team",
      authorRole: "Editorial",
      date: "12 Dec 2026",
      publishedAtIso: "2026-12-12T10:00:00Z",
      updatedAtIso: "2026-12-18T12:30:00Z",
      readTime: "5 min read",
      tags: ["Admissions"],
    };
    const node = blogPostingLd(post);
    expect(node.datePublished).toBe("2026-12-12T10:00:00Z");
    expect(node.dateModified).toBe("2026-12-18T12:30:00Z");
    expect(node.headline).toBe(longTitle);

    const displayOnly = blogPostingLd({ ...post, publishedAtIso: undefined, updatedAtIso: undefined });
    expect(displayOnly.datePublished).toBeUndefined();
    expect(displayOnly.dateModified).toBeUndefined();
  });

  it("emits a valid Course node from CourseMeta via courseMetaLd", () => {
    const node = courseMetaLd(
      {
        slug: "btech-computer-science",
        name: "B.Tech Computer Science",
        degree: "B.Tech",
        level: "UG",
        description: "Core software engineering degree.",
        duration: "4 Years",
        avgFeeYear: 250000,
        hot: true,
      },
      "/courses/btech-computer-science",
    );
    expect(node).toMatchObject({
      "@type": "Course",
      name: "B.Tech Computer Science",
      url: `${SITE_URL}/courses/btech-computer-science`,
      provider: { "@id": `${SITE_URL}/#organization` },
      educationalLevel: "UG",
      timeRequired: "4 Years",
    });
  });

  it("emits at most one <JsonLd> block per page route (single @graph)", () => {
    function pageFiles(dir: string): string[] {
      const out: string[] = [];
      for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = resolve(dir, entry.name);
        if (entry.isDirectory()) out.push(...pageFiles(full));
        else if (entry.name === "page.tsx") out.push(full);
      }
      return out;
    }
    for (const file of pageFiles(APP_DIR)) {
      const src = readFileSync(file, "utf8");
      const count = (src.match(/<JsonLd\b/g) ?? []).length;
      expect(count, `${file} must emit at most one <JsonLd> block`).toBeLessThanOrEqual(1);
    }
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

  it("has unique titles and descriptions across all catalog routes (E1)", () => {
    const catalog = buildSeoAuditCatalog();
    const titles = catalog.map((c) => c.title.trim().toLowerCase());
    const descriptions = catalog.map((c) => c.description.trim().toLowerCase());
    expect(new Set(titles).size, "duplicate titles found in catalog").toBe(titles.length);
    expect(new Set(descriptions).size, "duplicate descriptions found in catalog").toBe(
      descriptions.length,
    );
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

describe("§4.1 route classification and robots policy enforcement", () => {
  function staticAppRoutes(dir = APP_DIR, prefix = ""): string[] {
    const routes: string[] = [];
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (entry.name.startsWith("[") || entry.name === "api") continue;
        routes.push(...staticAppRoutes(resolve(dir, entry.name), `${prefix}/${entry.name}`));
      } else if (entry.name === "page.tsx") {
        routes.push(prefix || "/");
      }
    }
    return routes;
  }

  function metadataSourceFor(route: string): string {
    const pageFile = routeFileFor(route);
    const source = readFileSync(pageFile, "utf8");
    if (source.includes("pageMetadata(")) return source;
    const layoutFile = resolve(pageFile, "../layout.tsx");
    return existsSync(layoutFile) ? readFileSync(layoutFile, "utf8") : source;
  }

  it("classifies every static route and requires pageMetadata() everywhere", () => {
    const sitemapSet = new Set(SITEMAP_PAGES.map((p) => p.path));
    const noindexSet = new Set<string>(NOINDEX_ROUTES);
    const disallowedSet = new Set<string>([...BETA_HIDDEN_ROUTES, ...PRIVATE_ROUTES]);

    for (const route of staticAppRoutes()) {
      const buckets = [
        sitemapSet.has(route) ? "sitemap" : null,
        noindexSet.has(route) ? "noindex" : null,
        disallowedSet.has(route) ? "disallow" : null,
      ].filter(Boolean);

      expect(buckets, `${route} must belong to exactly one index policy bucket`).toHaveLength(1);

      const src = metadataSourceFor(route);
      expect(src, `${route} must call pageMetadata()`).toContain("pageMetadata(");
      expect(src, `${route} must not hand-roll a raw Metadata literal`).not.toMatch(
        /export const metadata[^=]*=\s*\{/,
      );
    }
  });

  it("keeps NOINDEX_ROUTES crawlable (never in ROBOTS_DISALLOW) with follow:true", () => {
    for (const route of NOINDEX_ROUTES) {
      expect(ROBOTS_DISALLOW, `${route} must not be disallowed`).not.toContain(route);
      const src = metadataSourceFor(route);
      expect(src, `${route} must pass noindex: true`).toMatch(/noindex\s*:\s*true/);
      expect(src, `${route} must stay follow: true`).not.toMatch(/nofollow\s*:\s*true/);
    }
  });

  it("marks every beta/private page noindex:true and nofollow:true", () => {
    for (const route of [...BETA_HIDDEN_ROUTES, ...PRIVATE_ROUTES]) {
      const pageFile = routeFileFor(route);
      if (!existsSync(pageFile)) continue;
      const src = metadataSourceFor(route);
      expect(src, `${route} must pass noindex: true`).toMatch(/noindex\s*:\s*true/);
      expect(src, `${route} must pass nofollow: true`).toMatch(/nofollow\s*:\s*true/);
    }
  });
});

describe("§4.2 technical SEO rules", () => {
  it("never keeps hand-edited robots.txt or sitemap.xml in public/", () => {
    const publicDir = resolve(import.meta.dirname, "../public");
    expect(existsSync(resolve(publicDir, "robots.txt"))).toBe(false);
    expect(existsSync(resolve(publicDir, "sitemap.xml"))).toBe(false);
  });

  it("sets poweredByHeader: false and AVIF/WebP image formats in next.config.ts", () => {
    const cfg = readFileSync(resolve(import.meta.dirname, "../next.config.ts"), "utf8");
    expect(cfg).toContain("poweredByHeader: false");
    expect(cfg).toContain('formats: ["image/avif", "image/webp"]');
  });

  it("marks not-found and error pages as noindex", () => {
    const notFound = readFileSync(resolve(APP_DIR, "not-found.tsx"), "utf8");
    expect(notFound).toContain("pageMetadata(");
    expect(notFound).toMatch(/noindex\s*:\s*true/);

    const err = readFileSync(resolve(APP_DIR, "error.tsx"), "utf8");
    expect(err).toContain('name="robots" content="noindex, nofollow"');

    const globalErr = readFileSync(resolve(APP_DIR, "global-error.tsx"), "utf8");
    expect(globalErr).toContain('name="robots" content="noindex, nofollow"');
  });

  it("calls notFound() on every [slug] detail route (no soft 404s)", () => {
    const dynamicRoutes = [
      "colleges/[slug]/page.tsx",
      "courses/[slug]/page.tsx",
      "exams/[slug]/page.tsx",
      "scholarships/[slug]/page.tsx",
      "blog/[slug]/page.tsx",
      "mock-tests/[slug]/page.tsx",
      "legal/[slug]/page.tsx",
    ];
    for (const rel of dynamicRoutes) {
      const src = readFileSync(resolve(APP_DIR, rel), "utf8");
      expect(src, `${rel} must call notFound() for unknown slugs`).toMatch(/\bnotFound\(\)/);
    }
  });
});

describe("§4.5 brand entity consistency (GEO/LLMO)", () => {
  const FRONTEND_DIR = resolve(import.meta.dirname, "..");
  const FORBIDDEN_LITERALS = [
    "padhaanewalaquery@gmail.com",
    "9739153349",
    "97391 53349",
    "instagram.com/padhaanewala",
    "linkedin.com/company/padhaanewala",
    "youtube.com/@padhaanewala",
    "x.com/padhaanewala",
  ];

  function tsxFiles(dir: string): string[] {
    const out: string[] = [];
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = resolve(dir, entry.name);
      if (entry.isDirectory()) out.push(...tsxFiles(full));
      else if (entry.name.endsWith(".tsx") || entry.name.endsWith(".ts")) out.push(full);
    }
    return out;
  }

  it("reads NAP and social profile URLs exclusively from lib/site.ts", () => {
    const targets = [
      ...tsxFiles(APP_DIR),
      ...tsxFiles(resolve(FRONTEND_DIR, "frontend/components")),
    ];
    for (const file of targets) {
      const src = readFileSync(file, "utf8");
      for (const literal of FORBIDDEN_LITERALS) {
        expect(
          src,
          `${file} hardcodes "${literal}" — import from lib/site.ts instead`,
        ).not.toContain(literal);
      }
    }
  });
});

describe("§4.6 brand, local & reputation guards", () => {
  const FRONTEND_DIR = resolve(import.meta.dirname, "..");

  function sourceFiles(dir: string): string[] {
    const out: string[] = [];
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = resolve(dir, entry.name);
      if (entry.isDirectory()) out.push(...sourceFiles(full));
      else if (entry.name.endsWith(".tsx") || entry.name.endsWith(".ts")) out.push(full);
    }
    return out;
  }

  it("contains no hardcoded phone numbers or aggregateRating outside lib/site.ts / lib/seo.ts", () => {
    const targets = [
      ...sourceFiles(APP_DIR),
      ...sourceFiles(resolve(FRONTEND_DIR, "frontend/components")),
    ];
    for (const file of targets) {
      const src = readFileSync(file, "utf8");
      expect(src, `${file} must not hardcode a phone number`).not.toMatch(
        /\+91[\s-]?\d{4,}|tel:\+?\d{6,}|wa\.me\/\d{6,}/,
      );
      expect(src, `${file} must emit aggregateRating only via collegeLd()`).not.toContain(
        "aggregateRating",
      );
    }
  });

  it("retains the statutory grievance-officer production build gate in next.config.ts", () => {
    const cfg = readFileSync(resolve(FRONTEND_DIR, "next.config.ts"), "utf8");
    expect(cfg).toContain("NEXT_PUBLIC_GRIEVANCE_OFFICER_NAME");
    expect(cfg).toContain('process.env.APP_ENV === "production"');
  });
});

describe("§4.8 privacy-first measurement guard", () => {
  const FRONTEND_DIR = resolve(import.meta.dirname, "..");

  it("installs no third-party analytics or session-recording SDKs while legal copy promises none", () => {
    const pkg = JSON.parse(readFileSync(resolve(FRONTEND_DIR, "package.json"), "utf8")) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    const deps = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
    const forbidden = [
      "@vercel/analytics",
      "@sentry/",
      "react-ga",
      "mixpanel",
      "posthog",
      "amplitude",
      "@segment/",
      "hotjar",
    ];
    for (const prefix of forbidden) {
      expect(
        deps.filter((name) => name.startsWith(prefix)),
        `Found third-party tracker package matching "${prefix}" — update lib/legal.ts first`,
      ).toEqual([]);
    }

    const layout = readFileSync(resolve(APP_DIR, "layout.tsx"), "utf8");
    for (const host of [
      "googletagmanager.com",
      "google-analytics.com",
      "connect.facebook.net",
      "clarity.ms",
      "hotjar.com",
    ]) {
      expect(layout, `layout.tsx injects tracker host "${host}"`).not.toContain(host);
    }
  });
});
