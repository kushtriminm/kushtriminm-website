import { saturdayHours, weekHours } from "@/lib/hours";
import { SUPABASE_URL } from "@/lib/live-types";

export type Offer = { meal: string; room: string; price: number; tour: string; time: string; availability: string; seats: string };
export type Hotel = { key: number; name: string; stars: number; resort: string; from: number; image: string | null; photos: string[]; offers: Offer[] };
export type Dest = "antalya" | "bodrum";
export type SavaDest = Dest | "hurghada"; // Hurghada is booked from the Egypt page
export type From = "pr" | "tia" | "skp"; // Prishtina, Tirana, Skopje
export const FROMS: From[] = ["pr", "tia", "skp"];

export const words = {
  sq: {
    eyebrow: "Pushime me fluturim",
    title: "Kërko pushimin tënd",
    text: "Zgjidh destinacionin, datën e nisjes dhe numrin e personave, dhe shiko çmimet live për fluturim + hotel.",
    dest: { antalya: "Antalya", bodrum: "Bodrum", hurghada: "Hurghada" },
    date: "Data e nisjes",
    pickDate: "Zgjidh një ditë të theksuar",
    nights: "Netë",
    adults: "Të rritur",
    children: "Fëmijë",
    age: "Mosha e fëmijës",
    years: "vjeç",
    search: "Kërko ofertat",
    searching: "Po kërkojmë hotelet...",
    searchingRooms: "Po kërkojmë dhomat...",
    loadingDates: "Po ngarkojmë datat...",
    noDates: "Nuk u gjetën data. Provo më vonë ose na shkruaj në WhatsApp.",
    errDates: "Nuk i ngarkuam dot datat. Provo përsëri.",
    err: "Kërkimi nuk u krye. Provo përsëri pas pak ose na shkruaj në WhatsApp.",
    limit: "Shumë kërkime në pak kohë. Provo pas pak minutash.",
    busy: "Çmimet po përditësohen dhe sistemi është i zënë për momentin. Provo pas 2-3 minutash ose na shkruaj në WhatsApp.",
    found: "hotele të gjetura",
    foundOne: "hotel i gjetur",
    none: "Për këtë datë dhe këta persona nuk gjetëm hotele. Provo një datë tjetër ose na shkruaj.",
    stars: "Yjet",
    all: "Të gjitha",
    board: "Shërbimi",
    anyBoard: "Çdo shërbim",
    from: "nga",
    forGroup: "për të gjithë grupin",
    people: "persona",
    flight: "Fluturimi",
    departs: "nisja",
    fewSeats: "Pak vende në fluturim",
    request: "Me konfirmim",
    free: "Vende të lira",
    book: "Rezervo në WhatsApp",
    more: "Shfaq më shumë hotele",
    options: "Opsionet",
    noPhoto: "Foto së shpejti",
    includes: "Çmimet janë për të gjithë grupin dhe përfshijnë fluturimin (nisja e zgjedhur) dhe qëndrimin në hotel me shërbimin e zgjedhur. Dërgon një kërkesë, jo rezervim të konfirmuar: ne e verifikojmë çmimin dhe vendet dhe, nëse konfirmohet, të kontaktojmë. Nuk ka pagesë online.",
    from_pr: "Nisja nga Prishtina",
    prev: "Muaji i kaluar",
    next: "Muaji tjetër",
    choose: "Rezervo",
    bookTitle: "Kërkesë rezervimi",
    summary: "Përmbledhje",
    contact: "Kontakti",
    fullName: "Emri dhe mbiemri",
    phone: "Telefon (WhatsApp)",
    email: "Email (opsionale)",
    travellers: "Udhëtarët (si në pasaportë)",
    adult: "I rritur",
    child: "Fëmijë",
    firstName: "Emri",
    lastName: "Mbiemri",
    birth: "Data e lindjes",
    passport: "Nr. i pasaportës",
    country: "Shteti i pasaportës",
    notes: "Shënim (opsionale)",
    notesHint: "P.sh. dhomë pranë njëra-tjetrës, krevat fëmije.",
    consent: "Jam dakord që Kushtrimi NM t'i përdorë këto të dhëna vetëm për ta bërë këtë rezervim.",
    submit: "Dërgo kërkesën",
    sending: "Po dërgojmë...",
    noPay: "Po dërgon kërkesën për rezervimin e kësaj pakete. Nëse konfirmohet, të kontaktojmë ne.",
    errName: "Shkruaj emrin dhe mbiemrin.",
    errPhone: "Shkruaj një numër telefoni të vlefshëm.",
    errEmail: "Email-i nuk duket i saktë.",
    errTraveller: "Plotëso emrin, mbiemrin, datën e lindjes dhe pasaportën për çdo udhëtar.",
    errPassport: "Numri i pasaportës duhet të ketë 5 deri 20 shkronja ose numra.",
    errConsent: "Duhet ta pranosh për të vazhduar.",
    errGone: "Kjo ofertë nuk është më e lirë. Kërko përsëri.",
    errSend: "Nuk u dërgua. Kontrollo të dhënat dhe provo përsëri, ose na shkruaj në WhatsApp.",
    priceChanged: (p: number) => `Çmimi u ndryshua në €${p}. Kontrolloje dhe dërgo përsëri nëse të përshtatet.`,
    doneTitle: "Kërkesa u dërgua",
    get doneText() {
      return `Faleminderit! E morëm kërkesën tënde. Do të kthejmë përgjigje brenda 30 minutave (E hënë–E premte ${weekHours()}, E shtunë ${saturdayHours()}).`;
    },
    refLabel: "Kodi i kërkesës",
    doneWa: "Na shkruaj në WhatsApp",
    close: "Mbyll",
    back: "Kthehu te rezultatet",
    yourTrip: "Udhëtimi yt",
    outbound: "Nisja",
    inbound: "Kthimi",
    pick: "Zgjidh",
    picked: "E zgjedhur",
    moreRooms: (n: number) => `Shfaq të gjitha dhomat (${n})`,
    fewerRooms: "Shfaq më pak",
    reqTitle: "Dërgo kërkesën për rezervim",
    reqIntro: "Plotëso të dhënat e udhëtarëve ashtu si janë në pasaportë. Po dërgon një kërkesë për këtë paketë, jo një rezervim të konfirmuar.",
    reqBadge: "Kërkesë, jo rezervim ende",
    reqNext: "Çfarë ndodh pastaj",
    step1: "Dërgon kërkesën",
    step2: "Ne e konfirmojmë çmimin dhe vendet",
    step3: "Të kontaktojmë në WhatsApp ose telefon",
    reqNote: "Po dërgon kërkesën për rezervimin e kësaj pakete. Nëse konfirmohet, të kontaktojmë ne.",
    total: "Totali për grupin",
    sumHotel: "Hoteli",
    sumRoom: "Dhoma dhe shërbimi",
    sumDates: "Datat",
    sumPeople: "Udhëtarët",
    contactHint: "Numri ku të kontaktojmë, mundësisht me WhatsApp.",
    passportHint: "Shkruaje saktë si në pasaportë.",
    errAdultAge: "Të rriturit duhet të jenë 12 vjeç ose më shumë. Fëmijët deri në 11 vjeç shtohen si fëmijë në kërkim.",
    errChildAge: "Data e lindjes nuk përputhet me moshën e fëmijës që zgjodhe në kërkim (mosha në ditën e kthimit).",
    sentSummary: "Kërkesa jote",
    powered: "Çmimet dhe vendet konfirmohen nga ne para çdo pagese.",
    viewHotel: "Shiko hotelin",
    roomsHead: "Dhomat dhe çmimet",
    roomsSub: "Çmimet janë për të gjithë grupin, për këtë datë dhe këta persona.",
    stayHead: "Qëndrimi yt",
    cheapest: "Çmimi më i ulët",
    roomOptions: "opsione",
    photoOf: "Foto",
    nextPhoto: "Foto tjetër",
    prevPhoto: "Foto e mëparshme",
    noOffers: "Për këtë datë nuk ka më oferta të lira për këtë hotel.",
    returnFlight: "Fluturim kthimi i përfshirë",
    heroEyebrow: "Turqi",
    heroTitle: (d: string) => `Pushime në ${d}`,
    heroText: "Fluturim + hotel + transfer në një çmim. Pa pagesë online.",
    chip: "Paketë me fluturim",
    pickDay: "Zgjidh datën",
    nightsLoading: "Po ngarkohen netët…",
    nightsNone: "Për këtë datë nuk ka oferta. Zgjidh një datë tjetër.",
    fromLabel: "Nga",
    fromValue: "Prishtinë (PRN)",
    froms: { pr: "Prishtinë (PRN)", tia: "Tiranë (TIA)", skp: "Shkup (SKP)" } as Record<From, string>,
    flightFrom: { pr: "Fluturim nga Prishtina", tia: "Fluturim nga Tirana", skp: "Fluturim nga Shkupi" } as Record<From, string>,
    destLabel: "Destinacioni",
    depLabel: "Nisja",
    nightsLabel: "netë",
    travellersLabel: "Udhëtarët",
    adultOne: "i rritur",
    adultMany: "të rritur",
    childOne: "fëmijë",
    done: "Gati",
    searchBtn: "Kërko paketat",
    ageHint: "Fëmijë: deri në 11 vjeç. Nga 12 vjeç llogaritet i rritur. Mosha në ditën e kthimit.",
    offersHead: "Hotelet më të mira",
    bestSub: "Data me çmimin më të ulët të sezonit, për 2 persona",
    offersSub: "Çmimet më të favorshme të nisjes së parë",
    offersLoading: "Po marrim çmimet e fundit...",
    filters: "Filtrat",
    showFilters: "Filtrat",
    showHotels: "Shfaq hotelet",
    clearFilters: "Pastro",
    fName: "Emri i hotelit",
    fNameHint: "Kërko hotel",
    fRegion: "Zona",
    fPrice: "Çmimi",
    fStars: "Yjet",
    fMeal: "Shërbimi",
    sortBy: "Rendit",
    sortPrice: "Çmimi: nga më i ulëti",
    sortPriceDesc: "Çmimi: nga më i larti",
    sortStars: "Yjet",
    sortName: "Emri",
    noMatch: "Asnjë hotel nuk i përshtatet filtrave. Pastro disa filtra.",
    shownOf: "nga",
    viewOffers: "Shiko ofertat",
    hideOffers: "Fshih ofertat",
    included: "Fluturim nga Prishtina + hotel",
    wa: "Pyet në WhatsApp",
    waAsk: "Nuk e gjen çfarë kërkon? Na shkruaj dhe ta gjejmë ne.",
    waAskText: "Përshëndetje! Dua të pyes për pushime në Turqi.",
    summaryFrom: "Nisja nga Prishtina",
    note: "Çmimet janë live dhe për të gjithë grupin; çmimi dhe disponueshmëria konfirmohen nga ne para pagesës.",
    waDone: (ref: string) => `Përshëndetje! Sapo dërgova kërkesën ${ref} për pushime nga faqja.`,
  },
  en: {
    eyebrow: "Holidays with flights",
    title: "Search your holiday",
    text: "Choose the destination, the departure date and the number of people, and see live prices for flight + hotel.",
    dest: { antalya: "Antalya", bodrum: "Bodrum", hurghada: "Hurghada" },
    date: "Departure date",
    pickDate: "Pick a highlighted day",
    nights: "Nights",
    adults: "Adults",
    children: "Children",
    age: "Child's age",
    years: "years",
    search: "Search offers",
    searching: "Searching hotels...",
    searchingRooms: "Searching rooms...",
    loadingDates: "Loading dates...",
    noDates: "No dates found. Try later or message us on WhatsApp.",
    errDates: "We could not load the dates. Please try again.",
    err: "The search failed. Try again in a moment or message us on WhatsApp.",
    limit: "Too many searches in a short time. Try again in a few minutes.",
    busy: "Prices are being refreshed and the system is busy right now. Try again in 2-3 minutes or message us on WhatsApp.",
    found: "hotels found",
    foundOne: "hotel found",
    none: "We found no hotels for this date and these people. Try another date or message us.",
    stars: "Stars",
    all: "All",
    board: "Board",
    anyBoard: "Any board",
    from: "from",
    forGroup: "for the whole group",
    people: "people",
    flight: "Flight",
    departs: "departure",
    fewSeats: "Few seats left on the flight",
    request: "On confirmation",
    free: "Rooms available",
    book: "Book on WhatsApp",
    more: "Show more hotels",
    options: "Options",
    noPhoto: "Photo coming soon",
    includes: "Prices are for the whole group and include the flight (from the departure you chose) and the hotel stay with the chosen board. You send a request, not a confirmed booking: we check the price and the seats and, if it is confirmed, we contact you. No online payment.",
    from_pr: "Departure from Prishtina",
    prev: "Previous month",
    next: "Next month",
    choose: "Book",
    bookTitle: "Booking request",
    summary: "Summary",
    contact: "Contact",
    fullName: "First and last name",
    phone: "Phone (WhatsApp)",
    email: "Email (optional)",
    travellers: "Travellers (as in the passport)",
    adult: "Adult",
    child: "Child",
    firstName: "First name",
    lastName: "Last name",
    birth: "Date of birth",
    passport: "Passport number",
    country: "Passport country",
    notes: "Note (optional)",
    notesHint: "E.g. rooms next to each other, child bed.",
    consent: "I agree that Kushtrimi NM uses this data only to make this booking.",
    submit: "Send request",
    sending: "Sending...",
    noPay: "You are sending a request to book this package. If it is confirmed, we will contact you.",
    errName: "Enter the first and last name.",
    errPhone: "Enter a valid phone number.",
    errEmail: "The email does not look right.",
    errTraveller: "Fill in the first name, last name, date of birth and passport of every traveller.",
    errPassport: "The passport number must be 5 to 20 letters or digits.",
    errConsent: "You need to accept to continue.",
    errGone: "This offer is no longer available. Search again.",
    errSend: "It was not sent. Check the details and try again, or message us on WhatsApp.",
    priceChanged: (p: number) => `The price changed to €${p}. Check it and send again if it suits you.`,
    doneTitle: "Request sent",
    get doneText() {
      return `Thank you! We received your request. We will reply within 30 minutes (Mon–Fri ${weekHours()}, Sat ${saturdayHours()}).`;
    },
    refLabel: "Request code",
    doneWa: "Message us on WhatsApp",
    close: "Close",
    back: "Back to the results",
    yourTrip: "Your trip",
    outbound: "Outbound",
    inbound: "Return",
    pick: "Select",
    picked: "Selected",
    moreRooms: (n: number) => `Show all rooms (${n})`,
    fewerRooms: "Show fewer",
    reqTitle: "Send your booking request",
    reqIntro: "Fill in the travellers' details exactly as in the passport. You are sending a request for this package, not a confirmed booking.",
    reqBadge: "A request, not a booking yet",
    reqNext: "What happens next",
    step1: "You send the request",
    step2: "We confirm the price and the seats",
    step3: "We contact you on WhatsApp or by phone",
    reqNote: "You are sending a request to book this package. If it is confirmed, we will contact you.",
    total: "Total for the group",
    sumHotel: "Hotel",
    sumRoom: "Room and board",
    sumDates: "Dates",
    sumPeople: "Travellers",
    contactHint: "The number where we can reach you, preferably WhatsApp.",
    passportHint: "Write it exactly as in the passport.",
    errAdultAge: "Adults must be 12 or older. Children up to 11 are added as children in the search.",
    errChildAge: "The date of birth does not match the child's age you chose in the search (age on the return day).",
    sentSummary: "Your request",
    powered: "Prices and seats are confirmed by us before any payment.",
    viewHotel: "View the hotel",
    roomsHead: "Rooms and prices",
    roomsSub: "Prices are for the whole group, for this date and these people.",
    stayHead: "Your stay",
    cheapest: "Lowest price",
    roomOptions: "options",
    photoOf: "Photo",
    nextPhoto: "Next photo",
    prevPhoto: "Previous photo",
    noOffers: "There are no free offers left for this hotel on this date.",
    returnFlight: "Return flight included",
    heroEyebrow: "Turkey",
    heroTitle: (d: string) => `Holidays in ${d}`,
    heroText: "Flight + hotel + transfer in one price. No online payment.",
    chip: "Flight package",
    pickDay: "Pick a date",
    nightsLoading: "Loading the nights…",
    nightsNone: "There are no offers on this date. Pick another date.",
    fromLabel: "From",
    fromValue: "Prishtina (PRN)",
    froms: { pr: "Prishtina (PRN)", tia: "Tirana (TIA)", skp: "Skopje (SKP)" } as Record<From, string>,
    flightFrom: { pr: "Flight from Prishtina", tia: "Flight from Tirana", skp: "Flight from Skopje" } as Record<From, string>,
    destLabel: "Destination",
    depLabel: "Departure",
    nightsLabel: "nights",
    travellersLabel: "Travellers",
    adultOne: "adult",
    adultMany: "adults",
    childOne: "children",
    done: "Done",
    searchBtn: "Search packages",
    ageHint: "Children: up to 11 years. From 12 counts as an adult. Age on the day of the return flight.",
    offersHead: "Best hotels",
    bestSub: "The cheapest date of the season, for 2 people",
    offersSub: "The best prices of the first departure",
    offersLoading: "Getting the latest prices...",
    filters: "Filters",
    showFilters: "Filters",
    showHotels: "Show hotels",
    clearFilters: "Clear",
    fName: "Hotel name",
    fNameHint: "Search a hotel",
    fRegion: "Area",
    fPrice: "Price",
    fStars: "Stars",
    fMeal: "Board",
    sortBy: "Sort",
    sortPrice: "Price: lowest first",
    sortPriceDesc: "Price: highest first",
    sortStars: "Stars",
    sortName: "Name",
    noMatch: "No hotel matches the filters. Clear some filters.",
    shownOf: "of",
    viewOffers: "View offers",
    hideOffers: "Hide offers",
    included: "Flight from Prishtina + hotel",
    wa: "Ask on WhatsApp",
    waAsk: "Can't find what you want? Message us and we will find it.",
    waAskText: "Hello! I would like to ask about a holiday in Turkey.",
    summaryFrom: "Departure from Prishtina",
    note: "Prices are live and for the whole group; the price and availability are confirmed by us before payment.",
    waDone: (ref: string) => `Hello! I just sent the request ${ref} for a holiday from the website.`,
  },
};

