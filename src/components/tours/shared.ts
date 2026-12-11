import { useSyncExternalStore } from "react";

function getToday() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const subscribe = () => () => {};

export function useToday() {
  return useSyncExternalStore(subscribe, getToday, getToday);
}

const MONTHS = {
  sq: ["Jan", "Shk", "Mar", "Pri", "Maj", "Qer", "Kor", "Gus", "Sht", "Tet", "Nën", "Dhj"],
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
};

// "15 Dec", or "15 Jan 2027" when the date is not in the current year.
export function niceDate(date: string, lang: "sq" | "en") {
  const [y, m, d] = date.split("-").map(Number);
  const base = `${d} ${MONTHS[lang][m - 1]}`;
  return y === new Date().getFullYear() ? base : `${base} ${y}`;
}

export const dayMonth = (date: string) => date.split("-").reverse().slice(0, 2).join(".");
export const fullDate = (date: string) => date.split("-").reverse().join(".");
export const euro = (n: number) => `${n}€`;
export const whatsappLink = (text: string) =>
  `https://wa.me/38349833888?text=${encodeURIComponent(text)}`;