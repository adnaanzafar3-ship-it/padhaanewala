import Link from "next/link";
import type { Exam } from "@/lib/types";

/**
 * Server-rendered comparison table for `/exams`.
 *
 * All rows and counts come directly from the resolved `exams` catalogue (returns
 * `null` when empty). Gives crawlers and AI answer engines a clean HTML `<table>`
 * of level, stream, conducting body, duration, application fee and current stage
 * alongside the interactive `ExamsExplorer`.
 */
export function ExamsOverviewSection({ exams }: { exams: Exam[] }) {
  if (!exams.length) return null;

  const ugCount = exams.filter((e) => e.level === "UG").length;
  const pgCount = exams.filter((e) => e.level === "PG").length;
  const rows = exams.slice(0, 20);

  return (
    <section
      aria-labelledby="exams-overview-heading"
      className="mt-10 rounded-3xl border border-slate-100 bg-white p-6 shadow-sm sm:p-8"
    >
      <h2
        id="exams-overview-heading"
        className="font-display text-2xl font-extrabold tracking-tight text-purple-950"
      >
        Entrance Exams in India: Quick Comparison Table
      </h2>
      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
        Compare{" "}
        <strong className="font-semibold text-gray-900">
          {exams.length.toLocaleString("en-IN")}
        </strong>{" "}
        listed national and state entrance exams ({ugCount} UG, {pgCount} PG) across conducting
        authorities, durations, application fees and registration status. Always confirm final
        dates, syllabus and fees on the official conducting-body notification.
      </p>

      <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-100">
        <table className="w-full min-w-[700px] border-collapse text-left text-sm">
          <caption className="sr-only">
            Comparison of major Indian entrance exams showing level, stream, conducting body,
            duration, application fee and current stage
          </caption>
          <thead className="bg-purple-50/70 text-xs font-semibold uppercase tracking-wide text-purple-950">
            <tr>
              <th scope="col" className="px-4 py-3">
                Exam
              </th>
              <th scope="col" className="px-4 py-3">
                Level
              </th>
              <th scope="col" className="px-4 py-3">
                Stream
              </th>
              <th scope="col" className="px-4 py-3">
                Conducting Body
              </th>
              <th scope="col" className="px-4 py-3">
                Duration
              </th>
              <th scope="col" className="px-4 py-3">
                Application Fee
              </th>
              <th scope="col" className="px-4 py-3">
                Stage
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {rows.map((exam) => (
              <tr key={exam.slug} className="hover:bg-purple-50/30">
                <td className="px-4 py-3 font-semibold text-gray-900">
                  <Link
                    href={`/exams/${exam.slug}`}
                    className="hover:text-purple-700 hover:underline"
                  >
                    {exam.shortName || exam.name}
                  </Link>
                </td>
                <td className="px-4 py-3 text-slate-600">{exam.level || "—"}</td>
                <td className="px-4 py-3 text-slate-600">{exam.type || "—"}</td>
                <td className="px-4 py-3 text-slate-700">{exam.conductingBody || "—"}</td>
                <td className="px-4 py-3 text-slate-600">{exam.duration || "—"}</td>
                <td className="px-4 py-3 text-slate-700">{exam.fees || "—"}</td>
                <td className="px-4 py-3 text-slate-600">{exam.stage || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-xs text-slate-500">
        Need timed practice before exam day? Try{" "}
        <Link href="/mock-tests" className="font-medium text-purple-700 hover:underline">
          free online mock tests
        </Link>{" "}
        or check our{" "}
        <Link href="/about#methodology" className="font-medium text-purple-700 hover:underline">
          data verification methodology
        </Link>
        .
      </p>
    </section>
  );
}
