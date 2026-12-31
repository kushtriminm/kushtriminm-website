import { kosovoToday } from "./season";

// The office hours. This is the ONLY place to change them: the map section, the questions, the assistant,
// the contact page, the booking messages and the facts for Google all read them from here.
// "from" = the first day the hours are valid. The site switches by itself on that day.
type Hours = { from: string; week: [string, string]; saturday: [string, string] };

const PERIODS: Hours[] = [
  { from: "2000-01-01", week: ["09:00", "19:00"], saturday: ["09:00", "18:00"] },
  { from: "2027-01-10", week: ["09:00", "20:00"], saturday: ["09:00", "19:00"] },
];

export function officeHours(today = kosovoToday()) {
  return PERIODS.filter((p) => p.from <= today).at(-1) ?? PERIODS[0];
}

// "09:00–19:00"
export const weekHours = () => officeHours().week.join("–");
export const saturdayHours = () => officeHours().saturday.join("–");
