"use client";

import Image from "next/image";
import Link from "next/link";
import { Phone, Mail, MapPin } from "lucide-react";
import { FaFacebookF, FaInstagram, FaTiktok } from "react-icons/fa";
import { useLang } from "@/components/LanguageProvider";
import { useChristmas } from "@/components/christmas/ChristmasProvider";
import Magnetic from "@/components/ui/Magnetic";
import SnowPile from "@/components/christmas/SnowPile";

// All the words in the footer, in both languages. Change them here.
const labels = {
  sq: {
    tagline:
      "Pushime, fluturime, hotele dhe udhëtime me guidë, të organizuara personalisht nga Gjakova.",
    explore: "Faqet",
    contact: "Kontakt",
    whatsapp: "Na shkruaj në WhatsApp",
    rights: "Të gjitha të drejtat e rezervuara.",
    designedBy: "Designed by",
    address: "Xheladin Hana, Gjakovë",
    links: [
      { name: "Destinacionet", href: "/destinations" },
      { name: "Udhëtime me guidë", href: "/offers" },
      { name: "Hotelet", href: "/hotels" },
      { name: "Rezervo", href: "/book" },
      { name: "Klubi Kushtrimi", href: "/klubi" },
      { name: "Voucher", href: "/gift" },
      { name: "Rreth nesh", href: "/about" },
      { name: "Kontakt", href: "/contact" },
    ],
  },
  en: {
    tagline:
      "Holidays, flights, hotels and guided tours, personally organised from Gjakova.",
    explore: "Pages",
    contact: "Contact",
    whatsapp: "Chat on WhatsApp",
    rights: "All rights reserved.",
    designedBy: "Designed by",
    address: "Xheladin Hana, Gjakova",
    links: [
      { name: "Destinations", href: "/destinations" },
      { name: "Guided tours", href: "/offers" },
      { name: "Hotels", href: "/hotels" },
      { name: "Book", href: "/book" },
      { name: "Kushtrimi Club", href: "/klubi" },
      { name: "Voucher", href: "/gift" },
      { name: "About", href: "/about" },
      { name: "Contact", href: "/contact" },
    ],
  },
};

const socials = [
  {
    name: "Instagram",
    href: "https://www.instagram.com/kushtriminm",
    icon: FaInstagram,
  },
  {
    name: "Facebook",
    href: "https://www.facebook.com/profile.php?id=61558633936209",
    icon: FaFacebookF,
  },
  {
    name: "TikTok",
    href: "https://www.tiktok.com/@kushtriminm",
    icon: FaTiktok,
  },
];

// KEEP YOUR OWN LINK HERE (the Visualea website). Empty = plain text.
const credit = { name: "VISUALEA", href: "https://visualeastudio.com/" };

const directionsUrl =
  "https://www.google.com/maps/search/?api=1&query=42.3768706,20.4321499";

const glow = "font-semibold text-orange-500 [text-shadow:0_0_10px_rgba(249,115,22,0.7)]";

export default function Footer() {
  const { lang } = useLang();
  const t = labels[lang];
  const christmas = useChristmas();

  return (
    <footer className="relative overflow-hidden border-t border-white/10 bg-black text-white">
      {/* At Christmas there is extra room at the bottom for the snow pile */}
      <div
        className={`relative z-[1] mx-auto max-w-7xl px-5 pt-10 sm:px-6 sm:pt-14 ${
          christmas ? "pb-32 sm:pb-28" : "pb-24 sm:pb-14"
        }`}
      >
        <div className="grid grid-cols-1 gap-y-9 md:grid-cols-[1fr_auto_auto] md:gap-x-6 lg:gap-x-10 lg:grid-cols-[1.4fr_1.4fr_1.2fr]">
          {/* Brand */}
          <div>
            <Image
              src={christmas ? "/images/Logo-christmas.png" : "/images/Logo.png"}
              alt="Kushtrimi NM Worldwide"
              width={220}
              height={80}
              className="h-auto w-[150px] sm:w-[180px]"
            />

            <p className="mt-4 max-w-sm text-sm leading-6 text-gray-400">
              {t.tagline}
            </p>

            <div className="mt-5 flex gap-3">
              {socials.map((social) => {
                const Icon = social.icon;

                return (
                  <a
                    key={social.name}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.name}
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-neutral-700 text-gray-300 transition hover:border-red-500 hover:text-red-500"
                  >
                    <Icon size={18} />
                  </a>
                );
              })}
            </div>
          </div>

          {/* Links: desktop only. Two columns of four, filled from top to bottom */}
          <div className="hidden md:block">
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              {t.explore}
            </h3>

            <div className="mt-4 grid w-fit grid-flow-col grid-rows-4 gap-x-5 whitespace-nowrap gap-y-3 text-sm text-gray-400 lg:gap-x-12">
              {t.links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="transition hover:text-white"
                >
                  {link.name}
                </Link>
              ))}
            </div>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white">
              {t.contact}
            </h3>

            <div className="mt-4 space-y-3 text-sm text-gray-400">
              <a
                href="tel:+38349833888"
                className="flex items-center gap-3 transition hover:text-white"
              >
                <Phone size={16} className="shrink-0 text-red-500" />
                +383 49 833 888
              </a>

              <a
                href="mailto:info@kushtriminm.com"
                className="flex items-center gap-3 transition hover:text-white"
              >
                <Mail size={16} className="shrink-0 text-red-500" />
                <span className="break-all">info@kushtriminm.com</span>
              </a>

              <a
                href={directionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 transition hover:text-white"
              >
                <MapPin size={16} className="shrink-0 text-red-500" />
                {t.address}
              </a>
            </div>

            <a
              href="https://wa.me/38349833888"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-block whitespace-nowrap rounded-full bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700"
            >
              {t.whatsapp}
            </a>
          </div>
        </div>

        {/* sm:pr-16 keeps the credit clear of the floating WhatsApp button */}
        <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-neutral-900 pt-6 text-center text-xs text-gray-500 sm:flex-row sm:pr-16 sm:text-sm">
          <p>
            &copy; {new Date().getFullYear()} Kushtrimi NM Worldwide. {t.rights}
          </p>
          <p className="flex items-center justify-center gap-2">
            {t.designedBy}
            <Magnetic>
              <a
                href={credit.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block rounded-full border border-orange-500/50 px-3.5 py-1 text-xs font-bold tracking-wider text-orange-500 transition-colors hover:bg-orange-500 hover:text-black"
              >
                {credit.name}
              </a>
            </Magnetic>
          </p>
        </div>
      </div>

      <SnowPile />
    </footer>
  );
}