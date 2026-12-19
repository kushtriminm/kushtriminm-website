import type { Metadata } from "next";
import EgyptView from "@/components/egypt/EgyptView";

export const metadata: Metadata = {
  title: "Egjipt | Kushtrimi NM Worldwide",
  description:
    "Pushime në Egjipt: Hurgada, Sharm el-Sheikh, Marsa Alam dhe më shumë. Kërko hotele me çmime të vërteta dhe na dërgo kërkesën në WhatsApp. Holidays in Egypt.",
};

export default function EgyptPage() {
  return (
    <main className="bg-black text-white">
      <EgyptView />
    </main>
  );
}
