"use client";
import Link from "next/link";
import { useState } from "react";
import { ChevronDown, CircleCheck, Clock, MapPin, Plus, Search, Send, ShieldAlert, ShieldCheck, Star, Wallet } from "lucide-react";
import { money, sellers } from "@/lib/data";
import { bookOf, pastOf, type Past } from "@/lib/samples";
import { FRANCHISE_MARGIN } from "./QuickBook";

// The franchise's own customers: who they are, what they booked WITH THIS FRANCHISE, what it earned, their addresses, wallet and KYC.
// Bookings a customer made directly with JDAC or through another franchise are not shown here. Sample data: connect to the customer API.
const KYC = ["Verified", "Verified", "Pending", "Verified", "Pending", "Verified", "Not started", "Verified", "Verified", "Pending", "Verified"];
const kycNeeds: Record<string, string[]> = { Verified: [], Pending: ["Address proof"], "Not started": ["PAN or GSTIN", "ID proof of the owner", "Address proof"] };
const rupee = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");
const rows = sellers.map((c, i) => {
  const past = pastOf(c.company), revenue = past.reduce((n, o) => n + o.amount, 0), routes: Record<string, number> = {}, carriers: Record<string, number> = {};
  past.forEach((o) => { const r = `${o.from.city} → ${o.to.city}`; routes[r] = (routes[r] || 0) + 1; carriers[o.carrier] = (carriers[o.carrier] || 0) + 1; });
  const top = (m: Record<string, number>) => Object.entries(m).sort((a, b) => b[1] - a[1])[0];
  return { ...c, kyc: KYC[i] ?? "Pending", past, revenue, earned: revenue * FRANCHISE_MARGIN, last: past[0], route: top(routes), carrier: top(carriers), delivered: past.filter((o) => o.status === "Delivered").length, month: past.filter((o) => o.ts > Date.UTC(2026, 10, 27)).length };
});
const best = [...rows].sort((a, b) => b.revenue - a.revenue).filter((r) => r.revenue > 0).slice(0, 3).map((r) => r.id);
const filters = ["All", "Best customers", "KYC pending", "No bookings yet"] as const, sorts = ["Revenue", "Bookings", "Last booking", "Name"] as const;

