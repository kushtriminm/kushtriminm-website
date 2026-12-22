"use client";

import { useEffect, useRef } from "react";
import { GYG_PARTNER_ID, GYG_SCRIPT } from "@/lib/gyg";

// The GetYourGuide "city" widget. Its script looks for the widget on the page when it loads,
// so it is loaded again each time the city changes. The widget draws itself and sends the visitor to GetYourGuide to book.
export default function GygWidget({ locationId, campaign = "website" }: { locationId: number; campaign?: string }) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    el.innerHTML = "";
    const w = document.createElement("div");
    w.setAttribute("data-gyg-href", "https://widget.getyourguide.com/default/city.frame");
    w.setAttribute("data-gyg-location-id", String(locationId));
    w.setAttribute("data-gyg-locale-code", "en-US");
    w.setAttribute("data-gyg-widget", "city");
    w.setAttribute("data-gyg-partner-id", GYG_PARTNER_ID);
    w.setAttribute("data-gyg-cmp", campaign);
    el.appendChild(w);

    const s = document.createElement("script");
    s.async = true;
    s.defer = true;
    s.src = GYG_SCRIPT;
    s.setAttribute("data-gyg-partner-id", GYG_PARTNER_ID);
    document.body.appendChild(s);
    return () => {
      s.remove();
      el.innerHTML = "";
    };
  }, [locationId, campaign]);

  return <div ref={box} className="min-h-[360px] w-full overflow-hidden rounded-2xl bg-white" />;
}
