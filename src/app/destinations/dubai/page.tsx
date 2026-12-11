import type { Metadata } from "next";
import DestinationPageView from "@/components/destination/DestinationPageView";
import { destinationPages } from "@/data/destination-pages";

export const metadata: Metadata = {
  title: "Dubai | Kushtrimi NM Worldwide",
  description: "Pushime në Dubai dhe Abu Dhabi: fluturime dhe hotele gjatë gjithë vitit. Pyet për ofertë.",
};

export default function Page() {
  return <DestinationPageView data={destinationPages.dubai} />;
}
