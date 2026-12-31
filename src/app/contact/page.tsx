import type { Metadata } from "next";
import ContactView from "@/components/contact/ContactView";

export const metadata: Metadata = {
  alternates: { canonical: "/contact" },
  title: "Kontakt | Kushtrimi NM Worldwide, Gjakovë",
  description:
    "Na shkruaj në WhatsApp, na telefono në +383 49 833 888 ose na vizito në zyrë: Xheladin Hana, Gjakovë. E hënë–e premte 09:00–19:00, e shtunë 09:00–18:00.",
};

export default function ContactPage() {
  return (
    <main className="bg-black text-white">
      <ContactView />
    </main>
  );
}