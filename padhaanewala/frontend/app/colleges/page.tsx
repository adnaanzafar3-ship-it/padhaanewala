import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import CollegesExplorer from "@/components/college/CollegesExplorer";
import { AdmissionHelpBanner } from "@/components/admission/AdmissionHelpBanner";
import { JsonLd } from "@/components/seo/JsonLd";
import { resolveColleges } from "@/lib/content";
import { breadcrumbLd, itemListLd, ldGraph, pageMetadata } from "@/lib/seo";
import { SITE } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const { data } = await resolveColleges();
  return pageMetadata({
    title: "Explore Colleges",
    description: `Browse and compare ${data.length.toLocaleString("en-IN")} colleges in India. Filter by course, fees, entrance exam, location, placements and more.`,
    path: "/colleges",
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
  const jsonLd = ldGraph([
    itemListLd(
      colleges.map((college) => ({ name: college.name, path: `/colleges/${college.slug}` })),
      "Colleges in India",
    ),
    breadcrumbLd([
      { name: "Home", path: "/" },
      { name: "Colleges", path: "/colleges" },
    ]),
  ]);

  const ssrFallback = (
    <section className="mx-auto max-w-7xl px-4 pt-28 pb-12 sm:px-6 sm:pt-32 lg:px-8 lg:pt-36">
      <h1 className="font-display text-3xl font-extrabold tracking-tight text-purple-950 sm:text-4xl">
        Explore Colleges
      </h1>
      <p className="mt-2 max-w-xl text-sm text-gray-600 sm:text-base">
        Search by name, course, city or specialization and refine with powerful filters.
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
      <AdmissionHelpBanner />
      {colleges.length === 0 ? (
        <p className="mx-auto max-w-7xl px-4 pb-6 text-xs text-gray-500 sm:px-6 lg:px-8">
          No colleges are published yet.
        </p>
      ) : null}
      <span className="sr-only">{SITE.name}</span>
    </>
  );
}
