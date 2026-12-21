import Link from "next/link";
import type { College, RankingEntry } from "@/lib/types";
import { formatINR } from "@/lib/utils";

const NIRF_PRIORITY: readonly string[] = [
  "nirf overall",
  "nirf engineering",
  "nirf university",
  "nirf management",
  "nirf medical",
  "nirf college",
  "nirf law",
  "nirf pharmacy",
];

function numericRank(rank: string): number {
  const m = /^\s*#?(\d+)\s*$/.exec(rank);
  return m ? Number(m[1]) : Number.POSITIVE_INFINITY;
}

function pickPrimaryRanking(rankings: RankingEntry[] | undefined): RankingEntry | null {
  if (!Array.isArray(rankings) || rankings.length === 0) return null;

  const nirf = rankings.filter((r) => /nirf/i.test(r.agency) && r.rank?.trim());
  if (nirf.length > 0) {
    nirf.sort((a, b) => {
      const aIdx = NIRF_PRIORITY.findIndex((p) => a.agency.toLowerCase().includes(p));
      const bIdx = NIRF_PRIORITY.findIndex((p) => b.agency.toLowerCase().includes(p));
      const normA = aIdx === -1 ? NIRF_PRIORITY.length : aIdx;
      const normB = bIdx === -1 ? NIRF_PRIORITY.length : bIdx;
      if (normA !== normB) return normA - normB;
      return numericRank(a.rank) - numericRank(b.rank);
    });
    return nirf[0];
  }

  return rankings.find((r) => r.rank?.trim()) ?? null;
}

function sortKey(college: College): [number, number, number] {
  const primary = pickPrimaryRanking(college.rankings);
  if (primary && /nirf/i.test(primary.agency)) {
    const rankNum = numericRank(primary.rank);
    const agencyIdx = NIRF_PRIORITY.findIndex((p) => primary.agency.toLowerCase().includes(p));
    return [0, agencyIdx === -1 ? NIRF_PRIORITY.length : agencyIdx, rankNum];
  }
  if (primary) {
    return [1, 0, numericRank(primary.rank)];
  }
  return [2, -(college.rating || 0), -(college.reviewCount || 0)];
}

