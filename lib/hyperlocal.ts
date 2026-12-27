// Hyperlocal delivery module: settings, data layer, validation and CSV helpers.
// Orders are saved in the browser (localStorage). Replace the Store functions with your API.
import { useEffect, useState } from "react";

// Change the business rules here.
export const CONFIG = {
  maxWeightKg: 20,          // limit for dead and volumetric weight
  volumetricDivisor: 5000,  // L x W x H (cm) / divisor. Confirm with your courier.
  codEnabled: false,
  packageTypes: ["Electronics", "Documents", "Medicines", "Clothes", "Food", "Groceries", "Others"],
  statuses: ["Unshipped", "Pickup Scheduled", "Rider Assigned", "In-Transit", "Delivered", "Cancelled"],
  cancellable: ["Unshipped", "Pickup Scheduled", "Rider Assigned"], // not after pickup
};
export const NEXT: Record<string, string> = { Unshipped: "Pickup Scheduled", "Pickup Scheduled": "Rider Assigned", "Rider Assigned": "In-Transit", "In-Transit": "Delivered" };

export type Party = { name: string; phone: string; address: string };
export type Draft = { sender: Party; receiver: Party; type: string; amount: number; weight: number; l: number; w: number; h: number; pay: string; channelId: string };
export type HOrder = Draft & { id: string; crn: string; status: string; created: string; updated: string };
export type Job = { id: string; at: string; name: string; total: number; errors: number; ok: number };
type Data = { orders: HOrder[]; jobs: Job[] };

const KEY = "hyperlocal_v1";
const ago = (d: number) => new Date(Date.now() - d * 864e5).toISOString();
const seed = (): Data => ({
  orders: [
    { id: "100000001", crn: "CRN100000001", type: "Documents", amount: 200, weight: 2, l: 0, w: 0, h: 0, pay: "Prepaid", channelId: "",
      sender: { name: "Sample Sender", phone: "9000000001", address: "Pickup address, City" }, receiver: { name: "Sample Receiver", phone: "9000000002", address: "Drop address, City" },
      status: "Delivered", created: ago(3), updated: ago(1) },
    { id: "100000002", crn: "", type: "Others", amount: 1000, weight: 20, l: 0, w: 0, h: 0, pay: "Prepaid", channelId: "",
      sender: { name: "Sample Sender", phone: "9000000001", address: "Pickup address, City" }, receiver: { name: "Sample Company", phone: "9000000003", address: "Drop address, City" },
      status: "Unshipped", created: ago(3), updated: ago(3) },
  ], jobs: [],
});

let data: Data | null = null;
const subs = new Set<() => void>();
function db(): Data {
  if (data) return data;
  try { data = JSON.parse(localStorage.getItem(KEY) || "null"); } catch { data = null; }
  if (!data || !Array.isArray(data.orders) || !Array.isArray(data.jobs)) data = seed();
  return data;
}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db())); } catch { /* storage unavailable: keep in memory */ } subs.forEach((f) => f()); };
const now = () => new Date().toISOString();
const newId = () => { let id: string; do { id = String(Math.floor(1e8 + Math.random() * 9e8)); } while (db().orders.some((o) => o.id === id)); return id; };

export const Store = {
  orders: () => db().orders.slice().sort((a, b) => b.updated.localeCompare(a.updated)),
  get: (id: string) => db().orders.find((o) => o.id === id),
  add(o: Draft) { const r: HOrder = { ...o, id: newId(), crn: "", status: "Unshipped", created: now(), updated: now() }; db().orders.push(r); save(); return r; },
  update(id: string, patch: Partial<HOrder>) { const o = Store.get(id); if (!o) return undefined; Object.assign(o, patch, { updated: now() }); save(); return o; },
  // The CRN is generated locally when an order is first scheduled for pickup.
  setStatus(id: string, status: string) { const o = Store.get(id); if (!o) return undefined; return Store.update(id, { status, crn: status === "Pickup Scheduled" && !o.crn ? "CRN" + Date.now() : o.crn }); },
  jobs: () => db().jobs.slice().reverse(),
  addJob(j: Omit<Job, "id" | "at">) { db().jobs.push({ id: newId(), at: now(), ...j }); save(); },
};

// Re-renders the screen when the data changes. False until the browser has loaded, so saved orders never clash with the first paint.
export function useHyper() {
  const [ready, setReady] = useState(false), [, bump] = useState(0);
  useEffect(() => { setReady(true); const f = () => bump((n) => n + 1); subs.add(f); return () => { subs.delete(f); }; }, []);
  return ready;
}

