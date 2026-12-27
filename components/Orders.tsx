"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronDown, Copy, Download, Plus, Search, Truck } from "lucide-react";
import { allPast, type Past } from "@/lib/samples";
import { csv, rupee } from "@/lib/desk";
import { useStore } from "./Store";

// All orders booked by this franchise, by stage. Opens on a stage from the dashboard (?status=) or on a search from the header (?q=).
const stageOf = (o: Past, i: number) => (o.status === "Booked" ? (i % 2 ? "Pending Pickup" : "New") : o.status === "In transit" ? (i % 3 === 0 ? "Out For Delivery" : "In Transit") : o.status === "Returned" ? "RTO Delivered" : "Delivered");
const orders = allPast.map((o, i) => ({ ...o, stage: stageOf(o, i) }));
const stages = ["All", "New", "Pending Pickup", "In Transit", "Out For Delivery", "Delivered", "RTO Delivered"], tone: Record<string, string> = { New: "info", "Pending Pickup": "warn", "In Transit": "warn", "Out For Delivery": "info", Delivered: "ok", "RTO Delivered": "bad" };
const count = (l: string) => (l === "All" ? orders.length : orders.filter((o) => o.stage === l).length);

export default function Orders() {
  const s = useStore(), [status, setStatus] = useState("All"), [mode, setMode] = useState(""), [q, setQ] = useState(""), [open, setOpen] = useState(""), [more, setMore] = useState(20);
  useEffect(() => { const u = new URLSearchParams(window.location.search), st = u.get("status"), find = u.get("q"); if (st && stages.includes(st)) setStatus(st); if (find) { setQ(find); setStatus("All"); } }, []);
  const term = q.trim().toLowerCase().replace(/^#/, "");
  const found = orders.filter((o) => (status === "All" || o.stage === status) && (!mode || o.mode === mode) && (!term || [o.no, o.awb, o.cust, o.mobile, o.to.label, o.to.name, o.to.phone, o.from.city, o.to.city, o.carrier, o.invNo].join(" ").toLowerCase().includes(term)));
  const total = found.reduce((n, o) => n + o.amount, 0), base = typeof window === "undefined" ? "" : window.location.origin + (process.env.NEXT_PUBLIC_BASE_PATH ?? "");
  const copyLink = (awb: string) => { const t = `${base}/track/?awb=${awb}`; (navigator.clipboard?.writeText(t) ?? Promise.reject()).then(() => s.say("Tracking link copied. The customer can open it without login."), () => s.say(t)); };
  return (
    <div className="cu pk">
      <div className="cu-head"><div><h1>All orders</h1><p>Every shipment booked from your panel. {found.length} shown · {rupee(total)}</p></div><button type="button" className="cu-add ghost" onClick={() => csv("jdac-orders", [["Order", "AWB", "Date", "Customer", "From", "To", "Receiver", "Kg", "Boxes", "Transporter", "Amount", "Payment", "Stage"], ...found.map((o) => [o.no, o.awb, o.date, o.cust, o.from.city, o.to.city, o.to.label, o.kg, o.boxes, o.carrier, o.amount, o.pay, o.stage])])}><Download size={15} />Download</button><Link href="/create-order" className="cu-add"><Plus size={16} />New booking</Link></div>
      <div className="cu-chips pk-age" role="group" aria-label="Stage">{stages.map((l) => <button type="button" key={l} className={l === status ? "on" : ""} aria-pressed={l === status} onClick={() => { setStatus(l); setMore(20); }}>{l}<i>{count(l)}</i></button>)}</div>
      <div className="cu-bar">
        <div className="cu-search"><Search size={16} /><input value={q} onChange={(e) => { setQ(e.target.value); setMore(20); }} placeholder="Search order no., AWB, customer, mobile, receiver, city or transporter" aria-label="Search orders" /></div>
        <label>Mode<select value={mode} onChange={(e) => setMode(e.target.value)}><option value="">All</option>{[...new Set(orders.map((o) => o.mode))].map((m) => <option key={m}>{m}</option>)}</select></label>
      </div>
      <ul className="pk-list">
        {found.slice(0, more).map((o) => { const on = open === o.awb, [d, m] = o.date.split(" "); return <li key={o.awb} className={on ? "on" : ""}>
          <button type="button" className="row" aria-expanded={on} onClick={() => setOpen(on ? "" : o.awb)}>
            <span className="age dt"><b>{d}</b><small>{m}</small></span>
            <span className="pwho"><b>{o.no} · {o.cust}</b><small>{o.from.city} → {o.to.city} · {o.to.label} · {o.kg} kg · {o.boxes} {o.boxes === 1 ? "box" : "boxes"}</small></span>
            <span className="car"><Truck size={13} />{o.carrier}</span>
            <span className="day"><b>{rupee(o.amount)}</b>{o.pay}</span>
            <i className={"st " + tone[o.stage]}>{o.stage}</i><ChevronDown size={16} className="chev" />
          </button>
          {on && <div className="pk-more two">
            <p><span><b>Pickup</b>{o.from.label} · {o.from.name} · {o.from.phone}<br />{o.from.address}, {o.from.city} {o.from.pin}</span></p>
            <p><span><b>Delivery</b>{o.to.label} · {o.to.name} · {o.to.phone}<br />{o.to.address}, {o.to.city} {o.to.pin}</span></p>
            <p><span><b>Shipment</b>AWB {o.awb} · {o.mode} · invoice {o.invNo} · value {rupee(o.value)}{o.items?.length ? " · " + o.items.map((x) => `${x.name} × ${x.qty}`).join(", ") : ""}</span></p>
            <p><span><b>Status</b>{o.stage}{o.status === "Delivered" ? ` · delivered in ${o.days} days` : ""}</span></p>
            <div><Link href={`/track/?awb=${o.awb}`} target="_blank">Track</Link><button type="button" onClick={() => copyLink(o.awb)}><Copy size={13} />Copy tracking link</button><Link href={`/create-order?cust=${o.mobile}&from=${o.from.pin}&to=${o.to.pin}&kg=${o.kg}&boxes=${o.boxes}`}>Book again</Link></div>
          </div>}
        </li>; })}
        {!found.length && <li className="cu-empty">No order matches. Try the AWB, the customer's mobile or another stage.</li>}
      </ul>
      {found.length > more && <button type="button" className="cu-more" onClick={() => setMore(more + 20)}>Show 20 more · {found.length - more} left</button>}
    </div>
  );
}