export default function Customers() {
  const [q, setQ] = useState(""), [f, setF] = useState<(typeof filters)[number]>("All"), [sort, setSort] = useState<(typeof sorts)[number]>("Revenue"), [open, setOpen] = useState<number | null>(null), [tab, setTab] = useState(0), [more, setMore] = useState(8);
  const term = q.trim().toLowerCase();
  const list = rows.filter((r) => (!term || [r.company, r.contact, r.mobile, r.city].join(" ").toLowerCase().includes(term)) && (f === "All" || (f === "Best customers" ? best.includes(r.id) : f === "KYC pending" ? r.kyc !== "Verified" : !r.past.length)))
    .sort((a, b) => (sort === "Revenue" ? b.revenue - a.revenue : sort === "Bookings" ? b.past.length - a.past.length : sort === "Last booking" ? (b.last?.ts ?? 0) - (a.last?.ts ?? 0) : a.company.localeCompare(b.company)));
  const total = rows.reduce((n, r) => n + r.revenue, 0), pending = rows.filter((r) => r.kyc !== "Verified").length;
  const tiles: [string, string, string][] = [["Customers", String(rows.length), `${rows.filter((r) => r.month).length} booked in the last 30 days`], ["Revenue from them", rupee(total), `You earned ${rupee(total * FRANCHISE_MARGIN)}`], ["KYC pending", String(pending), pending ? "Complete these to keep booking" : "All verified"], ["Wallet balance held", money(rows.reduce((n, r) => n + r.wallet, 0)), `${rows.filter((r) => r.wallet > 0).length} customers with balance`]];
  const order = (o: Past) => <li key={o.awb}><span><b>{o.no} · {o.from.city} → {o.to.city}</b><small>{o.date} · {o.to.label} · {o.kg} kg · {o.boxes} {o.boxes === 1 ? "box" : "boxes"} · {o.carrier}</small></span><strong>{rupee(o.amount)}</strong><i className={"st " + o.status.toLowerCase().replace(" ", "")}>{o.status}</i></li>;
  return (
    <div className="cu">
      <div className="cu-head"><div><h1>My customers</h1><p>Only what they booked with your franchise is shown here.</p></div><Link href="/onboard-contacts" className="cu-add"><Plus size={16} />Add customer</Link></div>
      <div className="cu-tiles">{tiles.map(([l, v, note]) => <div key={l}><small>{l}</small><b>{v}</b><i>{note}</i></div>)}</div>
      <div className="cu-bar">
        <div className="cu-search"><Search size={16} /><input value={q} onChange={(e) => { setQ(e.target.value); setOpen(null); }} placeholder="Search customer name, contact, mobile or city" aria-label="Search customers" /></div>
        <div className="cu-chips" role="group" aria-label="Filter">{filters.map((x) => <button type="button" key={x} className={x === f ? "on" : ""} aria-pressed={x === f} onClick={() => { setF(x); setOpen(null); }}>{x}{x === "KYC pending" && pending > 0 && <i>{pending}</i>}</button>)}</div>
        <label>Sort<select value={sort} onChange={(e) => setSort(e.target.value as (typeof sorts)[number])}>{sorts.map((x) => <option key={x}>{x}</option>)}</select></label>
      </div>
      <ul className="cu-list">
        {list.map((r) => { const on = open === r.id, book = bookOf(r.company); return <li key={r.id} className={on ? "on" : ""}>
          <button type="button" className="row" aria-expanded={on} onClick={() => { setOpen(on ? null : r.id); setTab(0); setMore(8); }}>
            <span className="av">{r.company.slice(0, 1)}</span>
            <span className="who"><b>{r.company}{best.includes(r.id) && <em className="best"><Star size={10} fill="currentColor" />Top customer</em>}</b><small>{r.contact} · {r.mobile} · {r.city}</small></span>
            <span className="num"><b>{r.past.length}</b><small>bookings</small></span>
            <span className="num"><b>{rupee(r.revenue)}</b><small>earned {rupee(r.earned)}</small></span>
            <span className="num last"><b>{r.last ? r.last.date : "—"}</b><small>last booking</small></span>
            <span className="num"><b>{money(r.wallet)}</b><small>wallet</small></span>
            <i className={"kyc " + r.kyc.toLowerCase().replace(" ", "")}>{r.kyc === "Verified" ? <ShieldCheck size={12} /> : <ShieldAlert size={12} />}KYC {r.kyc.toLowerCase()}</i>
            <ChevronDown size={16} className="chev" />
          </button>
          {on && <div className="cu-one">
            <div className="cu-tabs" role="tablist">{[["Overview", ""], ["Bookings", r.past.length], ["Addresses", book.length], ["KYC", r.kyc === "Verified" ? "" : "!"]].map(([t, n], i) => <button type="button" key={t} role="tab" aria-selected={tab === i} className={tab === i ? "on" : ""} onClick={() => setTab(i)}>{t}{n !== "" && <i>{n}</i>}</button>)}
              <span className="grow" /><a className="wa" href={`https://wa.me/91${r.mobile}`} target="_blank" rel="noreferrer"><Send size={13} />WhatsApp</a><Link className="book" href={`/create-order?cust=${r.mobile}`}><Plus size={14} />New booking</Link></div>
            {tab === 0 && <div className="cu-over">
              {([["Bookings with you", String(r.past.length), `${r.delivered} delivered`], ["Revenue", rupee(r.revenue), r.past.length ? `Avg ${rupee(r.revenue / r.past.length)} per booking` : "No bookings yet"], ["You earned", rupee(r.earned), `${FRANCHISE_MARGIN * 100}% of freight`], ["Most used route", r.route ? r.route[0] : "—", r.route ? `${r.route[1]} bookings` : ""], ["Most used transporter", r.carrier ? r.carrier[0] : "—", r.carrier ? `${r.carrier[1]} bookings` : ""], ["Wallet", money(r.wallet), "Balance with JDAC"], ["Customer since", r.created, `Login ID: ${r.mobile}`], ["Registered address", r.address, `${r.city}, ${r.state} ${r.pin}`]] as [string, string, string][]).map(([l, v, note]) => <div key={l}><small>{l}</small><b>{v}</b><i>{note}</i></div>)}
            </div>}
            {tab === 1 && (r.past.length ? <><ul className="cu-orders">{r.past.slice(0, more).map(order)}</ul>{r.past.length > more && <button type="button" className="cu-more" onClick={() => setMore(more + 10)}>Show 10 more · {r.past.length - more} left</button>}<p className="cu-note"><Clock size={13} />Bookings made by your franchise only. Bookings {r.company} made directly or through another franchise are not shown.</p></> : <p className="cu-empty">No bookings with your franchise yet.</p>)}
            {tab === 2 && <div className="cu-adrs">{(["pickup", "delivery"] as const).map((k) => <div key={k}><h3>{k === "pickup" ? "Pickup addresses" : "Delivery addresses"}<i>{book.filter((a) => a.kind === k).length}</i></h3>
              <ul>{book.filter((a) => a.kind === k).sort((a, b) => b.uses - a.uses).map((a) => <li key={a.label + a.address + a.pin}><MapPin size={14} /><span><b>{a.label}</b><small>{a.name} · {a.phone} · {a.address}, {a.city} {a.pin}</small></span>{a.uses > 0 && <em>Used {a.uses}×</em>}</li>)}{!book.some((a) => a.kind === k) && <li className="none">None saved yet.</li>}</ul></div>)}</div>}
            {tab === 3 && <div className={"cu-kyc " + r.kyc.toLowerCase().replace(" ", "")}>
              <div><b>{r.kyc === "Verified" ? <CircleCheck size={18} /> : <ShieldAlert size={18} />}KYC {r.kyc.toLowerCase()}</b><p>{r.kyc === "Verified" ? "All documents are verified. Nothing to do." : "This customer cannot be fully served until KYC is complete. Collect the documents below."}</p></div>
              {kycNeeds[r.kyc].length > 0 && <ul>{kycNeeds[r.kyc].map((d) => <li key={d}>{d}<span>Needed</span></li>)}</ul>}
              {r.kyc !== "Verified" && <p className="acts"><a className="wa" href={`https://wa.me/91${r.mobile}?text=${encodeURIComponent(`Namaste ${r.contact}, to keep your JDAC bookings running we need your KYC documents: ${kycNeeds[r.kyc].join(", ")}. Please share clear photos here. Thank you.`)}`} target="_blank" rel="noreferrer"><Send size={14} />Ask for documents on WhatsApp</a><Link href="/kyc-request">Open KYC request</Link></p>}
            </div>}
          </div>}
        </li>; })}
        {!list.length && <li className="cu-empty">No customer matches. Try the mobile number or clear the filter.</li>}
      </ul>
      <p className="cu-note"><Wallet size={13} />{list.length} of {rows.length} customers · sorted by {sort.toLowerCase()}</p>
    </div>
  );
}
