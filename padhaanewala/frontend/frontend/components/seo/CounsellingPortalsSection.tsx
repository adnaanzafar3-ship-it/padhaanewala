import Link from "next/link";

const OFFICIAL_PORTALS = [
  {
    name: "JoSAA",
    scope: "IITs, NITs, IIITs & GFTIs (B.Tech / B.Arch)",
    exam: "JEE Main / JEE Advanced",
    url: "https://josaa.nic.in",
  },
  {
    name: "CSAB",
    scope: "Special vacant-seat rounds for NITs, IIITs & GFTIs",
    exam: "JEE Main",
    url: "https://csab.nic.in",
  },
  {
    name: "MCC",
    scope: "15% AIQ, Central & Deemed MBBS / BDS seats",
    exam: "NEET UG",
    url: "https://mcc.nic.in",
  },
  {
    name: "AACCC",
    scope: "All India Quota AYUSH seats (BAMS, BHMS, BUMS, BSMS)",
    exam: "NEET UG",
    url: "https://aaccc.gov.in",
  },
  {
    name: "eCounselling (NIC)",
    scope: "Centralized government & state e-counselling directory",
    exam: "Multiple national & state exams",
    url: "https://ecounselling.nic.in",
  },
  {
    name: "DU CSAS",
    scope: "University of Delhi UG seat allocation",
    exam: "CUET UG",
    url: "https://admission.uod.ac.in",
  },
] as const;

/**
 * Official centralized counselling portals table and student-safety notice
 * for `/admission`. Helps students (and AI answer engines) distinguish free
 * `.gov.in` / `.nic.in` portals from unverified brokers.
 */
export function CounsellingPortalsSection() {
  return (
    <section
      aria-labelledby="official-counselling-heading"
      className="mt-14 rounded-3xl border border-slate-100 bg-white p-6 shadow-sm sm:p-8"
    >
      <h2
        id="official-counselling-heading"
        className="font-display text-2xl font-extrabold tracking-tight text-purple-950"
      >
        Official Free Government Counselling Portals in India
      </h2>
      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
        For entrance-based seats in government and central institutions, always apply directly
        through the official{" "}
        <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">.gov.in</code> or{" "}
        <code className="rounded bg-slate-100 px-1 py-0.5 text-xs">.nic.in</code> counselling
        portal. Padhaanewala&apos;s guidance helps you shortlist and prepare — it never replaces
        official seat allotment.
      </p>

      <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-100">
        <table className="w-full min-w-[640px] border-collapse text-left text-sm">
          <caption className="sr-only">
            Official Indian government counselling portals for engineering, medical, AYUSH and
            central university admissions
          </caption>
          <thead className="bg-purple-50/70 text-xs font-semibold uppercase tracking-wide text-purple-950">
            <tr>
              <th scope="col" className="px-4 py-3">
                Portal
              </th>
              <th scope="col" className="px-4 py-3">
                Covers
              </th>
              <th scope="col" className="px-4 py-3">
                Entrance Exam
              </th>
              <th scope="col" className="px-4 py-3">
                Official Website
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {OFFICIAL_PORTALS.map((portal) => (
              <tr key={portal.name} className="hover:bg-purple-50/30">
                <td className="px-4 py-3 font-semibold text-gray-900">{portal.name}</td>
                <td className="px-4 py-3 text-slate-600">{portal.scope}</td>
                <td className="px-4 py-3 text-slate-600">{portal.exam}</td>
                <td className="px-4 py-3">
                  <a
                    href={portal.url}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-purple-700 hover:underline"
                  >
                    {portal.url.replace(/^https?:\/\//, "")}
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-5 rounded-2xl border border-amber-200/80 bg-amber-50/70 p-4 text-sm text-amber-950">
        <strong className="font-semibold">Student safety note:</strong> Padhaanewala counselling is
        free — we do not collect UPI/card payments, booking fees or donations, and we never promise
        guaranteed admission. Always double-check URLs and notices on official authority sites, and
        review our{" "}
        <Link href="/about#methodology" className="font-medium underline">
          data verification methodology
        </Link>
        .
      </div>
    </section>
  );
}
