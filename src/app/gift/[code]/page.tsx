import type { Metadata } from "next";
import GiftVoucherView from "@/components/gift/GiftVoucherView";

type Props = { params: Promise<{ code: string }> };

// A voucher link is private: it must never show up in Google.
export const metadata: Metadata = {
  title: "Voucher dhuratë | Kushtrimi NM Worldwide",
  robots: { index: false, follow: false },
};

export default async function GiftVoucherPage({ params }: Props) {
  const { code } = await params;
  return (
    <main className="min-h-screen bg-black text-white">
      <GiftVoucherView code={decodeURIComponent(code).slice(0, 40)} />
    </main>
  );
}
