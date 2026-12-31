import type { Metadata } from "next";
import DestinationsView from "@/components/destination/DestinationsView";

export const metadata: Metadata = {
  alternates: { canonical: "/destinations" },
  title: "Destinacionet | Kushtrimi NM Worldwide",
  description:
    "Pushime, fluturime, hotele dhe udhëtime në qytete: Dubai, Antalya, Egjipt, Greqi, Itali, Zvicër, Gjermani dhe më shumë.",
};

export default function DestinationsPage() {
  return (
    <main className="bg-black text-white">
      <DestinationsView />
    </main>
  );
}