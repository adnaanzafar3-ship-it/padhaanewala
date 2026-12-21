import type { Faq } from "@/lib/types";

/**
 * Visible Q&A section for catalogue hub pages (AEO / G1).
 *
 * Always pair with `faqPageLd(faqs)` in the same page's `ldGraph([...])` so
 * the visible DOM text matches the structured data verbatim.
 */
export function HubFaqSection({
  heading = "Frequently asked questions",
  faqs,
}: {
  heading?: string;
  faqs: Faq[];
}) {
  if (!faqs.length) return null;

  return (
    <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 lg:px-8">
      <h2 className="font-display text-2xl font-extrabold tracking-tight text-purple-950">
        {heading}
      </h2>
      <div className="mt-4 space-y-2.5">
        {faqs.map((faq) => (
          <details
            key={faq.q}
            className="group rounded-2xl border border-slate-100 bg-white px-5 py-4"
          >
            <summary className="cursor-pointer list-none text-sm font-semibold text-gray-900 [&::-webkit-details-marker]:hidden">
              {faq.q}
            </summary>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{faq.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
