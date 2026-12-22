"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion, type Variants } from "framer-motion";
import { Menu, X, Phone, Search, ChevronDown } from "lucide-react";
import LangSwitch from "@/components/LangSwitch";
import SearchDialog from "@/components/SearchDialog";
import { useLang } from "@/components/LanguageProvider";
import { useChristmas } from "@/components/christmas/ChristmasProvider";

// All the words in the menu, in both languages. Change them here.
const labels = {
  sq: {
    home: "Kryefaqja",
    destinations: "Destinacionet",
    egypt: "Egjipt 2027",
    antalya: "Antalya 2027",
    banner: "Sharm El Sheikh po vjen! Së shpejti me fluturime direkte charter nga Shkupi",
    more: "Më shumë",
    hotels: "Ofertat",
    deals: "Të momentit",
    activities: "Aktivitete",
    club: "Klubi",
    gift: "Voucher",
    about: "Rreth nesh",
    contact: "Kontakt",
    book: "Rezervo",
    search: "Kërko",
    searchLabel: "Kërko në faqe",
    whatsapp: "Na shkruaj në WhatsApp",
    whatsappMessage: "Përshëndetje! Dua të pyes për një pushim.",
    openMenu: "Hap menunë",
    closeMenu: "Mbyll menunë",
  },
  en: {
    home: "Home",
    destinations: "Destinations",
    egypt: "Egypt 2027",
    antalya: "Antalya 2027",
    banner: "Sharm El Sheikh is coming! Soon with direct charter flights from Skopje",
    more: "More",
    hotels: "Offers",
    deals: "Hot deals",
    activities: "Activities",
    club: "Club",
    gift: "Voucher",
    about: "About",
    contact: "Contact",
    book: "Book",
    search: "Search",
    searchLabel: "Search the site",
    whatsapp: "Chat on WhatsApp",
    whatsappMessage: "Hello! I would like to ask about a holiday.",
    openMenu: "Open menu",
    closeMenu: "Close menu",
  },
};

// The strip above the menu on the Egypt page: it scrolls away, and the menu bar slides up to the top.
const BANNER_H = 44;

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1];

const listVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.1 } },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease } },
};

