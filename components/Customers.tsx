"use client";
import { kycAsk, kycUrl } from "@/lib/desk";
const kbaseOf = () => (typeof window === "undefined" ? "" : window.location.origin) + (process.env.NEXT_PUBLIC_BASE_PATH ?? "");
import Link from "next/link";
import { useState } from "react";
import { ChevronDown, CircleCheck, Clock, MapPin, Plus, Search, Send, ShieldAlert, ShieldCheck, Star, Wallet } from "lucide-react";
import { money, sellers } from "@/lib/data";
import { bookOf, pastOf, type Past } from "@/lib/samples";
import { FRANCHISE_MARGIN } from "./QuickBook";
import { KYC_DOCS, kycOf } from "@/lib/desk";

// The franchise's own customers: who they are, what they booked WITH THIS FRANCHISE, what it earned, their addresses, wallet and KYC.
// Bookings a customer made directly with JDAC or through another franchise are not shown here. Sample data: connect to the customer API.
const kycNeeds = (i: number) => KYC_DOCS.filter((d, j) => !kycOf(i).have[j] && !/optional/.test(d));
const rupee = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");
const rows = sellers.map((c, i) => {
  const past = pastOf(c.company), revenue = past.reduce((n, o) => n + o.amount, 0), routes: Record<string, number> = {}, carriers: Record<string, number> = {};
  past.forEach((o) => { const r = `${o.from.city} → ${o.to.city}`; routes[r] = (routes[r] || 0) + 1; carriers[o.carrier] = (carriers[o.carrier] || 0) + 1; });
  const top = (m: Record<string, number>) => Object.entries(m).sort((a, b) => b[1] - a[1])[0];
  return { ...c, kyc: kycOf(i).state, needs: kycNeeds(i), past, revenue, earned: revenue * FRANCHISE_MARGIN, last: past[0], route: top(routes), carrier: top(carriers), delivered: past.filter((o) => o.status === "Delivered").length, month: past.filter((o) => o.ts > Date.UTC(2026, 10, 27)).length };
});
const best = [...rows].sort((a, b) => b.revenue - a.revenue).filter((r) => r.revenue > 0).slice(0, 3).map((r) => r.id);
const filters = ["All", "Best customers", "KYC pending", "No bookings yet"] as const, sorts = ["Revenue", "Bookings", "Last booking", "Name"] as const;

