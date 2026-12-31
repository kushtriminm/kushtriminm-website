import { FOUNDED_YEAR } from "./years";

export const SITE = "https://kushtriminm.com";
export const AGENCY_ID = `${SITE}/#agency`;

// Who we are, for search engines. If the phone, address or hours change, change them here too.
export const agencySchema = () => ({
  "@context": "https://schema.org",
  "@type": "TravelAgency",
  "@id": AGENCY_ID,
  name: "Kushtrimi NM Worldwide",
  alternateName: ["Kushtrimi NM", "Kushtrimi-NM"],
  url: SITE,
  logo: `${SITE}/images/Logo.png`,
  image: `${SITE}/images/hero/home.jpg`,
  description:
    "Agjenci udhëtimi në Gjakovë, Kosovë: udhëtime me guidë me autobus dhe avion, pushime, hotele dhe bileta fluturimi.",
  foundingDate: String(FOUNDED_YEAR),
  telephone: "+38349833888",
  email: "info@kushtriminm.com",
  address: {
    "@type": "PostalAddress",
    streetAddress: "Xheladin Hana",
    addressLocality: "Gjakovë",
    addressCountry: "XK",
  },
  geo: { "@type": "GeoCoordinates", latitude: 42.3768706, longitude: 20.4321499 },
  hasMap: "https://maps.app.goo.gl/tMp9PKN37FJ7hCEXA",
  openingHoursSpecification: [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
      opens: "09:00",
      closes: "19:00",
    },
    { "@type": "OpeningHoursSpecification", dayOfWeek: "Saturday", opens: "09:00", closes: "18:00" },
  ],
  areaServed: { "@type": "Country", name: "Kosovo" },
  sameAs: [
    "https://www.instagram.com/kushtriminm",
    "https://www.facebook.com/profile.php?id=61558633936209",
    "https://www.tiktok.com/@kushtriminm",
  ],
});
