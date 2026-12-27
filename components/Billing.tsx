"use client";
import { useState } from "react";
import { ChevronDown, Download, Search, Wallet } from "lucide-react";
import { money, sellers } from "@/lib/data";
import { allPast } from "@/lib/samples";
import { csv, invoices, recharges, rupee, type Bill } from "@/lib/desk";
import { FRANCHISE_MARGIN } from "./QuickBook";
import { useStore } from "./Store";

// Billing for the franchise: monthly invoices of its customers, the freight charged per shipment, the wallet passbook and recharges.
const tabs = ["Invoices", "Shipping charges", "Passbook", "Recharges"] as const;
type Tab = (typeof tabs)[number];
const billed = invoices.reduce((n, b) => n + b.total, 0), unpaid = invoices.filter((b) => b.state === "Unpaid"), thisMonth = invoices.filter((b) => b.state === "Open");
const sum = (l: Bill[]) => l.reduce((n, b) => n + b.total, 0);
const invoicePage = (b: Bill) => `<!doctype html><meta charset="utf-8"><title>Invoice ${b.no}</title><style>body{font:14px system-ui;margin:28px;color:#0f1f4d}h1{font-size:20px;margin:0}table{border-collapse:collapse;width:100%;margin-top:14px}td,th{border:1px solid #cfd8ee;padding:6px 8px;text-align:left}th{background:#f3f6fd}.r{text-align:right}small{color:#5b6785}</style><h1>JDAC Logistics · Tax invoice ${b.no}</h1><small>Sample layout · ${b.period}</small><p><b>Billed to:</b> ${b.cust} · ${b.mobile}</p><table><tr><th>Date</th><th>Order</th><th>AWB</th><th>Route</th><th>Transporter</th><th>Kg</th><th class="r">Amount</th></tr>${b.orders.map((o) => `<tr><td>${o.date}</td><td>${o.no}</td><td>${o.awb}</td><td>${o.from.city} → ${o.to.city}</td><td>${o.carrier}</td><td>${o.kg}</td><td class="r">${rupee(o.amount)}</td></tr>`).join("")}<tr><td colspan="6" class="r">Taxable value</td><td class="r">${rupee(b.taxable)}</td></tr><tr><td colspan="6" class="r">GST 18%</td><td class="r">${rupee(b.gst)}</td></tr><tr><th colspan="6" class="r">Total</th><th class="r">${rupee(b.total)}</th></tr></table>`;

