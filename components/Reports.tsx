"use client";
import { useState } from "react";
import { Download } from "lucide-react";
import { allPast, type Past } from "@/lib/samples";
import { FRANCHISE_MARGIN, modes } from "./QuickBook";

// One reports page for the franchise: what was booked, what it earned, and how customers, transporters and routes performed.
// Every figure is computed from the same order list, so the tabs always agree with each other. Sample orders: connect to the reports API.
const TODAY = Date.UTC(2026, 11, 27), DAY = 864e5, rupee = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");
const periods: [string, number][] = [["Last 7 days", 7], ["Last 30 days", 30], ["Last 90 days", 90], ["All time", 9999]];
const tabs = ["Overview", "Customers", "Transporters", "Routes", "Returns"] as const;
type Group = { key: string; n: number; revenue: number; kg: number; delivered: number; returned: number; days: number; stars: number; rated: number };
const group = (list: Past[], by: (o: Past) => string) => Object.values(list.reduce<Record<string, Group>>((m, o) => {
  const g = (m[by(o)] ??= { key: by(o), n: 0, revenue: 0, kg: 0, delivered: 0, returned: 0, days: 0, stars: 0, rated: 0 });
  g.n++; g.revenue += o.amount; g.kg += o.kg; if (o.status === "Delivered") { g.delivered++; g.days += o.days; } if (o.status === "Returned") g.returned++; if (o.rating) { g.stars += o.rating; g.rated++; } return m;
}, {})).sort((a, b) => b.revenue - a.revenue);

