import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/live-types";

// Everything the Egypt pages share: words in both languages, types and small helpers.
// All the text on the Egypt pages is here. Change it here.

export const WHATSAPP = "38349833888";

// A logged-in partner agency (B2B): its own Supabase connection (with its session), its name and its commission terms:
// a percentage of the price ("pct") or a fixed amount for each traveller ("per_person").
export type PartnerInfo = {
  sb: import("@supabase/supabase-js").SupabaseClient;
  name: string;
  type: "pct" | "per_person";
  value: number;
};

// What the agency earns on a booking (same rule as the database).
export const partnerCommission = (p: PartnerInfo, price: number, persons: number) =>
  Math.round((p.type === "per_person" ? p.value * persons : (price * p.value) / 100) * 100) / 100;

export const euro2 = (n: number) => `€${n.toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;

export const labels = {
  sq: {
    eyebrow: "Egjipt",
    title: "Pushime në Egjipt me charter nga Shkupi",
    intro:
      "Fluturim + hotel + transfer në një çmim. Hotele 4 dhe 5 yje, All Inclusive dhe Ultra All Inclusive. Zgjidh datën e nisjes, zgjidh hotelin dhe na dërgo të dhënat e udhëtarëve. Pa pagesë online.",
    where: "Ku",
    date: "Data e nisjes",
    nights: "Netë",
    rooms: "Dhoma",
    room: "Dhoma",
    addRoom: "Shto dhomë",
    removeRoom: "Hiq",
    adults: "Të rritur",
    children: "Fëmijë",
    childAge: "Mosha e fëmijës",
    years: "vjeç",
    search: "Kërko paketat",
    searching: "Po kërkojmë hotelet...",
    loadingDates: "Po ngarkojmë datat e fluturimeve...",
    pickDate: "Zgjidh datën e nisjes",
    pickNights: "Sa netë",
    returns: "kthimi",
    lastSeats: "vende të fundit",
    noDates: "Për këtë destinacion nuk ka ende fluturime charter të planifikuara. Na shkruaj dhe të njoftojmë kur hapen.",
    flight: "Fluturimi",
    outbound: "Shkuarja",
    inbound: "Kthimi",
    found: "hotele të gjetura",
    foundOne: "hotel i gjetur",
    stars: "Yjet",
    allStars: "Të gjitha",
    allBoards: "Çdo shërbim",
    from: "nga",
    perPerson: "për person",
    forParty: "për të gjithë grupin",
    nightsLabel: "net",
    included: "Fluturim charter nga Shkupi + hotel + transfer",
    includedNoTransfer: "Fluturim charter nga Shkupi + hotel",
    view: "Shiko hotelin dhe ofertat",
    more: "Shfaq më shumë hotele",
    none: "Nuk gjetëm hotele për këtë datë. Provo një datë tjetër ose na shkruaj.",
    error: "Kërkimi nuk po punon tani. Provo përsëri pas pak ose na shkruaj në WhatsApp.",
    tooMany: "Shumë kërkime. Prit pak minuta dhe provo përsëri.",
    notCharter: "Në atë datë nuk ka fluturim. Zgjidh një nga datat e treguara.",
    stayLimit: "Kjo kërkesë nuk mund të bëhet tani. Provo një datë tjetër.",
    note: "Çmimet janë për të gjithë grupin dhe për qëndrimin e plotë. Nuk paguan asgjë tani: ne e konfirmojmë çmimin dhe disponueshmërinë me ty para çdo pagese.",
    skopje: "Fluturimi niset nga Shkupi (SKP). Transporti nga Kosova deri në Shkup nuk përfshihet.",
    powered: "Powered by ETC Travel",
    beachDirect: "Direkt në plazh",
    beachAt: "nga plazhi",
    facilities: "Facilitetet",
    about: "Rreth hotelit",
    photoSoon: "Foto së shpejti",
    back: "Kthehu te rezultatet",
    yourTrip: "Udhëtimi yt",
    offersTitle: "Zgjidh dhomën",
    refundable: "Anulim me kushte",
    nonRefundable: "Pa rimbursim",
    cancelTitle: "Nëse anulohet pasi të konfirmohet:",
    cancelFrom: "nga",
    cancelFree: "Para se ta konfirmojmë, kërkesa mund të tërhiqet pa pagesë.",
    onRequest: "Me kërkesë: konfirmohet pas kontrollit",
    lastSeatsOffer: "Vende të fundit",
    transferYes: "Transferi përfshihet",
    choose: "Zgjidh këtë ofertë",
    chosen: "E zgjedhur",
    board: "Shërbimi",
    // form
    formTitle: "Të dhënat e udhëtarëve",
    formIntro:
      "Shkruaj emrat saktë si në pasaportë. Pasi ta dërgosh, ne e kontrollojmë çmimin dhe ta kthejmë përgjigjen brenda 30 minutave. Nuk paguan asgjë tani.",
    contact: "Kontakti",
    fullName: "Emri dhe mbiemri i kontaktit",
    phone: "Telefoni (WhatsApp)",
    email: "Email (opsionale)",
    adult: "I rritur",
    child: "Fëmijë",
    titleLabel: "Titulli",
    mr: "Z.",
    mrs: "Znj.",
    ms: "Zonjusha",
    firstName: "Emri",
    lastName: "Mbiemri",
    birth: "Data e lindjes",
    passport: "Numri i pasaportës",
    passportCountry: "Shteti i pasaportës",
    otherCountry: "Tjetër (kodi me 2 shkronja, p.sh. DE)",
    notes: "Kërkesa të veçanta (opsionale)",
    notesHint: "P.sh. dhomë pranë njëra-tjetrës, krevat fëmije, dita e lindjes.",
    consent: "Jam dakord që Kushtrimi NM t'i përdorë këto të dhëna vetëm për ta bërë këtë rezervim.",
    submit: "Dërgo kërkesën",
    sending: "Po dërgojmë...",
    summary: "Përmbledhje",
    total: "Çmimi gjithsej",
    noPayment: "Nuk paguan asgjë tani.",
    errName: "Shkruaj emrin dhe mbiemrin.",
    errPhone: "Shkruaj një numër telefoni të vlefshëm.",
    errEmail: "Email-i nuk duket i saktë.",
    errTraveller: "Plotëso emrin, mbiemrin, datën e lindjes dhe pasaportën për çdo udhëtar.",
    errPassport: "Numri i pasaportës duhet të ketë 5 deri 20 shkronja ose numra.",
    errCountry: "Shkruaj kodin e shtetit me 2 shkronja.",
    errAdultAge: "Të rriturit duhet të jenë 18 vjeç ose më shumë në ditën e nisjes.",
    errChildAge: "Data e lindjes nuk përputhet me moshën e fëmijës në datën e kthimit (e zgjedhur në kërkim).",
    errConsent: "Duhet ta pranosh për të vazhduar.",
    errExpired: "Oferta ka skaduar. Kërko përsëri për të marrë çmimin e ri.",
    errSend: "Nuk u dërgua. Kontrollo të dhënat dhe provo përsëri, ose na shkruaj në WhatsApp.",
    errLimit: "Shumë kërkesa nga kjo pajisje. Na shkruaj në WhatsApp.",
    // success
    doneTitle: "Kërkesa u dërgua",
    doneText:
      "Faleminderit! E morëm kërkesën tënde. Do të kthejmë përgjigje brenda 30 minutave (E hënë–E premte 09:00–19:00, E shtunë 09:00–18:00). Nuk paguan asgjë para se ta konfirmojmë çmimin me ty.",
    refLabel: "Kodi i kërkesës",
    doneWa: "Na shkruaj në WhatsApp",
    newSearch: "Kërko përsëri",
    waIntro: "Përshëndetje! Sapo dërgova një kërkesë për Egjipt nga faqja.",
    waRef: "Kodi",
    waHotel: "Hoteli",
    waDates: "Datat",
    waPeople: "Persona",
    waPrice: "Çmimi",
    travellers: "Udhëtarët",
    calendarHint: "Ditët me kuqe kanë fluturim charter nga Shkupi. Prek një ditë.",
    legendLast: "vende të fundit",
    prevMonth: "Muaji i kaluar",
    nextMonth: "Muaji tjetër",
    searchingLong: "Po kërkojmë çmimet më të mira...",
    noneTitle: "Nuk ka hotele të lira për këtë datë",
    noneText:
      "Kjo nuk do të thotë se është mbyllur: provo një datë ose numër netësh tjetër, ose na shkruaj dhe e kontrollojmë ne.",
    tryOther: "Zgjidh një datë tjetër",
    retry: "Provo përsëri",
    yourChoice: "Zgjedhja jote",
    noRoomsHint: "Për më shumë se 3 dhoma na shkruaj në WhatsApp.",
    filters: "Filtrat",
    showFilters: "Filtrat",
    showHotels: "Shfaq hotelet",
    hideFilters: "Mbyll filtrat",
    clearFilters: "Pastro filtrat",
    fName: "Emri i hotelit",
    fNameHint: "Kërko hotel...",
    fRegion: "Zona",
    fPrice: "Çmimi gjithsej (€)",
    fMin: "Nga",
    fMax: "Deri",
    fRoom: "Lloji i qëndrimit (dhoma)",
    fStars: "Yjet",
    fMeal: "Shërbimi",
    fFac: "Facilitetet",
    fBeach: "Distanca nga plazhi",
    fAny: "Çdo distancë",
    fBeachFront: "Direkt në plazh (deri 100 m)",
    fUpTo: "Deri në",
    ageHint: "Mosha në datën e kthimit",
    hotelSearch: "Kërko hotel ose zonë",
    hotelsHead: "Hotele",
    regionsHead: "Zona",
    hotelOnly: "Vetëm hoteli",
    hotelNone: "Asnjë hotel me këtë emër",
    viewList: "Lista",
    viewMap: "Harta",
    pickArea: "Zgjidh zonën",
    allAreas: "Të gjitha zonat",
    location: "Lokacioni",
    people: "persona",
    readMore: "Lexo më shumë",
    readLess: "Lexo më pak",
    showMoreFac: "Shfaq më shumë",
    showLessFac: "Shfaq më pak",
    sortBy: "Rendit",
    sortPrice: "Çmimi: më i ulët",
    sortPriceDesc: "Çmimi: më i lartë",
    sortStars: "Yjet: më shumë",
    sortName: "Emri A-Z",
    shownOf: "nga",
    rtStandard: "Standard",
    rtSuperior: "Superior",
    rtDeluxe: "Deluxe",
    rtFamily: "Familjare",
    rtSuite: "Suitë",
    rtVilla: "Vilë / Bungalo",
    rtOther: "Tjetër",
    noMatch: "Asnjë hotel nuk i përshtatet filtrave. Pastro disa filtra.",
    chip: "Paketë charter",
    fromLabel: "Nga",
    fromValue: "Shkup (SKP)",
    destLabel: "Destinacioni",
    depLabel: "Nisja",
    noReturn: "pa fluturim kthimi",
    howMany: "Sa netë?",
    done: "Gati",
    legendNoCharter: "pa charter",
    priceNote: "Çmimi gjithsej për të gjithë udhëtarët: fluturim, hotel dhe transfer.",
    adultsLower: "të rritur",
    adultLower: "i rritur",
    childLower: "fëmijë",
    roomLower: "dhomë",
    roomsLower: "dhoma",
    offersHead: "Hotelet më të mira",
    offersLoading: "Po ngarkojmë ofertat...",
    viewOffer: "Shiko ofertën",
    actTitle: "Aktivitete në Egjipt",
    actSub: "Excursione që mund t'i organizojmë për ty gjatë pushimit.",
    actAsk: "Pyet për çmimin",
    actMsg: "Përshëndetje! Dua të pyes për aktivitetin në Egjipt: ",
    askTitle: "Nuk po gjen atë që kërkon?",
    askText: "Na shkruaj datat dhe buxhetin, dhe ta gjejmë ne pushimin më të mirë.",
    ask: "Na shkruaj në WhatsApp",
    askMessage: "Përshëndetje! Dua të pyes për një pushim në Egjipt.",
  },
  en: {
    eyebrow: "Egypt",
    title: "Holidays in Egypt, charter flights from Skopje",
    intro:
      "Flight + hotel + transfer in one price. 4- and 5-star hotels, All Inclusive and Ultra All Inclusive. Pick your departure date, choose a hotel and send us your travellers' details. No online payment.",
    where: "Where",
    date: "Departure date",
    nights: "Nights",
    rooms: "Rooms",
    room: "Room",
    addRoom: "Add a room",
    removeRoom: "Remove",
    adults: "Adults",
    children: "Children",
    childAge: "Child's age",
    years: "years",
    search: "Search packages",
    searching: "Searching hotels...",
    loadingDates: "Loading flight dates...",
    pickDate: "Pick your departure date",
    pickNights: "How many nights",
    returns: "returns",
    lastSeats: "last seats",
    noDates: "There are no charter flights scheduled for this destination yet. Message us and we will tell you when they open.",
    flight: "Flight",
    outbound: "Outbound",
    inbound: "Return",
    found: "hotels found",
    foundOne: "hotel found",
    stars: "Stars",
    allStars: "All",
    allBoards: "Any board",
    from: "from",
    perPerson: "per person",
    forParty: "for the whole party",
    nightsLabel: "nights",
    included: "Charter flight from Skopje + hotel + transfer",
    includedNoTransfer: "Charter flight from Skopje + hotel",
    view: "View hotel and offers",
    more: "Show more hotels",
    none: "We found no hotels for this date. Try another date or message us.",
    error: "Search is not working right now. Try again in a moment or message us on WhatsApp.",
    tooMany: "Too many searches. Wait a few minutes and try again.",
    notCharter: "There is no flight on that date. Pick one of the dates shown.",
    stayLimit: "This search cannot be made right now. Try another date.",
    note: "Prices are for the whole party and the full stay. You pay nothing now: we confirm the price and availability with you before any payment.",
    skopje: "The flight leaves from Skopje (SKP). Transport from Kosovo to Skopje is not included.",
    powered: "Powered by ETC Travel",
    beachDirect: "Right on the beach",
    beachAt: "from the beach",
    facilities: "Facilities",
    about: "About the hotel",
    photoSoon: "Photo coming soon",
    back: "Back to results",
    yourTrip: "Your trip",
    offersTitle: "Choose your room",
    refundable: "Cancellable with conditions",
    nonRefundable: "Non-refundable",
    cancelTitle: "If cancelled after it is confirmed:",
    cancelFrom: "from",
    cancelFree: "Before we confirm it, a request can be withdrawn without a fee.",
    onRequest: "On request: confirmed after checking",
    lastSeatsOffer: "Last seats",
    transferYes: "Transfer included",
    choose: "Choose this offer",
    chosen: "Chosen",
    board: "Board",
    formTitle: "Travellers' details",
    formIntro:
      "Write names exactly as in the passport. After you send it we check the price and reply within 30 minutes. You pay nothing now.",
    contact: "Contact",
    fullName: "Contact person's full name",
    phone: "Phone (WhatsApp)",
    email: "Email (optional)",
    adult: "Adult",
    child: "Child",
    titleLabel: "Title",
    mr: "Mr",
    mrs: "Mrs",
    ms: "Ms",
    firstName: "First name",
    lastName: "Last name",
    birth: "Date of birth",
    passport: "Passport number",
    passportCountry: "Passport country",
    otherCountry: "Other (2-letter code, e.g. DE)",
    notes: "Special requests (optional)",
    notesHint: "E.g. rooms next to each other, baby cot, a birthday.",
    consent: "I agree that Kushtrimi NM uses this data only to make this booking.",
    submit: "Send request",
    sending: "Sending...",
    summary: "Summary",
    total: "Total price",
    noPayment: "You pay nothing now.",
    errName: "Enter the first and last name.",
    errPhone: "Enter a valid phone number.",
    errEmail: "The email does not look right.",
    errTraveller: "Fill in the first name, last name, date of birth and passport of every traveller.",
    errPassport: "The passport number must be 5 to 20 letters or digits.",
    errCountry: "Enter the 2-letter country code.",
    errAdultAge: "Adults must be 18 or older on the day of departure.",
    errChildAge: "The date of birth does not match the child's age on the return date (chosen in the search).",
    errConsent: "You need to accept this to continue.",
    errExpired: "This offer has expired. Search again to get the new price.",
    errSend: "It was not sent. Check the details and try again, or message us on WhatsApp.",
    errLimit: "Too many requests from this device. Message us on WhatsApp.",
    doneTitle: "Request sent",
    doneText:
      "Thank you! We received your request. We reply within 30 minutes (Mon–Fri 09:00–19:00, Sat 09:00–18:00). You pay nothing before we confirm the price with you.",
    refLabel: "Request code",
    doneWa: "Message us on WhatsApp",
    newSearch: "Search again",
    waIntro: "Hello! I just sent an Egypt request from the website.",
    waRef: "Code",
    waHotel: "Hotel",
    waDates: "Dates",
    waPeople: "Guests",
    waPrice: "Price",
    travellers: "Travellers",
    calendarHint: "Days in red have a charter flight from Skopje. Tap one.",
    legendLast: "last seats",
    prevMonth: "Previous month",
    nextMonth: "Next month",
    searchingLong: "Looking for the best prices...",
    noneTitle: "No hotels available for this date",
    noneText:
      "That does not mean it is closed: try another date or number of nights, or message us and we will check for you.",
    tryOther: "Pick another date",
    retry: "Try again",
    yourChoice: "Your choice",
    noRoomsHint: "For more than 3 rooms message us on WhatsApp.",
    filters: "Filters",
    showFilters: "Filters",
    showHotels: "Show hotels",
    hideFilters: "Close filters",
    clearFilters: "Clear filters",
    fName: "Hotel name",
    fNameHint: "Search hotel...",
    fRegion: "Region",
    fPrice: "Total price (€)",
    fMin: "From",
    fMax: "To",
    fRoom: "Type of stay (room)",
    fStars: "Stars",
    fMeal: "Meal plan",
    fFac: "Facilities",
    fBeach: "Distance to the beach",
    fAny: "Any distance",
    fBeachFront: "Right on the beach (up to 100 m)",
    fUpTo: "Up to",
    ageHint: "Age on the return date",
    hotelSearch: "Search hotel or area",
    hotelsHead: "Hotels",
    regionsHead: "Areas",
    hotelOnly: "Hotel only",
    hotelNone: "No hotel with this name",
    viewList: "List",
    viewMap: "Map",
    pickArea: "Pick an area",
    allAreas: "All areas",
    location: "Location",
    people: "guests",
    readMore: "Read more",
    readLess: "Read less",
    showMoreFac: "Show more",
    showLessFac: "Show less",
    sortBy: "Sort",
    sortPrice: "Price: lowest first",
    sortPriceDesc: "Price: highest first",
    sortStars: "Stars: most first",
    sortName: "Name A-Z",
    shownOf: "of",
    rtStandard: "Standard",
    rtSuperior: "Superior",
    rtDeluxe: "Deluxe",
    rtFamily: "Family",
    rtSuite: "Suite",
    rtVilla: "Villa / Bungalow",
    rtOther: "Other",
    noMatch: "No hotel matches these filters. Clear some of them.",
    chip: "Charter package",
    fromLabel: "From",
    fromValue: "Skopje (SKP)",
    destLabel: "Destination",
    depLabel: "Departure",
    noReturn: "no return flight",
    howMany: "How many nights?",
    done: "Done",
    legendNoCharter: "no charter",
    priceNote: "Total price for all travellers sharing: flight, hotel and transfer.",
    adultsLower: "adults",
    adultLower: "adult",
    childLower: "child",
    roomLower: "room",
    roomsLower: "rooms",
    offersHead: "Our top hotels",
    offersLoading: "Loading offers...",
    viewOffer: "View offer",
    actTitle: "Activities in Egypt",
    actSub: "Excursions we can organise for you during your holiday.",
    actAsk: "Ask for the price",
    actMsg: "Hello! I would like to ask about this activity in Egypt: ",
    askTitle: "Can't find what you are looking for?",
    askText: "Send us your dates and budget and we will find the best holiday for you.",
    ask: "Message us on WhatsApp",
    askMessage: "Hello! I would like to ask about a holiday in Egypt.",
  },
};

export type Lang = "sq" | "en";
export type Labels = (typeof labels)["sq"];

// The two ETC regions that have charter packages (the ids are ETC's own).
export const regions: { id: string; sq: string; en: string; sub: { sq: string; en: string } }[] = [
  {
    id: "cmwuw8ba0000c7wq1n22h8ief",
    sq: "Deti i Kuq: Hurgada",
    en: "Red Sea: Hurghada",
    sub: { sq: "Hurgada, El Gouna, Makadi Bay, Marsa Alam, Safaga", en: "Hurghada, El Gouna, Makadi Bay, Marsa Alam, Safaga" },
  },
  {
    id: "reg_south_sinai",
    sq: "Sharm el-Sheikh",
    en: "Sharm El Sheikh",
    sub: { sq: "Sinai i Jugut", en: "South Sinai" },
  },
];

// A hotel of the catalogue, to find it by name in the search.
export type HotelOption = { id: string; name: string; stars: number | null; city: string | null };

// Which charter region a city belongs to (Cairo and Luxor are not charter destinations).
export function regionOfCity(city: string | null): string | null {
  if (!city) return null;
  if (city === "Sharm El Sheikh") return "reg_south_sinai";
  if (city === "Cairo" || city === "Luxor") return null;
  return regions[0].id;
}

export const boardNames: Record<string, { sq: string; en: string }> = {
  AI: { sq: "All Inclusive", en: "All Inclusive" },
  UAI: { sq: "Ultra All Inclusive", en: "Ultra All Inclusive" },
};

export const countries: { code: string; sq: string; en: string }[] = [
  { code: "XK", sq: "Kosovë", en: "Kosovo" },
  { code: "AL", sq: "Shqipëri", en: "Albania" },
  { code: "MK", sq: "Maqedonia e Veriut", en: "North Macedonia" },
  { code: "ME", sq: "Mali i Zi", en: "Montenegro" },
  { code: "RS", sq: "Serbi", en: "Serbia" },
  { code: "DE", sq: "Gjermani", en: "Germany" },
  { code: "CH", sq: "Zvicër", en: "Switzerland" },
  { code: "AT", sq: "Austri", en: "Austria" },
  { code: "IT", sq: "Itali", en: "Italy" },
  { code: "FR", sq: "Francë", en: "France" },
  { code: "SE", sq: "Suedi", en: "Sweden" },
  { code: "NO", sq: "Norvegji", en: "Norway" },
  { code: "BE", sq: "Belgjikë", en: "Belgium" },
  { code: "NL", sq: "Holandë", en: "Netherlands" },
  { code: "GB", sq: "Britani e Madhe", en: "United Kingdom" },
  { code: "US", sq: "SHBA", en: "United States" },
];

// ---------- types (what the website functions send back) ----------
export type Seats = "available" | "last_seats" | "sold_out" | string;
export type FlightTime = { flightNo?: string; departTime?: string; arriveTime?: string };
export type Departure = {
  date: string;
  outbound?: FlightTime[];
  seats?: Seats;
  stays: { nights: number; returnDate?: string; return?: FlightTime[]; seats?: Seats }[];
};
export type Step = { from: string; percent: number };
export type Offer = {
  id: string;
  room: string;
  board: string;
  refundable: boolean;
  cancellation: { refundable: boolean; steps: Step[] } | null;
  onRequest: boolean;
  lastSeats: boolean;
  transfer: boolean;
  price: number;
  perPerson: number;
};
export type RoomIn = { adults: number; childAges: number[] };
export type Stay = { regionId: string; departure: string; nights: number; rooms: RoomIn[]; travellers: number };
export type Flight = { direction?: string; flightNo?: string; date?: string; from?: string; to?: string; departTime?: string; arriveTime?: string };
export type Found = { hotelId: string; name: string | null; offers: Offer[] };
export type HotelInfo = {
  id: string;
  name: string;
  stars: number | null;
  photo: string | null;
  beach: number | null;
  city: string | null;
  facilities: string[] | null;
};

// ---------- helpers ----------
export const day = (iso: string, plus = 0) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + plus);
  return d.toISOString().slice(0, 10);
};
export const show = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;
export const euro = (n: number) => `€${Math.round(n).toLocaleString("en-US")}`;

export function parseDescription(raw: unknown): Record<string, string> {
  if (typeof raw !== "string") return {};
  try {
    const o = JSON.parse(raw);
    return o && typeof o === "object" ? (o as Record<string, string>) : { en: raw };
  } catch {
    return { en: raw };
  }
}

// Age in whole years on a given day (both "YYYY-MM-DD").
export function ageOn(birth: string, on: string) {
  const b = new Date(`${birth}T00:00:00Z`);
  const d = new Date(`${on}T00:00:00Z`);
  let age = d.getUTCFullYear() - b.getUTCFullYear();
  const m = d.getUTCMonth() - b.getUTCMonth();
  if (m < 0 || (m === 0 && d.getUTCDate() < b.getUTCDate())) age -= 1;
  return age;
}

// A simple room type from the room name, for the filter.
export type RoomType = "standard" | "superior" | "deluxe" | "family" | "suite" | "villa" | "other";
export const roomTypes: RoomType[] = ["standard", "superior", "deluxe", "family", "suite", "villa", "other"];
export function roomType(room: string): RoomType {
  const r = room.toLowerCase();
  if (/family|bedroom|interconnect/.test(r)) return "family";
  if (/suite|junior/.test(r)) return "suite";
  if (/villa|bungalow|chalet|cottage/.test(r)) return "villa";
  if (/deluxe|premium|luxury|prestige/.test(r)) return "deluxe";
  if (/superior|executive|club|privilege/.test(r)) return "superior";
  if (/standard|classic|double|twin|single|comfort|economy|garden|sea view|pool view|mountain|city view|room/.test(r)) return "standard";
  return "other";
}

// The room name comes as "Standard Room · All-Inclusive": the board is shown on its own, so only the room is kept.
export const roomName = (room: string) => room.split(" · ")[0];

export const monthName = (iso: string, lang: Lang) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString(lang === "sq" ? "sq-AL" : "en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
export const weekday = (iso: string, lang: Lang) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString(lang === "sq" ? "sq-AL" : "en-GB", { weekday: "short", timeZone: "UTC" });

// Calls the website's own function (the ETC key never leaves the server).
export async function callPackages<T>(payload: Record<string, unknown>): Promise<{ status: number; data: T & { error?: string } }> {
  const res = await fetch(`${SUPABASE_URL}/functions/v1/etc-packages`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: SUPABASE_ANON_KEY },
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  return { status: res.status, data };
}

export const weekdaysShort: Record<Lang, string[]> = {
  sq: ["Hën", "Mar", "Mër", "Enj", "Pre", "Sht", "Die"],
  en: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
};

export const field =
  "min-h-[48px] w-full rounded-xl border border-white/20 bg-neutral-950 px-3 text-base text-white outline-none transition placeholder:text-gray-600 focus:border-red-500 focus:ring-2 focus:ring-red-600/30";
export const labelClass = "mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-gray-400";
