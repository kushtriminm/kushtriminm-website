import type { Metadata } from "next";
import SavaView from "@/components/sava/SavaView";

export const metadata: Metadata = {
  alternates: { canonical: "/destinations/antalya" },
  title: "Pushime në Antalya nga Prishtina | Kushtrimi NM Worldwide",
  description:
    "Pushime në Antalya dhe Bodrum me fluturim nga Prishtina: fluturim + hotel, All Inclusive, çmime live. Zgjidh datën, zgjidh hotelin dhe dërgo kërkesën. Holidays in Antalya with flights from Prishtina.",
};

export default function Page() {
  return (
    <main className="bg-black text-white">
      <SavaView initial="antalya" />
    </main>
  );
}