export default function Navbar() {
  const pathname = usePathname();
  const { lang } = useLang();
  const t = labels[lang];
  const christmas = useChristmas();
  const reduce = useReducedMotion();

  // The main links stay in the bar; the others sit under "More" (a drop-down on desktop, a small block on phones).
  const mainLinks = [
    { name: t.home, href: "/" },
    { name: t.destinations, href: "/destinations" },
    { name: t.egypt, href: "/egypt" },
    { name: t.antalya, href: "/destinations/antalya" },
  ];
  const moreLinks = [
    { name: t.hotels, href: "/offers" },
    { name: t.deals, href: "/deals" },
    { name: t.activities, href: "/aktivitete" },
    { name: t.club, href: "/klubi" },
    { name: t.gift, href: "/gift" },
    { name: t.about, href: "/about" },
    { name: t.contact, href: "/contact" },
  ];
  // "Destinations" is not lit on the Antalya page: it has its own link.
  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : href === "/destinations" ? pathname.startsWith("/destinations") && !pathname.startsWith("/destinations/antalya") : pathname.startsWith(href);
  const desktopLinks = mainLinks.filter((link) => link.href !== "/");
  const moreActive = moreLinks.some((l) => pathname.startsWith(l.href));

  // The "More" drop-down opens on hover, on tap and from the keyboard. It closes on a click outside, Escape or a new page.
  const [moreOnPath, setMoreOnPath] = useState<string | null>(null);
  const moreOpen = moreOnPath === pathname;
  const moreRef = useRef<HTMLDivElement>(null);
  const moreTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showMore = () => {
    if (moreTimer.current) clearTimeout(moreTimer.current);
    setMoreOnPath(pathname);
  };
  const hideMore = (delay = 120) => {
    if (moreTimer.current) clearTimeout(moreTimer.current);
    moreTimer.current = setTimeout(() => setMoreOnPath(null), delay);
  };
  useEffect(() => {
    if (!moreOpen) return;
    const onDown = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) setMoreOnPath(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMoreOnPath(null);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [moreOpen]);

  // The menu counts as open only on the page where it was opened,
  // so it closes automatically when the page changes.
  const [openOnPath, setOpenOnPath] = useState<string | null>(null);
  const menuOpen = openOnPath === pathname;

  const [scrolled, setScrolled] = useState(false);
  const hasBanner = pathname.startsWith("/egypt");
  const [bannerGap, setBannerGap] = useState(BANNER_H);
  const [searchOpen, setSearchOpen] = useState(false);

  const closeMenu = () => setOpenOnPath(null);
  const toggleMenu = () => setOpenOnPath(menuOpen ? null : pathname);

  // The bar stays on screen. After a little scrolling it turns into a floating frosted-glass bar.
  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
      setBannerGap(Math.max(0, BANNER_H - window.scrollY));
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  // Prevent background scrolling when mobile menu is open
  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";

    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const whatsappHref = `https://wa.me/38349833888?text=${encodeURIComponent(t.whatsappMessage)}`;
  const glass = scrolled || menuOpen;

  return (
    <>
      {hasBanner && (
        <div
          style={{ height: BANNER_H }}
          className="absolute inset-x-0 top-0 z-[44] hidden items-center justify-center bg-gradient-to-r from-red-700 via-red-600 to-neutral-900 px-4 text-center text-[12px] font-bold leading-tight text-white sm:flex sm:text-sm"
        >
          <span className="line-clamp-2">{t.banner}</span>
        </div>
      )}

      <header
        style={{ "--banner-gap": `${hasBanner ? bannerGap : 0}px` } as CSSProperties}
        className="pointer-events-none fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:top-[var(--banner-gap)] sm:px-5"
      >
        <div
          className={`pointer-events-auto mx-auto max-w-7xl rounded-2xl border transition-all duration-300 ${
            glass
              ? "border-white/15 bg-black/35 py-2.5 shadow-[0_8px_32px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-2xl backdrop-saturate-150"
              : "border-transparent bg-transparent py-3"
          }`}
        >
          <div className="flex items-center justify-between px-4 sm:px-6">
          {/* LOGO */}

          <Link href="/" className="shrink-0" onClick={closeMenu}>
            <Image
              src={christmas ? "/images/Logo-christmas.png" : "/images/Logo.png"}
              alt="Kushtrimi NM Worldwide"
              width={160}
              height={56}
              preload
              className="h-auto w-[120px] sm:w-[150px]"
            />
          </Link>

          {/* DESKTOP MENU */}

          <nav className="hidden items-center gap-8 xl:flex">
            {desktopLinks.map((link) => {
              const active = isActive(link.href);

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative py-2 text-[15px] font-medium tracking-wide transition-colors duration-200 ${
                    active ? "text-white" : "text-white/65 hover:text-white"
                  }`}
                >
                  {link.name}

                  {active && (
                    <motion.span
                      layoutId="nav-underline"
                      transition={{ duration: reduce ? 0 : 0.35, ease }}
                      className="absolute -bottom-0.5 left-0 h-[2px] w-full rounded-full bg-red-500"
                    />
                  )}
                </Link>
              );
            })}

            <div
              ref={moreRef}
              className="relative"
              onMouseEnter={showMore}
              onMouseLeave={() => hideMore()}
            >
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={moreOpen}
                onClick={() => (moreOpen ? setMoreOnPath(null) : showMore())}
                className={`relative flex items-center gap-1 py-2 text-[15px] font-medium tracking-wide transition-colors duration-200 ${
                  moreActive || moreOpen ? "text-white" : "text-white/65 hover:text-white"
                }`}
              >
                {t.more}
                <ChevronDown size={15} className={`transition-transform duration-200 ${moreOpen ? "rotate-180" : ""}`} />
                {moreActive && <span className="absolute -bottom-0.5 left-0 h-[2px] w-full rounded-full bg-red-500" />}
              </button>

              <AnimatePresence>
                {moreOpen && (
                  <motion.div
                    role="menu"
                    initial={{ opacity: 0, y: reduce ? 0 : -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: reduce ? 0 : -6 }}
                    transition={{ duration: reduce ? 0 : 0.18, ease }}
                    className="absolute right-0 top-full z-10 w-56 pt-3"
                  >
                    <div className="overflow-hidden rounded-2xl border border-white/15 bg-black/80 p-1.5 shadow-[0_16px_48px_rgba(0,0,0,0.5)] backdrop-blur-2xl">
                      {moreLinks.map((link) => {
                        const active = pathname.startsWith(link.href);
                        return (
                          <Link
                            key={link.href}
                            href={link.href}
                            role="menuitem"
                            onClick={() => setMoreOnPath(null)}
                            aria-current={active ? "page" : undefined}
                            className={`flex items-center justify-between rounded-xl px-4 py-2.5 text-[14px] font-medium transition-colors ${
                              active ? "bg-white/10 text-white" : "text-white/70 hover:bg-white/10 hover:text-white"
                            }`}
                          >
                            {link.name}
                            {active && <span className="h-1.5 w-1.5 rounded-full bg-red-500" />}
                          </Link>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </nav>

          {/* DESKTOP RIGHT SIDE */}

          <div className="hidden items-center gap-3 xl:flex">
            <button
              type="button"
              aria-label={t.searchLabel}
              onClick={() => setSearchOpen(true)}
              className="press flex h-10 w-10 items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"
            >
              <Search size={18} />
            </button>

            <LangSwitch />

            <Link
              href="/book"
              className="press rounded-full bg-red-600 px-5 py-2.5 text-[13px] font-semibold tracking-wide text-white hover:bg-red-500"
            >
              {t.book}
            </Link>
          </div>

          {/* MOBILE: BOOK + MENU BUTTON */}

          <div className="flex items-center gap-2 xl:hidden">
            <Link
              href="/book"
              onClick={closeMenu}
              className="press rounded-full bg-red-600 px-4 py-2 text-xs font-semibold tracking-wide text-white hover:bg-red-500"
            >
              {t.book}
            </Link>

            <button
              type="button"
              aria-label={menuOpen ? t.closeMenu : t.openMenu}
              aria-expanded={menuOpen}
              onClick={toggleMenu}
              className="press flex h-11 w-11 items-center justify-center rounded-full text-white hover:bg-white/10"
            >
              {menuOpen ? <X size={26} /> : <Menu size={26} />}
            </button>
          </div>
        </div>
        </div>
      </header>

      <SearchDialog open={searchOpen} onClose={() => setSearchOpen(false)} />

      {/* MOBILE MENU (outside the header on purpose) */}

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            key="mobile-menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.25 }}
            className="fixed inset-0 z-[45] bg-black xl:hidden"
          >
            <div className="flex h-full flex-col overflow-y-auto px-6 pb-8 pt-28">
              {/* MOBILE LINKS */}

              <motion.nav
                variants={listVariants}
                initial={reduce ? "show" : "hidden"}
                animate="show"
                className="flex flex-col gap-1"
              >
                {mainLinks.map((link) => {
                  const active = isActive(link.href);

                  return (
                    <motion.div key={link.href} variants={itemVariants}>
                      <Link
                        href={link.href}
                        onClick={closeMenu}
                        aria-current={active ? "page" : undefined}
                        className={`block py-3 text-[28px] font-semibold tracking-tight transition-colors ${
                          active ? "text-white" : "text-white/55 hover:text-white"
                        }`}
                      >
                        {link.name}
                        {active && (
                          <span className="ml-3 inline-block h-2 w-2 rounded-full bg-red-500 align-middle" />
                        )}
                      </Link>
                    </motion.div>
                  );
                })}
                <motion.div variants={itemVariants} className="mt-6 border-t border-white/10 pt-5">
                  <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-white/40">{t.more}</p>
                  <div className="grid grid-cols-2 gap-2">
                    {moreLinks.map((link) => {
                      const active = pathname.startsWith(link.href);
                      return (
                        <Link
                          key={link.href}
                          href={link.href}
                          onClick={closeMenu}
                          aria-current={active ? "page" : undefined}
                          className={`flex min-h-[48px] items-center rounded-xl border px-4 text-[16px] font-medium transition-colors ${
                            active ? "border-red-500/60 bg-red-600/10 text-white" : "border-white/10 text-white/75 hover:bg-white/10 hover:text-white"
                          }`}
                        >
                          {link.name}
                        </Link>
                      );
                    })}
                  </div>
                </motion.div>
              </motion.nav>

              {/* MOBILE ACTIONS */}

              <div className="mt-auto flex flex-col gap-3 pt-8">
                <button
                  type="button"
                  onClick={() => {
                    closeMenu();
                    setSearchOpen(true);
                  }}
                  className="press flex items-center justify-center gap-2 rounded-full border border-white/15 py-3.5 text-sm font-medium text-white/80 hover:bg-white/10"
                >
                  <Search size={18} />
                  {t.search}
                </button>

                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="press rounded-full bg-white py-3.5 text-center text-sm font-semibold text-black hover:bg-white/90"
                >
                  {t.whatsapp}
                </a>

                <div className="mt-3 flex items-center justify-between">
                  <a
                    href="tel:+38349833888"
                    className="flex items-center gap-2 text-sm text-white/70 transition hover:text-white"
                  >
                    <Phone size={16} />
                    <span>+383 49 833 888</span>
                  </a>

                  <LangSwitch />
                </div>

              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