const KEEP_UPPER = new Set(["SPA", "AI", "UAI", "HV1", "VIP", "KS", "BB", "HB", "FB", "DX"]);
export const nice = (s: string) =>
  s
    .toLowerCase()
    .replace(/(^|[\s(/&-])([a-zçëıöüşğ0-9])/g, (_m, a: string, b: string) => a + b.toUpperCase())
    .split(" ")
    .map((w) => (KEEP_UPPER.has(w.toUpperCase()) ? w.toUpperCase() : w))
    .join(" ");

const mealName: Record<string, { sq: string; en: string }> = {
  AI: { sq: "All Inclusive", en: "All Inclusive" },
  UAI: { sq: "Ultra All Inclusive", en: "Ultra All Inclusive" },
  BB: { sq: "Mëngjes", en: "Bed & Breakfast" },
  HB: { sq: "Gjysmë pension", en: "Half board" },
  FB: { sq: "Pension i plotë", en: "Full board" },
};
export const mealLabel = (m: string, lang: "sq" | "en") => mealName[m.toUpperCase()]?.[lang] ?? nice(fixMeal(m));

export const dmy = (iso: string) => iso.split("-").reverse().join(".");
export const euro = (n: number) => `€${n.toLocaleString("en-US")}`;

// Sava writes some boards in two ways ("Inclusice" is a typing mistake on their side): they are one board.
export const fixMeal = (m: string) => m.replace(/inclusice/gi, "Inclusive").replace(/\s+/g, " ").trim();
export const mealKey = (m: string) => fixMeal(m).toLowerCase();

// Same room and board twice: the cheaper one stays.
export function tidyOffers(list: Offer[]): Offer[] {
  const by = new Map<string, Offer>();
  for (const o of list) {
    const meal = fixMeal(o.meal);
    const k = `${mealKey(meal)}|${o.room}`;
    const have = by.get(k);
    if (!have || o.price < have.price) by.set(k, { ...o, meal });
  }
  return [...by.values()].sort((a, b) => a.price - b.price);
}

// On the partner page the request carries the partner's login, so it is saved under their agency (same price, no commission).
let partnerToken: (() => Promise<string | null>) | null = null;
export const setPartnerToken = (f: (() => Promise<string | null>) | null) => {
  partnerToken = f;
};

// Sava now and then asks for a pause (too many searches at once): the page waits and asks again by itself, up to about two minutes.
export async function call<T>(body: Record<string, unknown>, retries = 4): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await callOnce<T>(body);
    } catch (e) {
      const busy = (e as Error).message === "busy" && ["search", "first", "hotel", "request"].includes(String(body.action));
      if (!busy || attempt >= retries) throw e;
      // the server says how long Sava asks us to wait: a short pause is waited out here, a long one is told to the visitor
      const wait = Number((e as { data?: { retry?: number } }).data?.retry) || 25;
      if (wait > 70) throw e;
      await new Promise((res) => setTimeout(res, Math.min(Math.max(wait + 2, 8), 60) * 1000));
    }
  }
}

async function callOnce<T>(body: Record<string, unknown>): Promise<T> {
  if (body.action === "request" && partnerToken) body = { ...body, partnerToken: await partnerToken() };
  const res = await fetch(`${SUPABASE_URL}/functions/v1/sava-search`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => null)) as (T & { ok?: boolean; error?: string }) | null;
  if (!res.ok || !data?.ok) throw Object.assign(new Error(data?.error ?? "error"), { data });
  const d = data as unknown as { offers?: Offer[]; hotels?: { offers: Offer[]; from: number }[] };
  if (Array.isArray(d.offers)) d.offers = tidyOffers(d.offers);
  if (Array.isArray(d.hotels)) for (const h of d.hotels) h.offers = tidyOffers(h.offers);
  return data;
}

export const fieldClass = "min-h-[48px] w-full rounded-xl border border-white/20 bg-neutral-950 px-3 text-base text-white outline-none transition focus:border-red-500 focus:ring-2 focus:ring-red-600/30";
export const labelClass = "mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-gray-400";
