import type { Metadata } from "next";
import { MockTestEngine } from "@/components/mocktests/MockTestEngine";
import { AdmissionHelpBanner } from "@/components/admission/AdmissionHelpBanner";
import { JsonLd } from "@/components/seo/JsonLd";
import { HubFaqSection } from "@/components/seo/HubFaqSection";
import { resolveMockTests } from "@/lib/content";
import { breadcrumbLd, faqPageLd, itemListLd, ldGraph, pageMetadata } from "@/lib/seo";
import type { Faq } from "@/lib/types";

export async function generateMetadata(): Promise<Metadata> {
  return pageMetadata({
    title: "Mock Tests",
    description:
      "Attempt free exam-style mock tests for JEE Main, NEET, CAT and more. Get instant score, percentile, topic-wise analysis and full solutions.",
    path: "/mock-tests",
    keywords: [
      "free mock test online india",
      "jee main free mock test",
      "neet ug practice test online",
      "cuet mock test free",
      "cat online mock test",
      "timed entrance exam practice",
      "mock test with instant analysis",
    ],
  });
}

export default async function MockTestsPage() {
  const { data: tests } = await resolveMockTests();

  const faqs: Faq[] = [
    {
      q: "Are mock tests on padhaanewala free to practice?",
      a: `Yes. You can explore ${tests.length.toLocaleString("en-IN")} exam-style mock tests designed for timed practice with negative marking, instant scoring and topic-wise performance analysis.`,
    },
    {
      q: "Which exams are covered by the mock test portal?",
      a: "Use the catalogue to find full-length and sectional practice papers for major Indian entrance exams including JEE Main, NEET UG, CUET UG and CAT.",
    },
    {
      q: "How should I use mock test results to improve my rank?",
      a: "Review every incorrect and skipped question, track accuracy by topic, and practise under real exam timing before shortlisting colleges based on your target percentile.",
    },
  ];

  const jsonLd = ldGraph([
    itemListLd(
      tests.map((test) => ({ name: test.title, path: `/mock-tests/${test.slug}` })),
      "Free Entrance Exam Mock Tests",
    ),
    breadcrumbLd([
      { name: "Home", path: "/" },
      { name: "Mock Tests", path: "/mock-tests" },
    ]),
    faqPageLd(faqs),
  ]);

  return (
    <section className="mx-auto max-w-7xl px-4 pt-28 pb-12 sm:px-6 sm:pt-32 lg:px-8 lg:pt-36 lg:pb-16">
      <JsonLd data={jsonLd} />
      <div className="mb-8">
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-purple-950 sm:text-4xl">
          Mock Tests
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-gray-600">
          Practice full-length and section-wise mock tests with a real exam timer. View your score,
          percentile, topic-wise performance and step-by-step solutions instantly.
        </p>
      </div>
      <MockTestEngine tests={tests} />
      <div className="pt-6">
        <AdmissionHelpBanner />
      </div>
      <div className="mt-8">
        <HubFaqSection faqs={faqs} />
      </div>
    </section>
  );
}
