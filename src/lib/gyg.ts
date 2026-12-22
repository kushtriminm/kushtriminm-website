// GetYourGuide partner (affiliate) settings. Our own photo cards link to the GetYourGuide search with our partner code;
// the booking and the payment happen on GetYourGuide, and the commission goes to this partner account.
export const GYG_PARTNER_ID = "9G3GPKK";

// A link to the GetYourGuide search for a place or an activity, with our partner code (we earn the commission on what is booked from it).
export const gygSearchUrl = (q: string, campaign = "kushtriminm_aktivitete") =>
  `https://www.getyourguide.com/s/?q=${encodeURIComponent(q)}&partner_id=${GYG_PARTNER_ID}&cmp=${encodeURIComponent(campaign)}`;

// One photo card. "q" is what GetYourGuide is asked for (any place or activity name works).
// "tag" is the small line above the title (usually the place). "alias" are other names people may type in the search.
export type GygTile = { q: string; sq: string; en: string; image: string; tagSq?: string; tagEn?: string; alias?: string[] };
export type GygGroup = { sq: string; en: string; tiles: GygTile[] };

const eg = "/images/destinations/egypt/";
const an = "/images/destinations/antalya/";
const du = "/images/destinations/dubai/";
const gr = "/images/destinations/greece/";
const of = "/images/offers/";

const antalya = (q: string): GygTile[] => [
  { q: `${q} boat tour`, sq: "Ture me anije", en: "Boat trips", image: an + "boat.jpg", tagSq: q, tagEn: q },
  { q: `${q} jeep safari`, sq: "Safari me xhip", en: "Jeep safari", image: an + "safari.jpg", tagSq: q, tagEn: q },
  { q: `${q} water park`, sq: "Park uji", en: "Water parks", image: an + "waterpark.jpg", tagSq: q, tagEn: q },
  { q: `${q} history tour`, sq: "Ture historike", en: "History tours", image: an + "history.jpg", tagSq: q, tagEn: q },
];

// Tours and tickets of the destination pages (and the Egypt page): groups of places, each with its photo cards.
// With more than one group the visitor gets a button for each.
export const GYG_BY_DESTINATION: Record<string, GygGroup[]> = {
  egypt: [
    {
      sq: "Hurghada",
      en: "Hurghada",
      tiles: [
        { q: "Hurghada diving", sq: "Zhytje në Detin e Kuq", en: "Diving in the Red Sea", image: eg + "diving.jpg", tagSq: "Hurghada", tagEn: "Hurghada" },
        { q: "Hurghada desert safari", sq: "Safari në shkretëtirë", en: "Desert safari", image: eg + "safari.jpg", tagSq: "Hurghada", tagEn: "Hurghada" },
        { q: "Hurghada boat trip", sq: "Ture me anije", en: "Boat trips", image: eg + "boat.jpg", tagSq: "Hurghada", tagEn: "Hurghada" },
        { q: "Hurghada dolphin", sq: "Notim me delfinë", en: "Swim with dolphins", image: eg + "dolphins.jpg", tagSq: "Hurghada", tagEn: "Hurghada" },
      ],
    },
    {
      sq: "Sharm El Sheikh",
      en: "Sharm El Sheikh",
      tiles: [
        { q: "Sharm El Sheikh diving", sq: "Zhytje në Detin e Kuq", en: "Diving in the Red Sea", image: eg + "diving.jpg", tagSq: "Sharm El Sheikh", tagEn: "Sharm El Sheikh" },
        { q: "Sharm El Sheikh desert safari", sq: "Safari në shkretëtirë", en: "Desert safari", image: eg + "safari.jpg", tagSq: "Sharm El Sheikh", tagEn: "Sharm El Sheikh" },
        { q: "Sharm El Sheikh boat trip", sq: "Ture me anije", en: "Boat trips", image: eg + "boat.jpg", tagSq: "Sharm El Sheikh", tagEn: "Sharm El Sheikh" },
        { q: "Ras Mohammed", sq: "Ras Mohammed", en: "Ras Mohammed", image: eg + "reef.jpg", tagSq: "Sharm El Sheikh", tagEn: "Sharm El Sheikh" },
      ],
    },
  ],
  antalya: [
    { sq: "Antalya", en: "Antalya", tiles: antalya("Antalya") },
    { sq: "Side", en: "Side", tiles: antalya("Side") },
    { sq: "Kemer", en: "Kemer", tiles: antalya("Kemer") },
    { sq: "Alanya", en: "Alanya", tiles: antalya("Alanya") },
  ],
  dubai: [
    {
      sq: "Dubai",
      en: "Dubai",
      tiles: [
        { q: "Burj Khalifa tickets", sq: "Burj Khalifa", en: "Burj Khalifa", image: du + "burj-khalifa.jpg", tagSq: "Dubai", tagEn: "Dubai" },
        { q: "Dubai desert safari", sq: "Safari në shkretëtirë", en: "Desert safari", image: du + "safari.jpg", tagSq: "Dubai", tagEn: "Dubai" },
        { q: "Dubai yacht cruise", sq: "Lundrim me jaht", en: "Yacht cruise", image: du + "yacht.jpg", tagSq: "Dubai", tagEn: "Dubai" },
        { q: "Dubai helicopter tour", sq: "Fluturim me helikopter", en: "Helicopter flight", image: du + "helicopter.jpg", tagSq: "Dubai", tagEn: "Dubai" },
      ],
    },
    {
      sq: "Abu Dhabi",
      en: "Abu Dhabi",
      tiles: [
        { q: "Ferrari World Abu Dhabi", sq: "Ferrari World", en: "Ferrari World", image: du + "ferrari-world.jpg", tagSq: "Abu Dhabi", tagEn: "Abu Dhabi" },
        { q: "Yas Island Abu Dhabi", sq: "Yas Island", en: "Yas Island", image: du + "yas-island.jpg", tagSq: "Abu Dhabi", tagEn: "Abu Dhabi" },
        { q: "Abu Dhabi city tour", sq: "Ture i qytetit", en: "City tour", image: du + "abu-dhabi.jpg", tagSq: "Abu Dhabi", tagEn: "Abu Dhabi" },
      ],
    },
  ],
  greece: [
    {
      sq: "Greqi",
      en: "Greece",
      tiles: [
        { q: "Santorini", sq: "Santorini", en: "Santorini", image: gr + "santorini.jpg", tagSq: "Ture dhe bileta", tagEn: "Tours and tickets" },
        { q: "Mykonos", sq: "Mykonos", en: "Mykonos", image: gr + "mykonos.jpg", tagSq: "Ture dhe bileta", tagEn: "Tours and tickets" },
        { q: "Crete", sq: "Kretë", en: "Crete", image: gr + "crete.jpg", tagSq: "Ture dhe bileta", tagEn: "Tours and tickets" },
        { q: "Halkidiki", sq: "Halkidiki", en: "Halkidiki", image: gr + "halkidiki.jpg", tagSq: "Ture dhe bileta", tagEn: "Tours and tickets" },
      ],
    },
  ],
  italy: [
    {
      sq: "Itali",
      en: "Italy",
      tiles: [
        { q: "Rome", sq: "Romë", en: "Rome", image: of + "rome.jpg", tagSq: "Ture dhe bileta", tagEn: "Tours and tickets" },
        { q: "Naples", sq: "Napoli & Amalfi", en: "Naples & Amalfi", image: of + "napoli-sorrento-salerno.jpg", tagSq: "Ture dhe bileta", tagEn: "Tours and tickets" },
        { q: "Sicily", sq: "Siçili", en: "Sicily", image: of + "catania-palermo.jpg", tagSq: "Ture dhe bileta", tagEn: "Tours and tickets" },
        { q: "Puglia", sq: "Puglia", en: "Puglia", image: of + "puglia.jpg", tagSq: "Ture dhe bileta", tagEn: "Tours and tickets" },
        { q: "Milan", sq: "Milano", en: "Milan", image: of + "milano-liqenet.jpg", tagSq: "Ture dhe bileta", tagEn: "Tours and tickets" },
        { q: "Calabria", sq: "Kalabri", en: "Calabria", image: of + "kalabria.jpg", tagSq: "Ture dhe bileta", tagEn: "Tours and tickets" },
      ],
    },
  ],
};

