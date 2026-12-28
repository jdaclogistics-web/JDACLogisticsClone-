"use client";
import { useEffect, useState } from "react";
import { ArrowRight, Bike, Check, ChevronDown, ChevronUp, CircleCheck, FileText, MapPin, Package, Pill, Search, Shirt, ShoppingBasket, Smartphone, Utensils, X } from "lucide-react";
import { CONFIG, Delivery, Draft, NEXT, Store, isToday, useDeliveries, validate, when } from "@/lib/hyperlocal";
import { useStore } from "./Store";
import Modal from "./Modal";

const typeIcon: Record<string, typeof Package> = { Documents: FileText, Food: Utensils, Groceries: ShoppingBasket, Medicines: Pill, Clothes: Shirt, Electronics: Smartphone, Other: Package };
const empty = { pickupName: "", pickupPhone: "", pickupAddress: "", dropName: "", dropPhone: "", dropAddress: "", type: "", weight: "", value: "", note: "" };
type Form = typeof empty;
const toDraft = (f: Form): Draft => ({ pickup: { name: f.pickupName.trim(), phone: f.pickupPhone.trim(), address: f.pickupAddress.trim() }, drop: { name: f.dropName.trim(), phone: f.dropPhone.trim(), address: f.dropAddress.trim() },
  type: f.type, weight: +f.weight, value: +f.value || 0, note: f.note.trim() });
const stageClass = (s: string) => s.toLowerCase().replace(/\s+/g, "-");

