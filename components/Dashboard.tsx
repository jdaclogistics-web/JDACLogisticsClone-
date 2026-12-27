"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronDown, ArrowRight, Bus, Plane, TrainFront, Check, ChevronRight, ClipboardList, Copy, MapPin, Send, CircleCheck, IndianRupee, Package, Plus, TriangleAlert, Truck, PackageCheck, Users } from "lucide-react";
import { partner } from "@/lib/brand";
import { allPast } from "@/lib/samples";
import { ndrSeed } from "@/lib/desk";
import { fullName, idLine, transporters } from "@/lib/transporters";
import PickupDesk from "./PickupDesk";
import { FRANCHISE_MARGIN, modes } from "./QuickBook";

// The dashboard only reports: numbers for the chosen period, pickups, follow-ups and a quick rate check.
// Booking lives on its own page, opened with the New booking button. All figures are samples until the API is connected.
const periods = ["Today", "Yesterday", "This week", "This month", "Custom"], versus = ["vs yesterday", "vs day before", "vs previous 7 days", "vs last month", "vs the period before"];
// Figures are counted from the franchise's own bookings (sample orders until the API is connected), for the chosen period and customer.
const DAY = 86400000, NOW = Date.UTC(2026, 11, 27), iso = (t: number) => new Date(t).toISOString().slice(0, 10);
const stageOf = (o: (typeof allPast)[number], i: number) => (o.status === "Booked" ? ["New", "Manifested", "Pending Pickup"][i % 3] : o.status === "In transit" ? (i % 3 === 0 ? "Out For Delivery" : "In Transit") : o.status === "Returned" ? "RTO Delivered" : "Delivered");
const rowsAll = allPast.map((o, i) => ({ o, stage: stageOf(o, i) })), ndrAwb = new Set(ndrSeed.map((r) => r.o.awb));
const stages: [string, string, string, typeof Package][] = [["New", "New", "#23408e", Package], ["Manifested", "Manifested", "#6366f1", ClipboardList], ["Pending pickup", "Pending Pickup", "#3b82f6", PackageCheck], ["In transit", "In Transit", "#f05a25", Truck], ["Out for delivery", "Out For Delivery", "#b26a00", MapPin], ["Delivered", "Delivered", "#0b7a55", CircleCheck]];
const pct = (now: number, was: number) => (was ? Math.round(((now - was) / was) * 100) : now ? 100 : 0);
const rupee = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

