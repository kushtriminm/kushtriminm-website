import type { Metadata } from "next";
import GiftView from "@/components/gift/GiftView";

export const metadata: Metadata = {
  alternates: { canonical: "/gift" },
  title: "Dhuratë | Gift voucher | Kushtrimi NM Worldwide",
  description:
    "Dhuro një pushim: voucher dhuratë €50, €100, €200 ose €500 për çdo udhëtim nga Kushtrimi NM. Vlen 12 muaj. Gift vouchers for trips and hotels.",
};

export default function GiftPage() {
  return (
    <main className="bg-black text-white">
      <GiftView />
    </main>
  );
}
