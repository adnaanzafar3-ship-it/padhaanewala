import type { Metadata } from "next";
import CoursesExplorer from "@/components/courses/CoursesExplorer";
import { AdmissionHelpBanner } from "@/components/admission/AdmissionHelpBanner";
import { JsonLd } from "@/components/seo/JsonLd";
import { HubFaqSection } from "@/components/seo/HubFaqSection";
import { resolveColleges, resolveCourses } from "@/lib/content";
import { breadcrumbLd, faqPageLd, itemListLd, ldGraph, pageMetadata } from "@/lib/seo";
import type { Faq } from "@/lib/types";

export async function generateMetadata(): Promise<Metadata> {
  const { data } = await resolveCourses();
  return pageMetadata({
    title: "Explore Courses",
    description: `Browse ${data.length} degrees and specializations — B.Tech, MBA, BBA, B.Sc, Law, Pharmacy and more — offered by colleges across India.`,
    path: "/courses",
  });
}

export default async function Page() {
  const [{ data: courses }, { data: colleges }] = await Promise.all([
    resolveCourses(),
    resolveColleges(),
  ]);

  const faqs: Faq[] = [
    {
      q: "How many courses are listed on padhaanewala?",
      a: `padhaanewala currently lists ${courses.length.toLocaleString("en-IN")} undergraduate, postgraduate, diploma and doctoral courses across Indian institutions.`,
    },
    {
      q: "What details can I check for each course?",
      a: "Open any course page to review duration, typical eligibility, career options and colleges offering that degree.",
    },
  ];

  const jsonLd = ldGraph([
    itemListLd(
      courses.map((course) => ({ name: course.name, path: `/courses/${course.slug}` })),
      "Courses in India",
    ),
    breadcrumbLd([
      { name: "Home", path: "/" },
      { name: "Courses", path: "/courses" },
    ]),
    faqPageLd(faqs),
  ]);

  return (
    <>
      <JsonLd data={jsonLd} />
      <CoursesExplorer courses={courses} colleges={colleges} />
      <AdmissionHelpBanner />
      <HubFaqSection faqs={faqs} />
    </>
  );
}
