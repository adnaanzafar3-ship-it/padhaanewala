import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { CollegesOverviewSection } from "@/components/seo/CollegesOverviewSection";
import { CounsellingPortalsSection } from "@/components/seo/CounsellingPortalsSection";
import { CoursesOverviewSection } from "@/components/seo/CoursesOverviewSection";
import { ExamsOverviewSection } from "@/components/seo/ExamsOverviewSection";
import { ScholarshipsOverviewSection } from "@/components/seo/ScholarshipsOverviewSection";
import { ScholarshipDetail } from "@/components/scholarships/ScholarshipDetail";
import { TestSetupScreen } from "@/components/mocktests/TestSetupScreen";
import { AppProvider } from "@/lib/context/AppContext";
import { COLLEGES } from "@/lib/data/colleges";
import { COURSES } from "@/lib/data/courses";
import { EXAMS } from "@/lib/data/exams";
import { SCHOLARSHIPS } from "@/lib/data/scholarships";
import type { MockTest } from "@/lib/types";

const FRONTEND_DIR = resolve(import.meta.dirname, "..");

interface DetailRouteContract {
  section: string;
  files: string[];
  qualityGuard: string;
  requiresBreadcrumbLd: boolean;
}

const DETAIL_ROUTES: DetailRouteContract[] = [
  {
    section: "colleges",
    files: [
      "app/colleges/[slug]/page.tsx",
      "frontend/components/college/CollegeDetailContent.tsx",
    ],
    qualityGuard: "isSubstantiveCollege",
    requiresBreadcrumbLd: true,
  },
  {
    section: "courses",
    files: ["app/courses/[slug]/page.tsx"],
    qualityGuard: "isSubstantiveCourse",
    requiresBreadcrumbLd: true,
  },
  {
    section: "exams",
    files: ["app/exams/[slug]/page.tsx"],
    qualityGuard: "isSubstantiveExam",
    requiresBreadcrumbLd: true,
  },
  {
    section: "scholarships",
    files: [
      "app/scholarships/[slug]/page.tsx",
      "frontend/components/scholarships/ScholarshipDetail.tsx",
    ],
    qualityGuard: "isSubstantiveScholarship",
    requiresBreadcrumbLd: true,
  },
  {
    section: "blog",
    files: ["app/blog/[slug]/page.tsx"],
    qualityGuard: "isSubstantiveBlogPost",
    requiresBreadcrumbLd: true,
  },
  {
    section: "mock-tests",
    files: [
      "app/mock-tests/[slug]/page.tsx",
      "frontend/components/mocktests/TestSetupScreen.tsx",
    ],
    qualityGuard: "isSubstantiveMockTest",
    requiresBreadcrumbLd: true,
  },
];

function stripComments(source: string): string {
  return source
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, "")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/.*$/gm, "$1");
}

