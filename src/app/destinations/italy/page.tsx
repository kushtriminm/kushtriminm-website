import type { Metadata } from "next";
import DestinationPageView from "@/components/destination/DestinationPageView";
import { destinationPages } from "@/data/destination-pages";

export const metadata: Metadata = {
  alternates: { canonical: "/destinations/italy" },
  title: "Udhëtime në Itali | Kushtrimi NM Worldwide",
  description: "Udhëtime në Itali: Romë, Milano, Napoli, Puglia dhe Siçili. Fluturim dhe hotel. Pyet për ofertë.",
};

export default function Page() {
  return <DestinationPageView data={destinationPages.italy} />;
}
