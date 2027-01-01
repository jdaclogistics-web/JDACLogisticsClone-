// Sample data for the NDR, weight, billing, KYC and support screens, all built from the same sample orders so every page agrees.
// Everything is limited to THIS franchise's own bookings and customers. Replace each list with its API call.
import { sellers } from "./data";
import { allPast, dayText, type Past } from "./samples";

export const rupee = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");
export const csv = (name: string, rows: (string | number)[][]) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n")], { type: "text/csv" })); a.download = name + ".csv"; a.click(); URL.revokeObjectURL(a.href); };
const DAY = 864e5;

// ---- NDR: deliveries that failed and need a decision
export type NdrState = "Need action" | "Action taken" | "Return advised" | "Resolved";
const reasons = ["Receiver not available", "Address incomplete", "Receiver refused the parcel", "Premises closed", "Receiver's phone not reachable"];
export const ndrSeed = allPast.filter((o, i) => o.status === "Returned" || (o.status === "In transit" && i % 2 === 0) || (o.status === "Delivered" && i % 19 === 0)).slice(0, 12).map((o, i) => {
  const state: NdrState = o.status === "Returned" || o.status === "Delivered" ? "Resolved" : i % 4 === 3 ? "Return advised" : i % 4 === 2 ? "Action taken" : "Need action";
  return { o, reason: reasons[i % reasons.length], attempts: state === "Return advised" ? 3 : 1 + (i % 2), last: dayText(o.ts + (2 + (i % 3)) * DAY), state, action: state === "Action taken" ? "Re-attempt asked" : state === "Resolved" ? (o.status === "Returned" ? "Returned to sender" : "Delivered on re-attempt") : "" };
});
export type NdrCase = (typeof ndrSeed)[number];

// ---- Weight discrepancies: the transporter weighed more than what was booked. JDAC (admin) posts the case with the transporter's proof;
// a booking franchise raises it with its customer and collects the difference.
export type WState = "New" | "Customer informed" | "Paid" | "Disputed";
const notes = ["Re-weighed at the origin hub on a calibrated scale.", "Volumetric weight applied: box size is larger than declared.", "Two boxes were heavier than the declared weight.", "Weighed again at the destination hub before delivery."];
export const weightSeed = allPast.filter((o, i) => o.status !== "Booked" && i % 9 === 2).slice(0, 11).map((o, i) => {
  const charged = Math.round(o.kg * (1.1 + (i % 4) * 0.07)), extra = Math.round(((charged - o.kg) * o.amount) / o.kg), side = 30 + (i % 4) * 8;
  return { o, applied: o.kg, charged, extra, state: (["New", "New", "Customer informed", "Paid", "Disputed"] as WState[])[i % 5], on: dayText(o.ts + 2 * DAY), left: 6 - (i % 5), note: notes[i % notes.length], dims: `${side + 20} × ${side} × ${side - 6} cm`, proof: ["Weighing photo", "Box size photo", ...(i % 2 ? ["Weight sheet"] : [])] };
});
export type WRow = (typeof weightSeed)[number];

// ---- Billing
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const invoices = (() => {
  const m = new Map<string, { cust: string; mobile: string; y: number; mo: number; orders: Past[] }>();
  allPast.forEach((o) => { const d = new Date(o.ts), k = o.cust + d.getUTCFullYear() + d.getUTCMonth(); if (!m.has(k)) m.set(k, { cust: o.cust, mobile: o.mobile, y: d.getUTCFullYear(), mo: d.getUTCMonth(), orders: [] }); m.get(k)!.orders.push(o); });
  return [...m.values()].sort((a, b) => b.y * 12 + b.mo - (a.y * 12 + a.mo) || a.cust.localeCompare(b.cust)).map((g, i) => {
    const total = g.orders.reduce((n, o) => n + o.amount, 0), current = g.y === 2026 && g.mo === 11;
    return { no: `2026-27/${String(140 - i).padStart(4, "0")}`, cust: g.cust, mobile: g.mobile, period: `${MON[g.mo]} ${g.y}`, date: current ? "Open · billed on 1 Jan" : `1 ${MON[(g.mo + 1) % 12]} ${g.mo === 11 ? g.y + 1 : g.y}`, orders: g.orders, total, taxable: total / 1.18, gst: total - total / 1.18, state: current ? "Open" : i % 6 === 4 ? "Unpaid" : "Paid" };
  });
})();
export type Bill = (typeof invoices)[number];
export const recharges = [[1, "Razorpay · UPI", 5000, "Success"], [3, "Razorpay · UPI", 2000, "Success"], [6, "NEFT", 10000, "Success"], [9, "Razorpay · Card", 3000, "Failed"], [12, "Razorpay · UPI", 3000, "Success"], [17, "NEFT", 15000, "Success"], [23, "Razorpay · UPI", 2500, "Success"], [31, "Razorpay · UPI", 4000, "Success"]].map(([ago, mode, amt, state], i) => ({ date: dayText(Date.UTC(2026, 11, 27) - (ago as number) * DAY), mode: mode as string, amt: amt as number, state: state as string, txn: "TXN" + (88213045 - i * 7919), utr: (state as string) === "Success" ? "UTR" + (630112458790 - i * 104729) : "" }));