// One screen: book a delivery on the left, move it across the board on the right.
export default function QuickDelivery() {
  const s = useStore(), ready = useDeliveries(), all = ready ? Store.all() : [];
  const [f, setF] = useState(empty), [err, setErr] = useState<Record<string, string>>({}), [more, setMore] = useState(false);
  const [q, setQ] = useState(""), [ask, setAsk] = useState(""), [showCancelled, setShowCancelled] = useState(false);
  // Start with the pickup details from the last booking already filled in.
  useEffect(() => { const p = Store.lastPickup(); if (p) setF((x) => ({ ...x, pickupName: p.name, pickupPhone: p.phone, pickupAddress: p.address })); }, []);
  const set = (k: keyof Form, v: string) => { setF((x) => ({ ...x, [k]: v })); setErr((e) => ({ ...e, [k]: "" })); };
  const book = () => {
    const d = toDraft(f), e = validate(d); setErr(e);
    const first = Object.keys(e)[0];
    if (first) { if (first === "value") setMore(true); (document.querySelector(`[name="${first}"]`) as HTMLElement | null)?.focus(); return; }
    const r = Store.add(d);
    setF({ ...empty, pickupName: f.pickupName, pickupPhone: f.pickupPhone, pickupAddress: f.pickupAddress }); setMore(false);
    s.say(`Delivery ${r.id} booked.`);
  };
  const In = (k: keyof Form, placeholder: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => <span className="qin"><input name={k} value={f[k]} placeholder={placeholder} aria-label={placeholder} aria-invalid={!!err[k]} onChange={(e) => set(k, e.target.value)} {...extra} />{err[k] && <em>{err[k]}</em>}</span>;

  const match = (o: Delivery) => !q || (o.id + " " + o.drop.name + " " + o.drop.phone + " " + o.pickup.name).toLowerCase().includes(q.toLowerCase());
  const shown = all.filter(match), cancelled = shown.filter((o) => o.status === "Cancelled");
  const move = (o: Delivery, to: string) => { Store.setStatus(o.id, to); s.say(`${o.id}: ${to}`); };
  const totals: [string, number, string][] = [["Booked today", all.filter((o) => isToday(o.created)).length, "blue"], ["In progress", all.filter((o) => NEXT[o.status]).length, "amber"], ["Delivered", all.filter((o) => o.status === "Delivered").length, "green"]];

  const Card = ({ o }: { o: Delivery }) => { const I = typeIcon[o.type] ?? Package; return (
    <article className="qcard">
      <header><span className="qtype"><I size={14} />{o.type}</span><b>{o.id}</b></header>
      <div className="qroute"><p><i className="g" /><span><b>{o.pickup.name}</b><small>{o.pickup.address}</small></span></p><p><i className="r" /><span><b>{o.drop.name} · {o.drop.phone}</b><small>{o.drop.address}</small></span></p></div>
      {o.note && <p className="qnote">{o.note}</p>}
      <footer><small>{o.weight} kg{o.value ? ` · ₹${o.value.toLocaleString("en-IN")}` : ""} · {when(o.updated)}</small>
        {NEXT[o.status] && <span><button className="qx" onClick={() => setAsk(o.id)}>Cancel</button><button className="qgo" onClick={() => move(o, NEXT[o.status])}>{NEXT[o.status] === "Picked Up" ? "Picked Up" : "Delivered"}<ArrowRight size={13} /></button></span>}
        {o.status === "Delivered" && <span className="qdone"><Check size={13} />Done</span>}</footer>
    </article>); };

  return (
    <div className="quick-d">
      {ask && <Modal title="Cancel delivery" caps onClose={() => setAsk("")}><div className="mform flat"><p className="hconfirm">Cancel delivery <b>{ask}</b>? This can&apos;t be undone.</p>
        <footer><button type="button" className="btn line" onClick={() => setAsk("")}>Keep It</button><button type="button" className="btn red" onClick={() => { const o = all.find((x) => x.id === ask); if (o) move(o, "Cancelled"); setAsk(""); }}>Cancel Delivery</button></footer></div></Modal>}

      <div className="qtop">
        <div><h1><Bike size={20} />Quick Delivery</h1><p>Same-city pickup and drop. Book in under a minute, then move each delivery along the board.</p></div>
        <div className="qtotals">{totals.map(([l, n, t]) => <span key={l} className={t}><b>{n}</b><small>{l}</small></span>)}</div>
      </div>

      <div className="qgrid">
        <form className="card qform" noValidate onSubmit={(e) => { e.preventDefault(); book(); }}>
          <h2>Book a delivery</h2>
          <div className="qstops">
            <div className="qstop"><i className="g"><MapPin size={12} /></i><b>Pickup from</b>{In("pickupName", "Name / shop")}{In("pickupPhone", "Mobile number", { inputMode: "numeric", maxLength: 10 })}{In("pickupAddress", "Full pickup address")}</div>
            <div className="qstop"><i className="r"><MapPin size={12} /></i><b>Deliver to</b>{In("dropName", "Receiver name")}{In("dropPhone", "Mobile number", { inputMode: "numeric", maxLength: 10 })}{In("dropAddress", "Full drop address")}</div>
          </div>
          <b className="qlabel">What are you sending?</b>
          <div className="qchips" role="radiogroup" aria-label="Parcel type">{CONFIG.parcelTypes.map((t) => { const I = typeIcon[t]; return <button type="button" key={t} role="radio" aria-checked={f.type === t} name={t === CONFIG.parcelTypes[0] ? "type" : undefined} className={f.type === t ? "on" : ""} onClick={() => set("type", t)}><I size={14} />{t}</button>; })}</div>
          {err.type && <em className="qerr">{err.type}</em>}
          <b className="qlabel">Weight</b>
          <div className="qweights">{CONFIG.quickWeights.map((w) => <button type="button" key={w} className={+f.weight === w ? "on" : ""} onClick={() => set("weight", String(w))}>{w} kg</button>)}{In("weight", "Other", { inputMode: "decimal" })}</div>
          <button type="button" className="qmore" aria-expanded={more} onClick={() => setMore(!more)}>{more ? <ChevronUp size={14} /> : <ChevronDown size={14} />}More details (optional)</button>
          {more && <div className="qextra">{In("value", "Parcel value in ₹", { inputMode: "numeric" })}{In("note", "Note for the rider")}</div>}
          <button className="qbook" disabled={!ready}>Book Delivery<ArrowRight size={16} /></button>
          <p className="qhint">Up to {CONFIG.maxWeightKg} kg. A delivery can be cancelled until it is marked delivered.</p>
        </form>

        <section className="qboard">
          <div className="qbar"><label className="searchbox sm"><Search size={14} /><input placeholder="Search tracking no., receiver or mobile" value={q} onChange={(e) => setQ(e.target.value.trim())} aria-label="Search deliveries" /></label>
            {q && <button className="qclear" onClick={() => setQ("")}><X size={13} />Clear</button>}<span className="grow" />
            <button className="qtoggle" aria-pressed={showCancelled} onClick={() => setShowCancelled(!showCancelled)}>Cancelled ({cancelled.length})</button></div>
          <div className="qcols">{CONFIG.stages.map((st) => { const list = shown.filter((o) => o.status === st); return (
            <div className={"qcol " + stageClass(st)} key={st}><h3>{st === "Delivered" ? <CircleCheck size={14} /> : <i />}{st}<span>{list.length}</span></h3>
              {list.map((o) => <Card o={o} key={o.id} />)}
              {!list.length && <p className="qempty">{!ready ? "Loading…" : q ? "No match." : st === "Booked" ? "Nothing waiting. Book a delivery on the left." : st === "Picked Up" ? "No delivery on the road." : "Nothing delivered yet."}</p>}</div>); })}</div>
          {showCancelled && <div className="qcancelled"><h3>Cancelled</h3>{cancelled.map((o) => <p key={o.id}><b>{o.id}</b>{o.drop.name} · {o.drop.address}<small>{when(o.updated)}</small></p>)}{!cancelled.length && <p className="qempty">No cancelled deliveries.</p>}</div>}
        </section>
      </div>
    </div>
  );
}
