"use client";
import { useState } from "react";
import { ChevronDown, Download, Search } from "lucide-react";
import { money, sellers } from "@/lib/data";
import { allPast } from "@/lib/samples";
import { csv, dueByCustomer, dueMessage, invoices, recharges, rupee, type Bill } from "@/lib/desk";
import { FRANCHISE_MARGIN } from "./QuickBook";
import { useStore } from "./Store";
import { useBase } from "@/lib/useBase";

// Billing for the franchise: monthly invoices of its customers, the freight charged per shipment, the wallet passbook and recharges.
const tabs = ["Pending payments", "Invoices", "Shipping charges", "Passbook", "Recharges", "Credit and debit notes"] as const;
type Tab = (typeof tabs)[number];
const billed = invoices.reduce((n, b) => n + b.total, 0), unpaid = invoices.filter((b) => b.state === "Unpaid"), thisMonth = invoices.filter((b) => b.state === "Open");
const sum = (l: Bill[]) => l.reduce((n, b) => n + b.total, 0);
const invoicePage = (b: Bill) => `<!doctype html><meta charset="utf-8"><title>Invoice ${b.no}</title><style>body{font:14px system-ui;margin:28px;color:#0f1f4d}h1{font-size:20px;margin:0}table{border-collapse:collapse;width:100%;margin-top:14px}td,th{border:1px solid #cfd8ee;padding:6px 8px;text-align:left}th{background:#f3f6fd}.r{text-align:right}small{color:#5b6785}</style><h1>JDAC Logistics · Tax invoice ${b.no}</h1><small>Sample layout · ${b.period}</small><p><b>Billed to:</b> ${b.cust} · ${b.mobile}</p><table><tr><th>Date</th><th>Order</th><th>AWB</th><th>Route</th><th>Transporter</th><th>Kg</th><th class="r">Amount</th></tr>${b.orders.map((o) => `<tr><td>${o.date}</td><td>${o.no}</td><td>${o.awb}</td><td>${o.from.city} → ${o.to.city}</td><td>${o.carrier}</td><td>${o.kg}</td><td class="r">${rupee(o.amount)}</td></tr>`).join("")}<tr><td colspan="6" class="r">Taxable value</td><td class="r">${rupee(b.taxable)}</td></tr><tr><td colspan="6" class="r">GST 18%</td><td class="r">${rupee(b.gst)}</td></tr><tr><th colspan="6" class="r">Total</th><th class="r">${rupee(b.total)}</th></tr></table>`;

// Month by month: shipments, freight billed and the franchise's earning, newest first.
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const months = (() => { const m = new Map<number, { n: number; amt: number }>(); allPast.forEach((o) => { const d = new Date(o.ts), k = d.getUTCFullYear() * 12 + d.getUTCMonth(), v = m.get(k) ?? { n: 0, amt: 0 }; m.set(k, { n: v.n + 1, amt: v.amt + o.amount }); }); return [...m.entries()].sort((a, b) => b[0] - a[0]).slice(0, 6).map(([k, v]) => ({ label: `${MON[k % 12]} ${Math.floor(k / 12)}`, ...v })); })();
const monthTop = Math.max(...months.map((x) => x.amt), 1);
// Cashback on a wallet recharge. SAMPLE slabs: JDAC sets the real ones from the admin panel.
export const CASHBACK: [number, number][] = [[5000, 1], [10000, 1.5], [25000, 2]];
const cashbackOn = (n: number) => { const slab = [...CASHBACK].reverse().find(([min]) => n >= min); return slab ? Math.round((n * slab[1]) / 100) : 0; };
// Sample passbook history: counter bookings deducted and recharges added, with the balance after each entry.
const book = (() => { const D = 86400000, T = Date.UTC(2026, 11, 27); let bal = 320.6; const rows: { ts: number; no: string; awb: string; text: string; txn: string; amt: number; bal: number }[] = [];
  const ev = [...allPast.filter((o, i) => o.pay === "Prepaid" && i % 3 === 0).slice(0, 14).map((o) => ({ ts: o.ts + 39600000, no: o.no, awb: o.awb, text: "Booking amount deducted · cash or UPI at counter", txn: "", amt: -Math.round(o.amount * 0.95) })),
    ...recharges.filter((r) => r.state === "Success").map((r, i) => ({ ts: T - [1, 3, 6, 12, 17, 23, 31][i] * D + 30600000, no: "", awb: "", text: "Wallet recharge · " + r.mode, txn: r.txn, amt: r.amt }))].sort((a, b) => b.ts - a.ts);
  ev.forEach((e) => { rows.push({ ...e, bal: Math.round(bal * 100) / 100 }); bal -= e.amt; }); return rows; })();
