import type { Metadata } from "next";
import RequestForm from "@/components/booking/RequestForm";

export const metadata: Metadata = {
  alternates: { canonical: "/book" },
  title: "Rezervo | Kushtrimi NM Worldwide",
  description:
    "Zgjidh destinacionin, hotelin dhe datat, dhe kërko ofertë. Çmimet dhe vendet e lira i konfirmojmë ne në WhatsApp.",
};

export default function BookPage() {
  return (
    <main className="bg-black text-white">
      <RequestForm />
    </main>
  );
}
