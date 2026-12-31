import type { Metadata } from "next";
import JsonLd from "@/components/JsonLd";
import Tr from "@/components/Tr";
import PageHeader from "@/components/ui/PageHeader";
import { faqs } from "@/data/faq";

// The same questions as the "?" assistant, on a page that search engines can read. Edit them in data/faq.ts.
export const metadata: Metadata = {
  alternates: { canonical: "/pyetje" },
  title: "Pyetje të shpeshta | Kushtrimi NM Worldwide",
  description:
    "Përgjigje për çmimet, rezervimin, bagazhin, vizat, pagesën, anulimin dhe nisjet e udhëtimeve me Kushtrimi NM në Gjakovë.",
};

export default function QuestionsPage() {
  return (
    <main className="bg-black text-white">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqs.map((f) => ({
            "@type": "Question",
            name: f.q.sq,
            acceptedAnswer: { "@type": "Answer", text: f.a.sq },
          })),
        }}
      />
      <PageHeader
        soft
        eyebrow={<Tr sq="Ndihmë" en="Help" />}
        title={<Tr sq="Pyetje të shpeshta" en="Frequently asked questions" />}
        intro={
          <Tr
            sq="Nuk e gjen përgjigjen? Na shkruaj në WhatsApp: +383 49 833 888."
            en="Can't find the answer? Message us on WhatsApp: +383 49 833 888."
          />
        }
      />
      <div className="mx-auto max-w-3xl divide-y divide-white/10 px-5 pb-24">
        {faqs.map((f) => (
          <section key={f.q.sq} className="py-6">
            <h2 className="text-lg font-bold">
              <Tr {...f.q} />
            </h2>
            <p className="mt-2 leading-7 text-gray-300">
              <Tr {...f.a} />
            </p>
          </section>
        ))}
      </div>
    </main>
  );
}