// Credit notes: cashback or discount JDAC gives the franchise. Debit notes: a penalty charged to the franchise. Sample rows.
const notes = [...recharges.filter((r) => r.state === "Success" && cashbackOn(r.amt)).map((r, i) => ({ date: r.date, no: "CN/26-27/" + String(41 - i).padStart(4, "0"), type: "Credit", why: "Cashback on wallet recharge", ref: r.txn, amt: cashbackOn(r.amt) })),
  { date: "19 Dec 2026", no: "DN/26-27/0007", type: "Debit", why: "Penalty · pickup not handed over on time", ref: "#00612", amt: 150 }, { date: "4 Dec 2026", no: "DN/26-27/0006", type: "Debit", why: "Penalty · label not pasted on boxes", ref: "#00571", amt: 100 }];
const when = (ts: number) => new Date(ts).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC" });

function Billing({ start }: { start: Tab }) {
  const base = useBase(), s = useStore(), [tab, setTab] = useState<Tab>(start), [q, setQ] = useState(""), [who, setWho] = useState(""), [open, setOpen] = useState(""), [more, setMore] = useState(15), [amt, setAmt] = useState("");
  const term = q.trim().toLowerCase(), hit = (t: string) => !term || t.toLowerCase().includes(term);
  const bills = invoices.filter((b) => (!who || b.cust === who) && hit(b.no + b.cust + b.period + b.state));
  const charges = allPast.filter((o) => o.status !== "Booked" && (!who || o.cust === who) && hit(o.no + o.awb + o.cust + o.carrier + o.from.city + o.to.city));
  const freight = charges.reduce((n, o) => n + o.amount, 0);
  const view = (b: Bill) => window.open(URL.createObjectURL(new Blob([invoicePage(b)], { type: "text/html" })), "_blank");
  const n0 = Math.round(+amt.replace(/\D/g, "")) || 0, cb = cashbackOn(n0);
  const recharge = () => { if (!(n0 >= 100)) return s.say("Enter an amount of ₹100 or more."); s.topUp(n0); if (cb) s.topUp(cb, "Recharge cashback"); setAmt(""); s.say(`${rupee(n0)} added to the operational wallet${cb ? ` + ${rupee(cb)} cashback` : ""} (sample recharge, no money moved).`); };
  const rechargeBox = <section className="bl-rcbox"><div className="hd"><b>Recharge operational wallet</b><small>Balance {money(s.op)} · used when you take cash or UPI at the counter</small></div>
    <div className="offers">{CASHBACK.map(([min, pc]) => <button type="button" key={min} className={n0 >= min && cashbackOn(n0) === Math.round((n0 * pc) / 100) ? "on" : ""} onClick={() => setAmt(String(min))}><b>{rupee(min)}</b><em>{pc}% cashback</em><small>Get {rupee(Math.round((min * pc) / 100))} extra</small></button>)}</div>
    <div className="bl-rc"><input value={amt} onChange={(e) => setAmt(e.target.value)} inputMode="numeric" placeholder="Amount to add (₹)" aria-label="Recharge amount" /><button type="button" className="cu-add" onClick={recharge}>Recharge{n0 >= 100 ? " " + rupee(n0) : ""}</button><span>{cb ? `You get ${rupee(n0 + cb)} in the wallet (${rupee(cb)} cashback)` : "Cashback starts from " + rupee(CASHBACK[0][0])}</span></div>
    <small className="fine">Cashback goes to the operational wallet and cannot be withdrawn. Sample offers: the real slabs are set by JDAC.</small></section>;
  return (
    <div className="cu pk">
      <div className="cu-head"><div><h1>Billing</h1><p>What your customers were billed, what is still to collect, your wallet and recharges.</p></div></div>
      <div className="cu-tiles">
        <button type="button" className={tab === "Invoices" ? "on" : ""} onClick={() => setTab("Invoices")}><small>Billed so far</small><b>{rupee(billed)}</b><i>{invoices.length} invoices · {rupee(sum(thisMonth))} open this month</i></button>
        <button type="button" className={tab === "Pending payments" ? "on" : ""} onClick={() => { setTab("Pending payments"); setQ(""); }}><small>Pending payments</small><b className={dueByCustomer.length ? "bad" : "ok"}>{rupee(dueByCustomer.reduce((n, x) => n + x.due, 0))}</b><i>{dueByCustomer.length} customers have not paid after pickup</i></button>
        <button type="button" className={tab === "Shipping charges" ? "on" : ""} onClick={() => { setTab("Shipping charges"); setQ(""); }}><small>Your earning</small><b className="ok">{rupee(billed * FRANCHISE_MARGIN)}</b><i>{FRANCHISE_MARGIN * 100}% of freight · credited to earnings</i></button>
        <button type="button" className={tab === "Passbook" ? "on" : ""} onClick={() => { setTab("Passbook"); setQ(""); }}><small>Operational wallet</small><b className={s.op < 1000 ? "warn" : ""}>{money(s.op)}</b><i>{s.op < 1000 ? "Low · recharge to take cash or UPI" : "Used when you take cash or UPI"}</i></button>
      </div>
      <section className="bl-months" aria-label="Month by month"><h2>Month by month<small>shipments · freight billed to your customers · your earning</small></h2>
        <ol>{months.map((x) => <li key={x.label}><small>{x.label}</small><b>{rupee(x.amt)}</b><i><em style={{ width: Math.max(4, (x.amt / monthTop) * 100) + "%" }} /></i><span>{x.n} shipments · earned {rupee(x.amt * FRANCHISE_MARGIN)}</span></li>)}</ol></section>
      <div className="cu-bar">
        <div className="cu-chips pk-age" role="tablist">{tabs.map((t) => <button type="button" role="tab" aria-selected={t === tab} key={t} className={t === tab ? "on" : ""} onClick={() => { setTab(t); setQ(""); setOpen(""); setMore(15); }}>{t}</button>)}</div>
        {tab !== "Passbook" && <div className="cu-search"><Search size={16} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tab === "Credit and debit notes" ? "Search note no., reason or reference" : tab === "Pending payments" ? "Search customer, mobile or city" : tab === "Invoices" ? "Search invoice no., customer, month or Unpaid" : tab === "Recharges" ? "Search transaction or mode" : "Search order, AWB, customer or transporter"} aria-label="Search" /></div>}
        {(tab === "Invoices" || tab === "Shipping charges") && <label>Customer<select value={who} onChange={(e) => setWho(e.target.value)}><option value="">All</option>{sellers.map((c) => <option key={c.id}>{c.company}</option>)}</select></label>}
      </div>

      {tab === "Pending payments" && <><div className="tb-head due" aria-hidden="true"><span>Customer</span><span>Bookings</span><span>Oldest</span><span>To collect</span><span>Action</span></div>
        <ul className="pk-list">{dueByCustomer.filter((x) => hit(x.c.company + x.c.mobile + x.c.city)).map((x) => { const on = open === x.c.company; return <li key={x.c.id} className={on ? "on" : ""}>
          <div className="tb-row due" role="button" tabIndex={0} aria-expanded={on} onClick={() => setOpen(on ? "" : x.c.company)} onKeyDown={(e) => { if (e.key === "Enter") setOpen(on ? "" : x.c.company); }}>
            <span className="c1"><b>{x.c.company}</b><small>{x.c.contact} · {x.c.mobile} · {x.c.city}</small></span>
            <span data-l="Bookings"><b className="num">{x.rows.length}</b></span>
            <span data-l="Oldest"><b className={"num" + (x.oldest > 7 ? " bad" : "")}>{x.oldest} days</b></span>
            <span data-l="To collect"><b className="num bad">{rupee(x.due)}</b></span>
            <span className="act"><a className="call wag" target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} href={`https://wa.me/91${x.c.mobile}?text=${encodeURIComponent(dueMessage(x, base))}`}>Send payment link</a><ChevronDown size={16} className="chev" /></span>
          </div>
          {on && <div className="pk-more"><ul className="bl-lines">{x.rows.map((d) => <li key={d.o.awb}><span>{d.o.date} · {d.o.no} · {d.o.from.city} → {d.o.to.city} · {d.o.carrier} · {d.o.status} · {d.age} days</span><b>{rupee(d.o.amount)}</b></li>)}</ul><div><a className="pkwa" target="_blank" rel="noreferrer" href={`https://wa.me/91${x.c.mobile}?text=${encodeURIComponent(dueMessage(x, base))}`}>Send payment link on WhatsApp</a><span className="phone">{x.c.mobile}</span></div></div>}
        </li>; })}{!dueByCustomer.length && <li className="cu-empty">No payment is pending.</li>}</ul>
        <p className="cu-note">Bookings on "Pay after pickup" that are picked up but not paid yet. Sample data.</p></>}

      {tab === "Invoices" && <><p className="cu-note top">JDAC raises one freight invoice per customer per month, directly to the customer, for the bookings you made. Nothing is billed to the franchise.</p>
        <div className="bt-wrap"><table className="bt"><thead><tr><th>Invoice no.</th><th>Customer</th><th>Month</th><th className="r">Shipments</th><th>Invoice date</th><th className="r">Taxable</th><th className="r">GST 18%</th><th className="r">Total</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>{bills.slice(0, more).map((b) => <tr key={b.no}><td><b>{b.no}</b></td><td>{b.cust}<small>{b.mobile}</small></td><td>{b.period}</td><td className="r">{b.orders.length}</td><td>{b.date.startsWith("Open") ? <em>Comes on the 1st</em> : b.date}</td><td className="r">{rupee(b.taxable)}</td><td className="r">{rupee(b.gst)}</td><td className="r"><b>{rupee(b.total)}</b></td>
            <td><i className={"st " + (b.state === "Paid" ? "ok" : b.state === "Unpaid" ? "bad" : "info")}>{b.state === "Open" ? "Month running" : b.state}</i></td>
            <td className="act"><button type="button" onClick={() => view(b)}>View</button><button type="button" aria-label={"Download " + b.no} onClick={() => csv("invoice-" + b.no.replace("/", "-"), [["Date", "Order", "AWB", "From", "To", "Transporter", "Kg", "Amount"], ...b.orders.map((o) => [o.date, o.no, o.awb, o.from.city, o.to.city, o.carrier, o.kg, o.amount])])}><Download size={13} /></button>
              {b.state === "Unpaid" && <a target="_blank" rel="noreferrer" href={`https://wa.me/91${b.mobile}?text=${encodeURIComponent(`Namaste, your JDAC invoice ${b.no} for ${b.period} of ${rupee(b.total)} is pending. Please arrange the payment. Thank you.`)}`}>Remind</a>}</td></tr>)}
            {!bills.length && <tr><td colSpan={10} className="none">No invoice matches.</td></tr>}</tbody></table></div>
        {bills.length > more && <button type="button" className="cu-more" onClick={() => setMore(more + 15)}>Show 15 more · {bills.length - more} left</button>}</>}

      {tab === "Shipping charges" && <><p className="cu-note top">{charges.length} shipments · freight {rupee(freight)} · your earning {rupee(freight * FRANCHISE_MARGIN)}<button type="button" className="bl-dl" onClick={() => csv("jdac-shipping-charges", [["Date", "Order", "AWB", "Customer", "From", "To", "Transporter", "Kg", "Freight", "Your earning", "Payment"], ...charges.map((o) => [o.date, o.no, o.awb, o.cust, o.from.city, o.to.city, o.carrier, o.kg, o.amount, Math.round(o.amount * FRANCHISE_MARGIN), o.pay])])}><Download size={13} />Download</button></p>
        <div className="bt-wrap"><table className="bt"><thead><tr><th>Date</th><th>Order details</th><th>Customer</th><th>Route</th><th>Transporter</th><th className="r">Weight</th><th>Payment</th><th className="r">Freight</th><th className="r">Your earning</th></tr></thead>
          <tbody>{charges.slice(0, more).map((o) => <tr key={o.awb}><td>{o.date}</td><td><b>{o.no}</b><small>AWB {o.awb}</small></td><td>{o.cust}</td><td>{o.from.city} → {o.to.city}</td><td>{o.carrier}<small>{o.mode}</small></td><td className="r">{o.kg} kg</td><td>{o.pay}</td><td className="r"><b>{rupee(o.amount)}</b></td><td className="r ok">{rupee(o.amount * FRANCHISE_MARGIN)}</td></tr>)}
            {!charges.length && <tr><td colSpan={9} className="none">No shipment matches.</td></tr>}</tbody></table></div>
        {charges.length > more && <button type="button" className="cu-more" onClick={() => setMore(more + 20)}>Show 20 more · {charges.length - more} left</button>}</>}

      {tab === "Passbook" && <>
        <div className="bl-wal"><div><small>Operational wallet</small><b>{money(s.op)}</b><i>Cash or UPI you take at the counter is deducted from here</i></div><div><small>Earnings wallet</small><b className="ok">{money(s.earn)}</b><i>Your share of freight is credited here · only credited, never deducted</i></div></div>
        {rechargeBox}
        <div className="bt-wrap"><table className="bt"><thead><tr><th>Date</th><th>Order details</th><th>Narration</th><th>Transaction ID</th><th className="r">Amount (₹)</th><th className="r">Balance (₹)</th></tr></thead>
          <tbody>{s.log.map((l, i) => <tr key={"l" + i}><td>{new Date(l.at).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</td><td>{l.kind === "Recharge" ? "–" : <b>{l.ref}</b>}</td><td>{l.kind === "Booking" ? "Booking amount deducted" : l.kind === "Earning" ? "Earning credited to earnings wallet" : l.ref}</td><td>–</td><td className={"r " + (l.amt < 0 ? "bad" : "ok")}>{l.amt < 0 ? "−" : "+"}{Math.abs(l.amt).toFixed(2)}</td><td className="r">{l.bal.toFixed(2)}</td></tr>)}
            {book.map((l, i) => <tr key={i}><td>{when(l.ts)}</td><td>{l.no ? <><b>{l.no}</b><small>AWB {l.awb}</small></> : "–"}</td><td>{l.text}</td><td>{l.txn || "–"}</td><td className={"r " + (l.amt < 0 ? "bad" : "ok")}>{l.amt < 0 ? "−" : "+"}{Math.abs(l.amt).toFixed(2)}</td><td className="r">{l.bal.toFixed(2)}</td></tr>)}</tbody></table></div>
        <p className="cu-note">New entries from this device come first. Older rows are sample history.</p></>}

      {tab === "Credit and debit notes" && <><p className="cu-note top">A credit note is money JDAC gives you, such as recharge cashback or a discount. A debit note is a penalty charged to you. Both go through your operational wallet.</p>
        <div className="bt-wrap"><table className="bt"><thead><tr><th>Date</th><th>Note no.</th><th>Type</th><th>Reason</th><th>Reference</th><th className="r">Amount</th></tr></thead>
          <tbody>{notes.filter((x) => hit(x.no + x.type + x.why + x.ref)).map((x) => <tr key={x.no}><td>{x.date}</td><td><b>{x.no}</b></td><td><i className={"st " + (x.type === "Credit" ? "ok" : "bad")}>{x.type} note</i></td><td>{x.why}</td><td>{x.ref}</td><td className={"r " + (x.type === "Credit" ? "ok" : "bad")}>{x.type === "Credit" ? "+ " : "− "}{rupee(x.amt)}</td></tr>)}</tbody></table></div></>}

      {tab === "Recharges" && <>{rechargeBox}
        <div className="bt-wrap"><table className="bt"><thead><tr><th>Date</th><th>Transaction ID</th><th>Paid by</th><th>Bank reference</th><th className="r">Amount</th><th className="r">Cashback</th><th>Wallet</th><th>Status</th></tr></thead>
          <tbody>{recharges.filter((r) => hit(r.txn + r.mode + r.state + r.date)).map((r) => <tr key={r.txn}><td>{r.date}</td><td><b>{r.txn}</b></td><td>{r.mode}</td><td>{r.utr || "–"}</td><td className="r"><b>{rupee(r.amt)}</b></td><td className="r ok">{r.state === "Success" && cashbackOn(r.amt) ? "+ " + rupee(cashbackOn(r.amt)) : "–"}</td><td>Operational</td><td><i className={"st " + (r.state === "Success" ? "ok" : "bad")}>{r.state}</i></td></tr>)}</tbody></table></div></>}
    </div>
  );
}
export const BillInvoices = () => <Billing start="Invoices" />;
export const BillCharges = () => <Billing start="Shipping charges" />;
export const BillPassbook = () => <Billing start="Passbook" />;
export const BillRecharges = () => <Billing start="Recharges" />;
