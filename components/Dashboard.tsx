"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Building2, CircleCheck, CirclePlus, Package, TrainFront, TriangleAlert, Truck, UserPlus, Plane, Bus, Calculator } from "lucide-react";
import { partner } from "@/lib/brand";
import { Purse } from "./Shell";

const kpis = [
  { n: 0, label: "Today's Orders", icon: Package, tone: "blue", delta: "+0%" }, { n: 0, label: "In Transit", icon: Truck, tone: "amber", delta: "+0%" },
  { n: 0, label: "Delivered (7D)", icon: CircleCheck, tone: "green", delta: "+0%" }, { n: 1, label: "NDR Pending", icon: TriangleAlert, tone: "red", delta: "+0" },
];
const slides = [
  { icon: Plane, title: "Air Cargo • Express", text: "Next-day delivery between 20 airports", cta: "Book Air", to: "/all-orders" },
  { icon: Bus, title: "Bus Cargo • Same Day", text: "Intercity parcels on overnight buses", cta: "Book Bus", to: "/all-orders" },
  { icon: TrainFront, title: "Train Cargo • New", text: "Now available across 12 metros", cta: "Book Train", to: "/all-orders" },
  { icon: Calculator, title: "Freight Calculator", text: "Compare every carrier before you book", cta: "Check Rates", to: "/freight-calculator" },
];
const ranges = ["Today", "This Week", "This Month", "This Year"];
const journey: [string, string, number[]][] = [["Booked", "booked", [11, 14, 31, 40]], ["Manifest", "manifest", [1, 2, 6, 9]], ["Transit", "transit", [0, 1, 3, 4]], ["Out Del.", "outdel", [0, 0, 1, 2]], ["Delivered", "delivered", [4, 6, 9, 21]]];
const quick = [{ label: "New Order", icon: CirclePlus, to: "/create-order", main: true }, { label: "Pickups", icon: Truck, to: "/pickup-requests" }, { label: "Workspace", icon: Building2, to: "/warehouse" }, { label: "Onboard", icon: UserPlus, to: "/onboard-contacts" }];

export default function Dashboard() {
  const [slide, setSlide] = useState(2), [range, setRange] = useState(0), S = slides[slide];
  return (
    <div className="dash">
      <div className="welcome">
        <div><small>Welcome Back</small><h1>{partner.name}</h1><p>Franchise Partner · GST verified · Active status</p></div>
        <Purse big />
      </div>
      <div className="mode"><span className="ico"><Building2 size={22} /></span><div><b>Franchise Partner Mode <em>Dual Wallet</em></b><p>Onboard sellers • Operational + Earnings wallet • Manage territory</p></div></div>
      <div className="kpis">{kpis.map((k) => <div key={k.label} className="kpi"><span className={"ico " + k.tone}><k.icon size={19} /></span><i className={k.tone === "red" ? "bad" : ""}>{k.delta}</i><b>{k.n}</b><small>{k.label}</small></div>)}</div>
      <div className="promo"><S.icon size={58} strokeWidth={1.6} /><div><b>{S.title}</b><p>{S.text}</p></div><Link href={S.to} className="cta">{S.cta}</Link>
        <div className="dots">{slides.map((x, i) => <button key={x.title} aria-label={x.title} className={i === slide ? "on" : ""} onClick={() => setSlide(i)} />)}</div></div>
      <div className="lower">
        <section className="card">
          <div className="matrix-head"><div><h2>Live Journey Matrix</h2><p>Real-time volume across stages</p></div>
            <div className="segs">{ranges.map((r, i) => <button key={r} className={i === range ? "on" : ""} onClick={() => setRange(i)}>{r}</button>)}</div>
            <Link href="/all-orders" className="viewall">View all <ArrowRight size={14} /></Link></div>
          <div className="journey">{journey.map(([l, c, v]) => <Link href="/all-orders" key={l} className={c}><b>{v[range]}</b><small>{l}</small></Link>)}</div>
        </section>
        <section className="card">
          <h2 className="caps">Quick Actions</h2><p className="mute">Common operations</p>
          <div className="quick">{quick.map((q) => <Link key={q.label} href={q.to} className={q.main ? "primary" : ""}><q.icon size={22} />{q.label}</Link>)}</div>
        </section>
      </div>
    </div>
  );
}
