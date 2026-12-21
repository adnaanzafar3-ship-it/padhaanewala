import type { Metadata } from "next";
import CompareExplorer from "@/components/compare/CompareExplorer";
import { AdmissionHelpBanner } from "@/components/admission/AdmissionHelpBanner";
import { JsonLd } from "@/components/seo/JsonLd";
import { HubFaqSection } from "@/components/seo/HubFaqSection";
import { resolveColleges } from "@/lib/content";
import { breadcrumbLd, faqPageLd, ldGraph, pageMetadata } from "@/lib/seo";
import type { Faq } from "@/lib/types";

export const metadata: Metadata = pageMetadata({
  title: "Compare Colleges",
  description:
    "Compare up to 4 colleges side by side on fees, placements, ratings, hostels, accreditation and entrance exams.",
  path: "/compare",
  keywords: [
    "compare colleges india",
    "college comparison tool",
    "compare engineering colleges fees",
    "college placements comparison",
    "college roi comparison india",
    "private vs government colleges comparison",
  ],
});

export default async function Page() {
  const { data: colleges } = await resolveColleges();

  const faqs: Faq[] = [
    {
      q: "How many colleges can I compare side by side?",
      a: "You can compare up to four colleges side by side on tuition and hostel fees, placements, ratings, NAAC accreditation and accepted entrance exams.",
    },
    {
      q: "How do I evaluate ROI when comparing colleges?",
      a: "Compare total program cost (tuition plus hostel) against the median placement package rather than relying only on the highest package advertised.",
    },
    {
      q: "Can I compare government vs private colleges?",
      a: "Yes. Select any combination of government, deemed or private engineering, medical, management or degree colleges to view key differences clearly.",
    },
  ];

  const jsonLd = ldGraph([
    breadcrumbLd([
      { name: "Home", path: "/" },
      { name: "Compare", path: "/compare" },
    ]),
    faqPageLd(faqs),
  ]);

  return (
    <>
      <JsonLd data={jsonLd} />
      <CompareExplorer colleges={colleges} />
      <AdmissionHelpBanner />
      <HubFaqSection faqs={faqs} />
    </>
  );
}