// ---- KYC: the documents JDAC asks a customer for (as on the existing KYC request screen)
export const KYC_DOCS = ["PAN card", "Aadhaar front", "Aadhaar back", "GSTIN certificate", "Udyam certificate (optional)"];
const KYC = ["Verified", "Verified", "Pending", "Verified", "Pending", "Verified", "Not started", "Verified", "Verified", "Pending", "Verified"];
export const kycOf = (i: number) => { const state = KYC[i] ?? "Pending"; return { state, have: KYC_DOCS.map((_, d) => (state === "Verified" ? d < 4 : state === "Pending" ? d < 3 : false)) }; };
export const kycRows = sellers.map((c, i) => ({ c, ...kycOf(i) }));

// ---- Support tickets: what a franchise may need JDAC for, grouped so the right team gets it. needsAwb = the ticket must name a shipment.
export const TICKET_TYPES: [group: string, needsAwb: boolean, reasons: string[]][] = [
  ["Pickup", true, ["Pickup not done", "Pickup delayed", "Change pickup date", "Cancel the pickup", "Pickup person asked for extra money"]],
  ["Delivery", true, ["Delivery delayed", "Delivered to the wrong person", "Need proof of delivery", "Shipment stuck in transit"]],
  ["NDR / return", true, ["Change receiver phone or address", "Ask for re-attempt", "Return to sender", "Return not received back"]],
  ["Damage or loss", true, ["Parcel damaged", "Items missing", "Parcel lost", "Insurance claim"]],
  ["Weight discrepancy", true, ["Dispute the charged weight", "Proof not attached", "Extra charge already paid"]],
  ["Billing and wallet", false, ["Recharge not showing", "Wrong charge on a shipment", "Refund for a cancelled booking", "Invoice correction", "Earnings or withdrawal"]],
  ["Customer and KYC", false, ["KYC not approved", "Change customer details", "Customer cannot log in"]],
  ["Panel problem", false, ["Something is not working", "Rate not showing for a pincode", "Label or LR not opening"]],
  ["Other", false, ["Something else"]],
];
export type Msg = { by: "You" | "JDAC"; text: string; at: string };
export type Ticket = { no: string; group: string; reason: string; awb: string; cust: string; state: "Open" | "In progress" | "Resolved"; on: string; thread: Msg[] };
const T0 = Date.UTC(2026, 11, 27);
export const ticketSeed: Ticket[] = ([["TKT-2041", 0, 0, 0, "Open", 1, [["You", "Pickup was booked for yesterday. Nobody came and the customer is calling."]]],
  ["TKT-2036", 4, 0, 4, "In progress", 3, [["You", "Customer says the boxes were weighed at pickup at 50 kg. Charged weight is far higher."], ["JDAC", "We have asked the transporter for the weighing photo. You will get an update within 24 working hours."]]],
  ["TKT-2029", 3, 0, 10, "In progress", 6, [["You", "Outer box torn and two pieces broken. Photos attached."], ["JDAC", "Claim raised with the transporter. Please share the invoice copy and the receiver's remark on the delivery slip."], ["You", "Invoice copy shared. Receiver wrote 'box damaged' on the slip."]]],
  ["TKT-2017", 5, 0, 2, "Resolved", 12, [["You", "Recharged the wallet by UPI. Amount is deducted from my bank but the wallet did not change."], ["JDAC", "The payment was confirmed late by the bank. The amount is now added to your operational wallet."]]],
  ["TKT-2003", 1, 0, 7, "Resolved", 19, [["You", "Shipment is 4 days past the promised date."], ["JDAC", "It was held at the destination hub. Delivered today. Sorry for the delay."]]]] as [string, number, number, number, Ticket["state"], number, [Msg["by"], string][]][]).map(([no, g, r, oi, state, ago, th]) => {
  const o = allPast[oi * 5 + 3], needs = TICKET_TYPES[g][1];
  return { no, group: TICKET_TYPES[g][0], reason: TICKET_TYPES[g][2][r], awb: needs ? o.awb : "", cust: needs ? o.cust : "", state, on: dayText(T0 - ago * DAY), thread: th.map(([by, text], i) => ({ by, text, at: dayText(T0 - Math.max(0, ago - i) * DAY) })) };
});

