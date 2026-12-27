"use client";
import Link from "next/link";
import { useState } from "react";
import { ChevronDown, Download, MapPin, Search, Send, Truck } from "lucide-react";
import { sellers } from "@/lib/data";
import { ageText, bucketOf, buckets } from "@/lib/morningReport";
import { awbOf, pendingSeed, pickedUp, pickupAddress, pickupTotals as T } from "@/lib/pickups";

// Pickups, from the franchise's side: everything booked, what is picked up and what is still pending.
// View only. The transporter marks a pickup as done on the vendor side; the franchise follows up the pending ones.
const tabs = ["Pending", "Picked up", "All"] as const;
const wa = (mobile: string, text: string) => `https://wa.me/91${mobile}?text=${encodeURIComponent(text)}`;
const byCarrier = (() => { const m: Record<string, [number, number]> = {}; pendingSeed.forEach((p) => { (m[p.carrier] ??= [0, 0])[0]++; }); pickedUp.forEach((o) => { (m[o.carrier] ??= [0, 0])[1]++; }); return Object.entries(m).sort((a, b) => b[1][0] - a[1][0] || b[1][1] - a[1][1]); })();

export default function Pickups() {
  const [tab, setTab] = useState<(typeof tabs)[number]>("Pending"), [q, setQ] = useState(""), [car, setCar] = useState(""), [age, setAge] = useState(-1), [open, setOpen] = useState(""), [more, setMore] = useState(15);
  const term = q.trim().toLowerCase(), pct = Math.round((T.done / T.all) * 100);
  const pend = pendingSeed.filter((p) => (!car || p.carrier === car) && (age < 0 || bucketOf(p.age) === age) && (!term || [p.no, sellers[p.s].company, sellers[p.s].mobile, p.from, p.to, p.carrier].join(" ").toLowerCase().includes(term))).sort((a, b) => b.age - a.age);
  const done = pickedUp.filter((o) => (!car || o.carrier === car) && (!term || [o.no, o.awb, o.cust, o.mobile, o.from.city, o.to.city, o.carrier].join(" ").toLowerCase().includes(term)));
  const showPend = tab !== "Picked up" && pend.length > 0, showDone = tab !== "Pending";
  const csv = () => {
    const rows = [["Order", "AWB", "Customer", "Mobile", "From", "To", "Kg", "Boxes", "Transporter", "Pickup status", "Waiting days", "Booked on"], ...pend.map((p) => [p.no, "", sellers[p.s].company, sellers[p.s].mobile, p.from, p.to, p.kg, p.boxes, p.carrier, "Pending", p.age, ""]), ...done.map((o) => [o.no, o.awb, o.cust, o.mobile, o.from.city, o.to.city, o.kg, o.boxes, o.carrier, "Picked up", "", o.date])];
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n")], { type: "text/csv" })); a.download = "jdac-pickups.csv"; a.click(); URL.revokeObjectURL(a.href);
  };
  return (
    <div className="cu pk">
      <div className="cu-head"><div><h1>Pickups</h1><p>Every pickup you have booked. The transporter marks a pickup as done; you follow up the pending ones.</p></div><button type="button" className="cu-add ghost" onClick={csv}><Download size={15} />Download</button></div>
      <div className="cu-tiles">
        <button type="button" className={tab === "All" ? "on" : ""} onClick={() => { setTab("All"); setAge(-1); }}><small>All pickups booked</small><b>{T.all}</b><i>Since you started</i></button>
        <button type="button" className={tab === "Picked up" ? "on" : ""} onClick={() => { setTab("Picked up"); setAge(-1); }}><small>Picked up</small><b className="ok">{T.done}</b><i>{pct}% of all pickups</i></button>
        <button type="button" className={tab === "Pending" && age < 0 ? "on" : ""} onClick={() => { setTab("Pending"); setAge(-1); }}><small>Pending</small><b className="warn">{T.pending}</b><i>Waiting for the transporter</i></button>
        <button type="button" className={tab === "Pending" && age === 3 ? "on" : ""} onClick={() => { setTab("Pending"); setAge(3); }}><small>Late · over 7 days</small><b className={pendingSeed.some((p) => bucketOf(p.age) === 3) ? "bad" : ""}>{pendingSeed.filter((p) => bucketOf(p.age) === 3).length}</b><i>Call the transporter today</i></button>
      </div>
      <div className="pk-prog" role="img" aria-label={`${T.done} of ${T.all} pickups done`}><span style={{ width: pct + "%" }} /><b>{T.done} picked up</b><em>{T.pending} pending</em></div>
      <div className="pk-cols">
        <div className="pk-main">
          <div className="cu-bar">
            <div className="cu-search"><Search size={16} /><input value={q} onChange={(e) => { setQ(e.target.value); setMore(15); }} placeholder="Search order, AWB, customer, mobile or city" aria-label="Search pickups" /></div>
            <div className="cu-chips" role="group" aria-label="Show">{tabs.map((x) => <button type="button" key={x} className={x === tab ? "on" : ""} aria-pressed={x === tab} onClick={() => { setTab(x); setAge(-1); setMore(15); }}>{x}<i>{x === "Pending" ? T.pending : x === "Picked up" ? T.done : T.all}</i></button>)}</div>
            <label>Transporter<select value={car} onChange={(e) => setCar(e.target.value)}><option value="">All</option>{byCarrier.map(([c]) => <option key={c}>{c}</option>)}</select></label>
          </div>
          {tab === "Pending" && <div className="cu-chips pk-age" role="group" aria-label="Waiting since"><button type="button" className={age < 0 ? "on" : ""} onClick={() => setAge(-1)}>Any age</button>{buckets.map((b, i) => <button type="button" key={b.label} className={age === i ? "on" : ""} onClick={() => setAge(age === i ? -1 : i)}>{b.label}<i>{pendingSeed.filter((p) => bucketOf(p.age) === i).length}</i></button>)}</div>}
          <ul className="pk-list">
            {showPend && tab === "All" && <li className="pk-sep">Pending · {pend.length}</li>}
            {tab !== "Picked up" && pend.map((p) => { const c = sellers[p.s], b = buckets[bucketOf(p.age)], on = open === p.no; return <li key={p.no} className={on ? "on" : ""}>
              <button type="button" className="row" aria-expanded={on} onClick={() => setOpen(on ? "" : p.no)}>
                <span className="age" style={{ color: b.tone, borderColor: b.tone }}><b>{p.age === 0 ? "New" : p.age + "d"}</b><small>waiting</small></span>
                <span className="pwho"><b>{p.no} · {c.company}</b><small>AWB {awbOf(p.no)} · {p.from} → {p.to} · {p.kg} kg · {p.boxes} {p.boxes === 1 ? "box" : "boxes"} · {p.mode}</small></span>
                <span className="car"><Truck size={13} />{p.carrier}</span>
                <span className="day">Pickup {p.day.toLowerCase()}{!p.eway && <em>No e-way bill</em>}</span>
                <i className="st pending">Pending</i><ChevronDown size={16} className="chev" />
              </button>
              {on && <div className="pk-more">
                <p><MapPin size={14} /><span><b>Pickup address</b>{pickupAddress(p)}</span></p>
                <p><span><b>Contact</b>{c.contact} · {c.mobile}</span></p>
                <p><span><b>Status</b>{ageText(p.age)} · with {p.carrier}. It changes to picked up when the transporter collects it.</span></p>
                <div><a className="pkwa" target="_blank" rel="noreferrer" href={wa(c.mobile, `Namaste ${c.contact}, your JDAC pickup ${p.no} (${p.from} to ${p.to}, ${p.kg} kg) is planned for ${p.day.toLowerCase()} with ${p.carrier}. Please keep the boxes packed and the invoice ready${p.eway ? "" : ", and share the e-way bill number"}. Thank you.`)}><Send size={13} />Remind customer on WhatsApp</a><Link href={`/all-orders?q=${encodeURIComponent(p.no)}`}>Open in orders</Link></div>
              </div>}
            </li>; })}
            {tab !== "Picked up" && !pend.length && <li className="cu-empty">{T.pending ? "No pending pickup matches." : "Nothing is pending. Every pickup is done."}</li>}
            {showDone && tab === "All" && <li className="pk-sep">Picked up · {done.length}</li>}
            {showDone && done.slice(0, more).map((o) => <li key={o.awb}><Link className="row" href={`/all-orders?q=${o.awb}`}>
              <span className="age ok"><b>✓</b><small>done</small></span>
              <span className="pwho"><b>{o.no} · {o.cust}</b><small>{o.from.city} → {o.to.city} · {o.kg} kg · {o.boxes} {o.boxes === 1 ? "box" : "boxes"} · AWB {o.awb}</small></span>
              <span className="car"><Truck size={13} />{o.carrier}</span>
              <span className="day">Booked {o.date}</span>
              <i className="st done">Picked up</i><em className="now">{o.status}</em>
            </Link></li>)}
            {showDone && !done.length && <li className="cu-empty">No picked-up shipment matches.</li>}
          </ul>
          {showDone && done.length > more && <button type="button" className="cu-more" onClick={() => setMore(more + 20)}>Show 20 more · {done.length - more} left</button>}
        </div>
        <aside className="pk-side">
          <h2>By transporter</h2>
          <ul>{byCarrier.map(([c, [p, d]]) => <li key={c}><button type="button" className={car === c ? "on" : ""} onClick={() => setCar(car === c ? "" : c)}><b>{c}</b><span>{p > 0 && <i className="warn">{p} pending</i>}<i>{d} picked up</i></span></button></li>)}</ul>
          <p>Tap a transporter to see only its pickups.</p>
        </aside>
      </div>
    </div>
  );
}
