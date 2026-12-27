"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Calculator, CircleCheck, IndianRupee, Package, Plus, TriangleAlert, Truck, PackageCheck } from "lucide-react";
import { partner } from "@/lib/brand";
import { cities } from "@/lib/data";
import { Unit, volumetric } from "@/lib/rates";
import PickupDesk from "./PickupDesk";
import { carriers, FRANCHISE_MARGIN, modes } from "./QuickBook";

// The dashboard only reports: numbers for the chosen period, pickups, follow-ups and a quick rate check.
// Booking lives on its own page, opened with the New booking button. All figures are samples until the API is connected.
const periods = ["Today", "Yesterday", "This week", "This month"], versus = ["vs yesterday", "vs day before", "vs last week", "vs last month"];
const kpis = [
  { label: "Booked", icon: Package, tone: "blue", n: [5, 5, 31, 128], d: [0, 25, 12, 9], to: "/all-orders" },
  { label: "Picked up", icon: PackageCheck, tone: "green", n: [2, 4, 27, 119], d: [-50, 33, 8, 11], to: "/pickup-requests" },
  { label: "In transit", icon: Truck, tone: "amber", n: [9, 8, 14, 22], d: [13, 0, 17, 5], to: "/all-orders" },
  { label: "Delivered", icon: CircleCheck, tone: "green", n: [4, 6, 21, 97], d: [-33, 20, 5, 14], to: "/all-orders" },
  { label: "NDR", icon: TriangleAlert, tone: "red", n: [1, 0, 2, 5], d: [0, 0, 0, -17], to: "/ndr-orders", bad: true },
];
// Booking revenue = what customers paid for bookings in the period (GST included). Earned = the franchise's 1% share of it.
const revenue = { n: [23000, 17750, 123250, 515000], d: [30, 4, 15, 12], bars: [[14200, 18900, 9600, 21400, 16800, 17750, 23000], [12100, 14200, 18900, 9600, 21400, 16800, 17750], [98400, 104300, 91800, 112600, 107200, 118900, 123250], [402000, 438500, 421000, 467300, 455800, 489600, 515000]], unit: ["Last 7 days", "7 days to yesterday", "Last 7 weeks", "Last 7 months"] };
const journey: [string, string, number[]][] = [["Booked", "#23408e", [5, 5, 31, 128]], ["Manifested", "#3b82f6", [3, 5, 29, 124]], ["In transit", "#f05a25", [9, 8, 14, 22]], ["Out for delivery", "#d97706", [2, 3, 6, 9]], ["Delivered", "#0b7a55", [4, 6, 21, 97]]];
const rupee = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

function RateCheck() {
  const [f, setF] = useState({ from: "411001", to: "400001", kg: "100", q: "5", l: "", b: "", h: "" }), [unit, setUnit] = useState<Unit>("CM");
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const a = cities.find((c) => c.pin === f.from), b = cities.find((c) => c.pin === f.to), boxes = Math.max(1, +f.q || 1);
  const vol = Math.round(volumetric([{ l: +f.l || 0, w: +f.b || 0, h: +f.h || 0, q: boxes }], unit) * 100) / 100, bill = Math.max(+f.kg || 0, vol);
  const zone = a && b ? (a.city === b.city ? 0 : a.state === b.state ? 1 : 2) : 2;
  const all = a && b && bill > 0 ? carriers.filter((c) => c.mode !== "courier" || boxes === 1).map((c) => ({ ...c, total: Math.round(c.kg * bill * [0.7, 0.85, 1][zone]), eta: c.days[zone] })).sort((x, y) => x.total - y.total) : [];
  return (
    <section className="db-card db-rate">
      <header><div><h2>Rate and volumetric check</h2><p>Quick answer for a caller. Open New booking to book it.</p></div><Link href="/freight-calculator" className="db-link">Full calculator <ArrowRight size={13} /></Link></header>
      <div className="grid">
        <label>Pickup<select value={f.from} onChange={set("from")}>{cities.map((c) => <option key={c.pin} value={c.pin}>{c.city} · {c.pin}</option>)}</select></label>
        <label>Delivery<select value={f.to} onChange={set("to")}>{cities.map((c) => <option key={c.pin} value={c.pin}>{c.city} · {c.pin}</option>)}</select></label>
        <label>Weight (kg)<input value={f.kg} onChange={set("kg")} inputMode="decimal" /></label>
        <label>Boxes<input value={f.q} onChange={set("q")} inputMode="numeric" /></label>
        <div className="dims"><span>Box size<span className="units" role="group" aria-label="Unit">{(["CM", "IN", "FT"] as Unit[]).map((u) => <button type="button" key={u} className={u === unit ? "on" : ""} aria-pressed={u === unit} onClick={() => setUnit(u)}>{u}</button>)}</span></span>
          <div><input value={f.l} onChange={set("l")} inputMode="decimal" placeholder="L" aria-label="Length" /><i>×</i><input value={f.b} onChange={set("b")} inputMode="decimal" placeholder="B" aria-label="Breadth" /><i>×</i><input value={f.h} onChange={set("h")} inputMode="decimal" placeholder="H" aria-label="Height" /></div></div>
        <div className="db-wts"><span><small>Actual</small><b>{+f.kg || 0} kg</b></span><span><small>Volumetric</small><b>{vol > 0 ? vol + " kg" : "—"}</b></span><span className="hot"><small>You pay for</small><b>{bill} kg</b></span></div>
      </div>
      <ul>{all.slice(0, 3).map((r, i) => { const m = modes.find((x) => x.id === r.mode)!; return <li key={r.id} style={{ borderLeftColor: m.color }}><m.icon size={16} style={{ color: m.color }} aria-hidden="true" /><span><b>{r.name}{i === 0 && <em>Cheapest</em>}</b><small>{m.label} · {r.eta}</small></span><strong>{rupee(r.total)}<small>₹{(r.total / bill).toFixed(2)}/kg · GST incl.</small></strong></li>; })}
        {!all.length && <li className="none">Enter the weight to see prices.</li>}</ul>
      {all.length > 0 && <Link className="db-book" href={`/create-order?from=${f.from}&to=${f.to}&kg=${Math.round(+f.kg || bill)}&boxes=${boxes}${vol > 0 ? `&l=${f.l}&b=${f.b}&h=${f.h}&u=${unit}` : ""}`}>See all {all.length} prices and book <ArrowRight size={15} /></Link>}
    </section>
  );
}

