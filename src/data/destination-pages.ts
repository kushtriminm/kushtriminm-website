import type { Country } from "./all-hotels";

// The base fields are Albanian (title and eyebrow: the English name).
// Everything the visitor reads has an English copy inside "en".
export type DestinationPage = {
  country: Country;
  sava?: boolean; // shows the holiday search from Prishtina (Sava Tours: Antalya, Bodrum) under the overview
  gyg?: string; // key in GYG_BY_DESTINATION (src/lib/gyg.ts): which places get tours and tickets from GetYourGuide
  eyebrow: string;
  eyebrowSq?: string;
  title: string;
  titleSq?: string;
  tagline: string;
  season: string;
  seasonNote: string;
  heroImage: string;
  heroPosition?: string; // CSS object-position of the hero photo, e.g. "50% 30%"
  aboutImage?: string;
  overviewTitle: string;
  overview: string;
  highlights: string[];
  areasTitle?: string;
  areas?: { name: string; text: string; image: string; position?: string }[]; // position = CSS object-position of the photo
  experiences?: { title: string; text: string; image: string }[];
  faq: { q: string; a: string }[];
  en: {
    tagline: string;
    seasonNote: string;
    overviewTitle: string;
    overview: string;
    highlights: string[];
    areasTitle?: string;
    areaNames?: string[]; // English names, same order as "areas" (when they differ)
    areaTexts?: string[]; // same order as "areas"
    experiences?: { title: string; text: string }[]; // same order as "experiences"
    faq: { q: string; a: string }[];
  };
};

const folder = (name: string) => (file: string) => `/images/destinations/${name}/${file}`;
const a = folder("antalya");
const e = folder("egypt");
const g = folder("greece");
const it = folder("italy");
const d = folder("dubai");
const offer = (file: string) => `/images/offers/${file}`;

const charterNote =
  "Charter me fluturim të drejtpërdrejtë nga maji 2027. Për data të tjera pyet për bileta individuale dhe ofertë.";
const charterNoteEn =
  "Direct charter flights from May 2027. For other dates, ask about individual tickets and an offer.";

