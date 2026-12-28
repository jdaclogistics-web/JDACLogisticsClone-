// Pickups the franchise has booked. The franchise only WATCHES them: the transporter (vendor side) marks a pickup as done.
// Sample data: pending pickups below, picked-up ones are the sample orders that have moved past "Booked". Replace with the pickup API.
import { sellers } from "./data";
import { allPast, bookOf } from "./samples";

export type Pending = { no: string; s: number; from: string; to: string; kg: number; boxes: number; mode: string; carrier: string; age: number; day: string; eway: string };
export const pendingSeed: Pending[] = [
  { no: "#00652", s: 1, from: "Pune", to: "Surat", kg: 120, boxes: 6, mode: "Surface", carrier: "Delhivery", age: 0, day: "Today", eway: "" },
  { no: "#00651", s: 0, from: "Nashik", to: "Mumbai", kg: 50, boxes: 2, mode: "Surface", carrier: "Ekart LTL", age: 0, day: "Today", eway: "2815 4410 9023" },
  { no: "#00650", s: 10, from: "Hyderabad", to: "Pune", kg: 18, boxes: 1, mode: "Courier", carrier: "DTDC", age: 0, day: "Tomorrow", eway: "" },
  { no: "#00647", s: 5, from: "Panaji", to: "New Delhi", kg: 240, boxes: 9, mode: "Surface", carrier: "DP World", age: 1, day: "Today", eway: "3310 2207 5518" },
  { no: "#00645", s: 3, from: "Surat", to: "Jaipur", kg: 75, boxes: 3, mode: "Surface", carrier: "XB", age: 2, day: "Today", eway: "" },
  { no: "#00641", s: 7, from: "Ahmedabad", to: "Indore", kg: 32, boxes: 2, mode: "Surface", carrier: "TCI Express", age: 3, day: "Today", eway: "1904 6632 1187" },
  { no: "#00633", s: 8, from: "New Delhi", to: "Kochi", kg: 410, boxes: 14, mode: "Surface", carrier: "Gati", age: 5, day: "Today", eway: "" },
  { no: "#00619", s: 4, from: "Indore", to: "Bengaluru", kg: 60, boxes: 4, mode: "Surface", carrier: "Delhivery", age: 9, day: "Today", eway: "2207 9914 3350" },
];
export const pickedUp = allPast.filter((o) => o.status !== "Booked");
export const pickupTotals = { pending: pendingSeed.length, done: pickedUp.length, all: pendingSeed.length + pickedUp.length, late: pendingSeed.filter((p) => p.age > 3).length };
export const pickupAddress = (p: Pending) => { const c = sellers[p.s], a = bookOf(c.company).find((x) => x.kind === "pickup" && x.city === p.from) ?? bookOf(c.company)[0]; return a ? `${a.address}, ${a.city} ${a.pin}` : `${c.address}, ${c.city} ${c.pin}`; };

// Sample AWB for a pending pickup, made from its order number until the transporter API returns the real one.
export const awbOf = (no: string) => "JD70" + String((+no.replace(/\D/g, "") * 178931) % 100000000).padStart(8, "0");
