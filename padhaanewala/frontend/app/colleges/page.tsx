import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import CollegesExplorer from "@/components/college/CollegesExplorer";
import { AdmissionHelpBanner } from "@/components/admission/AdmissionHelpBanner";
import { JsonLd } from "@/components/seo/JsonLd";
import { CollegesOverviewSection } from "@/components/seo/CollegesOverviewSection";
import { HubFaqSection } from "@/components/seo/HubFaqSection";
import { resolveColleges } from "@/lib/content";
import { breadcrumbLd, faqPageLd, itemListLd, ldGraph, pageMetadata } from "@/lib/seo";
import { SITE } from "@/lib/site";
import type { Faq } from "@/lib/types";

export async function generateMetadata(): Promise<Metadata> {
  const { data } = await resolveColleges();
  return pageMetadata({
    title: "Best Colleges in India: Rankings, Fees & Cutoffs",
    description: `Compare ${data.length.toLocaleString("en-IN")} best colleges in India by NIRF ranking, fees, placements, cutoffs and entrance exams. Filter by stream, city or state.`,
    path: "/colleges",
    keywords: [
      "best colleges in india",
      "top engineering colleges india",
      "medical colleges in india",
      "mba colleges fees and placements",
      "colleges by entrance exam",
      "college cutoffs and rankings",
      "nirf ranked colleges",
    ],
  });
}

export default async function Page() {
  const { data: colleges } = await resolveColleges();

  /**
   * `ItemList` is what turns a filterable catalogue into a ranked answer for a
   * "top colleges" query. It is built from the same array the explorer renders,
   * so the list a crawler reads is the list a visitor sees — including the empty
   * case, where the page says "no colleges are published yet" and the graph says
   * `numberOfItems: 0` rather than inventing entries.
   */
  const faqs: Faq[] = [
    {
      q: "How many colleges can I explore on padhaanewala?",
      a: `You can browse ${colleges.length.toLocaleString("en-IN")} colleges currently listed in our catalogue across major hubs like Bengaluru, Mumbai, Pune, Delhi NCR, Chennai, Hyderabad and Kolkata, and filter by course, city, state, fees and entrance exams.`,
    },
    {
      q: "What details should I check when comparing engineering, medical or MBA colleges?",
      a: "Check NIRF ranking, NAAC accreditation, total tuition and hostel fees, median placement package (ROI), accepted entrance exams (JEE Main, JEE Advanced, NEET UG, CAT, CUET), and official cutoffs.",
    },
    {
      q: "Can I compare government and private colleges side by side?",
      a: "Yes. Use the Compare Colleges tool to evaluate up to four government or private colleges side by side on fees, placements, ratings, hostels and entrance exams before applying.",
    },
    {
      q: "Does padhaanewala sell college rankings or charge students?",
      a: "No. Browsing, comparing and shortlisting colleges on padhaanewala is free for students, and we do not sell rankings.",
    },
  ];

  const jsonLd = ldGraph([
    itemListLd(
      colleges.map((college) => ({ name: college.name, path: `/colleges/${college.slug}` })),
      "Best Colleges in India",
    ),
    breadcrumbLd([
      { name: "Home", path: "/" },
      { name: "Colleges", path: "/colleges" },
    ]),
    faqPageLd(faqs),
  ]);

  const ssrFallback = (
    <section className="mx-auto max-w-7xl px-4 pt-28 pb-12 sm:px-6 sm:pt-32 lg:px-8 lg:pt-36">
      <h1 className="font-display text-3xl font-extrabold tracking-tight text-purple-950 sm:text-4xl">
        Best Colleges in India
      </h1>
      <p className="mt-2 max-w-2xl text-sm text-gray-600 sm:text-base">
        Compare top engineering, medical, MBA, law and degree colleges by fees, placements,
        cutoffs and entrance exams.
      </p>
      {colleges.length > 0 ? (
        <ul className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {colleges.slice(0, 24).map((college) => (
            <li key={college.slug}>
              <Link
                href={`/colleges/${college.slug}`}
                className="block rounded-2xl border border-slate-100 bg-white p-4 hover:border-purple-200"
              >
                <span className="block font-semibold text-gray-900">{college.name}</span>
                <span className="mt-1 block text-xs text-gray-500">
                  {[college.city, college.state].filter(Boolean).join(", ")}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );

  return (
    <>
      <JsonLd data={jsonLd} />
      <Suspense fallback={ssrFallback}>
        <CollegesExplorer colleges={colleges} />
      </Suspense>
      <CollegesOverviewSection colleges={colleges} />
      <AdmissionHelpBanner />
      <HubFaqSection faqs={faqs} />
      {colleges.length === 0 ? (
        <p className="mx-auto max-w-7xl px-4 pb-6 text-xs text-gray-500 sm:px-6 lg:px-8">
          No colleges are published yet.
        </p>
      ) : null}
      <span className="sr-only">{SITE.name}</span>
    </>
  );
}
