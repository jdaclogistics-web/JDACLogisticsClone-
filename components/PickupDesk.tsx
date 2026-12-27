"use client";
import Link from "next/link";
import { ReactNode, useEffect, useMemo, useState } from "react";
import { LifeBuoy, IdCard, Banknote, CalendarClock, Check, ChevronDown, ChevronRight, Download, FileText, IndianRupee, Mail, MessageCircle, Send, TriangleAlert, Truck } from "lucide-react";
import { partner } from "@/lib/brand";
import { sellers } from "@/lib/data";
import { codByCustomer } from "@/lib/cod";
import { ageText, bucketOf, buckets, morningReport } from "@/lib/morningReport";
import { awbOf, pendingSeed, pickupTotals, type Pending } from "@/lib/pickups";
import { fullName } from "@/lib/transporters";
import { allPast } from "@/lib/samples";
import { dueByCustomer, dueMessage, ndrSeed, rupee as inr, weightSeed, kycRows, ticketSeed } from "@/lib/desk";
import Modal from "./Modal";
import { useBase } from "@/lib/useBase";

// Pending pickups come from lib/pickups (sample). The franchise watches them; the transporter marks them done.
type Pick = Pending;
const seed = pendingSeed;
const BOOKED_YESTERDAY = 5, PICKED_YESTERDAY = 4;
// COD that JDAC still has to pay to the customer (JDAC pays the customer directly, not the franchise).
const cods = codByCustomer.filter((x) => x.due > 0).slice(0, 4);
const rupee = (n: number) => "₹" + n.toLocaleString("en-IN");
const wa = (mobile: string, text: string) => `https://wa.me/91${mobile}?text=${encodeURIComponent(text)}`;
const KEY = "jdac-morning-report";

