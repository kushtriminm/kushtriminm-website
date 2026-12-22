// GetYourGuide partner (affiliate) settings. Tours and activities are shown with GetYourGuide's own widget;
// the booking and the payment happen on GetYourGuide, and the commission goes to this partner account.
export const GYG_PARTNER_ID = "9G3GPKK";
export const GYG_SCRIPT = "https://widget.getyourguide.com/dist/pa.umd.production.min.js";

// A city is added with the number at the end of its GetYourGuide address:
// https://www.getyourguide.com/paris-l16/  ->  id 16.   (Dubai, Vienna, Madrid, Antalya, Hurghada: add them here once you have the number.)
export const GYG_CITIES: { id: number; sq: string; en: string }[] = [
  { id: 33, sq: "Romë", en: "Rome" },
  { id: 16, sq: "Paris", en: "Paris" },
  { id: 56, sq: "Stamboll", en: "Istanbul" },
  { id: 45, sq: "Barcelonë", en: "Barcelona" },
  { id: 29, sq: "Budapest", en: "Budapest" },
  { id: 36, sq: "Amsterdam", en: "Amsterdam" },
  { id: 91, sq: "Athinë", en: "Athens" },
  { id: 57, sq: "Londër", en: "London" },
  { id: 139, sq: "Milano", en: "Milan" },
  { id: 35, sq: "Venecia", en: "Venice" },
  { id: 32, sq: "Firence", en: "Florence" },
  { id: 162, sq: "Napoli", en: "Naples" },
  { id: 10, sq: "Pragë", en: "Prague" },
  { id: 42, sq: "Lisbonë", en: "Lisbon" },
];
