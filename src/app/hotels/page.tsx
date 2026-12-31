import type { Metadata } from "next";
import { allHotels } from "@/data/all-hotels";
import { fromPrice } from "@/lib/booking";
import { declaredBoards, hotelPhotos } from "@/lib/hotel-info";
import { loadLiveHotels } from "@/lib/live";
import BookingModal from "@/components/booking/BookingModal";
import HotelsBrowser, { type HotelCard } from "@/components/booking/HotelsBrowser";
import Tr from "@/components/Tr";
import PageHeader from "@/components/ui/PageHeader";

export const metadata: Metadata = {
  alternates: { canonical: "/hotels" },
  title: "Hotele në Shqipëri, Turqi dhe Egjipt | Kushtrimi NM Worldwide",
  description:
    "Hotele në Shqipëri, Turqi dhe Egjipt. Zgjidh hotelin, datat dhe numrin e personave, dhe pyet për vende të lira. Hotels in Albania, Turkey and Egypt.",
};

export default async function HotelsPage() {
  await loadLiveHotels();
  const cards: HotelCard[] = allHotels.map((hotel) => ({
    slug: hotel.slug,
    name: hotel.name,
    region: hotel.region,
    country: hotel.country,
    location: hotel.location,
    category: hotel.category,
    stars: hotel.stars ?? 0,
    image: hotelPhotos(hotel.slug, hotel.image, hotel.gallery)[0] ?? "",
    from: fromPrice(hotel.slug),
    boards: declaredBoards(hotel.slug),
  }));

  return (
    <main className="bg-black text-white">
      <PageHeader
        eyebrow={<Tr sq="Hotele" en="Hotels" />}
        title={<Tr sq="Zgjidh hotelin tënd" en="Choose your hotel" />}
        intro={
          <Tr
            sq="Shfleto hotelet sipas vendit, zgjidh datat dhe numrin e personave, dhe pyet për vende të lira. Çmimet dhe disponueshmërinë i konfirmojmë ne."
            en="Browse hotels by country, choose your dates and number of guests, and ask about availability. We confirm prices and availability."
          />
        }
      />

      <HotelsBrowser cards={cards} />
      <BookingModal />
    </main>
  );
}