function topCounts(values: string[], limit: number): Array<{ label: string; count: number }> {
  const counts = new Map<string, number>();
  for (const raw of values) {
    const value = raw.trim();
    if (!value) continue;
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .slice(0, limit);
}

function formatRankingLabel(entry: RankingEntry | null): string {
  if (!entry) return "—";
  const rankText = /^\s*\d+\s*$/.test(entry.rank) ? `#${entry.rank.trim()}` : entry.rank.trim();
  const yearText = entry.year ? ` (${entry.year})` : "";
  return `${entry.agency} ${rankText}${yearText}`;
}

/**
 * Server-rendered answer-first overview for `/colleges`.
 *
 * Every row, count, ranking label, package value and filter link is derived
 * directly from the resolved `colleges` catalogue — nothing is hardcoded or
 * invented. Giving crawlers and AI answer engines a clean semantic `<table>`
 * and internal city/state/degree links directly in SSR HTML complements the
 * interactive `CollegesExplorer` above it.
 */
export function CollegesOverviewSection({ colleges }: { colleges: College[] }) {
  if (!colleges.length) return null;

  const governmentCount = colleges.filter((c) => c.sector === "Government").length;
  const privateCount = colleges.filter((c) => c.sector === "Private").length;
  const stateSet = new Set(colleges.map((c) => c.state?.trim()).filter(Boolean));
  const citySet = new Set(colleges.map((c) => c.city?.trim()).filter(Boolean));

  const rankedRows = [...colleges]
    .sort((a, b) => {
      const ka = sortKey(a);
      const kb = sortKey(b);
      if (ka[0] !== kb[0]) return ka[0] - kb[0];
      if (ka[1] !== kb[1]) return ka[1] - kb[1];
      if (ka[2] !== kb[2]) return ka[2] - kb[2];
      return a.name.localeCompare(b.name);
    })
    .slice(0, 15);

  const topCities = topCounts(
    colleges.map((c) => c.city ?? ""),
    8,
  );
  const topStates = topCounts(
    colleges.map((c) => c.state ?? ""),
    8,
  );
  const topDegrees = topCounts(
    colleges.flatMap((c) => {
      const unique = new Set(
        (c.courses ?? []).map((course) => course.degree?.trim()).filter(Boolean) as string[],
      );
      return [...unique];
    }),
    8,
  );

  return (
    <section
      aria-labelledby="colleges-overview-heading"
      className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 lg:px-8"
    >
      <div className="rounded-3xl border border-slate-100 bg-white p-6 shadow-sm sm:p-8">
        <h2
          id="colleges-overview-heading"
          className="font-display text-2xl font-extrabold tracking-tight text-purple-950"
        >
          Best Colleges in India: Overview &amp; Published Rankings
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
          Browse{" "}
          <strong className="font-semibold text-gray-900">
            {colleges.length.toLocaleString("en-IN")}
          </strong>{" "}
          listed colleges across{" "}
          <strong className="font-semibold text-gray-900">{citySet.size}</strong> cities and{" "}
          <strong className="font-semibold text-gray-900">{stateSet.size}</strong> states &amp; UTs
          ({governmentCount.toLocaleString("en-IN")} government,{" "}
          {privateCount.toLocaleString("en-IN")} private). Compare published NIRF and global
          rankings alongside median placement packages, tuition fees, accreditation and accepted
          entrance exams — or{" "}
          <Link href="/compare" className="font-semibold text-purple-700 hover:underline">
            compare up to four colleges side by side
          </Link>
          .
        </p>

        <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-100">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <caption className="sr-only">
              Published rankings, locations, sectors, median packages and accepted entrance exams
              for colleges listed on padhaanewala
            </caption>
            <thead className="bg-purple-50/70 text-xs font-semibold uppercase tracking-wide text-purple-950">
              <tr>
                <th scope="col" className="px-4 py-3">
                  College
                </th>
                <th scope="col" className="px-4 py-3">
                  Location
                </th>
                <th scope="col" className="px-4 py-3">
                  Sector
                </th>
                <th scope="col" className="px-4 py-3">
                  Published Ranking
                </th>
                <th scope="col" className="px-4 py-3">
                  Median Package
                </th>
                <th scope="col" className="px-4 py-3">
                  Entrance Exams
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {rankedRows.map((college) => {
                const primary = pickPrimaryRanking(college.rankings);
                const location = [college.city, college.state].filter(Boolean).join(", ");
                const median = college.placement?.medianPackage;
                const exams = (college.admission?.entranceExams ?? [])
                  .filter(Boolean)
                  .slice(0, 3)
                  .join(", ");

                return (
                  <tr key={college.slug} className="hover:bg-purple-50/30">
                    <td className="px-4 py-3 font-semibold text-gray-900">
                      <Link
                        href={`/colleges/${college.slug}`}
                        className="hover:text-purple-700 hover:underline"
                      >
                        {college.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{location || "—"}</td>
                    <td className="px-4 py-3 text-slate-600">{college.sector || "—"}</td>
                    <td className="px-4 py-3 text-slate-700">{formatRankingLabel(primary)}</td>
                    <td className="px-4 py-3 text-slate-700">
                      {median && median > 0 ? formatINR(median) : "—"}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{exams || "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <p className="mt-3 text-xs text-slate-500">
          Rankings are displayed verbatim with their publishing agency and year (NIRF / QS where
          listed in our catalogue). Padhaanewala does not sell rankings — see our{" "}
          <Link href="/about#methodology" className="font-medium text-purple-700 hover:underline">
            data verification methodology
          </Link>
          .
        </p>

        {(topDegrees.length > 0 || topCities.length > 0 || topStates.length > 0) && (
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {topDegrees.length > 0 && (
              <div>
                <h3 className="text-sm font-bold text-purple-950">Browse by degree</h3>
                <ul className="mt-2.5 flex flex-wrap gap-2">
                  {topDegrees.map(({ label, count }) => (
                    <li key={label}>
                      <Link
                        href={`/colleges?course=${encodeURIComponent(label)}`}
                        className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-purple-300 hover:bg-purple-50 hover:text-purple-900"
                      >
                        {label} ({count})
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {topCities.length > 0 && (
              <div>
                <h3 className="text-sm font-bold text-purple-950">Browse by city</h3>
                <ul className="mt-2.5 flex flex-wrap gap-2">
                  {topCities.map(({ label, count }) => (
                    <li key={label}>
                      <Link
                        href={`/colleges?city=${encodeURIComponent(label)}`}
                        className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-purple-300 hover:bg-purple-50 hover:text-purple-900"
                      >
                        {label} ({count})
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {topStates.length > 0 && (
              <div>
                <h3 className="text-sm font-bold text-purple-950">Browse by state</h3>
                <ul className="mt-2.5 flex flex-wrap gap-2">
                  {topStates.map(({ label, count }) => (
                    <li key={label}>
                      <Link
                        href={`/colleges?state=${encodeURIComponent(label)}`}
                        className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-purple-300 hover:bg-purple-50 hover:text-purple-900"
                      >
                        {label} ({count})
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