export default function PickupDesk({ aside, below, cust = "" }: { aside?: ReactNode; below?: ReactNode; cust?: string }) {
  const base = useBase();
  const [list, setList] = useState(seed), [filter, setFilter] = useState(-1), [open, setOpen] = useState(""), [tab, setTab] = useState(0), [mail, setMail] = useState(false);
  const [set, setSet] = useState({ on: true, time: "8:00 AM", email: "", whatsapp: true });
  useEffect(() => { try { const v = localStorage.getItem(KEY); if (v) setSet(JSON.parse(v)); } catch {} }, []);
  const save = (v: typeof set) => { setSet(v); try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} };
  const patch = (no: string, v: Partial<Pick>) => setList((l) => l.map((p) => (p.no === no ? { ...p, ...v } : p)));

  const mine = (name: string) => !cust || name === cust, dues = dueByCustomer.filter((x) => mine(x.c.company));
  const waiting = list.filter((p) => mine(sellers[p.s].company)), picked = cust ? allPast.filter((o) => o.cust === cust && o.status !== "Booked").length : pickupTotals.done, total = waiting.length + picked, pct = Math.round((picked / Math.max(1, total)) * 100);
  const counts = buckets.map((_, i) => waiting.filter((p) => bucketOf(p.age) === i).length);
  const shown = waiting.filter((p) => filter < 0 || bucketOf(p.age) === filter).sort((a, b) => b.age - a.age);
  const noEway = waiting.filter((p) => !p.eway);
  const ndrOpen = ndrSeed.filter((r) => mine(r.o.cust)).filter((r) => r.state === "Need action" || r.state === "Return advised"), wtOpen = weightSeed.filter((r) => mine(r.o.cust)).filter((r) => r.state === "New" || r.state === "Customer informed");
  const dueTotal = dues.reduce((n, x) => n + x.due, 0);
  const kycPending = kycRows.filter((r) => r.state !== "Verified" && mine(r.c.company));
  const tix = ticketSeed.filter((t) => t.state !== "Resolved" && (!cust || t.cust === cust));
  const tabs = [["NDR", ndrOpen.length, Truck], ["Weight", wtOpen.length, TriangleAlert], ["COD", cods.length, Banknote], ["E-way bills", noEway.length, FileText], ["KYC", kycPending.length, IdCard], ["Tickets", tix.length, LifeBuoy]] as const;

  const report = useMemo(() => {
    if (!mail) return null;
    const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "", root = window.location.origin + base;
    return morningReport({
      franchise: partner.name, franchiseId: "JDAC-PUN-0001", date: new Date().toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" }),
      bookedYesterday: BOOKED_YESTERDAY, pickedYesterday: PICKED_YESTERDAY, unpaidLinks: dueByCustomer.length, openQuotes: 0, codDue: cods.length, panelUrl: root + "/pickup-requests/", logoUrl: root + "/logo.png",
      waiting: waiting.map((p) => ({ no: p.no, customer: sellers[p.s].user, route: `${p.from} → ${p.to}`, load: `${p.kg} kg · ${p.boxes} ${p.boxes === 1 ? "box" : "boxes"}`, age: p.age, eway: !!p.eway })),
    });
  }, [mail, list]); // eslint-disable-line react-hooks/exhaustive-deps
  const download = () => { if (!report) return; const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([report.html], { type: "text/html" })); a.download = "jdac-morning-report.html"; a.click(); URL.revokeObjectURL(a.href); };

  return (
    <div className="pd">
      <div className="pd-main">
      <section className="pd-card">
        <header>
          <div><h2>Pickups</h2><p><b className="ok">{picked} picked up</b> · <b className="warn">{waiting.length} pending</b> · status comes from the transporter</p></div>
          <Link href="/pickup-requests" className="pd-mailbtn">All pickups<ChevronRight size={15} /></Link>
          <button type="button" className="pd-mailbtn" onClick={() => setMail(true)}><Mail size={15} /><span className="lbl">Morning report</span><i className={set.on ? "on" : ""}>{set.on ? set.time : "Off"}</i></button>
        </header>
        <div className="pd-ages">
          <button type="button" className={filter < 0 ? "on" : ""} onClick={() => setFilter(-1)}><b>{waiting.length}</b><small>All pending</small></button>
          {buckets.map((b, i) => <button type="button" key={b.label} className={filter === i ? "on" : ""} style={{ color: counts[i] ? b.tone : undefined }} onClick={() => setFilter(filter === i ? -1 : i)}><b>{counts[i]}</b><small>{b.label}</small></button>)}
        </div>
        <ul className="pd-list">
          {shown.map((p) => { const c = sellers[p.s], b = buckets[bucketOf(p.age)], more = open === p.no; return (
            <li key={p.no}>
              <div className="row">
                <span className="age" style={{ color: b.tone, borderColor: b.tone }}><b>{p.age === 0 ? "New" : p.age + "d"}</b><small>{p.day}</small></span>
                <span className="pwho"><b>{p.no} · {c.company}</b><small><strong>AWB {awbOf(p.no)} · {fullName(p.carrier)}</strong> · {c.contact} · {c.mobile} · {p.from} → {p.to} · {p.kg} kg · {p.boxes} {p.boxes === 1 ? "box" : "boxes"}</small></span>
                <span className={"pst " + (p.age > 3 ? "bad" : p.age > 0 ? "warn" : "ok")} title={"Status from " + p.carrier}>{p.age > 3 ? "Pickup delayed" : p.age > 0 ? "Pickup rescheduled" : p.day === "Today" ? "Out for pickup" : "Pickup scheduled"}</span>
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
      {below}
      </div>

      <div className="pd-side">
      <section className="pd-card">
        <header><div><h2>Pending payments</h2><p><b className="warn">{inr(dueTotal)}</b> from {dues.length} {dues.length === 1 ? "customer" : "customers"} · picked up, not paid yet</p></div>
          <Link href="/billing-invoice-report" className="pd-mailbtn">See all<ChevronRight size={15} /></Link></header>
        {dues.length ? <ul className="pp-list">
          {dues.slice(0, 6).map((x) => <li key={x.c.id}><span className="pwho"><b>{x.c.company}</b><small>{x.rows.length} {x.rows.length === 1 ? "booking" : "bookings"} · <em className={x.oldest > 7 ? "late" : ""}>oldest {x.oldest} {x.oldest === 1 ? "day" : "days"}</em> · {x.c.mobile}</small></span><span className="amt">{inr(x.due)}</span>
            <a className="done wag" target="_blank" rel="noreferrer" aria-label={"Send payment link to " + x.c.company} href={wa(x.c.mobile, dueMessage(x, base))}><Send size={13} />Send link</a></li>)}
        </ul> : <p className="pp-none">No payment is pending. Every picked-up booking is paid.</p>}
      </section>
      <section className="pd-card">
        <header><div><h2>Follow-ups</h2><p>Everything that is waiting on you</p></div></header>
        <div className="pd-tabs">{tabs.map(([l, n, I], i) => <button type="button" key={l} className={tab === i ? "on" : ""} onClick={() => setTab(i)}><I size={14} />{l}<i>{n}</i></button>)}</div>
        <ul className="pd-list small">
          {tab === 0 && (ndrOpen.length ? ndrOpen.map((r) => <li key={r.o.awb}><div className="row"><span className="pwho"><b>{r.o.no} · {r.o.cust}</b><small>{r.reason} · {r.attempts} {r.attempts === 1 ? "attempt" : "attempts"} · to {r.o.to.label}, {r.o.to.city} · call {r.o.mobile}</small></span><Link href="/ndr-orders" className="done">Act</Link></div></li>) : <li className="empty">No failed delivery needs you.</li>)}
          {tab === 1 && (wtOpen.length ? wtOpen.map((r) => <li key={r.o.awb}><div className="row"><span className="pwho"><b>{r.o.no} · {r.o.cust} · {inr(r.extra)}</b><small>{r.applied} kg booked, {r.charged} kg charged (+{r.charged - r.applied} kg) · {r.state === "New" ? "tell the customer" : "payment awaited"} · {r.o.mobile}</small></span><Link href="/weight-discrepancies" className="done">Open</Link></div></li>) : <li className="empty">No weight difference is open.</li>)}
          {tab === 2 && cods.map((x) => <li key={x.c.id}><div className="row"><span className="pwho"><b>{x.c.user} · {rupee(x.due)}</b><small>{x.rows.filter((r) => r.state !== "Paid").length} COD shipments · JDAC to pay the customer · oldest {x.oldest} days</small></span><Link href="/cod-remittance" className="done">Track</Link></div></li>)}
          {tab === 2 && <li className="empty sum">{rupee(cods.reduce((n, x) => n + x.due, 0))} due to {cods.length} customers from JDAC</li>}
          {tab === 3 && (noEway.length ? noEway.map((p) => <li key={p.no}><div className="row"><span className="pwho"><b>{p.no} · {sellers[p.s].user}</b><small>{p.from} → {p.to} · pickup {p.day.toLowerCase()}</small></span>
            <input className="eway" inputMode="numeric" placeholder="E-way bill no." aria-label={"E-way bill for " + p.no} onKeyDown={(e) => { if (e.key === "Enter" && e.currentTarget.value.trim()) patch(p.no, { eway: e.currentTarget.value.trim() }); }} onBlur={(e) => { if (e.target.value.trim()) patch(p.no, { eway: e.target.value.trim() }); }} /></div></li>) : <li className="empty">Every waiting pickup has its e-way bill.</li>)}
          {tab === 4 && (kycPending.length ? kycPending.slice(0, 5).map((r) => <li key={r.c.id}><div className="row"><span className="pwho"><b>{r.c.company}</b><small>{r.c.contact} · {r.c.mobile} · {r.have.filter(Boolean).length} of {r.have.length} documents · {r.state === "Pending" ? "under check" : "not started"}</small></span><Link href="/kyc-request" className="done">Complete KYC</Link></div></li>) : <li className="empty">Every customer has KYC done.</li>)}
          {tab === 5 && (tix.length ? tix.map((t) => <li key={t.no}><div className="row"><span className="pwho"><b>{t.no} · {t.reason}</b><small>{t.group}{t.awb ? " · AWB " + t.awb : ""} · {t.state.toLowerCase()} · raised {t.on}</small></span><Link href="/support-tickets" className="done">Open</Link></div></li>) : <li className="empty">No open support tickets.</li>)}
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
