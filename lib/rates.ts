import { cities, Mode } from "./data";
export type Unit = "CM" | "IN" | "FT";
export type Box = { l: number; w: number; h: number; q: number };
export const VOL_DIVISOR = 4500;
const toCm: Record<Unit, number> = { CM: 1, IN: 2.54, FT: 30.48 };
export const volumetric = (b: Box[], u: Unit) =>
  b.reduce((t, x) => t + (x.l * x.w * x.h * toCm[u] ** 3 * x.q) / VOL_DIVISOR, 0);

// Sample rates. zone multiplier: same city, same state, rest of India.
const carriers: { name: string; mode: Mode; base: number; kg: number; min: number; max: number; days: [number, number, number] }[] = [
  { name: "Hopline", mode: "Courier", base: 38, kg: 42, min: 0, max: 40, days: [1, 2, 4] },
  { name: "Dakiya Fast", mode: "Courier", base: 52, kg: 39, min: 0, max: 40, days: [1, 2, 3] },
  { name: "Skyparcel", mode: "Air", base: 95, kg: 71, min: 0, max: 300, days: [1, 1, 2] },
  { name: "Ghat Roadways", mode: "Cargo", base: 180, kg: 11, min: 10, max: 5000, days: [1, 3, 6] },
  { name: "NightBus Cargo", mode: "Bus", base: 120, kg: 16, min: 5, max: 400, days: [1, 1, 3] },
  { name: "RailBox", mode: "Train", base: 150, kg: 9, min: 20, max: 8000, days: [2, 3, 5] },
];
export type Quote = { carrier: string; mode: Mode; days: number; lines: [string, number][]; total: number };
export function getQuotes(q: { from: string; to: string; kg: number; value: number; cod: boolean; appointment: boolean; carrierInsurance: boolean }): Quote[] {
  const a = cities.find((c) => c.city === q.from), b = cities.find((c) => c.city === q.to);
  if (!a || !b) return [];
  const z = a.city === b.city ? 0 : a.state === b.state ? 1 : 2, mult = [0.7, 1, 1.35][z];
  return carriers.filter((c) => q.kg >= c.min && q.kg <= c.max).map((c) => {
    const lines: [string, number][] = [["Freight", Math.round((c.base + c.kg * Math.max(q.kg, 0.5)) * mult)]];
    if (q.cod) lines.push(["COD handling", Math.max(40, Math.round(q.value * 0.02))]);
    if (q.appointment) lines.push(["Appointment delivery", 150]);
    if (q.carrierInsurance) lines.push(["Carrier insurance", Math.max(25, Math.round(q.value * 0.005))]);
    lines.push(["GST 18%", Math.round(lines.reduce((t, l) => t + l[1], 0) * 0.18)]);
    return { carrier: c.name, mode: c.mode, days: c.days[z], lines, total: lines.reduce((t, l) => t + l[1], 0) };
  }).sort((x, y) => x.total - y.total);
}
