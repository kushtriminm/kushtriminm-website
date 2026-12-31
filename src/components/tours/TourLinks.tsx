import Link from "next/link";
import Tr from "@/components/Tr";
import { tourPages } from "@/lib/tour-pages";

// Plain links to the page of every trip. Search engines cannot press the "Details" buttons, but they follow these.
export default function TourLinks({ except }: { except?: string }) {
  const tours = tourPages().filter((t) => t.slug !== except && t.departures.length > 0);
  if (tours.length === 0) return null;
  return (
    <section className="px-5 pb-24">
      <div className="mx-auto max-w-7xl border-t border-white/10 pt-8">
        <h2 className="text-sm font-extrabold uppercase tracking-wide text-gray-300">
          <Tr sq="Programi i plotë i çdo udhëtimi" en="The full program of every trip" />
        </h2>
        <ul className="mt-3 grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
          {tours.map((t) => (
            <li key={t.slug}>
              <Link
                href={`/offers/${t.slug}`}
                className="inline-flex min-h-[44px] items-center text-sm text-gray-400 transition hover:text-white"
              >
                <Tr sq={`${t.title.sq}, ${t.duration.sq}`} en={`${t.title.en}, ${t.duration.en}`} />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
