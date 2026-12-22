// GetYourGuide partner (affiliate) settings. Tours and activities are shown with GetYourGuide's own widget;
// the booking and the payment happen on GetYourGuide, and the commission goes to this partner account.
export const GYG_PARTNER_ID = "9G3GPKK";
export const GYG_SCRIPT = "https://widget.getyourguide.com/dist/pa.umd.production.min.js";

// A suggestion in the search box. "q" is what GetYourGuide is asked for (any place name works).
// "id" is the number at the end of the GetYourGuide address (paris-l16 -> 16); it is only used if the activities widget does not load.
// "alias" are other names people may type.
export type GygPlace = { q: string; sq: string; en: string; id?: number; alias?: string[] };

export const GYG_PLACES: GygPlace[] = [
  { q: "Rome", sq: "Romë", en: "Rome", id: 33 },
  { q: "Paris", sq: "Paris", en: "Paris", id: 16 },
  { q: "Istanbul", sq: "Stamboll", en: "Istanbul", id: 56 },
  { q: "Barcelona", sq: "Barcelonë", en: "Barcelona", id: 45 },
  { q: "Budapest", sq: "Budapest", en: "Budapest", id: 29 },
  { q: "Amsterdam", sq: "Amsterdam", en: "Amsterdam", id: 36 },
  { q: "Athens", sq: "Athinë", en: "Athens", id: 91 },
  { q: "London", sq: "Londër", en: "London", id: 57 },
  { q: "Milan", sq: "Milano", en: "Milan", id: 139 },
  { q: "Venice", sq: "Venecia", en: "Venice", id: 35 },
  { q: "Florence", sq: "Firence", en: "Florence", id: 32 },
  { q: "Naples", sq: "Napoli", en: "Naples", id: 162 },
  { q: "Prague", sq: "Pragë", en: "Prague", id: 10 },
  { q: "Lisbon", sq: "Lisbonë", en: "Lisbon", id: 42 },
  { q: "Dubai", sq: "Dubai", en: "Dubai", alias: ["emiratet", "abu dhabi"] },
  { q: "Vienna", sq: "Vjenë", en: "Vienna", alias: ["wien", "austri"] },
  { q: "Madrid", sq: "Madrid", en: "Madrid", alias: ["spanje", "spain"] },
  { q: "Antalya", sq: "Antalya", en: "Antalya", alias: ["turqi", "turkey"] },
  { q: "Hurghada", sq: "Hurghada", en: "Hurghada", alias: ["egjipt", "egypt"] },
  { q: "Sharm El Sheikh", sq: "Sharm El Sheikh", en: "Sharm El Sheikh", alias: ["egjipt", "egypt"] },
  { q: "Malta", sq: "Maltë", en: "Malta" },
  { q: "Dubrovnik", sq: "Dubrovnik", en: "Dubrovnik", alias: ["kroaci", "croatia"] },
  { q: "Brussels", sq: "Bruksel", en: "Brussels", alias: ["belgjike", "belgium"] },
];

// A link to the GetYourGuide search for a place, with our partner code (we earn the commission on what is booked from it).
export const gygSearchUrl = (q: string, campaign = "kushtriminm_aktivitete") =>
  `https://www.getyourguide.com/s/?q=${encodeURIComponent(q)}&partner_id=${GYG_PARTNER_ID}&cmp=${encodeURIComponent(campaign)}`;

// The places each destination page shows (the first one is open by default).
export const GYG_BY_DESTINATION: Record<string, GygPlace[]> = {
  egypt: [
    { q: "Hurghada", sq: "Hurghada", en: "Hurghada" },
    { q: "Sharm El Sheikh", sq: "Sharm El Sheikh", en: "Sharm El Sheikh" },
  ],
  antalya: [
    { q: "Antalya", sq: "Antalya", en: "Antalya" },
    { q: "Side", sq: "Side", en: "Side" },
    { q: "Kemer", sq: "Kemer", en: "Kemer" },
    { q: "Alanya", sq: "Alanya", en: "Alanya" },
  ],
  greece: [
    { q: "Athens", sq: "Athinë", en: "Athens", id: 91 },
    { q: "Santorini", sq: "Santorini", en: "Santorini" },
    { q: "Mykonos", sq: "Mykonos", en: "Mykonos" },
    { q: "Crete", sq: "Kretë", en: "Crete" },
  ],
  dubai: [
    { q: "Dubai", sq: "Dubai", en: "Dubai" },
    { q: "Abu Dhabi", sq: "Abu Dhabi", en: "Abu Dhabi" },
  ],
  italy: [
    { q: "Rome", sq: "Romë", en: "Rome", id: 33 },
    { q: "Naples", sq: "Napoli", en: "Naples", id: 162 },
    { q: "Florence", sq: "Firence", en: "Florence", id: 32 },
    { q: "Venice", sq: "Venecia", en: "Venice", id: 35 },
    { q: "Milan", sq: "Milano", en: "Milan", id: 139 },
    { q: "Sicily", sq: "Siçili", en: "Sicily" },
  ],
};
