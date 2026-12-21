import type { Metadata } from "next";
import ScholarshipsExplorer from "@/components/scholarships/ScholarshipsExplorer";
import { JsonLd } from "@/components/seo/JsonLd";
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
      a: `You can explore ${scholarships.length.toLocaleString("en-IN")} government and private scholarship schemes covering merit-based, need-based and category-specific financial aid.`,
    },
    {
      q: "Where should I submit my scholarship application?",
      a: "Always apply directly on the official scholarship portal linked on each scholarship detail page and verify documents and deadlines before submitting.",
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
      <HubFaqSection faqs={faqs} />
    </>
  );
}
