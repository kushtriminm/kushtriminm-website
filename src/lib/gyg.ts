// GetYourGuide partner (affiliate) settings. Our own photo cards link to the GetYourGuide search with our partner code;
// the booking and the payment happen on GetYourGuide, and the commission goes to this partner account.
export const GYG_PARTNER_ID = "9G3GPKK";

// A link to the GetYourGuide search for a place or an activity, with our partner code (we earn the commission on what is booked from it).
export const gygSearchUrl = (q: string, campaign = "kushtriminm_aktivitete") =>
  `https://www.getyourguide.com/s/?q=${encodeURIComponent(q)}&partner_id=${GYG_PARTNER_ID}&cmp=${encodeURIComponent(campaign)}`;

// One photo card. "q" is what GetYourGuide is asked for (any place or activity name works).
// "tag" is the small line above the title (usually the place). "text" is a short description under the title. "alias" are other names people may type in the search.
export type GygTile = { q: string; sq: string; en: string; image: string; tagSq?: string; tagEn?: string; textSq?: string; textEn?: string; alias?: string[] };
export type GygGroup = { sq: string; en: string; tiles: GygTile[] };

const eg = "/images/destinations/egypt/";
const an = "/images/destinations/antalya/";
const du = "/images/destinations/dubai/";
const gr = "/images/destinations/greece/";
const of = "/images/offers/";

// One card: what GetYourGuide is asked for, the photo, the title and the description in both languages, and the small line above the title.
const tile = (q: string, image: string, sq: string, en: string, textSq: string, textEn: string, tagSq: string, tagEn = tagSq): GygTile => ({
  q, image, sq, en, textSq, textEn, tagSq, tagEn,
});

const antalya = (q: string): GygTile[] => [
  tile(`${q} boat tour`, an + "boat.jpg", "Shëtitje me barkë", "Boat trips", "Zbulo gjire të fshehura dhe ujë turkez.", "Discover hidden bays and turquoise water.", q),
  tile(`${q} jeep safari`, an + "safari.jpg", "Safari", "Safari", "Aventurë nëpër male, fshatra dhe natyrën e Antalyas.", "An adventure through the mountains, villages and nature of Antalya.", q),
  tile(`${q} water park`, an + "waterpark.jpg", "Aqua parqe", "Aqua parks", "Argëtim për familjen me rrëshqitëse dhe aktivitete.", "Family fun with slides and activities.", q),
  tile(`${q} history tour`, an + "history.jpg", "Histori e lashtë", "Ancient history", "Qytete dhe rrënoja me mijëra vjet histori.", "Cities and ruins with thousands of years of history.", q),
];

const egypt = (q: string): GygTile[] => [
  tile(`${q} diving`, eg + "diving.jpg", "Zhytje në Detin e Kuq", "Diving in the Red Sea", "Zbulo koralet, jetën detare plot ngjyra dhe ujin kristal.", "Discover the corals, the colourful marine life and the crystal-clear water.", q),
  tile(`${q} desert safari`, eg + "safari.jpg", "Safari në shkretëtirë", "Desert safari", "Peizazhet e shkretëtirës, kultura beduine dhe perëndime të paharrueshme.", "Desert landscapes, Bedouin culture and unforgettable sunsets.", q),
  tile(`${q} boat trip`, eg + "boat.jpg", "Shëtitje me barkë", "Boat trips", "Ishuj, snorkeling dhe udhëtime me barkë në Detin e Kuq.", "Islands, snorkelling and boat trips on the Red Sea.", q),
  tile(`${q} dolphin`, eg + "dolphins.jpg", "Delfinët", "Dolphins", "Noto pranë delfinëve, një nga përvojat më magjike të Detit të Kuq.", "Swim near dolphins, one of the most magical experiences of the Red Sea.", q),
];