function Billing({ start }: { start: Tab }) {
  const s = useStore(), [tab, setTab] = useState<Tab>(start), [q, setQ] = useState(""), [who, setWho] = useState(""), [open, setOpen] = useState(""), [more, setMore] = useState(15), [amt, setAmt] = useState("");
  const term = q.trim().toLowerCase(), hit = (t: string) => !term || t.toLowerCase().includes(term);
  const bills = invoices.filter((b) => (!who || b.cust === who) && hit(b.no + b.cust + b.period + b.state));
  const charges = allPast.filter((o) => o.status !== "Booked" && (!who || o.cust === who) && hit(o.no + o.awb + o.cust + o.carrier + o.from.city + o.to.city));
  const freight = charges.reduce((n, o) => n + o.amount, 0);
  const view = (b: Bill) => window.open(URL.createObjectURL(new Blob([invoicePage(b)], { type: "text/html" })), "_blank");
  const recharge = () => { const n = Math.round(+amt.replace(/\D/g, "")); if (!(n >= 100)) return s.say("Enter an amount of ₹100 or more."); s.topUp(n); setAmt(""); s.say(`${rupee(n)} added to the operational wallet (sample recharge, no money moved).`); };
  return (
    <div className="cu pk">
      <div className="cu-head"><div><h1>Billing</h1><p>Invoices, freight charged, your wallet and recharges in one place.</p></div></div>
      <div className="cu-tiles">
        <button type="button" className={tab === "Invoices" ? "on" : ""} onClick={() => setTab("Invoices")}><small>Billed so far</small><b>{rupee(billed)}</b><i>{invoices.length} invoices · {rupee(sum(thisMonth))} open this month</i></button>
        <button type="button" className={tab === "Invoices" ? "" : ""} onClick={() => { setTab("Invoices"); setQ("Unpaid"); }}><small>Unpaid invoices</small><b className={unpaid.length ? "bad" : "ok"}>{rupee(sum(unpaid))}</b><i>{unpaid.length} invoices to follow up</i></button>
        <button type="button" className={tab === "Shipping charges" ? "on" : ""} onClick={() => { setTab("Shipping charges"); setQ(""); }}><small>Your earning</small><b className="ok">{rupee(billed * FRANCHISE_MARGIN)}</b><i>{FRANCHISE_MARGIN * 100}% of freight · credited to earnings</i></button>
        <button type="button" className={tab === "Passbook" ? "on" : ""} onClick={() => { setTab("Passbook"); setQ(""); }}><small>Operational wallet</small><b className={s.op < 1000 ? "warn" : ""}>{money(s.op)}</b><i>{s.op < 1000 ? "Low · recharge to take cash or UPI" : "Used when you take cash or UPI"}</i></button>
      </div>
      <div className="cu-bar">
        <div className="cu-chips" role="tablist">{tabs.map((t) => <button type="button" role="tab" aria-selected={t === tab} key={t} className={t === tab ? "on" : ""} onClick={() => { setTab(t); setQ(""); setOpen(""); setMore(15); }}>{t}</button>)}</div>
        {tab !== "Passbook" && <div className="cu-search"><Search size={16} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tab === "Invoices" ? "Search invoice no., customer, month or Unpaid" : tab === "Recharges" ? "Search transaction or mode" : "Search order, AWB, customer or transporter"} aria-label="Search" /></div>}
        {(tab === "Invoices" || tab === "Shipping charges") && <label>Customer<select value={who} onChange={(e) => setWho(e.target.value)}><option value="">All</option>{sellers.map((c) => <option key={c.id}>{c.company}</option>)}</select></label>}
      </div>

      {tab === "Invoices" && <><ul className="pk-list">
        {bills.slice(0, more).map((b) => { const on = open === b.no; return <li key={b.no} className={on ? "on" : ""}>
          <button type="button" className="row" aria-expanded={on} onClick={() => setOpen(on ? "" : b.no)}>
            <span className="age dt"><b>{b.period.split(" ")[0]}</b><small>{b.period.split(" ")[1]}</small></span>
            <span className="pwho"><b>{b.no} · {b.cust}</b><small>{b.orders.length} {b.orders.length === 1 ? "shipment" : "shipments"} · invoice date {b.date}</small></span>
            <span className="day"><b>{rupee(b.total)}</b>incl. GST {rupee(b.gst)}</span>
            <i className={"st " + (b.state === "Paid" ? "ok" : b.state === "Unpaid" ? "bad" : "info")}>{b.state}</i><ChevronDown size={16} className="chev" />
          </button>
          {on && <div className="pk-more">
            <ul className="bl-lines">{b.orders.map((o) => <li key={o.awb}><span>{o.date} · {o.no} · {o.from.city} → {o.to.city} · {o.carrier} · {o.kg} kg</span><b>{rupee(o.amount)}</b></li>)}<li className="tot"><span>Taxable {rupee(b.taxable)} + GST {rupee(b.gst)}</span><b>{rupee(b.total)}</b></li></ul>
            <div><button type="button" className="go" onClick={() => view(b)}>View / print invoice</button><button type="button" onClick={() => csv("invoice-" + b.no.replace("/", "-"), [["Date", "Order", "AWB", "From", "To", "Transporter", "Kg", "Amount"], ...b.orders.map((o) => [o.date, o.no, o.awb, o.from.city, o.to.city, o.carrier, o.kg, o.amount])])}><Download size={13} />Excel</button>
              {b.state === "Unpaid" && <a className="pkwa" target="_blank" rel="noreferrer" href={`https://wa.me/91${b.mobile}?text=${encodeURIComponent(`Namaste, your JDAC invoice ${b.no} for ${b.period} of ${rupee(b.total)} is pending. Please arrange the payment. Thank you.`)}`}>Remind on WhatsApp</a>}</div>
          </div>}
        </li>; })}
        {!bills.length && <li className="cu-empty">No invoice matches.</li>}
      </ul>{bills.length > more && <button type="button" className="cu-more" onClick={() => setMore(more + 15)}>Show 15 more · {bills.length - more} left</button>}</>}

      {tab === "Shipping charges" && <><p className="cu-note">{charges.length} shipments · freight {rupee(freight)} · your earning {rupee(freight * FRANCHISE_MARGIN)}<button type="button" className="bl-dl" onClick={() => csv("jdac-shipping-charges", [["Date", "Order", "AWB", "Customer", "From", "To", "Transporter", "Kg", "Freight", "Your earning", "Payment"], ...charges.map((o) => [o.date, o.no, o.awb, o.cust, o.from.city, o.to.city, o.carrier, o.kg, o.amount, Math.round(o.amount * FRANCHISE_MARGIN), o.pay])])}><Download size={13} />Download</button></p>
        <ul className="pk-list">{charges.slice(0, more).map((o) => { const [d, m] = o.date.split(" "); return <li key={o.awb}><div className="row"><span className="age dt"><b>{d}</b><small>{m}</small></span><span className="pwho"><b>{o.no} · {o.cust}</b><small>{o.from.city} → {o.to.city} · {o.carrier} · {o.kg} kg · AWB {o.awb}</small></span><span className="day"><b>{rupee(o.amount)}</b>{o.pay}</span><span className="day"><b className="ok">{rupee(o.amount * FRANCHISE_MARGIN)}</b>you earn</span></div></li>; })}{!charges.length && <li className="cu-empty">No shipment matches.</li>}</ul>
        {charges.length > more && <button type="button" className="cu-more" onClick={() => setMore(more + 20)}>Show 20 more · {charges.length - more} left</button>}</>}

      {tab === "Passbook" && <div className="bl-two">
        <section className="wh-group"><h2><Wallet size={15} />Your wallets<i>Operational is used · earnings are only credited</i></h2>
          <div className="bl-wal"><div><small>Operational wallet</small><b>{money(s.op)}</b><i>Cash or UPI you take at the counter is deducted from here</i></div><div><small>Earnings wallet</small><b className="ok">{money(s.earn)}</b><i>Your share of freight is credited here</i></div></div>
          <div className="bl-rc"><input value={amt} onChange={(e) => setAmt(e.target.value)} inputMode="numeric" placeholder="Amount to add (₹)" aria-label="Recharge amount" />{[1000, 2000, 5000].map((n) => <button type="button" key={n} onClick={() => setAmt(String(n))}>₹{n.toLocaleString("en-IN")}</button>)}<button type="button" className="cu-add" onClick={recharge}>Recharge wallet</button></div>
          <ul className="bl-lines">{s.log.map((l, i) => <li key={i}><span>{new Date(l.at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} · {l.kind} · {l.ref}</span><b className={l.amt < 0 ? "bad" : "ok"}>{l.amt < 0 ? "− " + rupee(-l.amt) : "+ " + rupee(l.amt)}</b></li>)}{!s.log.length && <li><span>No wallet entry yet on this device. Book with cash or UPI, or recharge, to see entries here.</span></li>}</ul>
        </section>
        <section className="wh-group"><h2><Wallet size={15} />Customer wallets<i>Balance each customer holds with JDAC</i></h2>
          <ul className="bl-lines">{sellers.map((c) => <li key={c.id}><span>{c.company} · {c.mobile}</span><b>{money(c.wallet)}</b></li>)}<li className="tot"><span>Total held by {sellers.filter((c) => c.wallet > 0).length} customers</span><b>{money(sellers.reduce((n, c) => n + c.wallet, 0))}</b></li></ul>
        </section>
      </div>}

      {tab === "Recharges" && <ul className="pk-list">{recharges.filter((r) => hit(r.txn + r.mode + r.state + r.date)).map((r) => { const [d, m] = r.date.split(" "); return <li key={r.txn}><div className="row"><span className="age dt"><b>{d}</b><small>{m}</small></span><span className="pwho"><b>{rupee(r.amt)} · {r.mode}</b><small>{r.txn}{r.utr ? " · " + r.utr : ""} · operational wallet</small></span><i className={"st " + (r.state === "Success" ? "ok" : "bad")}>{r.state}</i></div></li>; })}</ul>}
    </div>
  );
}
export const BillInvoices = () => <Billing start="Invoices" />;
export const BillCharges = () => <Billing start="Shipping charges" />;
export const BillPassbook = () => <Billing start="Passbook" />;
export const BillRecharges = () => <Billing start="Recharges" />;