// The places of the Activities page (/aktivitete), with a photo each. Anything else the visitor types is searched on GetYourGuide.
const place = (q: string, sq: string, en: string, image: string, alias: string[] = []): GygTile => ({
  q, sq, en, image, alias, tagSq: "Ture dhe bileta", tagEn: "Tours and tickets",
});
export const GYG_POPULAR: GygTile[] = [
  place("Rome", "Romë", "Rome", of + "rome.jpg", ["italy", "itali"]),
  place("Paris", "Paris", "Paris", of + "paris-disneyland.jpg", ["france", "francë"]),
  place("Istanbul", "Stamboll", "Istanbul", "/images/bus-tours/stambolli.jpg", ["turkey", "turqi"]),
  place("Barcelona", "Barcelonë", "Barcelona", of + "barcelona.jpg", ["spain", "spanjë"]),
  place("Budapest", "Budapest", "Budapest", "/images/bus-tours/budapest-vienna.jpg", ["hungary", "hungari"]),
  place("Amsterdam", "Amsterdam", "Amsterdam", of + "amsterdam-bruksel.jpg", ["netherlands", "holandë"]),
  place("Dubai", "Dubai", "Dubai", of + "dubai.jpg", ["emiratet", "uae"]),
  place("Antalya", "Antalya", "Antalya", of + "antalya.jpg", ["turkey", "turqi"]),
  place("Hurghada", "Hurghada", "Hurghada", of + "egypt.jpg", ["egypt", "egjipt"]),
  place("Malta", "Maltë", "Malta", of + "malta.jpg"),
  place("Santorini", "Santorini", "Santorini", gr + "santorini.jpg", ["greece", "greqi"]),
  place("Mykonos", "Mykonos", "Mykonos", gr + "mykonos.jpg", ["greece", "greqi"]),
  place("Naples", "Napoli", "Naples", of + "napoli-sorrento-salerno.jpg", ["italy", "itali", "amalfi"]),
  place("Milan", "Milano", "Milan", of + "milano-liqenet.jpg", ["italy", "itali"]),
  place("Sicily", "Siçili", "Sicily", of + "catania-palermo.jpg", ["italy", "itali"]),
  place("Madrid", "Madrid", "Madrid", of + "barcelona-madrid.jpg", ["spain", "spanjë"]),
];
