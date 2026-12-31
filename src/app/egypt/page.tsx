import type { Metadata } from "next";
import EgyptView from "@/components/egypt/EgyptView";

export const metadata: Metadata = {
  alternates: { canonical: "/egypt" },
  title: "Egjipt me charter nga Shkupi | Kushtrimi NM Worldwide",
  description:
    "Pushime në Egjipt me charter nga Shkupi: fluturim + hotel + transfer, All Inclusive. Zgjidh datën, zgjidh hotelin dhe dërgo kërkesën. Charter holidays to Egypt from Skopje.",
};

export default function EgyptPage() {
  return (
    <main className="bg-black text-white">
      <EgyptView />
    </main>
  );
}
