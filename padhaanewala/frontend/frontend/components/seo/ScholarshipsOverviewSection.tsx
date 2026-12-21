import Link from "next/link";
import type { Scholarship } from "@/lib/types";

const NSP_STEPS = [
  "Complete One-Time Registration (OTR) on the official National Scholarship Portal (scholarships.gov.in) using Aadhaar or Aadhaar Enrolment ID (EID).",
  "Check scheme eligibility by state of domicile, course, category and annual family income before starting an application.",
  "Keep an active Aadhaar-seeded bank account ready — central government scholarships disburse via Direct Benefit Transfer (DBT).",
  "Upload required documents (marksheets, income/caste certificates, fee receipt, passbook) and track institute verification before the deadline.",
];

/**
 * Server-rendered comparison table and official NSP checklist for `/scholarships`.
 *
 * Rows and counts come strictly from the resolved `scholarships` catalogue
 * (returns `null` when empty). Provides structured, answer-first HTML for
 * crawlers and AI answer engines.
 */
export function ScholarshipsOverviewSection({ scholarships }: { scholarships: Scholarship[] }) {
  if (!scholarships.length) return null;

  const rows = scholarships.slice(0, 20);

  return (
    <section
      aria-labelledby="scholarships-overview-heading"
      className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 lg:px-8"
    >
      <div className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm sm:p-8">
        <h2
          id="scholarships-overview-heading"
          className="font-display text-2xl font-extrabold tracking-tight text-purple-950"
        >
          Scholarships in India: Overview &amp; How to Apply
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
          Explore{" "}
          <strong className="font-semibold text-gray-900">
            {scholarships.length.toLocaleString("en-IN")}
          </strong>{" "}
          listed merit-based, need-based and category-specific scholarship schemes from central and
          state governments as well as private foundations.
        </p>

        <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-100">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <caption className="sr-only">
              Indian government and private scholarships with provider, award amount, eligibility and
              listed deadline
            </caption>
            <thead className="bg-purple-50/70 text-xs font-semibold uppercase tracking-wide text-purple-950">
              <tr>
                <th scope="col" className="px-4 py-3">
                  Scholarship
                </th>
                <th scope="col" className="px-4 py-3">
                  Provider
                </th>
                <th scope="col" className="px-4 py-3">
                  Award Amount
                </th>
                <th scope="col" className="px-4 py-3">
                  Eligibility Summary
                </th>
                <th scope="col" className="px-4 py-3">
                  Listed Deadline
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {rows.map((sch) => (
                <tr key={sch.id} className="hover:bg-purple-50/30">
                  <td className="px-4 py-3 font-semibold text-gray-900">
                    <Link
                      href={`/scholarships/${encodeURIComponent(sch.id)}`}
                      className="hover:text-purple-700 hover:underline"
                    >
                      {sch.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{sch.provider || "—"}</td>
                  <td className="px-4 py-3 text-slate-700">{sch.amount || "—"}</td>
                  <td className="px-4 py-3 text-slate-600">{sch.eligibility || "—"}</td>
                  <td className="px-4 py-3 text-slate-600">{sch.deadline || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-8 rounded-2xl border border-purple-100 bg-purple-50/40 p-5">
          <h3 className="text-sm font-bold text-purple-950">
            How to apply on the National Scholarship Portal (NSP)
          </h3>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-slate-700">
            {NSP_STEPS.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <p className="mt-3 text-xs text-slate-500">
            Always verify eligibility, income ceilings and active deadlines on official portals (
            <a
              href="https://scholarships.gov.in"
              target="_blank"
              rel="noreferrer"
              className="font-medium text-purple-700 hover:underline"
            >
              scholarships.gov.in
            </a>{" "}
            or your state portal such as SSP Karnataka, MahaDBT or UP Scholarship). See our{" "}
            <Link href="/about#methodology" className="font-medium text-purple-700 hover:underline">
              data verification methodology
            </Link>
            .
          </p>
        </div>
      </div>
    </section>
  );
}
