import type { MetadataRoute } from "next";
import { allHotels } from "@/data/all-hotels";
import { tourPages } from "@/lib/tour-pages";
import { loadLiveHotels } from "@/lib/live";

// Without "www": the www address only redirects here.
const baseUrl = "https://kushtriminm.com";

const pages = [
  "",
  "/offers",
  "/pyetje",
  "/destinations",
  "/destinations/antalya",
  "/egypt",
  "/aktivitete",
  "/destinations/greece",
  "/destinations/dubai",
  "/destinations/italy",
  "/hotels",
  "/book",
  "/about",
  "/contact",
  "/klubi",
  "/gift",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await loadLiveHotels(); // includes the hotels added in the agent panel

  return [
    ...pages.map((path) => ({
      url: `${baseUrl}${path}`,
      priority: path === "" ? 1 : 0.8,
    })),
    ...tourPages().map((tour) => ({ url: `${baseUrl}/offers/${tour.slug}`, priority: 0.8 })),
    ...allHotels.map((hotel) => ({
      url: `${baseUrl}/hotels/${hotel.slug}`,
      priority: 0.6,
    })),
  ];
}