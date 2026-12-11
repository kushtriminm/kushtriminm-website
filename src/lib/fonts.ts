import { Montserrat } from "next/font/google";

// The one font for the whole site. It is downloaded once when the site is built,
// then served from your own site (no request to Google for each visitor).
// `variable` lets the whole page use it (see layout.tsx and globals.css);
// `className` is still used by a few headings and the menu, so they stay the same font.
export const montserrat = Montserrat({
  subsets: ["latin", "latin-ext"],
  display: "swap",
  variable: "--font-montserrat",
});
