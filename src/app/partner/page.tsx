import type { Metadata } from "next";
import PartnerView from "@/components/partner/PartnerView";

// Private page for partner agencies: not listed in search engines, not in the menu.
export const metadata: Metadata = {
  title: "Partner | Kushtrimi NM Worldwide",
  robots: { index: false, follow: false },
};

export default function PartnerPage() {
  return (
    <main className="bg-black text-white">
      <PartnerView />
    </main>
  );
}
