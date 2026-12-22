"use client";

import { useEffect, useRef, useState } from "react";
import { GYG_PARTNER_ID, GYG_SCRIPT } from "@/lib/gyg";

// The GetYourGuide activities widget: cards with photo, rating and price. Each card opens GetYourGuide,
// where the visitor picks the date and the number of people, pays, and gets the ticket.
// Its script looks for widgets on the page when it loads, so it is loaded again for each place.
// If the widget draws nothing, the next way of asking is tried, and finally the city widget (when we know the city's number).
export default function GygWidget({ query, locationId, campaign = "website" }: { query: string; locationId?: number; campaign?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let stopped = false;
    const timers: number[] = [];
    const scripts: HTMLScriptElement[] = [];
    setLoading(true);

    const attempts: Record<string, string>[] = [
      { "data-gyg-href": "https://widget.getyourguide.com/default/activities.frame", "data-gyg-widget": "activities", "data-gyg-q": query, "data-gyg-number-of-items": "6", "data-gyg-currency": "EUR" },
      { "data-gyg-href": "https://widget.getyourguide.com/default/activites.frame", "data-gyg-widget": "activities", "data-gyg-q": query, "data-gyg-number-of-items": "6", "data-gyg-currency": "EUR" },
      ...(locationId
        ? [{ "data-gyg-href": "https://widget.getyourguide.com/default/city.frame", "data-gyg-widget": "city", "data-gyg-location-id": String(locationId) }]
        : []),
    ];

    const run = (i: number) => {
      if (stopped || i >= attempts.length) return setLoading(false);
      el.innerHTML = "";
      const w = document.createElement("div");
      for (const [k, v] of Object.entries({ ...attempts[i], "data-gyg-locale-code": "en-US", "data-gyg-partner-id": GYG_PARTNER_ID, "data-gyg-cmp": campaign })) w.setAttribute(k, v);
      el.appendChild(w);
      const s = document.createElement("script");
      s.async = true;
      s.defer = true;
      s.src = GYG_SCRIPT;
      s.setAttribute("data-gyg-partner-id", GYG_PARTNER_ID);
      document.body.appendChild(s);
      scripts.push(s);
      // Did the widget draw something? (check a few times, then try the next way)
      let waited = 0;
      const check = () => {
        if (stopped) return;
        if (w.childElementCount > 0) return setLoading(false);
        waited += 500;
        timers.push(window.setTimeout(waited >= 4500 ? () => run(i + 1) : check, 500));
      };
      timers.push(window.setTimeout(check, 500));
    };
    run(0);

    return () => {
      stopped = true;
      timers.forEach(clearTimeout);
      scripts.forEach((s) => s.remove());
      el.innerHTML = "";
    };
  }, [query, locationId, campaign]);

  // The widget is made for 560 px and wider. On a phone it is kept at that width and the visitor swipes sideways.
  return (
    <div>
      {loading && <p className="py-10 text-center text-sm font-medium text-gray-500">...</p>}
      <div className="-mx-3 overflow-x-auto overscroll-x-contain px-3 pb-1 [scrollbar-width:thin] sm:mx-0 sm:px-0">
        <div ref={box} className="w-full min-w-[640px]" />
      </div>
    </div>
  );
}
