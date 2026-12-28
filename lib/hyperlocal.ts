// JDAC Quick Delivery (hyperlocal): settings, fare estimate, data layer and validation.
// Deliveries are saved in the browser (localStorage). Replace the Store functions with your API.
// Every rate below is a placeholder. Put your real rate card here before showing fares to customers.
import { useEffect, useState } from "react";
import { cities } from "./data";
import { getQuotes } from "./rates";
import { partner } from "./brand";

export const HOME = partner.city; // the city this franchise serves

export const VEHICLES = [
  { id: "bike", name: "2 Wheeler", cap: 20, base: 45, perKm: 9, stop: 25, helper: false, pool: true },
  { id: "auto", name: "3 Wheeler", cap: 500, base: 220, perKm: 22, stop: 60, helper: true, pool: true },
  { id: "mini", name: "Mini Truck", cap: 750, base: 310, perKm: 28, stop: 60, helper: true, pool: true },
  { id: "pickup", name: "Pickup 8 ft", cap: 1250, base: 480, perKm: 36, stop: 80, helper: true, pool: false },
] as const;
export type VehicleId = (typeof VEHICLES)[number]["id"];

export const CONFIG = {
  baseKm: 2,            // km included in the base fare
  roadFactor: 1.35,     // straight-line distance x this = road distance
  hubKm: 5,             // assumed pickup-to-hub distance for City-to-City bookings
  poolDiscount: 0.25,   // Pool & Save: share the vehicle, pay 25% less
  poolHours: 4,         // Pool deliveries arrive within this many hours
  helperFee: 150,       // loading helper
  codFee: 20,           // handling fee when the rider collects cash
  maxStops: 3,
  parcelTypes: ["Documents", "Food", "Groceries", "Medicines", "Clothes", "Electronics", "Furniture", "Other"],
  quickWeights: [2, 10, 50, 200, 500],
  stages: ["Booked", "Picked Up", "Delivered"],
};
export const NEXT: Record<string, string> = { Booked: "Picked Up", "Picked Up": "Delivered" };

// Localities of the home city with rough map positions, used only to estimate distance. Replace with a maps service.
export const AREAS: [name: string, lat: number, lng: number][] = [
  ["Aundh", 18.558, 73.807], ["Baner", 18.559, 73.787], ["Hadapsar", 18.508, 73.926], ["Hinjewadi", 18.591, 73.739], ["Katraj", 18.457, 73.866], ["Kharadi", 18.551, 73.935],
  ["Kothrud", 18.507, 73.807], ["Magarpatta", 18.515, 73.927], ["Pimpri", 18.629, 73.8], ["Shivajinagar", 18.53, 73.847], ["Swargate", 18.501, 73.863], ["Viman Nagar", 18.568, 73.914], ["Wakad", 18.598, 73.762], ["Yerwada", 18.552, 73.88],
];
export const OTHER_CITIES = cities.map((c) => c.city).filter((c) => c !== HOME);

function km(a: string, b: string) {
  const A = AREAS.find((x) => x[0] === a), B = AREAS.find((x) => x[0] === b);
  if (!A || !B) return 0;
  const r = Math.PI / 180, dLat = (B[1] - A[1]) * r, dLng = (B[2] - A[2]) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(A[1] * r) * Math.cos(B[1] * r) * Math.sin(dLng / 2) ** 2;
  return Math.max(1, 6371 * 2 * Math.asin(Math.sqrt(h)) * CONFIG.roadFactor);
}

export type Stop = { name: string; phone: string; area: string; address: string };
export type Draft = { pickup: Stop; drops: Stop[]; city: string; type: string; weight: number; vehicle: VehicleId; pool: boolean; helper: boolean; cod: number; note: string };
export type Fare = { km: number; lines: [string, number][]; total: number; network?: { carrier: string; mode: string; days: number }; problem?: string };
export type Delivery = Draft & { id: string; otp: string; fare: Fare; status: string; created: string; updated: string };

// The fare for a booking. Same city: vehicle base + distance + stops. Another city: local pickup to the hub + the cheapest JDAC network carrier.
export function estimate(d: Draft): Fare {
  const v = VEHICLES.find((x) => x.id === d.vehicle)!, lines: [string, number][] = [];
  const intercity = d.city !== HOME;
  let dist = 0, network: Fare["network"], problem: string | undefined;
  if (intercity) {
    dist = CONFIG.hubKm;
    lines.push([`${v.name} pickup to JDAC hub`, Math.round(v.base + Math.max(0, dist - CONFIG.baseKm) * v.perKm)]);
    const q = d.weight > 0 ? getQuotes({ from: HOME, to: d.city, kg: d.weight, value: 0, cod: d.cod > 0, appointment: false, carrierInsurance: false }).sort((a, b) => a.total - b.total)[0] : undefined;
    if (q) { lines.push([`${q.carrier} to ${d.city}`, q.total]); network = { carrier: q.carrier, mode: q.mode, days: q.days }; }
    else if (d.weight > 0) problem = `No JDAC network carrier takes ${d.weight} kg to ${d.city}.`;
  } else {
    const path = [d.pickup.area, ...d.drops.map((s) => s.area)];
    if (path.every(Boolean)) for (let i = 1; i < path.length; i++) dist += km(path[i - 1], path[i]);
    lines.push([`${v.name} base fare (first ${CONFIG.baseKm} km)`, v.base]);
    const extra = Math.max(0, dist - CONFIG.baseKm);
    if (extra > 0) lines.push([`${extra.toFixed(1)} km more at ₹${v.perKm}/km`, Math.round(extra * v.perKm)]);
    if (d.drops.length > 1) lines.push([`${d.drops.length - 1} extra ${d.drops.length === 2 ? "stop" : "stops"}`, (d.drops.length - 1) * v.stop]);
    if (d.pool && v.pool) lines.push(["Pool & Save", -Math.round(lines.reduce((s, l) => s + l[1], 0) * CONFIG.poolDiscount)]);
  }
  if (d.helper && v.helper) lines.push(["Loading helper", CONFIG.helperFee]);
  if (d.cod > 0) lines.push(["Cash collection", CONFIG.codFee]);
  return { km: +dist.toFixed(1), lines, total: lines.reduce((s, l) => s + l[1], 0), network, problem };
}

