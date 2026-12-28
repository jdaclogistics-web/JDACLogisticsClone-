// JDAC Quick Delivery (hyperlocal): settings, data layer and validation.
// Deliveries are saved in the browser (localStorage). Replace the Store functions with your API.
import { useEffect, useState } from "react";

// Change the business rules here.
export const CONFIG = {
  maxWeightKg: 20,
  parcelTypes: ["Documents", "Food", "Groceries", "Medicines", "Clothes", "Electronics", "Other"],
  quickWeights: [1, 2, 5, 10, 20],
  stages: ["Booked", "Picked Up", "Delivered"], // the three columns of the board, in order
};
export const NEXT: Record<string, string> = { Booked: "Picked Up", "Picked Up": "Delivered" };

export type Party = { name: string; phone: string; address: string };
export type Draft = { pickup: Party; drop: Party; type: string; weight: number; value: number; note: string };
export type Delivery = Draft & { id: string; status: string; created: string; updated: string };

const KEY = "jdac_quick_delivery_v1", LAST = "jdac_quick_pickup_v1";
const ago = (h: number) => new Date(Date.now() - h * 36e5).toISOString();
const P = (name: string, phone: string, address: string): Party => ({ name, phone, address });
const seed = (): Delivery[] => [
  { id: "JQ-100003", pickup: P("Sample Store", "9000000001", "Shop 4, Baner Road, Pune"), drop: P("Sample Customer", "9000000004", "Flat 12, Aundh, Pune"), type: "Groceries", weight: 5, value: 0, note: "", status: "Booked", created: ago(1), updated: ago(1) },
  { id: "JQ-100002", pickup: P("Sample Store", "9000000001", "Shop 4, Baner Road, Pune"), drop: P("Sample Office", "9000000003", "2nd Floor, FC Road, Pune"), type: "Documents", weight: 1, value: 0, note: "Hand over at reception", status: "Picked Up", created: ago(3), updated: ago(2) },
  { id: "JQ-100001", pickup: P("Sample Store", "9000000001", "Shop 4, Baner Road, Pune"), drop: P("Sample Receiver", "9000000002", "Row House 7, Kothrud, Pune"), type: "Medicines", weight: 2, value: 450, note: "", status: "Delivered", created: ago(26), updated: ago(24) },
];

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
// Tracking numbers are made up locally until a rider or courier system supplies them.
const newId = () => { let id: string; do { id = "JQ-" + Math.floor(1e5 + Math.random() * 9e5); } while (db().some((o) => o.id === id)); return id; };

export const Store = {
  all: () => db().slice().sort((a, b) => b.updated.localeCompare(a.updated)),
  add(o: Draft) { const r: Delivery = { ...o, id: newId(), status: "Booked", created: now(), updated: now() }; db().push(r); try { localStorage.setItem(LAST, JSON.stringify(o.pickup)); } catch { /* ignore */ } save(); return r; },
  setStatus(id: string, status: string) { const o = db().find((x) => x.id === id); if (o) { o.status = status; o.updated = now(); save(); } return o; },
  // The pickup used on the last booking, so a shop does not have to retype its own address.
  lastPickup(): Party | null { try { const p = JSON.parse(localStorage.getItem(LAST) || "null"); return p && p.name ? p : null; } catch { return null; } },
};

// Re-renders the screen when the data changes. False until the browser has loaded, so saved deliveries never clash with the first paint.
export function useDeliveries() {
  const [ready, setReady] = useState(false), [, bump] = useState(0);
  useEffect(() => { setReady(true); const f = () => bump((n) => n + 1); subs.add(f); return () => { subs.delete(f); }; }, []);
  return ready;
}

export const when = (s: string) => new Date(s).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "numeric", minute: "2-digit" });
export const isToday = (s: string) => new Date(s).toDateString() === new Date().toDateString();

// Keys match the form field names.
export function validate(o: Draft) {
  const e: Record<string, string> = {};
  for (const [k, label] of [["pickup", "Pickup"], ["drop", "Drop"]] as const) {
    if (!o[k].name) e[k + "Name"] = label + " name is required";
    if (!/^[6-9]\d{9}$/.test(o[k].phone)) e[k + "Phone"] = "Enter a valid 10-digit mobile";
    if (!o[k].address) e[k + "Address"] = label + " address is required";
  }
  if (!CONFIG.parcelTypes.includes(o.type)) e.type = "Choose what you are sending";
  if (!(o.weight > 0)) e.weight = "Enter the weight";
  else if (o.weight > CONFIG.maxWeightKg) e.weight = `Maximum is ${CONFIG.maxWeightKg} kg`;
  if (!(o.value >= 0)) e.value = "Value must be 0 or more";
  return e;
}
