import type { Metadata } from "next";
import ScholarshipsExplorer from "@/components/scholarships/ScholarshipsExplorer";
import { JsonLd } from "@/components/seo/JsonLd";
import { ScholarshipsOverviewSection } from "@/components/seo/ScholarshipsOverviewSection";
import { HubFaqSection } from "@/components/seo/HubFaqSection";
import { resolveScholarships } from "@/lib/content";
import { breadcrumbLd, faqPageLd, itemListLd, ldGraph, pageMetadata } from "@/lib/seo";
import type { Faq } from "@/lib/types";

export async function generateMetadata(): Promise<Metadata> {
  const { data } = await resolveScholarships();
  return pageMetadata({
    title: "Scholarships",
    description: `Discover ${data.length} merit-based and need-based scholarships for Indian students — national schemes, private foundations and college-specific support.`,
    path: "/scholarships",
    keywords: [
      "scholarships for indian students",
      "government scholarships india",
      "scholarships after 12th",
      "national scholarship portal nsp",
      "post matric scholarship eligibility",
      "central sector scholarship scheme",
      "merit cum means scholarship india",
    ],
  });
}

export default async function Page() {
  const { data: scholarships } = await resolveScholarships();

  /**
   * Scholarships are addressed by their catalogue id. The route param is named
   * `slug` to match the other detail pages, but it is the record's `id` that
   * `resolveScholarship` looks up.
   */
  const faqs: Faq[] = [
    {
      q: "How many scholarships are listed on padhaanewala?",
      a: `You can explore ${scholarships.length.toLocaleString("en-IN")} government and private scholarship schemes covering merit-based, need-based and category-specific (SC, ST, OBC, EWS, minority) financial aid.`,
    },
    {
      q: "Which government scholarship portals should Indian students check?",
      a: "Central schemes — including Central Sector, Post-Matric and AICTE Pragati, Saksham and Swanath — run on the National Scholarship Portal (NSP) via One-Time Registration and DBT. Major state portals include SSP Karnataka, MahaDBT (Maharashtra) and UP Scholarship.",
    },
    {
      q: "Are private and corporate CSR scholarships available after Class 12?",
      a: "Yes. Programs such as Reliance Foundation Scholarships and HDFC Bank Parivartan ECSS offer need- and merit-based financial aid alongside government schemes. Always verify eligibility, income limits and deadlines on the official portal before applying.",
    },
  ];

  const jsonLd = ldGraph([
    itemListLd(
      scholarships.map((scholarship) => ({
        name: scholarship.name,
        path: `/scholarships/${encodeURIComponent(scholarship.id)}`,
      })),
      "Scholarships for Indian Students",
    ),
    breadcrumbLd([
      { name: "Home", path: "/" },
      { name: "Scholarships", path: "/scholarships" },
    ]),
    faqPageLd(faqs),
  ]);

  return (
    <>
      <JsonLd data={jsonLd} />
      <ScholarshipsExplorer scholarships={scholarships} />
      <ScholarshipsOverviewSection scholarships={scholarships} />
      <HubFaqSection faqs={faqs} />
    </>
  );
}