// Tours and tickets of the destination pages (and the Egypt page): groups of places, each with its photo cards.
// With more than one group the visitor gets a button for each. On the destination pages this is the only activities section.
export const GYG_BY_DESTINATION: Record<string, GygGroup[]> = {
  egypt: [
    { sq: "Hurghada", en: "Hurghada", tiles: egypt("Hurghada") },
    { sq: "Sharm El Sheikh", en: "Sharm El Sheikh", tiles: [...egypt("Sharm El Sheikh").slice(0, 3), tile("Ras Mohammed", eg + "reef.jpg", "Ras Mohammed", "Ras Mohammed", "Parku kombëtar me shkëmbinj koralorë dhe peshq me ngjyra.", "A national park with coral reefs and colourful fish.", "Sharm El Sheikh")] },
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
        tile("Dubai desert safari", du + "safari.jpg", "Safari në shkretëtirë", "Desert safari", "Dyne rëre me quad ose xhip, perëndim dielli dhe kulturë beduine.", "Sand dunes by quad or jeep, sunset and Bedouin culture.", "Dubai"),
        tile("Burj Khalifa tickets", du + "burj-khalifa.jpg", "Burj Khalifa", "Burj Khalifa", "Ngjitu në ndërtesën më të lartë në botë dhe shiko Dubain nga lart.", "Go up the tallest building in the world and see Dubai from above.", "Dubai"),
        tile("Dubai yacht cruise", du + "yacht.jpg", "Darkë ose drekë me jaht", "Yacht dinner or lunch", "Lundrim buzë qytetit me pamje nga qiellgërvishtësit gjatë një vakti.", "Sail along the city with skyline views during a meal.", "Dubai"),
        tile("Dubai helicopter tour", du + "helicopter.jpg", "Fluturim me helikopter", "Helicopter ride", "Dubai nga ajri: Burj Khalifa, bregdeti dhe ishujt.", "Dubai from the air: Burj Khalifa, the coast and the islands.", "Dubai"),
      ],
    },
    {
      sq: "Abu Dhabi",
      en: "Abu Dhabi",
      tiles: [
        tile("Ferrari World Abu Dhabi", du + "ferrari-world.jpg", "Ferrari World", "Ferrari World", "Parku tematik i Ferrarit, me shumë atraksione për familjen dhe adrenalinë.", "The Ferrari theme park, with many rides for the family and for thrill-seekers.", "Abu Dhabi"),
        tile("Yas Island Abu Dhabi", du + "yas-island.jpg", "Ishulli Yas", "Yas Island", "Parqe argëtimi, plazh dhe pista garash në një ishull të vetëm.", "Theme parks, a beach and a race track on a single island.", "Abu Dhabi"),
        tile("Abu Dhabi city tour", du + "abu-dhabi.jpg", "Turi i qytetit", "City tour", "Xhamia e madhe, bregdeti dhe pikat kryesore të kryeqytetit.", "The grand mosque, the coast and the main sights of the capital.", "Abu Dhabi"),
      ],
    },
  ],
  greece: [
    {
      sq: "Greqi",
      en: "Greece",
      tiles: [
        tile("Santorini", gr + "santorini.jpg", "Santorini", "Santorini", "Fshatra të bardha, kupola blu dhe perëndime të paharrueshme në Egje.", "White villages, blue domes and unforgettable sunsets in the Aegean.", "Ture dhe bileta", "Tours and tickets"),
        tile("Mykonos", gr + "mykonos.jpg", "Mykonos", "Mykonos", "Plazhe luksoze, jetë nate dhe përvoja ekskluzive.", "Luxury beaches, nightlife and exclusive experiences.", "Ture dhe bileta", "Tours and tickets"),
        tile("Halkidiki", gr + "halkidiki.jpg", "Halkidiki", "Halkidiki", "Plazhe kristal dhe resorte për familje.", "Crystal-clear beaches and family resorts.", "Ture dhe bileta", "Tours and tickets"),
        tile("Crete", gr + "crete.jpg", "Kretë", "Crete", "Histori e lashtë, plazhe të bukura dhe kulturë autentike greke.", "Ancient history, beautiful beaches and authentic Greek culture.", "Ture dhe bileta", "Tours and tickets"),
      ],
    },
  ],
  italy: [
    {
      sq: "Itali",
      en: "Italy",
      tiles: [
        tile("Rome", of + "rome.jpg", "Romë", "Rome", "Koloseu, Vatikani dhe rrugët plot histori.", "The Colosseum, the Vatican and streets full of history.", "Ture dhe bileta", "Tours and tickets"),
        tile("Naples", of + "napoli-sorrento-salerno.jpg", "Napoli & Sorrento", "Naples & Sorrento", "Bregdeti Amalfitan, pica dhe pamje nga deti.", "The Amalfi coast, pizza and sea views.", "Ture dhe bileta", "Tours and tickets"),
        tile("Puglia", of + "puglia.jpg", "Puglia", "Puglia", "Qytete të bardha buzë detit dhe plazhe të pastra në jug.", "White towns by the sea and clean beaches in the south.", "Ture dhe bileta", "Tours and tickets"),
        tile("Sicily", of + "catania-palermo.jpg", "Siçili", "Sicily", "Katania dhe Palermo: histori, ushqim dhe bregdet.", "Catania and Palermo: history, food and coastline.", "Ture dhe bileta", "Tours and tickets"),
        tile("Milan", of + "milano-liqenet.jpg", "Milano & liqenet", "Milan & the lakes", "Moda, katedralja dhe liqenet e bukur të veriut.", "Fashion, the cathedral and the beautiful lakes of the north.", "Ture dhe bileta", "Tours and tickets"),
        tile("Calabria", of + "kalabria.jpg", "Kalabri", "Calabria", "Plazhe të pastra dhe fshatra buzë detit në majën e çizmes.", "Clean beaches and seaside villages at the tip of the boot.", "Ture dhe bileta", "Tours and tickets"),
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