// Customer statement (ledger): every booking is a charge, every payment received is a credit, with a running balance. Sample until the accounts API is connected.
const LP = ["This month", "Last 3 months", "All time"], L_NOW = Date.UTC(2026, 11, 27);
function Ledger({ name, mobile, past, period, setPeriod }: { name: string; mobile: string; past: Past[]; period: string; setPeriod: (p: string) => void }) {
  const since = period === "This month" ? Date.UTC(2026, 11, 1) : period === "Last 3 months" ? L_NOW - 92 * 86400000 : 0;
  const all = [...past].sort((a, b) => a.ts - b.ts).flatMap((o) => { const paid = o.pay === "Prepaid" || o.status === "Delivered"; return [{ ts: o.ts, date: o.date, what: `Booking ${o.no} · ${o.from.city} to ${o.to.city} · ${o.carrier}`, awb: o.awb, dr: o.amount, cr: 0 }, ...(paid ? [{ ts: o.ts + 1, date: o.date, what: `Payment received · ${o.pay === "Prepaid" ? "prepaid" : o.pay.toLowerCase()} · ${o.no}`, awb: o.awb, dr: 0, cr: o.amount }] : [])]; });
  const opening = all.filter((e) => e.ts < since).reduce((n, e) => n + e.dr - e.cr, 0); let bal = opening;
  const rows = all.filter((e) => e.ts >= since).map((e) => ({ ...e, bal: (bal += e.dr - e.cr) })), dr = rows.reduce((n, e) => n + e.dr, 0), cr = rows.reduce((n, e) => n + e.cr, 0);
  const text = `*JDAC Logistics · Account statement*\n${name}\nPeriod: ${period}\n\nOpening balance: ${money(opening)}\nBookings: ${money(dr)} (${rows.filter((e) => e.dr).length})\nPayments received: ${money(cr)}\n*Balance to pay: ${money(bal)}*\n\n` + rows.filter((e) => e.dr).slice(-15).map((e) => `${e.date} · AWB ${e.awb} · ${money(e.dr)}`).join("\n") + `\n\nFor any query call ${"+91 94296 94436"}.`;
  const csv = () => { const body = [["Date", "Particulars", "AWB", "Charges", "Payments", "Balance"], ["", "Opening balance", "", "", "", opening], ...rows.map((e) => [e.date, e.what, e.awb, e.dr || "", e.cr || "", e.bal])].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n"); const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([body], { type: "text/csv" })); a.download = `JDAC-statement-${name.replace(/[^A-Za-z0-9]+/g, "-")}.csv`; a.click(); };
  return (
    <div className="cu-led">
      <div className="top"><select aria-label="Statement period" value={period} onChange={(e) => setPeriod(e.target.value)}>{LP.map((x) => <option key={x}>{x}</option>)}</select>
        <span className="sum"><small>Opening</small><b>{money(opening)}</b></span><span className="sum"><small>Bookings</small><b>{money(dr)}</b></span><span className="sum"><small>Payments</small><b className="ok">{money(cr)}</b></span><span className="sum"><small>Balance to pay</small><b className={bal > 0 ? "due" : "ok"}>{money(bal)}</b></span><span className="grow" />
        <a className="wa" target="_blank" rel="noreferrer" href={`https://wa.me/91${mobile}?text=${encodeURIComponent(text)}`}><Send size={13} />WhatsApp</a><a href={`mailto:?subject=${encodeURIComponent("JDAC Logistics account statement · " + name)}&body=${encodeURIComponent(text.replace(/\*/g, ""))}`}>Email</a><button type="button" onClick={csv}>Download</button><button type="button" onClick={() => window.print()}>Print</button></div>
      <div className="bt-wrap"><table className="bt"><thead><tr><th>Date</th><th>Particulars</th><th>AWB</th><th className="r">Charges</th><th className="r">Payments</th><th className="r">Balance</th></tr></thead>
        <tbody><tr><td /><td><b>Opening balance</b></td><td /><td /><td /><td className="r"><b>{money(opening)}</b></td></tr>
          {rows.map((e, i) => <tr key={i}><td>{e.date}</td><td>{e.what}</td><td>{e.awb}</td><td className="r">{e.dr ? money(e.dr) : ""}</td><td className="r">{e.cr ? <em className="ok">{money(e.cr)}</em> : ""}</td><td className="r"><b>{money(e.bal)}</b></td></tr>)}
          {!rows.length && <tr><td colSpan={6}>No bookings in this period.</td></tr>}
          <tr className="tot"><td /><td><b>Closing balance</b></td><td /><td className="r"><b>{money(dr)}</b></td><td className="r"><b>{money(cr)}</b></td><td className="r"><b>{money(bal)}</b></td></tr></tbody></table></div>
      <p className="cu-note"><Clock size={13} />Bookings made through your franchise only. JDAC raises the monthly freight invoice to the customer directly.</p>
    </div>
  );
}

export default function Customers() {
  const [q, setQ] = useState(""), [f, setF] = useState<(typeof filters)[number]>("All"), [sort, setSort] = useState<(typeof sorts)[number]>("Revenue"), [open, setOpen] = useState<number | null>(null), [tab, setTab] = useState(0), [more, setMore] = useState(8), [lp, setLp] = useState("This month");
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
            <div className="cu-tabs" role="tablist">{[["Overview", ""], ["Bookings", r.past.length], ["Addresses", book.length], ["KYC", r.kyc === "Verified" ? "" : "!"], ["Statement", ""]].map(([t, n], i) => <button type="button" key={t} role="tab" aria-selected={tab === i} className={tab === i ? "on" : ""} onClick={() => setTab(i)}>{t}{n !== "" && <i>{n}</i>}</button>)}
              <span className="grow" /><a className="wa" href={`https://wa.me/91${r.mobile}`} target="_blank" rel="noreferrer"><Send size={13} />WhatsApp</a><Link className="book" href={`/create-order?cust=${r.mobile}`}><Plus size={14} />New booking</Link></div>
            {tab === 0 && <div className="cu-over">
              {([["Bookings with you", String(r.past.length), `${r.delivered} delivered`], ["Revenue", rupee(r.revenue), r.past.length ? `Avg ${rupee(r.revenue / r.past.length)} per booking` : "No bookings yet"], ["You earned", rupee(r.earned), `${FRANCHISE_MARGIN * 100}% of freight`], ["Most used route", r.route ? r.route[0] : "—", r.route ? `${r.route[1]} bookings` : ""], ["Most used transporter", r.carrier ? r.carrier[0] : "—", r.carrier ? `${r.carrier[1]} bookings` : ""], ["Wallet", money(r.wallet), "Balance with JDAC"], ["Customer since", r.created, `Login ID: ${r.mobile}`], ["Registered address", r.address, `${r.city}, ${r.state} ${r.pin}`]] as [string, string, string][]).map(([l, v, note]) => <div key={l}><small>{l}</small><b>{v}</b><i>{note}</i></div>)}
            </div>}
            {tab === 1 && (r.past.length ? <><ul className="cu-orders">{r.past.slice(0, more).map(order)}</ul>{r.past.length > more && <button type="button" className="cu-more" onClick={() => setMore(more + 10)}>Show 10 more · {r.past.length - more} left</button>}<p className="cu-note"><Clock size={13} />Bookings made by your franchise only. Bookings {r.company} made directly or through another franchise are not shown.</p></> : <p className="cu-empty">No bookings with your franchise yet.</p>)}
            {tab === 2 && <div className="cu-adrs">{(["pickup", "delivery"] as const).map((k) => <div key={k}><h3>{k === "pickup" ? "Pickup addresses" : "Delivery addresses"}<i>{book.filter((a) => a.kind === k).length}</i></h3>
              <ul>{book.filter((a) => a.kind === k).sort((a, b) => b.uses - a.uses).map((a) => <li key={a.label + a.address + a.pin}><MapPin size={14} /><span><b>{a.label}</b><small>{a.name} · {a.phone} · {a.address}, {a.city} {a.pin}</small></span>{a.uses > 0 && <em>Used {a.uses}×</em>}</li>)}{!book.some((a) => a.kind === k) && <li className="none">None saved yet.</li>}</ul></div>)}</div>}
            {tab === 4 && <Ledger name={r.company} mobile={r.mobile} past={r.past} period={lp} setPeriod={setLp} />}
            {tab === 3 && <div className={"cu-kyc " + r.kyc.toLowerCase().replace(" ", "")}>
              <div><b>{r.kyc === "Verified" ? <CircleCheck size={18} /> : <ShieldAlert size={18} />}KYC {r.kyc.toLowerCase()}</b><p>{r.kyc === "Verified" ? "All documents are verified. Nothing to do." : "This customer cannot be fully served until KYC is complete. Collect the documents below."}</p></div>
              {r.needs.length > 0 && <ul>{r.needs.map((d) => <li key={d}>{d}<span>Needed</span></li>)}</ul>}
              {r.kyc !== "Verified" && <p className="acts"><><a className="wa" target="_blank" rel="noreferrer" href={`https://wa.me/91${r.mobile}?text=${encodeURIComponent(kycAsk(r.contact, kycUrl(r.mobile, kbaseOf())))}`}><Send size={13} />WhatsApp KYC link</a><a className="kmail" href={`mailto:?subject=${encodeURIComponent("JDAC Logistics · please complete your KYC")}&body=${encodeURIComponent(kycAsk(r.contact, kycUrl(r.mobile, kbaseOf())).replace(/\*/g, ""))}`}>Email</a><button type="button" className="kmail" onClick={() => { navigator.clipboard?.writeText(kycUrl(r.mobile, kbaseOf())); }}>Copy link</button></><Link href="/kyc-request">Open KYC request</Link></p>}
            </div>}
          </div>}
        </li>; })}
        {!list.length && <li className="cu-empty">No customer matches. Try the mobile number or clear the filter.</li>}
      </ul>
      <p className="cu-note"><Wallet size={13} />{list.length} of {rows.length} customers · sorted by {sort.toLowerCase()}</p>
    </div>
  );
}