function TransporterIds() {
  const [done, setDone] = useState("");
  const copy = (key: string, text: string) => {
    const legacy = () => { const t = document.createElement("textarea"); t.value = text; t.style.cssText = "position:fixed;top:0;left:0;opacity:0"; document.body.appendChild(t); t.select(); try { document.execCommand("copy"); } catch {} t.remove(); };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).catch(legacy); else legacy();
    setDone(key); setTimeout(() => setDone(""), 2000);
  };
  const all = "JDAC Logistics · Transporter IDs for e-way bill\n" + transporters.map(([c, id]) => `${fullName(c)}: ${id}`).join("\n");
  return (
    <section className="db-card">
      <header><div><h2>Transporter IDs</h2><p>For the customer's e-way bill. Tap to copy the name with its ID.</p></div><a className="db-link wa" href={"https://wa.me/?text=" + encodeURIComponent(all)} target="_blank" rel="noreferrer"><Send size={13} />Share all</a></header>
      <ul className="db-tids">{transporters.map(([c, id]) => <li key={c}><button type="button" onClick={() => copy(c, idLine(c, id))} aria-label={`Copy ${fullName(c)} transporter ID ${id}`}><b>{fullName(c)}</b><code>{id}</code><i>{done === c ? <Check size={13} /> : <Copy size={13} />}</i></button></li>)}</ul>
    </section>
  );
}
// Volumetric weight by service: size in cm ÷ divisor. Divisors are JDAC's rules (CFT 5, 6 and 10).
const volRules: [string, number, string][] = [["Courier", 5000, "Single box"], ["Cargo", 4500, "Surface, rail, bus"], ["Heavy transport", 2700, "Trucks, full loads"]];
const CM = { CM: 1, IN: 2.54, FT: 30.48 } as const;
function Volumetric() {
  const [f, setF] = useState({ l: "60", b: "40", h: "40", q: "5", kg: "50" }), [unit, setUnit] = useState<keyof typeof CM>("CM");
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value.replace(/[^0-9.]/g, "") });
  const q = Math.max(1, +f.q || 1), cm = [+f.l || 0, +f.b || 0, +f.h || 0].map((x) => Math.round(x * CM[unit] * 10) / 10), cm3 = cm[0] * cm[1] * cm[2] * q, kg = +f.kg || 0, ok = cm3 > 0;
  return (
    <section className="db-card db-vol">
      <header><div><h2>Volumetric weight calculator</h2><p>Enter one box size and the number of boxes. The transporter charges on whichever is higher: actual weight or volumetric weight.</p></div>
        <span className="units" role="group" aria-label="Unit">{(Object.keys(CM) as (keyof typeof CM)[]).map((u) => <button type="button" key={u} className={u === unit ? "on" : ""} aria-pressed={u === unit} onClick={() => setUnit(u)}>{u}</button>)}</span></header>
      <div className="vol-in">
        <label>Length ({unit.toLowerCase()})<input value={f.l} onChange={set("l")} inputMode="decimal" /></label><i>×</i>
        <label>Breadth ({unit.toLowerCase()})<input value={f.b} onChange={set("b")} inputMode="decimal" /></label><i>×</i>
        <label>Height ({unit.toLowerCase()})<input value={f.h} onChange={set("h")} inputMode="decimal" /></label><i>×</i>
        <label>Boxes<input value={f.q} onChange={set("q")} inputMode="numeric" /></label>
        <label className="act">Actual weight, all boxes (kg)<input value={f.kg} onChange={set("kg")} inputMode="decimal" /></label>
      </div>
      {unit !== "CM" && ok && <p className="vol-cm">In centimetres: {cm[0]} × {cm[1]} × {cm[2]} cm per box. Transporters take sizes in cm.</p>}
      <ul className="vol-out">{volRules.map(([name, div, note]) => { const v = Math.round((cm3 / div) * 100) / 100, pay = Math.max(kg, v), top = Math.max(pay, 1), vol = v > kg; return <li key={name} className={vol ? "hot" : ""}>
        <div className="hd"><b>{name}</b><small>{note}</small></div>
        <div className="bars"><span>Actual</span><i><em style={{ width: (kg / top) * 100 + "%" }} /></i><strong>{kg} kg</strong><span>Volumetric</span><i><em className="v" style={{ width: (v / top) * 100 + "%" }} /></i><strong>{v} kg</strong></div>
        <div className="res"><small>Charged on</small><b>{pay} kg</b><em>{!ok ? "enter the box size" : vol ? "volumetric is higher" : "actual is higher"}</em></div>
        <p>{cm[0]} × {cm[1]} × {cm[2]} cm × {q} {q === 1 ? "box" : "boxes"} ÷ {div}</p></li>; })}</ul>
    </section>
  );
}
// Performance: the last six months as bars, with this month against last month. Sample until the reports API is connected.
const MN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function Performance({ cust }: { cust: string }) {
  const [by, setBy] = useState<"rev" | "n">("rev");
  const months = [5, 4, 3, 2, 1, 0].map((k) => { const a = Date.UTC(2026, 11 - k, 1), b = Date.UTC(2026, 12 - k, 1), rows = allPast.filter((o) => o.ts >= a && o.ts < b && (!cust || o.cust === cust)); const done = rows.filter((o) => o.status === "Delivered" || o.status === "Returned");
    return { m: MN[new Date(a).getUTCMonth()], n: rows.length, rev: rows.reduce((t, o) => t + o.amount, 0), custs: new Set(rows.map((o) => o.cust)).size, ok: done.length ? Math.round((done.filter((o) => o.status === "Delivered").length / done.length) * 100) : 0, days: done.length ? done.reduce((t, o) => t + o.days, 0) / done.length : 0 }; });
  const cur = months[5], prev = months[4], top = Math.max(1, ...months.map((m) => m[by])), g = (a: number, b: number) => (b ? Math.round(((a - b) / b) * 100) : a ? 100 : 0);
  const best = months.reduce((a, b) => (b.rev > a.rev ? b : a));
  const tiles: [string, string, number | null, string][] = [["Revenue this month", rupee(cur.rev), g(cur.rev, prev.rev), "vs " + prev.m], ["Bookings", String(cur.n), g(cur.n, prev.n), "vs " + prev.m], ["Your earning", rupee(cur.rev * FRANCHISE_MARGIN), g(cur.rev, prev.rev), `${FRANCHISE_MARGIN * 100}% of revenue`],
    [cust ? "Avg per booking" : "Active customers", cust ? rupee(cur.rev / Math.max(1, cur.n)) : String(cur.custs), cust ? null : g(cur.custs, prev.custs), cust ? "this month" : "vs " + prev.m], ["Delivered", cur.ok + "%", null, "of closed shipments"], ["Avg delivery time", cur.days ? cur.days.toFixed(1) + " days" : "—", null, "this month"]];
  return (
    <section className="db-card db-perf" aria-label="Performance">
      <header><div><h2>Your performance</h2><p>Last 6 months{cust ? " · " + cust : ""} · best month {best.m} with {rupee(best.rev)}</p></div>
        <span className="units" role="group" aria-label="Chart shows">{([["rev", "Revenue"], ["n", "Bookings"]] as const).map(([k, l]) => <button type="button" key={k} className={by === k ? "on" : ""} aria-pressed={by === k} onClick={() => setBy(k)}>{l}</button>)}</span></header>
      <div className="in">
        <div className="bars" role="img" aria-label={months.map((m) => `${m.m}: ${by === "rev" ? rupee(m.rev) : m.n + " bookings"}`).join(", ")}>{months.map((m, i) => <div key={m.m} className={i === 5 ? "now" : ""}><b>{by === "rev" ? (m.rev >= 1000 ? "₹" + (m.rev / 1000).toFixed(m.rev >= 100000 ? 0 : 1) + "k" : rupee(m.rev)) : m.n}</b><i style={{ height: Math.max(3, (m[by] / top) * 100) + "%" }} /><small>{m.m}</small></div>)}</div>
        <div className="tiles">{tiles.map(([l, v, d, note]) => <div key={l}><small>{l}</small><b>{v}</b><i className={d === null || d === 0 ? "" : d > 0 ? "up" : "down"}>{d === null ? note : `${d > 0 ? "+" : ""}${d}% ${note}`}</i></div>)}</div>
      </div>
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
function LatestOrders({ cust }: { cust: string }) {
  const list = allPast.filter((o) => !cust || o.cust === cust).slice(0, 8);
  return (
    <section className="db-card">
      <header><div><h2>Latest orders</h2><p>{cust ? "Newest bookings of " + cust : "Newest bookings across all customers"}</p></div><Link href={"/all-orders" + (cust ? "?cust=" + encodeURIComponent(cust) : "")} className="db-link">All orders <ArrowRight size={13} /></Link></header>
      <ul className="db-orders">{list.map((o) => { const m = modes.find((x) => x.label === o.mode) ?? modes[0]; return <li key={o.awb} style={{ borderLeftColor: m.color }}>
        <span className="ic" style={{ color: m.color }}><m.icon size={16} aria-hidden="true" /></span>
        <span className="grow"><b>{o.no} · {o.cust}</b><small>{o.from.city} → {o.to.city} · {o.kg} kg · {o.boxes} {o.boxes === 1 ? "box" : "boxes"} · {o.carrier}</small></span>
        <span className="amt"><b>{rupee(o.amount)}</b><small>{o.date}</small></span>
        <i className={"st " + o.status.toLowerCase().replace(" ", "")}>{o.status}</i></li>; })}
        {!list.length && <li className="none">No booking yet for this customer.</li>}</ul>
    </section>
  );
}

export default function Dashboard() {
  const [p, setP] = useState(0), [cust, setCust] = useState(""), [pick, setPick] = useState(false), [cq, setCq] = useState(""), [d1, setD1] = useState(iso(NOW - 29 * DAY)), [d2, setD2] = useState(iso(NOW));
  const c1 = Date.parse(d1) || NOW, c2 = Math.max(c1, Date.parse(d2) || NOW);
  const [from, to] = p === 0 ? [NOW, NOW + DAY] : p === 1 ? [NOW - DAY, NOW] : p === 2 ? [NOW - 6 * DAY, NOW + DAY] : p === 3 ? [Date.UTC(2026, 11, 1), NOW + DAY] : [c1, c2 + DAY];
  const [pf, pt] = p === 3 ? [Date.UTC(2026, 10, 1), Date.UTC(2026, 11, 1)] : [from - (to - from), from];
  const label = p === 4 ? `${new Date(c1).toLocaleDateString("en-IN", { day: "numeric", month: "short" })} to ${new Date(c2).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}` : periods[p];
  const inRange = (a: number, b: number, who = cust) => rowsAll.filter((r) => r.o.ts >= a && r.o.ts < b && (!who || r.o.cust === who));
  const sum = (rows: typeof rowsAll) => ({ booked: rows.length, picked: rows.filter((r) => r.o.status !== "Booked").length, transit: rows.filter((r) => r.o.status === "In transit").length, delivered: rows.filter((r) => r.o.status === "Delivered").length, ndr: rows.filter((r) => ndrAwb.has(r.o.awb)).length, rev: rows.reduce((n, r) => n + r.o.amount, 0) });
  const rows = inRange(from, to), now = sum(rows), was = sum(inRange(pf, pt));
  const q = cust ? "&cust=" + encodeURIComponent(cust) : "";
  const kpis = [
    { label: "Booked", icon: Package, tone: "blue", n: now.booked, d: pct(now.booked, was.booked), to: "/all-orders" + (cust ? "?cust=" + encodeURIComponent(cust) : ""), bad: false },
    { label: "Picked up", icon: PackageCheck, tone: "green", n: now.picked, d: pct(now.picked, was.picked), to: "/pickup-requests", bad: false },
    { label: "In transit", icon: Truck, tone: "amber", n: now.transit, d: pct(now.transit, was.transit), to: "/all-orders?status=In%20Transit" + q, bad: false },
    { label: "Delivered", icon: CircleCheck, tone: "green", n: now.delivered, d: pct(now.delivered, was.delivered), to: "/all-orders?status=Delivered" + q, bad: false },
    { label: "NDR", icon: TriangleAlert, tone: "red", n: now.ndr, d: pct(now.ndr, was.ndr), to: "/ndr-orders", bad: true },
  ];
  const journey = stages.map(([l, st, c, I]) => ({ l, st, c, I, n: rows.filter((r) => r.stage === st).length })), top = Math.max(...journey.map((j) => j.n), 1), revD = pct(now.rev, was.rev);
  // Customers of this franchise with their bookings in the chosen period, busiest first.
  const names = Array.from(new Set(allPast.map((o) => o.cust))), per = names.map((n) => ({ n, c: inRange(from, to, n).length })).sort((a, b) => b.c - a.c || a.n.localeCompare(b.n)), active = per.filter((x) => x.c).length;
  return (
    <div className="db">
      <div className="db-head">
        <div><small>Dashboard</small><h1>{partner.name}</h1><p>JDAC Franchise {partner.city} · {label}{cust ? " · " + cust : ""}</p></div>
        <div className="db-seg" role="group" aria-label="Period">{periods.map((x, i) => <button type="button" key={x} className={i === p ? "on" : ""} aria-pressed={i === p} onClick={() => setP(i)}>{x}</button>)}</div>
        <div className="db-cwrap">
          <button type="button" className={cust ? "db-cust on" : "db-cust"} aria-haspopup="listbox" aria-expanded={pick} title={`${names.length} customers · ${active} booked in this period`} onClick={() => { setPick(!pick); setCq(""); }}><Users size={15} /><span>{cust || "All customers"}</span><ChevronDown size={14} /></button>
          {pick && <><div className="db-cscrim" onClick={() => setPick(false)} /><div className="db-cpop">
            <input autoFocus value={cq} onChange={(e) => setCq(e.target.value)} placeholder="Search customer name" aria-label="Search customer" />
            <ul role="listbox">{!cq.trim() && <li><button type="button" className={!cust ? "on" : ""} onClick={() => { setCust(""); setPick(false); }}><b>All customers</b><small>{names.length} customers · {active} booked in this period</small></button></li>}
              {per.filter((x) => x.n.toLowerCase().includes(cq.trim().toLowerCase())).slice(0, 30).map((x) => <li key={x.n}><button type="button" className={cust === x.n ? "on" : ""} onClick={() => { setCust(x.n); setPick(false); }}><b>{x.n}</b><small>{x.c} {x.c === 1 ? "booking" : "bookings"} in this period</small></button></li>)}
              {!per.some((x) => x.n.toLowerCase().includes(cq.trim().toLowerCase())) && <li className="none">No customer matches.</li>}</ul></div></>}
        </div>
        <Link href="/create-order" className="db-new"><Plus size={18} strokeWidth={2.6} />New booking</Link>
      </div>
      {p === 4 && <div className="db-filter"><span className="dates"><label>From<input type="date" value={d1} max={d2} onChange={(e) => setD1(e.target.value)} /></label><label>To<input type="date" value={d2} min={d1} max={iso(NOW)} onChange={(e) => setD2(e.target.value)} /></label></span></div>}
      <div className="db-kpis">
        <Link href="/passbook" className="db-rev"><div><small>Booking revenue · {label}</small><b>{rupee(now.rev)}</b><i>{revD > 0 ? "+" : ""}{revD}% {versus[p]}</i></div>
          <div className="prev"><small>{["Yesterday", "Day before", "Previous 7 days", "Last month", "Period before"][p]}</small><strong>{rupee(was.rev)}</strong></div>
          <p><span><IndianRupee size={12} />You earned ({FRANCHISE_MARGIN * 100}%) <strong>{rupee(now.rev * FRANCHISE_MARGIN)}</strong></span><span>{now.booked} bookings</span><span>Avg {rupee(now.rev / Math.max(1, now.booked))} per booking</span></p></Link>
        {kpis.map((k) => { const d = k.d, good = k.bad ? d <= 0 : d >= 0; return <Link href={k.to} key={k.label} className="db-kpi"><span className={"ico " + k.tone}><k.icon size={17} /></span><b>{k.n}</b><small>{k.label}</small><i className={d === 0 ? "" : good ? "up" : "down"}>{d === 0 ? "No change" : `${d > 0 ? "+" : ""}${d}%`} {versus[p]}</i></Link>; })}</div>
      <section className="db-card db-flow" aria-label="Shipment journey">
        <header><div><h2>Shipment journey</h2><p>{label}{cust ? " · " + cust : ""} · tap a stage to open those orders</p></div><Link href={"/all-orders" + (cust ? "?cust=" + encodeURIComponent(cust) : "")} className="db-link">All orders <ArrowRight size={13} /></Link></header>
        <ol>{journey.map((j, i) => <li key={j.l}><Link href={"/all-orders?status=" + encodeURIComponent(j.st) + q} style={{ color: j.c }}><span className="ic"><j.I size={17} /></span><b>{j.n}</b><small>{j.l}</small><i><em style={{ width: Math.max(6, (j.n / top) * 100) + "%" }} /></i></Link>{i < journey.length - 1 && <ChevronRight size={16} className="arr" aria-hidden="true" />}</li>)}</ol>
      </section>
      <Performance cust={cust} />
      <PickupDesk cust={cust} below={<><LatestOrders cust={cust} /><Promo /></>} aside={<TransporterIds />} />
      <Volumetric />
    </div>
  );
}
