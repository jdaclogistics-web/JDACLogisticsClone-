"use client";
import { useEffect, useState } from "react";
import { ArrowRight, Banknote, Bike, Car, Check, ChevronDown, CircleCheck, MapPin, Plus, Route, Search, Sparkles, Trash2, Truck, Users, X } from "lucide-react";
import { AREAS, CONFIG, Delivery, Draft, HOME, NEXT, OTHER_CITIES, Stop, Store, VEHICLES, VehicleId, estimate, isToday, rupee, useDeliveries, validate, when } from "@/lib/hyperlocal";
import { useStore } from "./Store";
import Modal from "./Modal";

const vIcon: Record<VehicleId, typeof Bike> = { bike: Bike, auto: Car, mini: Truck, pickup: Truck };
const noStop: Stop = { name: "", phone: "", area: "", address: "" };
const fresh = { pickup: noStop, drops: [noStop], city: HOME, type: "", weight: "", vehicle: "bike" as VehicleId, pool: false, helper: false, codOn: false, cod: "", note: "" };
type Form = typeof fresh;
const trim = (s: Stop): Stop => ({ name: s.name.trim(), phone: s.phone.trim(), area: s.area, address: s.address.trim() });
const toDraft = (f: Form): Draft => { const v = VEHICLES.find((x) => x.id === f.vehicle)!, local = f.city === HOME;
  return { pickup: trim(f.pickup), drops: f.drops.map(trim), city: f.city, type: f.type, weight: +f.weight, vehicle: f.vehicle, pool: f.pool && v.pool && local, helper: f.helper && v.helper, cod: f.codOn ? +f.cod || 0 : 0, note: f.note.trim() }; };
const cls = (s: string) => s.toLowerCase().replace(/\s+/g, "-");