export default function Dashboard() {
  const [p, setP] = useState(0), top = Math.max(...journey.map((j) => j[2][p]), 1);
  return (
    <div className="db">
      <div className="db-head">
        <div><small>Dashboard</small><h1>{partner.name}</h1><p>JDAC Franchise {partner.city} · {periods[p]}</p></div>
        <div className="db-seg" role="group" aria-label="Period">{periods.map((x, i) => <button type="button" key={x} className={i === p ? "on" : ""} aria-pressed={i === p} onClick={() => setP(i)}>{x}</button>)}</div>
        <Link href="/freight-calculator" className="db-ghost"><Calculator size={16} />Freight calculator</Link>
        <Link href="/create-order" className="db-new"><Plus size={18} strokeWidth={2.6} />New booking</Link>
      </div>
      <div className="db-kpis">
        <Link href="/passbook" className="db-rev"><div><small>Booking revenue · {periods[p]}</small><b>{rupee(revenue.n[p])}</b><i>{revenue.d[p] > 0 ? "+" : ""}{revenue.d[p]}% {versus[p]}</i></div>
          <div className="bars" role="img" aria-label={`${revenue.unit[p]} revenue trend`}>{revenue.bars[p].map((v, i, all) => <span key={i} className={i === all.length - 1 ? "now" : ""} style={{ height: Math.max(12, (v / Math.max(...all)) * 100) + "%" }} />)}<em>{revenue.unit[p]}</em></div>
          <p><span><IndianRupee size={12} />You earned ({FRANCHISE_MARGIN * 100}%) <strong>{rupee(revenue.n[p] * FRANCHISE_MARGIN)}</strong></span><span>{kpis[0].n[p]} bookings</span><span>Avg {rupee(revenue.n[p] / Math.max(1, kpis[0].n[p]))} per booking</span></p></Link>
        {kpis.map((k) => { const d = k.d[p], good = k.bad ? d <= 0 : d >= 0; return <Link href={k.to} key={k.label} className="db-kpi"><span className={"ico " + k.tone}><k.icon size={17} /></span><b>{k.n[p]}</b><small>{k.label}</small><i className={d === 0 ? "" : good ? "up" : "down"}>{d === 0 ? "No change" : `${d > 0 ? "+" : ""}${d}%`} {versus[p]}</i></Link>; })}</div>
      <PickupDesk />
      <div className="db-two">
        <RateCheck />
        <section className="db-card">
          <header><div><h2>Shipment journey</h2><p>Where {periods[p].toLowerCase()}'s shipments stand</p></div><Link href="/all-orders" className="db-link">All orders <ArrowRight size={13} /></Link></header>
          <ul className="db-journey">{journey.map(([l, c, v]) => <li key={l}><span>{l}</span><div><i style={{ width: Math.max(4, (v[p] / top) * 100) + "%", background: c }} /></div><b>{v[p]}</b></li>)}</ul>
        </section>
      </div>
    </div>
  );
}
