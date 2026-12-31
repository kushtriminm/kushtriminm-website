import type { Metadata } from "next";
import GuidedTours from "@/components/tours/GuidedTours";
import TourLinks from "@/components/tours/TourLinks";
import MomentOffers from "@/components/home/MomentOffers";
import { getMomentOffers } from "@/lib/live";

export const metadata: Metadata = {
  alternates: { canonical: "/offers" },
  title: "Udhëtime me guidë me autobus dhe avion | Kushtrimi NM Worldwide",
  description:
    "Udhëtime me guidë me autobus dhe me avion: Paris, Dubai, Itali, Spanjë, Maltë, Stamboll, Budapest dhe më shumë. Guided bus and flight tours.",
};

export default async function OffersPage() {
  // Offers of the moment come first (the row hides itself when there are none).
  const momentOffers = await getMomentOffers();
  return (
    <main className="bg-black text-white">
      <GuidedTours variant="page" top={<MomentOffers offers={momentOffers} variant="home" hideAll />} />
      <TourLinks />
    </main>
  );
}
