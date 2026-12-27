"use client";
import Link from "next/link";
import { ReactNode, useEffect, useMemo, useState } from "react";
import { Banknote, CalendarClock, Check, ChevronDown, Download, FileText, IndianRupee, Mail, MessageCircle, Phone, Send, TriangleAlert, Truck } from "lucide-react";
import { partner } from "@/lib/brand";
import { sellers } from "@/lib/data";
import { codByCustomer } from "@/lib/cod";
import { ageText, bucketOf, buckets, morningReport } from "@/lib/morningReport";
import Modal from "./Modal";

// Sample pickups and follow-ups. Replace with the franchise's real bookings from the API.
type Pick = { no: string; s: number; from: string; to: string; kg: number; boxes: number; mode: string; age: number; day: string; eway: string; done?: boolean };
const seed: Pick[] = [
  { no: "#00652", s: 1, from: "Pune", to: "Surat", kg: 120, boxes: 6, mode: "Surface", age: 0, day: "Today", eway: "" },
  { no: "#00651", s: 0, from: "Nashik", to: "Mumbai", kg: 50, boxes: 2, mode: "Surface", age: 0, day: "Today", eway: "2815 4410 9023" },
  { no: "#00650", s: 10, from: "Hyderabad", to: "Pune", kg: 18, boxes: 1, mode: "Courier", age: 0, day: "Tomorrow", eway: "" },
  { no: "#00647", s: 5, from: "Panaji", to: "New Delhi", kg: 240, boxes: 9, mode: "Rail", age: 1, day: "Today", eway: "3310 2207 5518" },
  { no: "#00645", s: 3, from: "Surat", to: "Jaipur", kg: 75, boxes: 3, mode: "Surface", age: 2, day: "Today", eway: "" },
  { no: "#00641", s: 7, from: "Ahmedabad", to: "Indore", kg: 32, boxes: 2, mode: "Bus", age: 3, day: "Today", eway: "1904 6632 1187" },
  { no: "#00633", s: 8, from: "New Delhi", to: "Kochi", kg: 410, boxes: 14, mode: "Surface", age: 5, day: "Today", eway: "" },
  { no: "#00649", s: 2, from: "Mumbai", to: "Pune", kg: 28, boxes: 2, mode: "Surface", age: 0, day: "Today", eway: "4471 0092 6610", done: true },
  { no: "#00648", s: 6, from: "Jaipur", to: "Ahmedabad", kg: 64, boxes: 3, mode: "Surface", age: 0, day: "Today", eway: "5120 3381 7745", done: true },
  { no: "#00619", s: 4, from: "Indore", to: "Bengaluru", kg: 60, boxes: 4, mode: "Surface", age: 9, day: "Today", eway: "2207 9914 3350" },
];
const BOOKED_YESTERDAY = 5, PICKED_YESTERDAY = 4;
const pays = [{ s: 2, amt: 1540, age: 1 }, { s: 6, amt: 3260, age: 3 }];
// COD that JDAC still has to pay to the customer (JDAC pays the customer directly, not the franchise).
const cods = codByCustomer.filter((x) => x.due > 0).slice(0, 4);
const rupee = (n: number) => "₹" + n.toLocaleString("en-IN");
const wa = (mobile: string, text: string) => `https://wa.me/91${mobile}?text=${encodeURIComponent(text)}`;
const KEY = "jdac-morning-report";