// ---- Pending payments: pay-after-pickup bookings that are picked up but not paid yet, by customer.
export const dueOrders = allPast.filter((o, i) => o.pay === "Pay after pickup" && o.status !== "Booked" && i % 2 === 0).map((o) => ({ o, age: Math.round((Date.UTC(2026, 11, 27) - o.ts) / DAY) }));
export const dueByCustomer = sellers.map((c) => { const rows = dueOrders.filter((d) => d.o.cust === c.company); return { c, rows, due: rows.reduce((n, d) => n + d.o.amount, 0), oldest: Math.max(0, ...rows.map((d) => d.age)) }; }).filter((x) => x.rows.length).sort((a, b) => b.due - a.due);

// ---- Links put into every message to a customer: the no-login tracking page and the payment link (sample until billing is connected).
export const PAY_LINK = "https://rzp.io/l/sample-link";
export const trackUrl = (awb: string, base: string) => base + "/track/?awb=" + awb;
export const dueMessage = (x: (typeof dueByCustomer)[number], base: string) => [`Namaste ${x.c.contact},`, `${rupee(x.due)} is pending for ${x.rows.length} JDAC ${x.rows.length === 1 ? "shipment" : "shipments"} picked up from you (pay after pickup):`, ...x.rows.slice(0, 6).map((d) => `• ${d.o.no} · ${d.o.from.city} → ${d.o.to.city} · ${rupee(d.o.amount)} · track: ${trackUrl(d.o.awb, base)}`), x.rows.length > 6 ? `• and ${x.rows.length - 6} more` : "", "", `Pay here: ${PAY_LINK}`, "Thank you. JDAC Logistics · www.jdac.in"].filter((l, i, a) => l !== "" || a[i - 1] !== "").join("\n");

// Link to one shipping document (label, LR copy, manifest), no login. The key stops anyone who only knows the AWB from opening a document with addresses on it.
// SAMPLE KEY: it is worked out from the AWB here. On the server it must be a random secret saved with the booking.
export const docKey = (awb: string) => { let h = 2166136261; for (const c of "jdac:" + awb.toUpperCase()) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h.toString(36); };
// One short link per shipment: tracking plus label, LR copy and manifest to view, download or print. On jdac.in this becomes jdac.in/s/<code>.
export const shipUrl = (awb: string, base: string) => `${base}/track/?d=${awb}.${docKey(awb)}`;
// One short link per document, separate from the tracking link. It downloads that document directly.
export const docUrl = (awb: string, kind: string, base: string) => `${base}/d/?${kind === "label" ? "l" : kind === "lr" ? "r" : "m"}=${awb}.${docKey(awb)}`;

// ---- Customer KYC link. SAMPLE: the code is a hash of the mobile so the demo works; the server must issue a random, expiring token per customer.
export const kycCode = (mobile: string) => { let h = 7; for (const ch of mobile.replace(/\D/g, "").slice(-10)) h = (h * 131 + ch.charCodeAt(0)) % 2147483647; return h.toString(36); };
export const kycUrl = (mobile: string, base: string) => `${base}/kyc/?c=${kycCode(mobile)}`;
export const kycAsk = (name: string, url: string) => `*JDAC Logistics · KYC needed*\nNamaste ${name || ""},\nTo keep your bookings moving we need a one-time KYC.\n\n- Individual: any one ID (Aadhaar, driving licence, PAN or voter ID)\n- Company: GST certificate is compulsory, plus one ID of the owner\n- Takes about a minute, confirmed with an OTP\n\nComplete it here:\n${url}\n\nThank you.`;
