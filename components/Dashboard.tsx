"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Bus, Plane, TrainFront, Check, ChevronRight, ClipboardList, Copy, MapPin, Send, CircleCheck, IndianRupee, Package, Plus, TriangleAlert, Truck, PackageCheck } from "lucide-react";
import { partner } from "@/lib/brand";
import { allPast } from "@/lib/samples";
import PickupDesk from "./PickupDesk";
import { FRANCHISE_MARGIN, modes } from "./QuickBook";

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
const revenue = { n: [23000, 17750, 123250, 515000], d: [30, 4, 15, 12] };
const journey: [string, string, number[], typeof Package][] = [["Booked", "#23408e", [5, 5, 31, 128], Package], ["Manifested", "#3b82f6", [3, 5, 29, 124], ClipboardList], ["In transit", "#f05a25", [9, 8, 14, 22], Truck], ["Out for delivery", "#b26a00", [2, 3, 6, 9], MapPin], ["Delivered", "#0b7a55", [4, 6, 21, 97], CircleCheck]];
const rupee = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

// Transporter IDs the customer needs for the e-way bill (Part B). Copied as given by JDAC; keep this list in sync with the main panel.
const transporters: [string, string][] = [["Delhivery", "06AAPCS9575E1ZR"], ["XB", "27AAGCB3904P2ZC"], ["DTDC", "88AAACD8017H1ZX"], ["Bluedart", "27AAACB044L1ZS"], ["DP World", "88AADCD1983D1ZS"], ["Movin", "88AAFCI7460Q1ZW"], ["ECOM", "03AADCE1344F1ZA"], ["Ekart LTL", "07AADCI8374D2ZH"], ["TCI Express", "06AADCT0663J4Z9"], ["Gati", "88AACCA2894D1ZS"]];
function TransporterIds() {
  const [done, setDone] = useState("");
  const copy = (key: string, text: string) => {
    const legacy = () => { const t = document.createElement("textarea"); t.value = text; t.style.cssText = "position:fixed;top:0;left:0;opacity:0"; document.body.appendChild(t); t.select(); try { document.execCommand("copy"); } catch {} t.remove(); };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).catch(legacy); else legacy();
    setDone(key); setTimeout(() => setDone(""), 2000);
  };
  const all = "JDAC Logistics · Transporter IDs for e-way bill\n" + transporters.map(([c, id]) => `${c}: ${id}`).join("\n");
  return (
    <section className="db-card">
      <header><div><h2>Transporter IDs</h2><p>For the customer's e-way bill. Tap to copy.</p></div><a className="db-link wa" href={"https://wa.me/?text=" + encodeURIComponent(all)} target="_blank" rel="noreferrer"><Send size={13} />Share all</a></header>
      <ul className="db-tids">{transporters.map(([c, id]) => <li key={c}><button type="button" onClick={() => copy(c, id)} aria-label={`Copy ${c} transport ID ${id}`}><b>{c}</b><code>{id}</code><i>{done === c ? <Check size={13} /> : <Copy size={13} />}</i></button></li>)}</ul>
    </section>
  );
}
// Volumetric weight by service: size in cm ÷ divisor. Divisors are JDAC's rules (CFT 5, 6 and 10).
const volRules: [string, number, string][] = [["Courier", 5000, "Single box"], ["Cargo", 4500, "Surface, rail, bus"], ["Heavy transport", 2700, "Trucks, full loads"]];
const CM = { CM: 1, IN: 2.54, FT: 30.48 } as const;
function Volumetric() {
  const [f, setF] = useState({ l: "60", b: "40", h: "40", q: "5", kg: "50" }), [unit, setUnit] = useState<keyof typeof CM>("CM");
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const cm3 = (+f.l || 0) * (+f.b || 0) * (+f.h || 0) * CM[unit] ** 3 * Math.max(1, +f.q || 1), kg = +f.kg || 0;
  return (
    <section className="db-card db-vol">
      <header><div><h2>Volumetric weight</h2><p>Length × breadth × height ÷ divisor. You pay for whichever is higher: actual or volumetric.</p></div>
        <span className="units" role="group" aria-label="Unit">{(Object.keys(CM) as (keyof typeof CM)[]).map((u) => <button type="button" key={u} className={u === unit ? "on" : ""} aria-pressed={u === unit} onClick={() => setUnit(u)}>{u}</button>)}</span></header>
      <div className="body"><div className="in"><label>Length<input value={f.l} onChange={set("l")} inputMode="decimal" /></label><i>×</i><label>Breadth<input value={f.b} onChange={set("b")} inputMode="decimal" /></label><i>×</i><label>Height<input value={f.h} onChange={set("h")} inputMode="decimal" /></label><label>Boxes<input value={f.q} onChange={set("q")} inputMode="numeric" /></label><label>Actual kg<input value={f.kg} onChange={set("kg")} inputMode="decimal" /></label></div>
      <ul>{volRules.map(([name, div, note]) => { const v = Math.round((cm3 / div) * 100) / 100, pay = Math.max(kg, v); return <li key={name} className={v > kg ? "hot" : ""}><b>{name}</b><small>{note} · ÷ {div}</small><span>Volumetric <strong>{v} kg</strong></span><em>You pay for {pay} kg</em></li>; })}</ul></div>
    </section>
  );
}
// Service adverts, rotating. Each opens New booking.
const ads = [
  { icon: TrainFront, title: "Train cargo", text: "Lowest per-kg price for heavy loads between metros", cta: "Book train", bg: "linear-gradient(135deg, #0f8f6c, #16a37b)" },
  { icon: Bus, title: "Bus cargo", text: "Overnight intercity parcels, delivered next morning", cta: "Book bus", bg: "linear-gradient(135deg, #6427c9, #7c3aed)" },
  { icon: Plane, title: "Air cargo", text: "Same-day and next-day delivery for urgent shipments", cta: "Book air", bg: "linear-gradient(135deg, #0369a1, #0284c7)" },
];
function Promo() {
  const [i, setI] = useState(0), A = ads[i];
  useEffect(() => { const t = setInterval(() => setI((x) => (x + 1) % ads.length), 6000); return () => clearInterval(t); }, []);
  return (
    <div className="db-ad" style={{ background: A.bg }}>
      <A.icon size={40} strokeWidth={1.6} aria-hidden="true" /><div><b>{A.title}</b><p>{A.text}</p></div>
      <Link href="/create-order">{A.cta} <ArrowRight size={14} /></Link>
      <span className="dots">{ads.map((x, n) => <button type="button" key={x.title} aria-label={x.title} className={n === i ? "on" : ""} onClick={() => setI(n)} />)}</span>
    </div>
  );
}
function LatestOrders() {
  return (
    <section className="db-card">
      <header><div><h2>Latest orders</h2><p>Newest bookings across all customers</p></div><Link href="/all-orders" className="db-link">All orders <ArrowRight size={13} /></Link></header>
      <ul className="db-orders">{allPast.slice(0, 8).map((o) => { const m = modes.find((x) => x.label === o.mode) ?? modes[0]; return <li key={o.awb} style={{ borderLeftColor: m.color }}>
        <span className="ic" style={{ color: m.color }}><m.icon size={16} aria-hidden="true" /></span>
        <span className="grow"><b>{o.no} · {o.cust}</b><small>{o.from.city} → {o.to.city} · {o.kg} kg · {o.boxes} {o.boxes === 1 ? "box" : "boxes"} · {o.carrier}</small></span>
        <span className="amt"><b>{rupee(o.amount)}</b><small>{o.date}</small></span>
        <i className={"st " + o.status.toLowerCase().replace(" ", "")}>{o.status}</i></li>; })}</ul>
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
        <Link href="/create-order" className="db-new"><Plus size={18} strokeWidth={2.6} />New booking · Check freight</Link>
      </div>
      <div className="db-kpis">
        <Link href="/passbook" className="db-rev"><div><small>Booking revenue · {periods[p]}</small><b>{rupee(revenue.n[p])}</b><i>{revenue.d[p] > 0 ? "+" : ""}{revenue.d[p]}% {versus[p]}</i></div>
          <div className="prev"><small>{["Yesterday", "Day before", "Last week", "Last month"][p]}</small><strong>{rupee(revenue.n[p] / (1 + revenue.d[p] / 100))}</strong></div>
          <p><span><IndianRupee size={12} />You earned ({FRANCHISE_MARGIN * 100}%) <strong>{rupee(revenue.n[p] * FRANCHISE_MARGIN)}</strong></span><span>{kpis[0].n[p]} bookings</span><span>Avg {rupee(revenue.n[p] / Math.max(1, kpis[0].n[p]))} per booking</span></p></Link>
        {kpis.map((k) => { const d = k.d[p], good = k.bad ? d <= 0 : d >= 0; return <Link href={k.to} key={k.label} className="db-kpi"><span className={"ico " + k.tone}><k.icon size={17} /></span><b>{k.n[p]}</b><small>{k.label}</small><i className={d === 0 ? "" : good ? "up" : "down"}>{d === 0 ? "No change" : `${d > 0 ? "+" : ""}${d}%`} {versus[p]}</i></Link>; })}</div>
      <section className="db-card db-flow" aria-label="Shipment journey">
        <header><div><h2>Shipment journey</h2><p>{periods[p]} · tap a stage to open those orders</p></div><Link href="/all-orders" className="db-link">All orders <ArrowRight size={13} /></Link></header>
        <ol>{journey.map(([l, c, v, I], i) => <li key={l}><Link href="/all-orders" style={{ color: c }}><span className="ic"><I size={17} /></span><b>{v[p]}</b><small>{l}</small><i><em style={{ width: Math.max(6, (v[p] / top) * 100) + "%" }} /></i></Link>{i < journey.length - 1 && <ChevronRight size={16} className="arr" aria-hidden="true" />}</li>)}</ol>
      </section>
      <PickupDesk aside={<Promo />} />
      <div className="db-two">
        <LatestOrders />
        <TransporterIds />
      </div>
      <Volumetric />
    </div>
  );
}
