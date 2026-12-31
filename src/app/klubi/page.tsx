import type { Metadata } from "next";
import KlubiSignup from "@/components/klubi/KlubiSignup";

export const metadata: Metadata = {
  alternates: { canonical: "/klubi" },
  title: "Klubi Kushtrimi | Kushtrimi NM Worldwide",
  description:
    "Regjistrohu falas në Klubi Kushtrimi: fito vula për çdo rezervim dhe merr voucher për udhëtimin tënd të radhës.",
};

export default function KlubiPage() {
  return (
    <main className="bg-black text-white">
      <KlubiSignup />
    </main>
  );
}
