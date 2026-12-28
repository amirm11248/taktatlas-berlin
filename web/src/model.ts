export type T = (de: string, en: string) => string;
export interface Day {
  rate: number;
  walk: number | null;
  wait: number | null;
  schools: number;
  work: number;
  deadline: number;
  poor: number;
  series: number[][];
}
export interface Area {
  name: string;
  district: string;
  region: string;
  pop: number;
  n: number;
  center: number[];
  days: (Day | null)[];
}
export type Areas = Record<string, Area>;
export interface Leg {
  trip: string;
  line: string;
  add: boolean;
  origin: string;
  fromId: string;
  to: string;
  toId: string;
  departure: number;
  arrival: number;
  walk: number;
}
export interface Journey {
  start: number;
  end: number;
  last: number;
  legs: Leg[];
}
type Example = { school: string; code: string; rows: Journey[] };
export interface Study {
  id: string;
  areas: Areas;
  work: number;
  pilot: {
    start: number;
    end: number;
    departures: number[];
    area: string;
    line: string;
    minutes: number;
    results: number[][][];
    example: Example;
    stable: Example;
  };
}
export const keys = ["rate", "schools", "work"] as const;
export const breaks = [
  [70, 85, 95, 99],
  [20, 40, 60, 80],
  [20000, 50000, 100000, 180000],
];
export const clock = (sec: number, exact = false) =>
  new Date(sec * 1000).toISOString().slice(11, exact ? 19 : 16);
export const num = (value: number, de: boolean, n = 0) =>
  value.toLocaleString(de ? "de-DE" : "en-GB", { maximumFractionDigits: n });
export const metric = (value: number, m: number, de: boolean) =>
  num(value, de, m === 0 ? 1 : m === 1 ? 2 : 0) + (m === 0 ? "%" : "");
// The first two gains are population-weighted counts per start time.
// Business gains have already been averaged per resident by scenarios.py.
export function pilotResult(study: Study, option: number, de: boolean) {
  const area = study.areas[study.pilot.area];
  const base = area.days[0]!;
  const [board, school, work] = study.pilot.results[0][option];
  const percent = (n: number, decimals = 1) =>
    num(n, de, decimals) + (de ? " %" : "%");
  // Round boarding to whole percentages. The export rounds the baseline
  // before we add the gain, which can change the last decimal.
  return {
    boardingBefore: percent(base.rate, 0),
    boardingAfter: percent(base.rate + (100 * board) / area.n, 0),
    schoolBefore: percent(base.deadline),
    schoolAfter: percent(base.deadline + (100 * school) / area.n),
    workBefore: num(base.work, de),
    workAfter: num(base.work + work, de),
  };
}
export const names = (t: T) => [
  t("Bus & Bahn", "Transit"),
  t("Schule", "School"),
  t("Gewerbe", "Registrations"),
];
export const norm = (s: string) =>
  s
    .toLowerCase()
    .replaceAll("ß", "ss")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
export async function fetchData(file: string, id?: string) {
  const response = await fetch("./data/" + file + ".json", {
    cache: "no-cache",
  });
  if (!response.ok) throw Error(file);
  const data = await response.json();
  if (!data.id || (id && data.id !== id)) throw Error("version");
  return data;
}

// The school map answers the same by-eight question as the bus test.
export const mapKeys = ["rate", "deadline", "work"] as const;
export const mapValue = (v: number, m: number, de: boolean) =>
  m === 2 ? num(v, de) : num(v, de, 1) + "%";
export function outOfHundred(value: number, de: boolean) {
  if (value > 0 && value < 0.5)
    return de ? "Weniger als 1 von 100" : "Fewer than 1 in 100";
  if (value > 99.49 && value < 100) return de ? "Fast alle" : "Almost all";
  return Math.round(value) + (de ? " von 100" : " in 100");
}