const KEY = "jdac_quick_delivery_v2", LAST = "jdac_quick_pickup_v2";
const ago = (h: number) => new Date(Date.now() - h * 36e5).toISOString();
const S = (name: string, phone: string, area: string, address: string): Stop => ({ name, phone, area, address });
function seed(): Delivery[] {
  const shop = S("Sample Store", "9000000001", "Baner", "Shop 4, Baner Road");
  const mk = (id: string, otp: string, status: string, h: number, d: Omit<Draft, "pickup">): Delivery => { const full = { pickup: shop, ...d }; return { ...full, id, otp, fare: estimate(full), status, created: ago(h + 1), updated: ago(h) }; };
  return [
    mk("JQ-100003", "4821", "Booked", 1, { drops: [S("Sample Customer", "9000000004", "Aundh", "Flat 12, DP Road"), S("Sample Cafe", "9000000005", "Shivajinagar", "FC Road, opp. college gate")], city: HOME, type: "Groceries", weight: 12, vehicle: "bike", pool: true, helper: false, cod: 0, note: "" }),
    mk("JQ-100002", "7350", "Picked Up", 2, { drops: [S("Sample Trader", "9000000003", "", "Station Road, Mulund (W)")], city: "Mumbai", type: "Electronics", weight: 8, vehicle: "bike", pool: false, helper: false, cod: 1500, note: "Fragile" }),
    mk("JQ-100001", "1964", "Delivered", 24, { drops: [S("Sample Office", "9000000002", "Kharadi", "2nd Floor, IT Park Road")], city: HOME, type: "Furniture", weight: 180, vehicle: "auto", pool: false, helper: true, cod: 0, note: "" }),
  ];
}

let data: Delivery[] | null = null;
const subs = new Set<() => void>();
function db(): Delivery[] {
  if (data) return data;
  try { data = JSON.parse(localStorage.getItem(KEY) || "null"); } catch { data = null; }
  if (!Array.isArray(data)) data = seed();
  return data;
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db())); } catch { /* storage unavailable: keep in memory */ } subs.forEach((f) => f()); };
const now = () => new Date().toISOString();
// Tracking numbers and drop OTPs are made up locally until a rider system supplies them.
const newId = () => { let id: string; do { id = "JQ-" + Math.floor(1e5 + Math.random() * 9e5); } while (db().some((o) => o.id === id)); return id; };

export const Store = {
  all: () => db().slice().sort((a, b) => b.updated.localeCompare(a.updated)),
  add(o: Draft) {
    const r: Delivery = { ...o, id: newId(), otp: String(Math.floor(1000 + Math.random() * 9000)), fare: estimate(o), status: "Booked", created: now(), updated: now() };
    db().push(r); try { localStorage.setItem(LAST, JSON.stringify(o.pickup)); } catch { /* ignore */ } save(); return r;
  },
  setStatus(id: string, status: string) { const o = db().find((x) => x.id === id); if (o) { o.status = status; o.updated = now(); save(); } return o; },
  // The pickup used on the last booking, so a shop does not have to retype its own address.
  lastPickup(): Stop | null { try { const p = JSON.parse(localStorage.getItem(LAST) || "null"); return p && p.name ? p : null; } catch { return null; } },
};

// Re-renders the screen when the data changes. False until the browser has loaded, so saved deliveries never clash with the first paint.
export function useDeliveries() {
  const [ready, setReady] = useState(false), [, bump] = useState(0);
  useEffect(() => { setReady(true); const f = () => bump((n) => n + 1); subs.add(f); return () => { subs.delete(f); }; }, []);
  return ready;
}

export const rupee = (n: number) => (n < 0 ? "-" : "") + "₹" + Math.abs(n).toLocaleString("en-IN");
export const when = (s: string) => new Date(s).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "numeric", minute: "2-digit" });
export const isToday = (s: string) => new Date(s).toDateString() === new Date().toDateString();

// Error keys match the form field names: pickupName, drop0Phone, weight and so on.
export function validate(o: Draft) {
  const e: Record<string, string> = {}, local = o.city === HOME;
  const stop = (k: string, label: string, s: Stop, needArea: boolean) => {
    if (!s.name) e[k + "Name"] = label + " name is required";
    if (!/^[6-9]\d{9}$/.test(s.phone)) e[k + "Phone"] = "Enter a valid 10-digit mobile";
    if (needArea && !s.area) e[k + "Area"] = "Choose the area";
    if (!s.address) e[k + "Address"] = label + " address is required";
  };
  stop("pickup", "Pickup", o.pickup, true);
  o.drops.forEach((s, i) => stop("drop" + i, "Drop", s, local));
  if (!CONFIG.parcelTypes.includes(o.type)) e.type = "Choose what you are sending";
  const v = VEHICLES.find((x) => x.id === o.vehicle);
  if (!(o.weight > 0)) e.weight = "Enter the weight";
  else if (!v || o.weight > v.cap) e.weight = `${v?.name ?? "This vehicle"} carries up to ${v?.cap ?? 0} kg. Pick a bigger vehicle.`;
  if (!(o.cod >= 0)) e.cod = "Enter the amount to collect";
  return e;
}