export const inr = (n: number) => "₹" + Number(n).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const dt = (s: string) => new Date(s).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
export const volWt = (o: { l: number; w: number; h: number }) => (o.l * o.w * o.h) / CONFIG.volumetricDivisor;
export const charged = (o: { weight: number; l: number; w: number; h: number }) => +Math.max(o.weight || 0, volWt(o) || 0).toFixed(2);

// The form and the CSV import share this. Keys match the form field names.
export function validate(o: Draft) {
  const e: Record<string, string> = {};
  for (const [k, label] of [["sender", "Pickup"], ["receiver", "Drop"]] as const) {
    if (!o[k].name) e[k + "Name"] = label + " contact name is required";
    if (!/^[6-9]\d{9}$/.test(o[k].phone)) e[k + "Phone"] = label + " mobile must be a valid 10-digit number";
    if (!o[k].address) e[k + "Address"] = label + " address is required";
  }
  if (!CONFIG.packageTypes.includes(o.type)) e.type = "Select a valid package type";
  if (!(o.amount > 0)) e.amount = "Enter a package amount above 0";
  if (!(o.weight > 0)) e.weight = "Enter a weight above 0";
  else if (o.weight > CONFIG.maxWeightKg) e.weight = `Weight can't be more than ${CONFIG.maxWeightKg} kg`;
  if ([o.l, o.w, o.h].some((n) => !(n >= 0))) e.l = "Dimensions must be 0 or more";
  else if (volWt(o) > CONFIG.maxWeightKg) e.l = `Volumetric weight is ${volWt(o).toFixed(2)} kg; the limit is ${CONFIG.maxWeightKg} kg`;
  if (o.pay !== "Prepaid" && !(o.pay === "COD" && CONFIG.codEnabled)) e.pay = "This payment mode is not available";
  return e;
}

/* ---------- CSV ---------- */
export const CSV_COLS = ["sender_name", "sender_phone", "sender_address", "receiver_name", "receiver_phone", "receiver_address", "package_type", "package_amount", "weight_kg", "length_cm", "width_cm", "height_cm", "payment", "channel_order_id"];
export const CSV_SAMPLE = ["Sender Name", "9000000001", "Pickup address, City", "Receiver Name", "9000000002", "Drop address, City", "Documents", 500, 2, 10, 10, 10, "Prepaid", "WEB-1"];
function parseCsv(t: string) {
  const rows: string[][] = []; let r: string[] = [], c = "", q = false; t = t.replace(/^\uFEFF/, "");
  for (let i = 0; i < t.length; i++) { const ch = t[i];
    if (q) { if (ch === '"' && t[i + 1] === '"') { c += '"'; i++; } else if (ch === '"') q = false; else c += ch; }
    else if (ch === '"') q = true; else if (ch === ",") { r.push(c); c = ""; }
    else if (ch === "\n") { r.push(c); rows.push(r); r = []; c = ""; } else if (ch !== "\r") c += ch; }
  if (c || r.length) { r.push(c); rows.push(r); }
  return rows.filter((x) => x.some((v) => v.trim()));
}
// Adds every valid row as an unshipped order and records the upload in the Download Center.
export function importCsv(text: string, name: string) {
  const rows = parseCsv(text), head = (rows.shift() || []).map((h) => h.trim().toLowerCase()), missing = CSV_COLS.filter((c) => !head.includes(c));
  if (missing.length) return { missing, ok: 0, errors: [] as string[] };
  const errors: string[] = []; let ok = 0;
  rows.forEach((r, i) => { const g = (c: string) => (r[head.indexOf(c)] || "").trim();
    const o: Draft = { sender: { name: g("sender_name"), phone: g("sender_phone"), address: g("sender_address") }, receiver: { name: g("receiver_name"), phone: g("receiver_phone"), address: g("receiver_address") },
      type: g("package_type"), amount: +g("package_amount"), weight: +g("weight_kg"), l: +g("length_cm"), w: +g("width_cm"), h: +g("height_cm"), pay: g("payment"), channelId: g("channel_order_id") };
    const e = Object.values(validate(o)); if (e.length) errors.push(`Row ${i + 2}: ${e.join("; ")}`); else { Store.add(o); ok++; } });
  Store.addJob({ name, total: rows.length, errors: errors.length, ok });
  return { missing, ok, errors };
}
export function downloadCsv(name: string, rows: (string | number)[][]) {
  // The leading apostrophe stops spreadsheets from running cell text as a formula.
  const cell = (v: string | number) => { let s = String(v ?? ""); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\uFEFF" + rows.map((r) => r.map(cell).join(",")).join("\r\n")], { type: "text/csv" }));
  a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
