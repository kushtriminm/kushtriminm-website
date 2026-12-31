import type { Metadata } from "next";
import { FOUNDED_YEAR } from "@/lib/years";
import AboutView from "@/components/about/AboutView";

export const metadata: Metadata = {
  alternates: { canonical: "/about" },
  title: `Agjenci udhëtimi në Gjakovë që nga ${FOUNDED_YEAR} | Kushtrimi NM Worldwide`,
  description:
    `Kushtrimi NM Worldwide, agjenci udhëtimi në Gjakovë, Kosovë, e themeluar në vitin ${FOUNDED_YEAR}. Udhëtime me guidë, pushime, hotele dhe bileta. Xheladin Hana, +383 49 833 888.`,
};

export default function AboutPage() {
  return (
    <main className="relative overflow-x-clip bg-black text-white">
      <AboutView />
    </main>
  );
}