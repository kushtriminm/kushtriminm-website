import { saturdayHours, weekHours } from "@/lib/hours";
import type { Metadata } from "next";
import ContactView from "@/components/contact/ContactView";

export function generateMetadata(): Metadata {
  return {
    alternates: { canonical: "/contact" },
    title: "Kontakt | Kushtrimi NM Worldwide, Gjakovë",
    description:
      `Na shkruaj në WhatsApp, na telefono në +383 49 833 888 ose na vizito në zyrë: Xheladin Hana, Gjakovë. E hënë–e premte ${weekHours()}, e shtunë ${saturdayHours()}.`,
  };
}

export default function ContactPage() {
  return (
    <main className="bg-black text-white">
      <ContactView />
    </main>
  );
}