// Quick Delivery: pick a vehicle, add stops, see the fare, book. Then move each delivery along the board.
export default function QuickDelivery() {
  const s = useStore(), ready = useDeliveries(), all = ready ? Store.all() : [];
  const [f, setF] = useState<Form>(fresh), [err, setErr] = useState<Record<string, string>>({});
  const [q, setQ] = useState(""), [ask, setAsk] = useState(""), [showCancelled, setShowCancelled] = useState(false);
  // Start with the pickup details from the last booking already filled in.
  useEffect(() => { const p = Store.lastPickup(); if (p) setF((x) => ({ ...x, pickup: p })); }, []);
  const local = f.city === HOME, d = toDraft(f), fare = estimate(d), V = VEHICLES.find((x) => x.id === f.vehicle)!;
  const clear = (...keys: string[]) => setErr((e) => { const n = { ...e }; keys.forEach((k) => delete n[k]); return n; });
  const patch = (p: Partial<Form>, ...keys: string[]) => { setF((x) => ({ ...x, ...p })); clear(...keys); };
  const setStop = (i: number, k: keyof Stop, v: string) => { const key = (i < 0 ? "pickup" : "drop" + i) + k[0].toUpperCase() + k.slice(1);
    setF((x) => (i < 0 ? { ...x, pickup: { ...x.pickup, [k]: v } } : { ...x, drops: x.drops.map((st, j) => (j === i ? { ...st, [k]: v } : st)) })); clear(key); };
  // A heavier parcel moves the choice up to the smallest vehicle that can carry it.
  const setWeight = (w: string) => { const fit = VEHICLES.find((v) => v.cap >= +w); patch({ weight: w, vehicle: +w > V.cap && fit ? fit.id : f.vehicle }, "weight"); };
  const setCity = (c: string) => patch({ city: c, drops: [{ ...f.drops[0], area: "" }], pool: c === HOME && f.pool }, "drop0Area");
  const book = () => {
    const e = validate(d); if (fare.problem) e.weight = fare.problem; if (f.codOn && !(+f.cod > 0)) e.cod = "Enter the amount to collect";
    setErr(e); const first = Object.keys(e)[0];
    if (first) { (document.querySelector(`[name="${first}"]`) as HTMLElement | null)?.focus(); return; }
    const r = Store.add(d);
    setF({ ...fresh, pickup: f.pickup, vehicle: f.vehicle }); s.say(`Delivery ${r.id} booked for ${rupee(r.fare.total)}.`);
  };

  const stopFields = (i: number, st: Stop, needArea: boolean) => { const p = i < 0 ? "pickup" : "drop" + i, E = (k: string) => err[p + k] && <em>{err[p + k]}</em>;
    return <>
      <span className="qpair"><span className="qin"><input name={p + "Name"} value={st.name} placeholder={i < 0 ? "Name / shop" : "Receiver name"} aria-label={i < 0 ? "Pickup name" : "Receiver name"} aria-invalid={!!err[p + "Name"]} onChange={(e) => setStop(i, "name", e.target.value)} />{E("Name")}</span>
        <span className="qin"><input name={p + "Phone"} value={st.phone} placeholder="Mobile" aria-label="Mobile number" inputMode="numeric" maxLength={10} aria-invalid={!!err[p + "Phone"]} onChange={(e) => setStop(i, "phone", e.target.value)} />{E("Phone")}</span></span>
      <span className="qpair wide">{needArea && <span className="qin"><span className="sel"><select name={p + "Area"} value={st.area} aria-label="Area" aria-invalid={!!err[p + "Area"]} onChange={(e) => setStop(i, "area", e.target.value)}><option value="">Area</option>{AREAS.map((a) => <option key={a[0]}>{a[0]}</option>)}</select><ChevronDown size={14} /></span>{E("Area")}</span>}
        <span className="qin"><input name={p + "Address"} value={st.address} placeholder={needArea ? "Building, street, landmark" : "Full address in " + f.city} aria-label="Address" aria-invalid={!!err[p + "Address"]} onChange={(e) => setStop(i, "address", e.target.value)} />{E("Address")}</span></span>
    </>; };

  const match = (o: Delivery) => !q || (o.id + " " + o.pickup.name + " " + o.drops.map((x) => x.name + " " + x.phone).join(" ")).toLowerCase().includes(q.toLowerCase());
  const shown = all.filter(match), cancelled = shown.filter((o) => o.status === "Cancelled");
  const move = (o: Delivery, to: string) => { Store.setStatus(o.id, to); s.say(`${o.id}: ${to}`); };
  const totals: [string, number, string][] = [["Booked today", all.filter((o) => isToday(o.created)).length, "blue"], ["In progress", all.filter((o) => NEXT[o.status]).length, "amber"], ["Delivered", all.filter((o) => o.status === "Delivered").length, "green"]];

  const card = (o: Delivery) => { const I = vIcon[o.vehicle], v = VEHICLES.find((x) => x.id === o.vehicle)!; return (
    <article className="qcard" key={o.id}>
      <header><span className="qtype"><I size={14} />{v.name}</span><b>{o.id}</b></header>
      {(o.pool || o.cod > 0 || o.helper || o.fare.network) && <p className="qtags">{o.fare.network && <i className="net"><Route size={11} />City-to-City · {o.city}</i>}{o.pool && <i className="pool"><Users size={11} />Pool</i>}{o.cod > 0 && <i className="cod"><Banknote size={11} />Collect {rupee(o.cod)}</i>}{o.helper && <i>Helper</i>}</p>}
      <div className="qroute"><p><i className="g" /><span><b>{o.pickup.name}</b><small>{[o.pickup.address, o.pickup.area].filter(Boolean).join(", ")}</small></span></p>
        {o.drops.map((x, i) => <p key={i}><i className="r">{o.drops.length > 1 ? i + 1 : ""}</i><span><b>{x.name} · {x.phone}</b><small>{[x.address, x.area || o.city].filter(Boolean).join(", ")}</small></span></p>)}</div>
      {o.fare.network && <p className="qnote net">Rider hands over at the JDAC hub, then {o.fare.network.carrier} ({o.fare.network.days} {o.fare.network.days === 1 ? "day" : "days"}).</p>}
      {o.note && <p className="qnote">{o.note}</p>}
      <footer><small><b>{rupee(o.fare.total)}</b> · {o.type} · {o.weight} kg{o.fare.km && !o.fare.network ? ` · ${o.fare.km} km` : ""}<br />{when(o.updated)}{NEXT[o.status] ? <> · Drop OTP <b>{o.otp}</b></> : null}</small>
        {NEXT[o.status] && <span><button className="qx" onClick={() => setAsk(o.id)}>Cancel</button><button className="qgo" onClick={() => move(o, NEXT[o.status])}>{NEXT[o.status]}<ArrowRight size={13} /></button></span>}
        {o.status === "Delivered" && <span className="qdone"><Check size={13} />Done</span>}</footer>
    </article>); };

  return (
    <div className="quick-d">
      {ask && <Modal title="Cancel delivery" caps onClose={() => setAsk("")}><div className="mform flat"><p className="hconfirm">Cancel delivery <b>{ask}</b>? This can&apos;t be undone.</p>
        <footer><button type="button" className="btn line" onClick={() => setAsk("")}>Keep It</button><button type="button" className="btn red" onClick={() => { const o = all.find((x) => x.id === ask); if (o) move(o, "Cancelled"); setAsk(""); }}>Cancel Delivery</button></footer></div></Modal>}

      <div className="qtop">
        <div><h1><Bike size={20} />Quick Delivery</h1><p>Pick a vehicle, add up to {CONFIG.maxStops} stops and see the fare before you book. Serving {HOME}.</p></div>
        <div className="qtotals">{totals.map(([l, n, t]) => <span key={l} className={t}><b>{n}</b><small>{l}</small></span>)}</div>
      </div>

      <div className="qgrid">
        <form className="card qform" noValidate onSubmit={(e) => { e.preventDefault(); book(); }}>
          <h2>Book a delivery</h2>
          <div className="qstops">
            <div className="qstop"><i className="g"><MapPin size={12} /></i><b>Pickup from</b>{stopFields(-1, f.pickup, true)}</div>
            {f.drops.map((st, i) => <div className="qstop" key={i}><i className="r">{f.drops.length > 1 ? i + 1 : <MapPin size={12} />}</i>
              <b>{f.drops.length > 1 ? `Stop ${i + 1}` : "Deliver to"}{i === 0 && <span className="sel city"><select value={f.city} aria-label="Delivery city" onChange={(e) => setCity(e.target.value)}><option value={HOME}>{HOME} (same city)</option>{OTHER_CITIES.map((c) => <option key={c}>{c}</option>)}</select><ChevronDown size={13} /></span>}
                {i > 0 && <button type="button" className="qdel" aria-label={`Remove stop ${i + 1}`} onClick={() => patch({ drops: f.drops.filter((_, j) => j !== i) })}><Trash2 size={13} /></button>}</b>
              {stopFields(i, st, local)}</div>)}
          </div>
          {local && f.drops.length < CONFIG.maxStops && <button type="button" className="qmore" onClick={() => patch({ drops: [...f.drops, noStop] })}><Plus size={14} />Add another stop</button>}

          <b className="qlabel">What are you sending?</b>
          <div className="qchips" role="radiogroup" aria-label="Parcel type">{CONFIG.parcelTypes.map((t, i) => <button type="button" key={t} role="radio" aria-checked={f.type === t} name={i ? undefined : "type"} className={f.type === t ? "on" : ""} onClick={() => patch({ type: t }, "type")}>{t}</button>)}</div>
          {err.type && <em className="qerr">{err.type}</em>}
          <b className="qlabel">Weight</b>
          <div className="qweights">{CONFIG.quickWeights.map((w) => <button type="button" key={w} className={+f.weight === w ? "on" : ""} onClick={() => setWeight(String(w))}>{w} kg</button>)}
            <span className="qin"><input name="weight" value={f.weight} placeholder="Other" aria-label="Weight in kg" inputMode="decimal" aria-invalid={!!err.weight} onChange={(e) => setWeight(e.target.value)} /></span></div>
          {err.weight && <em className="qerr">{err.weight}</em>}

          <b className="qlabel">{local ? "Choose a vehicle" : "Vehicle for the local pickup"}</b>
          <div className="qveh" role="radiogroup" aria-label="Vehicle">{VEHICLES.map((v) => { const I = vIcon[v.id], small = +f.weight > v.cap, price = estimate({ ...d, vehicle: v.id, pool: d.pool && v.pool, helper: d.helper && v.helper }).total;
            return <button type="button" key={v.id} role="radio" aria-checked={f.vehicle === v.id} disabled={small} className={f.vehicle === v.id ? "on" : ""} onClick={() => patch({ vehicle: v.id }, "weight")}><I size={v.id === "pickup" ? 24 : 20} /><b>{v.name}</b><small>up to {v.cap} kg</small><strong>{small ? "Too small" : rupee(price)}</strong></button>; })}</div>

          <div className="qusp"><h3><Sparkles size={14} />Only with JDAC</h3>
            <label className={d.pool ? "on" : ""} aria-disabled={!local || !V.pool}><input type="checkbox" checked={d.pool} disabled={!local || !V.pool} onChange={(e) => patch({ pool: e.target.checked })} /><span><b><Users size={13} />Pool &amp; Save {CONFIG.poolDiscount * 100}%</b><small>{!local ? "Same-city deliveries only." : !V.pool ? `Not available on ${V.name}.` : `Share the vehicle with nearby drops. Delivered within ${CONFIG.poolHours} hours.`}</small></span></label>
            <label className={f.codOn ? "on" : ""}><input type="checkbox" checked={f.codOn} onChange={(e) => patch({ codOn: e.target.checked }, "cod")} /><span><b><Banknote size={13} />Collect cash for me</b><small>The rider collects from the receiver. It reaches your Earnings wallet the next day.</small>
              {f.codOn && <span className="qin"><input name="cod" value={f.cod} placeholder="Amount to collect in ₹" aria-label="Amount to collect" inputMode="numeric" aria-invalid={!!err.cod} onChange={(e) => patch({ cod: e.target.value }, "cod")} />{err.cod && <em>{err.cod}</em>}</span>}</span></label>
            <div className={local ? "c2c" : "c2c on"}><Route size={15} /><span><b>City-to-City in the same booking</b><small>{local ? `Sending outside ${HOME}? Change the city next to "Deliver to". The rider picks up and the parcel travels on the JDAC network.` : fare.network ? `Rider picks up in ${HOME}, then ${fare.network.carrier} carries it to ${f.city} in ${fare.network.days} ${fare.network.days === 1 ? "day" : "days"}. No second booking.` : `Enter the weight to see the carrier for ${f.city}.`}</small></span></div>
          </div>
          {V.helper && <label className="qcheck"><input type="checkbox" checked={f.helper} onChange={(e) => patch({ helper: e.target.checked })} />Add a loading helper (+{rupee(CONFIG.helperFee)})</label>}
          <span className="qin"><input value={f.note} placeholder="Note for the rider (optional)" aria-label="Note for the rider" onChange={(e) => patch({ note: e.target.value })} /></span>

          <div className="qfare" aria-live="polite">{fare.lines.map(([l, v]) => <p key={l} className={v < 0 ? "save" : ""}>{l}<span>{rupee(v)}</span></p>)}
            {local && !fare.km && <p className="hint">Choose the pickup and drop areas to add the distance.</p>}
            <p className="total">Estimated fare{fare.km && local ? ` · ${fare.km} km` : ""}<span>{rupee(fare.total)}</span></p></div>
          <button className="qbook" disabled={!ready}>Book for {rupee(fare.total)}<ArrowRight size={16} /></button>
          <p className="qhint">Fares are estimates from sample rates. A delivery can be cancelled until it is marked delivered.</p>
        </form>

        <section className="qboard">
          <div className="qbar"><label className="searchbox sm"><Search size={14} /><input placeholder="Search tracking no., receiver or mobile" value={q} onChange={(e) => setQ(e.target.value.trim())} aria-label="Search deliveries" /></label>
            {q && <button className="qclear" onClick={() => setQ("")}><X size={13} />Clear</button>}<span className="grow" />
            <button className="qtoggle" aria-pressed={showCancelled} onClick={() => setShowCancelled(!showCancelled)}>Cancelled ({cancelled.length})</button></div>
          <div className="qcols">{CONFIG.stages.map((st) => { const list = shown.filter((o) => o.status === st); return (
            <div className={"qcol " + cls(st)} key={st}><h3>{st === "Delivered" ? <CircleCheck size={14} /> : <i />}{st}<span>{list.length}</span></h3>
              {list.map(card)}
              {!list.length && <p className="qempty">{!ready ? "Loading…" : q ? "No match." : st === "Booked" ? "Nothing waiting. Book a delivery on the left." : st === "Picked Up" ? "No delivery on the road." : "Nothing delivered yet."}</p>}</div>); })}</div>
          {showCancelled && <div className="qcancelled"><h3>Cancelled</h3>{cancelled.map((o) => <p key={o.id}><b>{o.id}</b>{o.drops[0].name} · {o.drops[0].address}<small>{when(o.updated)}</small></p>)}{!cancelled.length && <p className="qempty">No cancelled deliveries.</p>}</div>}
        </section>
      </div>
    </div>
  );
}