describe("detail-page on-page SEO contracts (G8)", () => {
  it.each(DETAIL_ROUTES)(
    "$section detail route has H1, visible breadcrumb, breadcrumbLd, internal links, alt text and thin-page gate",
    ({ section, files, qualityGuard, requiresBreadcrumbLd }) => {
      const combined = files
        .map((rel) => stripComments(readFileSync(resolve(FRONTEND_DIR, rel), "utf8")))
        .join("\n");

      const h1Count =
        (combined.match(/<h1\b/g) ?? []).length +
        (combined.match(/titleAs="h1"/g) ?? []).length;
      expect(h1Count, `${section} must render a single H1`).toBeGreaterThanOrEqual(1);
      expect(h1Count, `${section} must not emit duplicate literal H1s`).toBeLessThanOrEqual(2);

      expect(combined, `${section} must render a visible Breadcrumb nav`).toContain(
        'aria-label="Breadcrumb"',
      );
      if (requiresBreadcrumbLd) {
        expect(combined, `${section} must emit breadcrumbLd()`).toContain("breadcrumbLd(");
      }

      expect(combined, `${section} must contain internal navigation links`).toMatch(
        /<(?:Link|ButtonLink)\b[^>]*href=/,
      );

      expect(combined, `${section} must guard thin pages with ${qualityGuard}`).toContain(
        qualityGuard,
      );

      const imgTags = combined.match(/<img\b[^>]*>/g) ?? [];
      for (const tag of imgTags) {
        expect(tag, `${section} contains <img> without alt attribute: ${tag}`).toContain("alt=");
      }
    },
  );

  it("renders ScholarshipDetail with one H1 and substantive content", () => {
    const html = renderToStaticMarkup(
      <AppProvider>
        <ScholarshipDetail sch={SCHOLARSHIPS[0]} titleAs="h1" />
      </AppProvider>,
    );
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(html).toContain(SCHOLARSHIPS[0].name);
    for (const img of html.match(/<img\b[^>]*>/g) ?? []) {
      expect(img).toContain("alt=");
    }
  });

  it("renders TestSetupScreen with one H1, visible breadcrumb, and internal links", () => {
    const test: MockTest = {
      id: "mt-1",
      slug: "jee-main-sample",
      title: "JEE Main Sample Test",
      exam: "JEE Main",
      examSlug: "jee-main",
      subject: "Physics",
      difficulty: "Medium",
      questionCount: 30,
      durationMins: 60,
      description: "Full practice paper for JEE Main.",
      topics: ["Mechanics"],
      attempts: 1,
    };

    const html = renderToStaticMarkup(
      <TestSetupScreen
        test={test}
        perms={{ camera: "pending", mic: "pending", screen: "pending", fullscreen: "pending" }}
        screenError={null}
        onRequestSetup={() => {}}
        onBegin={() => {}}
      />,
    );

    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(html).toContain('aria-label="Breadcrumb"');
    expect(html).toContain('href="/"');
    expect(html).toContain('href="/mock-tests"');
  });

  it("renders CollegesOverviewSection with semantic table, real rankings and filter links", () => {
    const html = renderToStaticMarkup(<CollegesOverviewSection colleges={COLLEGES} />);
    expect(html).toContain("<table");
    expect(html).toContain("Best Colleges in India: Overview &amp; Published Rankings");
    expect(html).toContain('href="/colleges/iisc-bangalore"');
    expect(html).toContain("NIRF Overall #1 (2025)");
    expect(html).toContain('href="/about#methodology"');
    expect(html).toContain("/colleges?city=");
    expect(html).toContain("/colleges?state=");
    expect(html).toContain("/colleges?course=");
  });

  it("renders nothing for CollegesOverviewSection when the catalogue is empty", () => {
    const html = renderToStaticMarkup(<CollegesOverviewSection colleges={[]} />);
    expect(html).toBe("");
  });

  it("renders ExamsOverviewSection with semantic table and official links", () => {
    const html = renderToStaticMarkup(<ExamsOverviewSection exams={EXAMS} />);
    expect(html).toContain("<table");
    expect(html).toContain('href="/exams/jee-main"');
    expect(html).toContain('href="/mock-tests"');
    expect(renderToStaticMarkup(<ExamsOverviewSection exams={[]} />)).toBe("");
  });

  it("renders ScholarshipsOverviewSection with table and NSP OTR steps", () => {
    const html = renderToStaticMarkup(
      <ScholarshipsOverviewSection scholarships={SCHOLARSHIPS} />,
    );
    expect(html).toContain("<table");
    expect(html).toContain('href="/scholarships/sch01"');
    expect(html).toContain("One-Time Registration (OTR)");
    expect(html).toContain("https://scholarships.gov.in");
    expect(renderToStaticMarkup(<ScholarshipsOverviewSection scholarships={[]} />)).toBe("");
  });

  it("renders CoursesOverviewSection with semantic table and course links", () => {
    const html = renderToStaticMarkup(<CoursesOverviewSection courses={COURSES} />);
    expect(html).toContain("<table");
    expect(html).toContain('href="/courses/btech-computer-science"');
    expect(html).toContain("B.Tech");
    expect(renderToStaticMarkup(<CoursesOverviewSection courses={[]} />)).toBe("");
  });

  it("renders CounsellingPortalsSection with official .nic.in/.gov.in portals and safety note", () => {
    const html = renderToStaticMarkup(<CounsellingPortalsSection />);
    expect(html).toContain("<table");
    expect(html).toContain("https://josaa.nic.in");
    expect(html).toContain("https://mcc.nic.in");
    expect(html).toContain("https://aaccc.gov.in");
    expect(html).toContain("Student safety note:");
  });
});
