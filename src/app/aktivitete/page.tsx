import type { Metadata } from "next";
import ActivitiesView from "@/components/activities/ActivitiesView";

export const metadata: Metadata = {
  alternates: { canonical: "/aktivitete" },
  title: "Ture dhe aktivitete | Kushtrimi NM Worldwide",
  description: "Gjej ture, bileta dhe aktivitete në Romë, Paris, Stamboll, Barcelonë dhe qytete të tjera. Rezervimi kryhet te GetYourGuide.",
};

export default function ActivitiesPage() {
  return (
    <main className="bg-black text-white">
      <ActivitiesView />
    </main>
  );
}
