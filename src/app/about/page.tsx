import type { Metadata } from "next";
import { FOUNDED_YEAR } from "@/lib/years";
import AboutFacts from "@/components/about/AboutFacts";
import AboutView from "@/components/about/AboutView";

export const metadata: Metadata = {
  alternates: { canonical: "/about" },
  title: `Agjenci turistike në Gjakovë, Kosovë që nga ${FOUNDED_YEAR} | Kushtrimi NM Worldwide`,
  description:
    `Kushtrimi NM Worldwide, agjenci udhëtimi në Gjakovë që nga ${FOUNDED_YEAR}. Travel agency in Gjakova, Kosovo. Rr. Xheladin Hana, +383 49 833 888.`,
};

export default function AboutPage() {
  return (
    <main className="relative overflow-x-clip bg-black text-white">
      <AboutView>
        <AboutFacts />
      </AboutView>
    </main>
  );
}