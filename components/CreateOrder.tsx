"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Box, ChevronDown, CircleCheck, MapPin, Plus, Search, ShieldCheck, SquareCheck, Truck, User, Warehouse, Zap } from "lucide-react";
import { cities, money, sellers, warehouses } from "@/lib/data";
import { getQuotes, volumetric } from "@/lib/rates";
import { useStore } from "./Store";

const blank = { name: "", phone: "", pin: "", address: "", product: "", value: "", cod: "", q: "1", l: "", w: "", h: "", kg: "" };

// Create New Order: seller → pickup → drop → shipment → dimensions → services → carrier.
export default function CreateOrder() {
  const s = useStore();
  const [seller, setSeller] = useState(-1), [find, setFind] = useState(""), [walk, setWalk] = useState(false);
  const [pick, setPick] = useState(-1), [tab, setTab] = useState(0);
  const [f, setF] = useState(blank), [type, setType] = useState("B2C"), [pay, setPay] = useState("Prepaid");
  const [appt, setAppt] = useState(false), [ins, setIns] = useState(false), [carrier, setCarrier] = useState("");
  const set = (k: keyof typeof blank) => (e: { target: { value: string } }) => { setF({ ...f, [k]: e.target.value }); setCarrier(""); };
  const clear = () => { setSeller(-1); setPick(-1); setF(blank); setType("B2C"); setPay("Prepaid"); setAppt(false); setIns(false); setCarrier(""); setFind(""); };

  const list = sellers.filter((x) => (x.contact + x.user + x.mobile).toLowerCase().includes(find.trim().toLowerCase()));
  const W = pick >= 0 ? warehouses[pick] : null, to = cities.find((c) => c.pin === f.pin);
  const vol = volumetric([{ l: +f.l || 0, w: +f.w || 0, h: +f.h || 0, q: +f.q || 1 }], "CM"), bill = Math.max(+f.kg || 0, vol);
  const quotes = W && to && bill > 0 ? getQuotes({ from: W.city, to: to.city, kg: bill, value: +f.value || 0, cod: pay === "COD", appointment: appt, carrierInsurance: ins }) : [];
  const chosen = quotes.find((q) => q.carrier === carrier);
  const missing = seller < 0 ? "Select a seller" : !W ? "Add pickup address" : !to ? "Add drop PIN" : !(bill > 0) ? "Add weight and dimensions" : !chosen ? "Choose a carrier" : "";
  const book = () => {
    if (missing) return s.say(missing + " to continue.");
    if (!f.name || f.phone.length < 10 || !f.address) return s.say("Fill consignee name, 10-digit phone and address.");
    s.sample("Book shipment");
  };
  const Toggle = ({ v, on, opts }: { v: string; on: (x: string) => void; opts: string[] }) => <div className="toggle">{opts.map((o) => <button type="button" key={o} className={o === v ? "on" : ""} onClick={() => { on(o); setCarrier(""); }}>{o}</button>)}</div>;

  return (
    <div className="bulk create">
      <div className="backhead"><Link href="/all-orders" className="back" aria-label="Back"><ArrowLeft size={17} /></Link><div><h1>Create New Order</h1><p>Pickup → Drop → Shipment Details → Dimensions → Services → Carrier · All sections mandatory</p></div><button className="btn line" onClick={clear}>Clear Form</button></div>
      <div className="hero"><span className="ico"><Plus size={22} /></span><div><b>Create New Order</b><p>Auto-matches eligible carriers · Google Maps integrated · OTP verified pickup</p></div></div>
      <div className="bulkgrid">
        <div>
          <div className="stepcard violet">
            <div className="sc-head"><span className="ico"><User size={19} /></span><div><b>Select Seller <i>*</i></b><small>Choose a client/seller to load address list</small></div></div>
            <input className="wideinput" placeholder="Search sellers..." value={find} onChange={(e) => setFind(e.target.value)} aria-label="Search sellers" />
            <div className="walkin"><button type="button" aria-expanded={walk} onClick={() => setWalk(!walk)}><span className="ico"><Zap size={18} /></span><span><b>Walk-in Onboarding <em>Fast</em></b><small>New seller? Quick-onboard now &amp; book in the same flow — full KYC can come later.</small></span><ChevronDown size={15} /></button>
              {walk && <div className="fgrid three"><label>Seller Name<input placeholder="Full name" /></label><label>Mobile<input placeholder="10-digit mobile" inputMode="numeric" /></label><label>&nbsp;<button type="button" className="btn orange" onClick={() => s.sample("Walk-in onboarding")}>Onboard</button></label></div>}</div>
            <div className="sellerlist">{list.map((x) => { const i = sellers.indexOf(x); return <button type="button" key={x.id} className={i === seller ? "on" : ""} onClick={() => { setSeller(i); setPick(-1); setCarrier(""); }}><b>{x.contact}</b><small>{i === seller ? x.company : "Select customer to load address"}</small><em>Mob: {x.mobile}</em></button>; })}{!list.length && <p className="none">No sellers match.</p>}</div>
          </div>

          <p className="step"><i className="g" />Step 1 — Pickup Location</p>
          <div className="stepcard">
            <div className="sc-head"><span className="ico"><Warehouse size={19} /></span><div><b>Choose Pickup Warehouse</b><small>Saved warehouses or add new with Google Maps + OTP</small></div></div>
            <div className="toggle">{["Saved Warehouses", "+ Add New"].map((t, i) => <button type="button" key={t} className={i === tab ? "on" : ""} onClick={() => { setTab(i); if (i) s.sample("Add warehouse"); }}>{t}</button>)}</div>
            {seller < 0 ? <p className="none">Select a seller first to load saved warehouses.</p> : <div className="whlist">{warehouses.map((w, i) => <button type="button" key={w.name} className={i === pick ? "on" : ""} onClick={() => { setPick(i); setCarrier(""); }}><span><b>{w.name} - <em>{w.owner}</em></b><small>{w.line}</small><small>{w.city}, {w.pin} - {w.phone}</small></span><ArrowRight size={14} /></button>)}</div>}
            {W && <div className="chosen"><b><SquareCheck size={15} />Selected Warehouse</b><p>{W.name} - {W.owner}</p><small>{W.line} · {W.city}, {W.pin} - {W.phone}</small></div>}
          </div>

          <p className="step"><i className="r" />Step 2 — Drop Location</p>
          <div className="stepcard plain"><div className="fgrid three">
            <label>Consignee Name<input value={f.name} onChange={set("name")} placeholder="Full name" /></label>
            <label>Phone<input value={f.phone} onChange={set("phone")} placeholder="10-digit mobile" inputMode="numeric" maxLength={10} /></label>
            <label>Drop PIN<input value={f.pin} onChange={set("pin")} placeholder="6-digit PIN" inputMode="numeric" maxLength={6} />{to ? <em><MapPin size={11} />{to.city}, {to.state}</em> : f.pin.length === 6 && <em className="bad">PIN not in the sample list</em>}</label>
            <label className="span3">Address<input value={f.address} onChange={set("address")} placeholder="House / building, street, landmark" /></label></div></div>

          <p className="step"><i className="b" />Step 3 — Shipment Details</p>
          <div className="stepcard plain"><div className="fgrid two">
            <label>Order Type<Toggle v={type} on={setType} opts={["B2C", "B2B"]} /></label><label>Payment Type<Toggle v={pay} on={setPay} opts={["Prepaid", "COD"]} /></label>
            <label>Product Description<input value={f.product} onChange={set("product")} placeholder="What is being shipped" /></label>
            <label>Invoice Value (₹)<input value={f.value} onChange={set("value")} placeholder="0" inputMode="numeric" /></label>
            {pay === "COD" && <label>COD Amount (₹)<input value={f.cod} onChange={set("cod")} placeholder="Amount to collect" inputMode="numeric" /></label>}</div></div>

          <p className="step"><i className="o" />Step 4 — Dimensions</p>
          <div className="stepcard plain"><div className="fgrid five">{([["q", type === "B2B" ? "Boxes" : "Qty", "1"], ["l", "L (cm)", "0.0"], ["w", "W (cm)", "0.0"], ["h", "H (cm)", "0.0"], ["kg", "Dead Wt (Kg)", "0.0"]] as const).map(([k, l, ph]) => <label key={k}>{l}<input value={f[k]} onChange={set(k)} placeholder={ph} inputMode="decimal" /></label>)}</div>
            <div className="wts"><span><small>Volumetric wt.</small><b>{vol.toFixed(2)} Kg</b></span><span className="hot"><small>Chargeable wt.</small><b>{bill.toFixed(2)} Kg</b></span></div></div>

          <p className="step"><i className="v" />Step 5 — Services</p>
          <div className="stepcard plain"><div className="svc">
            <label className={appt ? "on" : ""}><input type="checkbox" checked={appt} onChange={(e) => { setAppt(e.target.checked); setCarrier(""); }} /><span><b>Appointment Delivery</b><small>Deliver at a time agreed with the consignee</small></span></label>
            <label className={ins ? "on" : ""}><input type="checkbox" checked={ins} onChange={(e) => { setIns(e.target.checked); setCarrier(""); }} /><span><b>Carrier Insurance</b><small>Cover the invoice value in transit</small></span></label></div></div>

          <p className="step"><i className="g" />Step 6 — Carrier</p>
          <div className="stepcard plain">
            {quotes.length ? <div className="carriers">{quotes.map((q) => <button type="button" key={q.carrier} className={q.carrier === carrier ? "on" : ""} onClick={() => setCarrier(q.carrier)}><Truck size={18} /><span><b>{q.carrier}</b><small>{q.mode} · {q.days} {q.days === 1 ? "day" : "days"}</small></span><strong>{money(q.total)}</strong></button>)}</div>
              : <p className="none">{W && to && bill > 0 ? `No carrier takes ${bill.toFixed(2)} Kg on this route.` : "Carriers appear once pickup, drop PIN and weight are filled."}</p>}
            <div className="droprow"><button type="button" className="btn line" onClick={clear}>Clear Form</button><button type="button" className="btn orange lg" onClick={book}>Book Shipment</button></div>
          </div>
        </div>
        <aside>
          <div className="smart"><b><Zap size={15} />JDAC Smart Carrier</b><p>{chosen ? <><strong>{chosen.carrier}</strong>{money(chosen.total)} · {chosen.days} {chosen.days === 1 ? "day" : "days"}</> : missing}</p>
            {chosen && <ul>{chosen.lines.map(([l, v]) => <li key={l}>{l}<span>₹{v}</span></li>)}</ul>}</div>
          <p className="okline"><CircleCheck size={16} /><span><b>All sections mandatory.</b> Auto-validation before booking · Zero ODA on regional · Flat box pricing.</span></p>
          <p className="okline blue"><ShieldCheck size={16} /><span>Sample PINs for drop: {cities.slice(0, 6).map((c) => c.pin).join(", ")}…</span></p>
          <p className="okline grey"><Box size={16} /><span>Volumetric weight = L × W × H ÷ 4500 per box.</span></p>
        </aside>
      </div>
    </div>
  );
}
