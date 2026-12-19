import type { Metadata, Viewport } from "next";
import GiftVoucherView from "@/components/gift/GiftVoucherView";

type Props = { params: Promise<{ code: string }> };

const CODE = /^G-[A-Z0-9]{12}$/i;

// A voucher link is private: it must never show up in Google.
// Each voucher also has its own small "app file", so it can be added to the phone's home screen.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code } = await params;
  const clean = decodeURIComponent(code).trim();
  return {
    title: "Voucher | Kushtrimi NM Worldwide",
    robots: { index: false, follow: false, nocache: true },
    ...(CODE.test(clean) ? { manifest: `/gift/${clean.toUpperCase()}/manifest.webmanifest` } : {}),
    icons: { apple: "/apple-touch-icon.png" },
    appleWebApp: { capable: true, title: "Voucher", statusBarStyle: "black-translucent" },
  };
}

export const viewport: Viewport = {
  themeColor: "#000000",
  viewportFit: "cover",
};

export default async function GiftVoucherPage({ params }: Props) {
  const { code } = await params;
  return (
    <main className="min-h-screen bg-black text-white">
      <GiftVoucherView code={decodeURIComponent(code).slice(0, 40)} />
    </main>
  );
}
