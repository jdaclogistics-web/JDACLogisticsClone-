// Sample COD ledger from the franchise's point of view. JDAC collects COD from the receiver and pays it to the CUSTOMER's bank directly;
// the franchise never holds this money, it only tracks whether its customers have been paid. Replace with the COD remittance API.
import { allPast, dayText, type Past } from "./samples";
import { sellers } from "./data";

export type CodRow = { o: Past; amt: number; delivered: number; state: "Paid" | "Due" | "Overdue"; paidOn: string; utr: string; age: number };
const TODAY = Date.UTC(2026, 11, 27), DAY = 864e5;
export const codRows: CodRow[] = allPast.filter((o, i) => o.status === "Delivered" && i % 3 === 0).map((o) => {
  const delivered = o.ts + o.days * DAY, age = Math.max(0, Math.round((TODAY - delivered) / DAY)), paid = age > 10, amt = Math.max(500, Math.round((o.value * 0.6) / 50) * 50);
  return { o, amt, delivered, age, state: paid ? "Paid" : age > 7 ? "Overdue" : "Due", paidOn: paid ? dayText(delivered + 6 * DAY) : "", utr: paid ? "UTR" + String(delivered).slice(2, 11) : "" };
});
export const codByCustomer = sellers.map((c) => {
  const rows = codRows.filter((r) => r.o.cust === c.company).sort((a, b) => b.delivered - a.delivered), sum = (st: (r: CodRow) => boolean) => rows.filter(st).reduce((n, r) => n + r.amt, 0);
  return { c, rows, collected: sum(() => true), paid: sum((r) => r.state === "Paid"), due: sum((r) => r.state !== "Paid"), overdue: sum((r) => r.state === "Overdue"), oldest: Math.max(0, ...rows.filter((r) => r.state !== "Paid").map((r) => r.age)) };
}).filter((x) => x.rows.length).sort((a, b) => b.due - a.due);

// Remittance batches: one payout from JDAC to one customer's bank. Paid batches carry the bank reference; a pending batch shows when it is expected.
export const codBatches = (() => { const m = new Map<string, CodRow[]>(); codRows.forEach((r) => { const k = r.o.cust + "|" + (r.paidOn || "pending"); m.set(k, [...(m.get(k) ?? []), r]); });
  return [...m.entries()].map(([k, rows], i) => { const paid = !!rows[0].paidOn, amt = rows.reduce((n, r) => n + r.amt, 0), first = Math.min(...rows.map((r) => r.delivered)), at = paid ? first + 6 * DAY : first + 7 * DAY;
    return { ref: String(350000 + ((first / DAY) % 9000 | 0) * 3 + i), cust: k.split("|")[0], rows, amt, charge: 0, net: amt, at, date: dayText(at), paid, late: !paid && at < TODAY, utr: paid ? rows[0].utr : "" }; }).sort((a, b) => b.at - a.at); })();
export const nextCod = codBatches.filter((b) => !b.paid && !b.late).sort((a, b) => a.at - b.at)[0];
