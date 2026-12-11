import type { Metadata, Viewport } from "next";
import KlubiCard from "@/components/klubi/KlubiCard";

// Each card has its own secret link, so these pages stay out of Google.
export const metadata: Metadata = {
  title: "Karta ime | Klubi Kushtrimi",
  robots: { index: false, follow: false, nocache: true },
  // So the card can live on the phone's home screen like an app.
  manifest: "/klubi-card.webmanifest",
  icons: { apple: "/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Klubi", statusBarStyle: "black-translucent" },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  viewportFit: "cover",
};

export default function KlubiCardPage() {
  return (
    <main className="min-h-screen bg-black text-white">
      <KlubiCard />
    </main>
  );
}
