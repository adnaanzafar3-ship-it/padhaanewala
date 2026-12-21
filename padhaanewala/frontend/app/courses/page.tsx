import type { Metadata } from "next";
import CoursesExplorer from "@/components/courses/CoursesExplorer";
import { AdmissionHelpBanner } from "@/components/admission/AdmissionHelpBanner";
import { JsonLd } from "@/components/seo/JsonLd";
import { CoursesOverviewSection } from "@/components/seo/CoursesOverviewSection";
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
    keywords: [
      "courses after 12th india",
      "btech specializations india",
      "mba programs india",
      "bba bca eligibility and fees",
      "mbbs bams pharmacy courses",
      "ug pg courses india",
      "degree career options",
    ],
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
      a: `padhaanewala currently lists ${courses.length.toLocaleString("en-IN")} undergraduate, postgraduate, diploma and doctoral degrees across India — including B.Tech, MBBS, BDS, BAMS, BHMS, B.Pharm, MBA, BBA, BCA and LLB / BA LLB.`,
    },
    {
      q: "How do I choose the right course after Class 12?",
      a: "Compare eligibility criteria, course duration, average fees, accepted entrance exams (JEE Main, NEET UG, CUET UG, CLAT, IPMAT) and long-term career scope on each course page before shortlisting colleges.",
    },
    {
      q: "Which medical and AYUSH degrees can I explore?",
      a: "You can compare MBBS, BDS, BAMS (Ayurveda), BHMS (Homeopathy), B.Pharm and nursing options, along with colleges offering each program.",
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
      <CoursesOverviewSection courses={courses} />
      <AdmissionHelpBanner />
      <HubFaqSection faqs={faqs} />
    </>
  );
}