export default function Reports() {
  const [p, setP] = useState(1), [tab, setTab] = useState<(typeof tabs)[number]>("Overview");
  const list = allPast.filter((o) => TODAY - o.ts <= periods[p][1] * DAY), revenue = list.reduce((n, o) => n + o.amount, 0), delivered = list.filter((o) => o.status === "Delivered"), returned = list.filter((o) => o.status === "Returned");
  const closed = delivered.length + returned.length, avgDays = delivered.length ? delivered.reduce((n, o) => n + o.days, 0) / delivered.length : 0;
  const tiles: [string, string, string][] = [["Bookings", String(list.length), `${list.reduce((n, o) => n + o.kg, 0).toLocaleString("en-IN")} kg moved`], ["Booking revenue", rupee(revenue), list.length ? `Avg ${rupee(revenue / list.length)} per booking` : "No bookings"], ["You earned", rupee(revenue * FRANCHISE_MARGIN), `${FRANCHISE_MARGIN * 100}% of freight`],
    ["Delivered", closed ? Math.round((delivered.length / closed) * 100) + "%" : "—", `${delivered.length} of ${closed} closed shipments`], ["Average delivery", avgDays ? avgDays.toFixed(1) + " days" : "—", "Booking to delivery"], ["Returned", String(returned.length), closed ? `${Math.round((returned.length / closed) * 100)}% of closed shipments` : ""]];
  // Trend: the period cut into 7 equal slices, oldest first.
  const span = Math.min(periods[p][1], 180), slice = span / 7, trend = Array.from({ length: 7 }, (_, i) => { const from = TODAY - (7 - i) * slice * DAY, to = from + slice * DAY, part = allPast.filter((o) => o.ts > from && o.ts <= to); return { label: new Date(to).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" }), n: part.length, revenue: part.reduce((n, o) => n + o.amount, 0) }; }), peak = Math.max(1, ...trend.map((t) => t.revenue));
  const byMode = group(list, (o) => o.mode), byPay = group(list, (o) => o.pay), byCust = group(list, (o) => o.cust), byCarrier = group(list, (o) => o.carrier), byRoute = group(list, (o) => `${o.from.city} → ${o.to.city}`), top = Math.max(1, byMode[0]?.revenue ?? 1);
  const cols: Record<string, [string, (g: Group) => string][]> = {
    Customers: [["Customer", (g) => g.key], ["Bookings", (g) => String(g.n)], ["Weight", (g) => g.kg.toLocaleString("en-IN") + " kg"], ["Revenue", (g) => rupee(g.revenue)], ["You earned", (g) => rupee(g.revenue * FRANCHISE_MARGIN)], ["Share", (g) => Math.round((g.revenue / Math.max(1, revenue)) * 100) + "%"]],
    Transporters: [["Transporter", (g) => g.key], ["Bookings", (g) => String(g.n)], ["Revenue", (g) => rupee(g.revenue)], ["Avg delivery", (g) => (g.delivered ? (g.days / g.delivered).toFixed(1) + " days" : "—")], ["Returned", (g) => String(g.returned)], ["Rating", (g) => (g.rated ? `★ ${(g.stars / g.rated).toFixed(1)} (${g.rated})` : "—")]],
    Routes: [["Route", (g) => g.key], ["Bookings", (g) => String(g.n)], ["Weight", (g) => g.kg.toLocaleString("en-IN") + " kg"], ["Revenue", (g) => rupee(g.revenue)], ["Avg delivery", (g) => (g.delivered ? (g.days / g.delivered).toFixed(1) + " days" : "—")], ["Per kg", (g) => "₹" + (g.revenue / Math.max(1, g.kg)).toFixed(2)]],
  };
  const rows = tab === "Customers" ? byCust : tab === "Transporters" ? byCarrier : byRoute;
  const download = () => {
    const head = tab === "Overview" || tab === "Returns" ? ["Order", "AWB", "Date", "Customer", "From", "To", "Receiver", "Kg", "Boxes", "Transporter", "Mode", "Amount", "Payment", "Status"] : cols[tab].map((c) => c[0]);
    const body = tab === "Overview" || tab === "Returns" ? (tab === "Returns" ? returned : list).map((o) => [o.no, o.awb, o.date, o.cust, o.from.city, o.to.city, o.to.label, o.kg, o.boxes, o.carrier, o.mode, o.amount, o.pay, o.status]) : rows.map((g) => cols[tab].map((c) => c[1](g)));
    const csv = [head, ...body].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n"), a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv" })); a.download = `jdac-${tab.toLowerCase()}-${periods[p][0].toLowerCase().replace(/\s/g, "-")}.csv`; a.click(); URL.revokeObjectURL(a.href);
  };
  return (
    <div className="rp">
      <div className="rp-head"><div><h1>Reports</h1><p>{periods[p][0]} · {list.length} bookings</p></div>
        <div className="rp-seg" role="group" aria-label="Period">{periods.map(([l], i) => <button type="button" key={l} className={i === p ? "on" : ""} aria-pressed={i === p} onClick={() => setP(i)}>{l}</button>)}</div>
        <button type="button" className="rp-dl" onClick={download}><Download size={15} />Download {tab.toLowerCase()} (Excel)</button></div>
      <div className="rp-tiles">{tiles.map(([l, v, note]) => <div key={l}><small>{l}</small><b>{v}</b><i>{note}</i></div>)}</div>
      <div className="rp-tabs" role="tablist">{tabs.map((t) => <button type="button" key={t} role="tab" aria-selected={tab === t} className={tab === t ? "on" : ""} onClick={() => setTab(t)}>{t}</button>)}</div>
      {tab === "Overview" && <div className="rp-grid">
        <section className="rp-card wide"><h2>Revenue trend</h2><div className="rp-trend">{trend.map((t) => <div key={t.label}><b>{t.revenue ? rupee(t.revenue) : "—"}</b><span><i style={{ height: Math.max(3, (t.revenue / peak) * 100) + "%" }} /></span><small>{t.label}</small><em>{t.n} bookings</em></div>)}</div></section>
        <section className="rp-card"><h2>By mode</h2><ul className="rp-bars">{byMode.map((g) => { const m = modes.find((x) => x.label === g.key); return <li key={g.key}><span>{g.key}</span><div><i style={{ width: Math.max(3, (g.revenue / top) * 100) + "%", background: m?.color ?? "#23408e" }} /></div><b>{rupee(g.revenue)}</b><small>{g.n} bookings</small></li>; })}</ul></section>
        <section className="rp-card"><h2>By freight payment</h2><ul className="rp-bars">{byPay.map((g) => <li key={g.key}><span>{g.key}</span><div><i style={{ width: Math.max(3, (g.revenue / Math.max(1, byPay[0].revenue)) * 100) + "%" }} /></div><b>{rupee(g.revenue)}</b><small>{g.n} bookings</small></li>)}</ul></section>
        <section className="rp-card"><h2>Top customers</h2><ol className="rp-top">{byCust.slice(0, 5).map((g) => <li key={g.key}><span>{g.key}</span><b>{rupee(g.revenue)}</b><small>{g.n} bookings</small></li>)}</ol></section>
        <section className="rp-card"><h2>Top routes</h2><ol className="rp-top">{byRoute.slice(0, 5).map((g) => <li key={g.key}><span>{g.key}</span><b>{rupee(g.revenue)}</b><small>{g.n} bookings</small></li>)}</ol></section>
      </div>}
      {(tab === "Customers" || tab === "Transporters" || tab === "Routes") && <section className="rp-card"><div className="rp-table" tabIndex={0}><table><thead><tr>{cols[tab].map(([h]) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((g) => <tr key={g.key}>{cols[tab].map(([h, f]) => <td key={h}>{f(g)}</td>)}</tr>)}{!rows.length && <tr><td colSpan={6} className="none">No bookings in this period.</td></tr>}</tbody></table></div></section>}
      {tab === "Returns" && <section className="rp-card"><div className="rp-table" tabIndex={0}><table><thead><tr>{["Order", "Date", "Customer", "Route", "Receiver", "Transporter", "Amount"].map((h) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>{returned.map((o) => <tr key={o.awb}><td>{o.no}<small>{o.awb}</small></td><td>{o.date}</td><td>{o.cust}</td><td>{o.from.city} → {o.to.city}</td><td>{o.to.label}</td><td>{o.carrier}</td><td>{rupee(o.amount)}</td></tr>)}{!returned.length && <tr><td colSpan={7} className="none">No returned shipments in this period.</td></tr>}</tbody></table></div></section>}
    </div>
  );
}
