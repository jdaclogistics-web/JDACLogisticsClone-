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
