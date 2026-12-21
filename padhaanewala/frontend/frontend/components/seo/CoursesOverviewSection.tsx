import Link from "next/link";
import type { CourseMeta } from "@/lib/data/courses";
import { formatINR } from "@/lib/utils";

/**
 * Server-rendered comparison table for `/courses`.
 *
 * Rows and counts come strictly from the resolved `courses` catalogue (returns
 * `null` when empty). Gives crawlers and AI answer engines side-by-side HTML
 * facts on degree, level, duration and approximate annual fee.
 */
export function CoursesOverviewSection({ courses }: { courses: CourseMeta[] }) {
  if (!courses.length) return null;

  const ugCount = courses.filter((c) => c.level === "UG").length;
  const pgCount = courses.filter((c) => c.level === "PG").length;
  const rows = courses.slice(0, 20);

  return (
    <section
      aria-labelledby="courses-overview-heading"
      className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 lg:px-8"
    >
      <div className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm sm:p-8">
        <h2
          id="courses-overview-heading"
          className="font-display text-2xl font-extrabold tracking-tight text-purple-950"
        >
          Courses &amp; Degrees in India: Quick Comparison
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
          Compare{" "}
          <strong className="font-semibold text-gray-900">
            {courses.length.toLocaleString("en-IN")}
          </strong>{" "}
          listed programs ({ugCount} undergraduate, {pgCount} postgraduate) across duration and
          indicative annual tuition fees. Open any course page to check eligibility criteria,
          accepted entrance exams and colleges offering the degree.
        </p>

        <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-100">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <caption className="sr-only">
              Comparison of courses in India showing degree, level, duration and indicative annual
              fee
            </caption>
            <thead className="bg-purple-50/70 text-xs font-semibold uppercase tracking-wide text-purple-950">
              <tr>
                <th scope="col" className="px-4 py-3">
                  Course
                </th>
                <th scope="col" className="px-4 py-3">
                  Degree
                </th>
                <th scope="col" className="px-4 py-3">
                  Level
                </th>
                <th scope="col" className="px-4 py-3">
                  Duration
                </th>
                <th scope="col" className="px-4 py-3">
                  Indicative Fee / Year
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {rows.map((course) => (
                <tr key={course.slug} className="hover:bg-purple-50/30">
                  <td className="px-4 py-3 font-semibold text-gray-900">
                    <Link
                      href={`/courses/${course.slug}`}
                      className="hover:text-purple-700 hover:underline"
                    >
                      {course.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{course.degree || "—"}</td>
                  <td className="px-4 py-3 text-slate-600">{course.level || "—"}</td>
                  <td className="px-4 py-3 text-slate-700">{course.duration || "—"}</td>
                  <td className="px-4 py-3 text-slate-700">
                    {course.avgFeeYear > 0 ? formatINR(course.avgFeeYear) : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="mt-3 text-xs text-slate-500">
          Indicative fees vary significantly between government and private institutions. Verify
          tuition and hostel costs directly with each college, or review our{" "}
          <Link href="/about#methodology" className="font-medium text-purple-700 hover:underline">
            data verification methodology
          </Link>
          .
        </p>
      </div>
    </section>
  );
}