export default function PickupDesk({ aside }: { aside?: ReactNode }) {
  const [list, setList] = useState(seed), [filter, setFilter] = useState(-1), [open, setOpen] = useState(""), [tab, setTab] = useState(0), [mail, setMail] = useState(false);
  const [set, setSet] = useState({ on: true, time: "8:00 AM", email: "", whatsapp: true }), [sent, setSent] = useState<number[]>([]);
  useEffect(() => { try { const v = localStorage.getItem(KEY); if (v) setSet(JSON.parse(v)); } catch {} }, []);
  const save = (v: typeof set) => { setSet(v); try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} };
  const patch = (no: string, v: Partial<Pick>) => setList((l) => l.map((p) => (p.no === no ? { ...p, ...v } : p)));

  const waiting = list.filter((p) => !p.done), picked = list.length - waiting.length;
  const counts = buckets.map((_, i) => waiting.filter((p) => bucketOf(p.age) === i).length);
  const shown = waiting.filter((p) => filter < 0 || bucketOf(p.age) === filter).sort((a, b) => b.age - a.age);
  const noEway = waiting.filter((p) => !p.eway);
  const tabs = [["Payments", pays.length, IndianRupee], ["COD remittance", cods.length, Banknote], ["E-way bills", noEway.length, TriangleAlert], ["NDR", 1, Truck]] as const;

  const report = useMemo(() => {
    if (!mail) return null;
    const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "", root = window.location.origin + base;
    return morningReport({
      franchise: partner.name, franchiseId: "JDAC-PUN-0001", date: new Date().toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" }),
      bookedYesterday: BOOKED_YESTERDAY, pickedYesterday: PICKED_YESTERDAY, unpaidLinks: pays.length, openQuotes: 0, codDue: cods.length, panelUrl: root + "/pickup-requests/", logoUrl: root + "/logo.png",
      waiting: waiting.map((p) => ({ no: p.no, customer: sellers[p.s].user, route: `${p.from} → ${p.to}`, load: `${p.kg} kg · ${p.boxes} ${p.boxes === 1 ? "box" : "boxes"}`, age: p.age, eway: !!p.eway })),
    });
  }, [mail, list]); // eslint-disable-line react-hooks/exhaustive-deps
  const download = () => { if (!report) return; const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([report.html], { type: "text/html" })); a.download = "jdac-morning-report.html"; a.click(); URL.revokeObjectURL(a.href); };

  return (
    <div className="pd">
      <section className="pd-card">
        <header>
          <div><h2>Pickups</h2><p>{waiting.length} waiting · {picked} picked up today · oldest first</p></div>
          <button type="button" className="pd-mailbtn" onClick={() => setMail(true)}><Mail size={15} />Morning report<i className={set.on ? "on" : ""}>{set.on ? set.time : "Off"}</i></button>
        </header>
        <div className="pd-ages">
          <button type="button" className={filter < 0 ? "on" : ""} onClick={() => setFilter(-1)}><b>{waiting.length}</b><small>All waiting</small></button>
          {buckets.map((b, i) => <button type="button" key={b.label} className={filter === i ? "on" : ""} style={{ color: counts[i] ? b.tone : undefined }} onClick={() => setFilter(filter === i ? -1 : i)}><b>{counts[i]}</b><small>{b.label}</small></button>)}
        </div>
        <ul className="pd-list">
          {shown.map((p) => { const c = sellers[p.s], b = buckets[bucketOf(p.age)], more = open === p.no; return (
            <li key={p.no}>
              <div className="row">
                <span className="age" style={{ color: b.tone, borderColor: b.tone }}><b>{p.age === 0 ? "New" : p.age + "d"}</b><small>{p.day}</small></span>
                <span className="pwho"><b>{p.no} · {c.user}</b><small>{p.from} → {p.to} · {p.kg} kg · {p.boxes} {p.boxes === 1 ? "box" : "boxes"} · {p.mode}{!p.eway && <em>No e-way bill</em>}</small></span>
                <a className="ib" href={"tel:+91" + c.mobile} aria-label={"Call " + c.contact}><Phone size={15} /></a>
                <a className="ib wag" target="_blank" rel="noreferrer" aria-label={"WhatsApp " + c.contact} href={wa(c.mobile, `Namaste ${c.contact}, your JDAC pickup ${p.no} (${p.from} to ${p.to}, ${p.kg} kg) is planned for ${p.day.toLowerCase()}. Please keep the boxes packed and the invoice ready${p.eway ? "" : ", and share the e-way bill number"}. Thank you.`)}><MessageCircle size={15} /></a>
                <button type="button" className="done" onClick={() => patch(p.no, { done: true })}><Check size={14} />Picked up</button>
                <button type="button" className="ib" aria-label="More" aria-expanded={more} onClick={() => setOpen(more ? "" : p.no)}><ChevronDown size={16} /></button>
              </div>
              {more && <div className="more">
                <label><CalendarClock size={14} />Pickup day<select value={p.day} onChange={(e) => patch(p.no, { day: e.target.value })}><option>Today</option><option>Tomorrow</option><option>Day after</option></select></label>
                <label><FileText size={14} />E-way bill<input inputMode="numeric" placeholder="Add at pickup" value={p.eway} onChange={(e) => patch(p.no, { eway: e.target.value })} /></label>
                <small>{ageText(p.age)} · {c.contact} · {c.mobile}</small>
              </div>}
            </li>); })}
          {!shown.length && <li className="empty">{waiting.length ? "No pickups in this age group." : "All pickups are done. Nothing is waiting."}</li>}
        </ul>
      </section>

      <div className="pd-side">
      <section className="pd-card">
        <header><div><h2>Follow-ups</h2><p>Money and paperwork that need you</p></div></header>
        <div className="pd-tabs">{tabs.map(([l, n, I], i) => <button type="button" key={l} className={tab === i ? "on" : ""} onClick={() => setTab(i)}><I size={14} />{l}<i>{n}</i></button>)}</div>
        <ul className="pd-list small">
          {tab === 0 && pays.map((x, i) => { const c = sellers[x.s]; return <li key={i}><div className="row"><span className="pwho"><b>{c.user} · {rupee(x.amt)}</b><small>Payment link sent {x.age === 0 ? "today" : x.age + (x.age === 1 ? " day" : " days") + " ago"} · not paid</small></span>
            <a className="done wag" target="_blank" rel="noreferrer" onClick={() => setSent((s) => [...s, i])} href={wa(c.mobile, `Namaste ${c.contact}, a gentle reminder for your JDAC booking payment of ${rupee(x.amt)}. You can pay on the link we shared earlier. Thank you.`)}><Send size={13} />{sent.includes(i) ? "Sent" : "Remind"}</a></div></li>; })}
          {tab === 1 && cods.map((x) => <li key={x.c.id}><div className="row"><span className="pwho"><b>{x.c.user} · {rupee(x.due)}</b><small>{x.rows.filter((r) => r.state !== "Paid").length} COD shipments · JDAC to pay the customer · oldest {x.oldest} days</small></span><Link href="/cod-remittance" className="done">Track</Link></div></li>)}
          {tab === 1 && <li className="empty sum">{rupee(cods.reduce((n, x) => n + x.due, 0))} due to {cods.length} customers from JDAC</li>}
          {tab === 2 && (noEway.length ? noEway.map((p) => <li key={p.no}><div className="row"><span className="pwho"><b>{p.no} · {sellers[p.s].user}</b><small>{p.from} → {p.to} · pickup {p.day.toLowerCase()}</small></span>
            <input className="eway" inputMode="numeric" placeholder="E-way bill no." aria-label={"E-way bill for " + p.no} onKeyDown={(e) => { if (e.key === "Enter" && e.currentTarget.value.trim()) patch(p.no, { eway: e.currentTarget.value.trim() }); }} onBlur={(e) => { if (e.target.value.trim()) patch(p.no, { eway: e.target.value.trim() }); }} /></div></li>) : <li className="empty">Every waiting pickup has its e-way bill.</li>)}
          {tab === 3 && <li><div className="row"><span className="pwho"><b>1 delivery could not be completed</b><small>Call the customer and choose re-attempt or return</small></span><Link href="/ndr-orders" className="done">Open NDR</Link></div></li>}
        </ul>
      </section>
      {aside}
      </div>

      {mail && report && <Modal title="Morning report" sub="Sent to this franchise ID every morning" icon={<Mail size={18} />} onClose={() => setMail(false)}>
        <div className="pd-mail">
          <div className="opts">
            <label className="tog"><input type="checkbox" checked={set.on} onChange={(e) => save({ ...set, on: e.target.checked })} /><span />Send every morning</label>
            <label>At<select value={set.time} disabled={!set.on} onChange={(e) => save({ ...set, time: e.target.value })}>{["7:00 AM", "8:00 AM", "9:00 AM", "10:00 AM"].map((t) => <option key={t}>{t}</option>)}</select></label>
            <label className="grow">To<input type="email" placeholder="franchise email" value={set.email} disabled={!set.on} onChange={(e) => save({ ...set, email: e.target.value })} /></label>
            <label className="tog"><input type="checkbox" checked={set.whatsapp} disabled={!set.on} onChange={(e) => save({ ...set, whatsapp: e.target.checked })} /><span />Short copy on WhatsApp</label>
          </div>
          <p className="subj"><b>Subject:</b> {report.subject}</p>
          <iframe title="Morning report preview" srcDoc={report.html} />
          <div className="acts">
            <a className="pd-ghost" href={`mailto:${set.email}?subject=${encodeURIComponent(report.subject)}&body=${encodeURIComponent(report.text)}`}><Send size={14} />Send me a test</a>
            <button type="button" className="pd-ghost" onClick={download}><Download size={14} />Download email design</button>
          </div>
        </div>
      </Modal>}
    </div>
  );
}