// Edit the words here. Hotels come from hotels-abroad.ts (and the hotel list), not from here.
export const destinationPages: Record<"antalya" | "egypt" | "greece" | "dubai" | "italy", DestinationPage> = {
  antalya: {
    country: "Turkey",
    sava: true,
    gyg: "antalya",
    eyebrow: "Turkey",
    eyebrowSq: "Turqi",
    title: "Antalya",
    tagline: "Resorte luksoze, plazhe me ujë kristal dhe pushime all inclusive.",
    season: "Vera 2027",
    seasonNote: charterNote,
    heroImage: a("hero.jpg"),
    aboutImage: a("about.jpg"),
    overviewTitle: "Ku nisin ëndrrat e Mesdheut",
    overview:
      "Histori e lashtë dhe bregdet i pafund. Zbuloje Antalyan me hotele luksoze, plazhe dhe ushqim all inclusive.",
    highlights: ["Plazhe private", "Hotele luksoze", "All inclusive", "Diell mesdhetar"],
    areasTitle: "Zgjidh zonën tënde",
    areas: [
      { name: "Lara", text: "Resorte luksoze buzë detit dhe pushime të paharrueshme për familje.", image: a("lara.jpg") },
      { name: "Belek", text: "Resorte ultra luksoze, golf dhe përvoja premium.", image: a("belek.jpg") },
      { name: "Side", text: "Histori e lashtë e bashkuar me plazhe të bukura.", image: a("side.jpg") },
      { name: "Kemer", text: "Male, natyrë dhe bregdet me ujë kristal.", image: a("kemer.jpg") },
    ],
    experiences: [
      { title: "Shëtitje me barkë", text: "Zbulo gjire të fshehura dhe ujë turkez.", image: a("boat.jpg") },
      { title: "Aqua parqe", text: "Argëtim për familjen me rrëshqitëse dhe aktivitete.", image: a("waterpark.jpg") },
      { title: "Histori e lashtë", text: "Qytete dhe rrënoja me mijëra vjet histori.", image: a("history.jpg") },
      { title: "Safari", text: "Aventurë nëpër male, fshatra dhe natyrën e Antalyas.", image: a("safari.jpg") },
    ],
    faq: [
      { q: "Kur është koha më e mirë për Antalyan?", a: "Maji deri në tetor është sezoni më i kërkuar, me kohë perfekte për plazh." },
      { q: "Cila zonë është më e mira për familje?", a: "Lara dhe Belek janë ideale për familje për shkak të resorteve të tyre." },
      { q: "A janë hotelet në Antalya all inclusive?", a: "Shumë resorte ofrojnë all inclusive dhe ultra all inclusive." },
    ],
    en: {
      tagline: "Luxury resorts, crystal-clear beaches and all-inclusive holidays.",
      seasonNote: charterNoteEn,
      overviewTitle: "Where Mediterranean dreams begin",
      overview:
        "Ancient history and an endless coastline. Discover Antalya with luxury hotels, beaches and all-inclusive food.",
      highlights: ["Private beaches", "Luxury hotels", "All inclusive", "Mediterranean sun"],
      areasTitle: "Choose your area",
      areaTexts: [
        "Luxury seaside resorts and unforgettable family holidays.",
        "Ultra-luxury resorts, golf and premium experiences.",
        "Ancient history combined with beautiful beaches.",
        "Mountains, nature and a crystal-clear coastline.",
      ],
      experiences: [
        { title: "Boat trips", text: "Discover hidden bays and turquoise water." },
        { title: "Aqua parks", text: "Family fun with slides and activities." },
        { title: "Ancient history", text: "Cities and ruins with thousands of years of history." },
        { title: "Safari", text: "An adventure through the mountains, villages and nature of Antalya." },
      ],
      faq: [
        { q: "When is the best time to visit Antalya?", a: "May to October is the busiest season, with perfect beach weather." },
        { q: "Which area is best for families?", a: "Lara and Belek are ideal for families because of their resorts." },
        { q: "Are hotels in Antalya all inclusive?", a: "Many resorts offer all inclusive and ultra all inclusive." },
      ],
    },
  },
  egypt: {
    country: "Egypt",
    eyebrow: "Egypt",
    eyebrowSq: "Egjipt",
    title: "Hurghada",
    tagline: "Resorte luksoze, ujë kristal dhe aventura në Detin e Kuq.",
    season: "Vera 2027",
    seasonNote: charterNote,
    heroImage: e("hero.jpg"),
    aboutImage: e("about.jpg"),
    overviewTitle: "Ku takohet shkretëtira me Detin e Kuq",
    overview:
      "Bregdeti mahnitës i Egjiptit me resorte all inclusive, ujë turkez, aventura në shkretëtirë dhe kujtime të paharrueshme.",
    highlights: ["Plazhet e Detit të Kuq", "Resorte luksoze", "Zhytje dhe snorkeling", "Aventura në shkretëtirë"],
    experiences: [
      { title: "Zhytje në Detin e Kuq", text: "Zbulo koralet, jetën detare plot ngjyra dhe ujin kristal.", image: e("diving.jpg") },
      { title: "Safari në shkretëtirë", text: "Peizazhet e shkretëtirës, kultura beduine dhe perëndime të paharrueshme.", image: e("safari.jpg") },
      { title: "Shëtitje me barkë", text: "Ishuj, snorkeling dhe udhëtime me barkë në Detin e Kuq.", image: e("boat.jpg") },
      { title: "Delfinët", text: "Noto pranë delfinëve, një nga përvojat më magjike të Detit të Kuq.", image: e("dolphins.jpg") },
    ],
    faq: [
      { q: "Kur është koha më e mirë për Hurghadën?", a: "Nga tetori deri në maj ka kohë të shkëlqyer, me temperatura të ngrohta dhe ditë të rehatshme në plazh." },
      { q: "A janë hotelet në Hurghada all inclusive?", a: "Po, shumë resorte ofrojnë all inclusive dhe ultra all inclusive." },
      { q: "A është Hurghada e mirë për familje?", a: "Po. Ka resorte për familje, aqua parqe, plazhe dhe aktivitete për çdo moshë." },
    ],
    en: {
      tagline: "Luxury resorts, crystal-clear water and adventures in the Red Sea.",
      seasonNote: charterNoteEn,
      overviewTitle: "Where the desert meets the Red Sea",
      overview:
        "Egypt's stunning coast with all-inclusive resorts, turquoise water, desert adventures and unforgettable memories.",
      highlights: ["Red Sea beaches", "Luxury resorts", "Diving and snorkelling", "Desert adventures"],
      experiences: [
        { title: "Diving in the Red Sea", text: "Discover the corals, the colourful marine life and the crystal-clear water." },
        { title: "Desert safari", text: "Desert landscapes, Bedouin culture and unforgettable sunsets." },
        { title: "Boat trips", text: "Islands, snorkelling and boat trips on the Red Sea." },
        { title: "Dolphins", text: "Swim near dolphins, one of the most magical experiences of the Red Sea." },
      ],
      faq: [
        { q: "When is the best time to visit Hurghada?", a: "From October to May the weather is excellent, with warm temperatures and comfortable beach days." },
        { q: "Are hotels in Hurghada all inclusive?", a: "Yes, many resorts offer all inclusive and ultra all inclusive." },
        { q: "Is Hurghada good for families?", a: "Yes. There are family resorts, aqua parks, beaches and activities for every age." },
      ],
    },
  },
  greece: {
    country: "Greece",
    gyg: "greece",
    eyebrow: "Greece",
    eyebrowSq: "Greqi",
    title: "Greece",
    titleSq: "Greqi",
    tagline: "Ishuj të bukur, resorte luksoze dhe përvoja mesdhetare të paharrueshme.",
    season: "Vera 2027",
    seasonNote: charterNote,
    heroImage: g("hero.jpg"),
    overviewTitle: "Pushimi yt në Greqi, pa stres",
    overview:
      "Nga ishujt ikonikë te bregdeti i Halkidikit: organizojmë fluturime, hotele dhe asistencë për pushimin tënd në Greqi.",
    highlights: ["Ishuj ikonikë", "Plazhe kristal", "Resorte për familje", "Fluturim + hotel"],
    areasTitle: "Zgjidh destinacionin",
    areas: [
      { name: "Santorini", text: "Fshatra të bardha, kupola blu dhe perëndime të paharrueshme në Egje.", image: g("santorini.jpg") },
      { name: "Mykonos", text: "Plazhe luksoze, jetë nate dhe përvoja ekskluzive.", image: g("mykonos.jpg") },
      { name: "Halkidiki", text: "Plazhe kristal dhe resorte për familje.", image: g("halkidiki.jpg") },
      { name: "Crete", text: "Histori e lashtë, plazhe të bukura dhe kulturë autentike greke.", image: g("crete.jpg") },
    ],
    faq: [
      { q: "Cilat janë vendet më të bukura për të vizituar në Greqi?", a: "Santorini, Mykonos, Halkidiki dhe Crete janë ndër destinacionet më të kërkuara për plazhe, hotele luksoze dhe përvoja të paharrueshme." },
      { q: "A është Greqia e përshtatshme për familje?", a: "Po. Greqia ka shumë resorte për familje, plazhe të qeta dhe aktivitete për fëmijë dhe të rritur." },
      { q: "A mund të organizoni fluturime dhe hotele?", a: "Po. Organizojmë paketa të plota me fluturime, akomodim dhe asistencë." },
      { q: "Kur është koha më e mirë për Greqinë?", a: "Pranvera, fillimi i verës dhe vjeshta ofrojnë kohë të shkëlqyer me më pak njerëz." },
    ],
    en: {
      tagline: "Beautiful islands, luxury resorts and unforgettable Mediterranean experiences.",
      seasonNote: charterNoteEn,
      overviewTitle: "Your holiday in Greece, without stress",
      overview:
        "From iconic islands to the Halkidiki coast: we organise flights, hotels and assistance for your holiday in Greece.",
      highlights: ["Iconic islands", "Crystal-clear beaches", "Family resorts", "Flight + hotel"],
      areasTitle: "Choose your destination",
      areaTexts: [
        "White villages, blue domes and unforgettable sunsets in the Aegean.",
        "Luxury beaches, nightlife and exclusive experiences.",
        "Crystal-clear beaches and family resorts.",
        "Ancient history, beautiful beaches and authentic Greek culture.",
      ],
      faq: [
        { q: "What are the most beautiful places to visit in Greece?", a: "Santorini, Mykonos, Halkidiki and Crete are among the most popular destinations for beaches, luxury hotels and unforgettable experiences." },
        { q: "Is Greece suitable for families?", a: "Yes. Greece has many family resorts, calm beaches and activities for children and adults." },
        { q: "Can you organise flights and hotels?", a: "Yes. We organise complete packages with flights, accommodation and assistance." },
        { q: "When is the best time to visit Greece?", a: "Spring, early summer and autumn offer excellent weather with fewer crowds." },
      ],
    },
  },
  dubai: {
    country: "Dubai",
    gyg: "dubai",
    eyebrow: "United Arab Emirates",
    eyebrowSq: "Emiratet e Bashkuara",
    title: "Dubai",
    tagline: "Qiellgërvishtës, plazhe, shopping dhe shkretëtirë: një pushim që nuk i ngjan asnjërit tjetër.",
    season: "Gjithë vitin",
    seasonNote:
      "Dubai pret turistë gjatë gjithë vitit. Nga nëntori deri në mars moti është më i këndshmi. Fluturim + hotel, ose me Abu Dhabi në të njëjtin udhëtim.",
    heroImage: d("burj-khalifa.jpg"),
    heroPosition: "50% 55%",
    overviewTitle: "Dubai, pa stres nga ne",
    overview:
      "Organizojmë fluturimin, hotelin dhe asistencën për Dubain, me ose pa Abu Dhabin. Na thuaj datat dhe buxhetin dhe të përgatisim ofertën në WhatsApp.",
    highlights: ["Fluturim + hotel", "Gjithë vitin", "Dubai & Abu Dhabi", "Asistencë nga ne"],
    areasTitle: "Çfarë mund të shohësh",
    areas: [
      { name: "Dubai", text: "Burj Khalifa, plazhe, qendra tregtare dhe jetë nate.", image: offer("dubai.jpg") },
      { name: "Abu Dhabi", text: "Xhamia e madhe, kultura dhe muzeume në kryeqytetin e Emiratëve.", image: d("abu-dhabi.jpg"), position: "50% 75%" },
    ],
    experiences: [
      { title: "Safari në shkretëtirë", text: "Dyne rëre me quad ose xhip, perëndim dielli dhe kulturë beduine.", image: d("safari.jpg") },
      { title: "Burj Khalifa", text: "Ngjitu në ndërtesën më të lartë në botë dhe shiko Dubain nga lart.", image: d("burj-khalifa.jpg") },
      { title: "Ferrari World, Abu Dhabi", text: "Parku tematik i Ferrarit, me shumë atraksione për familjen dhe adrenalinë.", image: d("ferrari-world.jpg") },
      { title: "Ishulli Yas, Abu Dhabi", text: "Parqe argëtimi, plazh dhe pista garash në një ishull të vetëm.", image: d("yas-island.jpg") },
      { title: "Darkë ose drekë me jaht", text: "Lundrim buzë qytetit me pamje nga qiellgërvishtësit gjatë një vakti.", image: d("yacht.jpg") },
      { title: "Fluturim me helikopter", text: "Dubai nga ajri: Burj Khalifa, bregdeti dhe ishujt.", image: d("helicopter.jpg") },
    ],
    faq: [
      { q: "Kur është koha më e mirë për Dubain?", a: "Nga nëntori deri në mars moti është më i këndshmi. Verës është shumë nxehtë, por çmimet e hoteleve shpesh janë më të volitshme." },
      { q: "A mund ta kombinoj Dubain me Abu Dhabin?", a: "Po. Të dyja janë afër njëra-tjetrës dhe mund t'i shohësh në të njëjtin udhëtim. Na shkruaj dhe ta planifikojmë." },
      { q: "Çfarë përfshin oferta?", a: "Zakonisht fluturimin dhe hotelin. Çfarë përfshihet dhe çfarë jo ta tregojmë qartë në ofertë, para se të vendosësh." },
      { q: "Çfarë dokumentesh më duhen?", a: "Varet nga shteti i pasaportës. Na shkruaj dhe të ndihmojmë me dokumentet dhe udhëtimin." },
    ],
    en: {
      tagline: "Skyscrapers, beaches, shopping and desert: a holiday unlike any other.",
      seasonNote:
        "Dubai welcomes visitors all year. From November to March the weather is at its most pleasant. Flight + hotel, or with Abu Dhabi in the same trip.",
      overviewTitle: "Dubai, without the stress",
      overview:
        "We organise the flight, hotel and assistance for Dubai, with or without Abu Dhabi. Tell us your dates and budget and we prepare your offer on WhatsApp.",
      highlights: ["Flight + hotel", "All year", "Dubai & Abu Dhabi", "Assistance from us"],
      areasTitle: "What you can see",
      areaTexts: [
        "Burj Khalifa, beaches, shopping malls and nightlife.",
        "The Grand Mosque, culture and museums in the capital of the Emirates.",
      ],
      experiences: [
        { title: "Desert safari", text: "Sand dunes by quad or jeep, sunset and Bedouin culture." },
        { title: "Burj Khalifa", text: "Go up the tallest building in the world and see Dubai from above." },
        { title: "Ferrari World, Abu Dhabi", text: "The Ferrari theme park, with many rides for the family and for thrill-seekers." },
        { title: "Yas Island, Abu Dhabi", text: "Theme parks, a beach and a race track on a single island." },
        { title: "Yacht dinner or lunch", text: "Sail along the city with skyline views during a meal." },
        { title: "Helicopter ride", text: "Dubai from the air: Burj Khalifa, the coast and the islands." },
      ],
      faq: [
        { q: "When is the best time to visit Dubai?", a: "From November to March the weather is at its most pleasant. Summer is very hot, but hotel prices are often lower." },
        { q: "Can I combine Dubai with Abu Dhabi?", a: "Yes. They are close to each other and can be seen on the same trip. Message us and we will plan it." },
        { q: "What does the offer include?", a: "Usually the flight and the hotel. We state clearly what is and is not included in the offer, before you decide." },
        { q: "What documents do I need?", a: "It depends on your passport. Message us and we will help with the documents and the trip." },
      ],
    },
  },
  italy: {
    country: "Italy",
    gyg: "italy",
    eyebrow: "Italy",
    eyebrowSq: "Itali",
    title: "Italy",
    titleSq: "Itali",
    tagline: "Romë, Napoli, Puglia, Siçili dhe liqenet e veriut: ushqim, histori dhe bregdet.",
    season: "Gjithë vitin",
    seasonNote:
      "Itali në çdo stinë: qytete në pranverë dhe vjeshtë, plazhe në verë. Udhëtime me guidë dhe me avion, ose fluturim + hotel sipas dëshirës.",
    heroImage: it("itali.jpg"),
    heroPosition: "50% 40%",
    overviewTitle: "Itali me kokën e qetë",
    overview:
      "Nga qytetet e mëdha te bregdeti i jugut: i organizojmë udhëtimet me fluturim, hotel ose guidë shqipfolëse. Shiko ofertat aktuale ose na shkruaj për diçka sipas dëshirës.",
    highlights: ["Udhëtime me guidë", "Qytete dhe bregdet", "Ushqim i shkëlqyer", "Fluturim + hotel"],
    areasTitle: "Ku mund të shkosh",
    areas: [
      { name: "Romë", text: "Koloseu, Vatikani dhe rrugët plot histori.", image: offer("rome.jpg") },
      { name: "Napoli & Sorrento", text: "Bregdeti Amalfitan, pica dhe pamje nga deti.", image: offer("napoli-sorrento-salerno.jpg") },
      { name: "Puglia", text: "Qytete të bardha buzë detit dhe plazhe të pastra në jug.", image: offer("puglia.jpg") },
      { name: "Siçili", text: "Katania dhe Palermo: histori, ushqim dhe bregdet.", image: offer("catania-palermo.jpg") },
    ],
    faq: [
      { q: "Cilat udhëtime në Itali organizoni?", a: "Udhëtime me guidë me avion dhe autobus, si Romë, Napoli, Puglia, Siçili dhe Milano me liqenet. Shiko faqen e ofertave për datat aktuale." },
      { q: "A mund të organizoni fluturim dhe hotel pa guidë?", a: "Po. Na thuaj qytetin, datat dhe buxhetin dhe ta përgatisim ofertën." },
      { q: "Kur është koha më e mirë për Italinë?", a: "Pranvera dhe vjeshta janë ideale për qytete. Plazhet e jugut janë më të mirat nga qershori deri në shtator." },
    ],
    en: {
      tagline: "Rome, Naples, Puglia, Sicily and the northern lakes: food, history and coastline.",
      seasonNote:
        "Italy in every season: cities in spring and autumn, beaches in summer. Guided trips by plane, or flight + hotel as you prefer.",
      overviewTitle: "Italy with a calm mind",
      overview:
        "From the big cities to the southern coast: we organise trips with flights, hotels or an Albanian-speaking guide. See the current offers or message us for something tailor-made.",
      highlights: ["Guided trips", "Cities and coast", "Excellent food", "Flight + hotel"],
      areasTitle: "Where you can go",
      areaNames: ["Rome", "Naples & Sorrento", "Puglia", "Sicily"],
      areaTexts: [
        "The Colosseum, the Vatican and streets full of history.",
        "The Amalfi coast, pizza and sea views.",
        "White seaside towns and clean beaches in the south.",
        "Catania and Palermo: history, food and coastline.",
      ],
      faq: [
        { q: "Which trips to Italy do you organise?", a: "Guided trips by plane and bus, such as Rome, Naples, Puglia, Sicily and Milan with the lakes. See the offers page for current dates." },
        { q: "Can you organise a flight and hotel without a guide?", a: "Yes. Tell us the city, dates and budget and we prepare your offer." },
        { q: "When is the best time to visit Italy?", a: "Spring and autumn are ideal for cities. The southern beaches are best from June to September." },
      ],
    },
  },
};
