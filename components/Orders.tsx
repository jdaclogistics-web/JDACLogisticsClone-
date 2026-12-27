"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpDown, CalendarDays, ChevronLeft, ChevronRight, Download, EllipsisVertical, Search, Truck, Upload, X } from "lucide-react";
import { money } from "@/lib/data";
import { allPast, type Past } from "@/lib/samples";
import { useStore } from "./Store";

// Sample orders with a stage each, so the dashboard journey and the header search can open this page on the right list.
const stageOf = (o: Past, i: number) => (o.status === "Booked" ? ["New", "Manifested", "Pending Pickup"][i % 3] : o.status === "In transit" ? (i % 3 === 0 ? "Out For Delivery" : "In Transit") : o.status === "Returned" ? "RTO Delivered" : "Delivered");
const orders = allPast.map((o, i) => ({ ...o, stage: stageOf(o, i), type: o.boxes > 1 || o.kg > 20 ? "B2B" : "B2C" }));
const groups: [string, string[]][] = [["Shipment Booking", ["New", "Manifested"]], ["Shipment Journey", ["Pending Pickup", "In Transit", "Out For Delivery", "Delivered"]], ["NDR Exceptions", ["NDR", "RTO Transit", "RTO Delivered"]], ["View All", ["All", "Cancelled"]]];
const uniq = (a: string[]) => [...new Set(a)].sort();
const carriersAll = uniq(orders.map((o) => o.carrier)), custAll = uniq(orders.map((o) => o.cust)), fromAll = uniq(orders.map((o) => `${o.from.city} ${o.from.pin}`)), toAll = uniq(orders.map((o) => `${o.to.city} ${o.to.pin}`)), payAll = uniq(orders.map((o) => o.pay));
const DAY = 86400000, NOW = Date.UTC(2026, 11, 27), PER = 25;
const WHEN = ["All time", "Today", "Yesterday", "Last 7 days", "Last 30 days", "This month", "Custom dates"];
const BY = ["Everything", "AWB no.", "Order no.", "Customer name", "Mobile no.", "Invoice no."];
const blank = { when: "All time", d1: "", d2: "", by: "Everything", cust: "", carrier: "", from: "", to: "", pay: "" };
const cols = ["Order Details", "Pickup Details", "Delivery Details", "Package", "Status & Tracking", "Action"];

export default function Orders() {
  const s = useStore();
  const [type, setType] = useState("ALL"), [mode, setMode] = useState("ALL"), [status, setStatus] = useState("New"), [q, setQ] = useState(""), [f, setF] = useState(blank), [page, setPage] = useState(0);
  const put = (k: keyof typeof blank, v: string) => { setF((x) => ({ ...x, [k]: v })); setPage(0); };
  // Opened from the dashboard or the header search: /all-orders?status=In%20Transit or ?q=AWB
  useEffect(() => { const u = new URLSearchParams(window.location.search), st = u.get("status"), find = u.get("q"); if (st) setStatus(st); if (find) { setQ(find); if (!st) setStatus("All"); } const c = u.get("cust"); if (c) { setF((x) => ({ ...x, cust: c })); if (!st) setStatus("All"); } }, []);
  const term = q.trim().toLowerCase().replace(/^#/, "");
  const has = (a: string, b: string) => !b.trim() || a.toLowerCase().includes(b.trim().toLowerCase());
  const inDate = (ts: number) => { const d = Math.floor((NOW - ts) / DAY); if (f.when === "Today") return d <= 0; if (f.when === "Yesterday") return d === 1; if (f.when === "Last 7 days") return d < 7; if (f.when === "Last 30 days") return d < 30; if (f.when === "This month") return new Date(ts).getUTCMonth() === 11 && new Date(ts).getUTCFullYear() === 2026;
    if (f.when === "Custom dates") return (!f.d1 || ts >= Date.parse(f.d1)) && (!f.d2 || ts < Date.parse(f.d2) + DAY); return true; };
  const hay = (o: (typeof orders)[number]) => (f.by === "AWB no." ? o.awb : f.by === "Order no." ? o.no : f.by === "Customer name" ? [o.cust, o.to.label, o.to.name].join(" ") : f.by === "Mobile no." ? [o.mobile, o.from.phone, o.to.phone].join(" ") : f.by === "Invoice no." ? o.invNo : [o.no, o.awb, o.cust, o.mobile, o.invNo, o.to.label, o.to.name, o.to.phone, o.from.city, o.to.city, o.from.pin, o.to.pin].join(" ")).toLowerCase();
  const base = orders.filter((o) => (type === "ALL" || o.type === type) && (mode === "ALL" || o.mode.toUpperCase() === mode || (mode === "TRAIN" && o.mode === "Rail")) && inDate(o.ts) && has(o.cust, f.cust) && (!f.carrier || o.carrier === f.carrier) && has(`${o.from.city} ${o.from.pin}`, f.from) && has(`${o.to.city} ${o.to.pin}`, f.to) && (!f.pay || o.pay === f.pay) && hay(o).includes(term));
  const found = base.filter((o) => status === "All" || o.stage === status), pages = Math.max(1, Math.ceil(found.length / PER)), pg = Math.min(page, pages - 1), rows = found.slice(pg * PER, pg * PER + PER);
  const count = (l: string) => (l === "All" ? base.length : base.filter((o) => o.stage === l).length);
  const tags = ([["when", f.when === "All time" ? "" : f.when === "Custom dates" ? `${f.d1 || "start"} to ${f.d2 || "today"}` : f.when], ["cust", f.cust], ["carrier", f.carrier], ["from", f.from && "From " + f.from], ["to", f.to && "To " + f.to], ["pay", f.pay]] as [keyof typeof blank, string][]).filter((t) => t[1]);
  const clear = () => { setF(blank); setQ(""); setPage(0); };
  const csv = () => { const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`; const body = [["Order no.", "Date", "AWB", "Customer", "Mobile", "Pickup", "Delivery", "Carrier", "Mode", "Boxes", "Weight kg", "Amount", "Payment", "Status"], ...found.map((o) => [o.no, o.date, o.awb, o.cust, o.mobile, `${o.from.city} ${o.from.pin}`, `${o.to.city} ${o.to.pin}`, o.carrier, o.mode, o.boxes, o.kg, o.amount, o.pay, o.stage])].map((r) => r.map(esc).join(",")).join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([body], { type: "text/csv" })); a.download = "JDAC-orders.csv"; a.click(); s.say(`Downloaded ${found.length} orders.`); };
  const Seg = ({ v, set, opts }: { v: string; set: (x: string) => void; opts: string[] }) => <div className="seg">{opts.map((o) => <button key={o} className={o === v ? "on" : ""} onClick={() => set(o)}>{o}</button>)}</div>;
  return (
    <div className="orders">
      <div className="obar"><Seg v={type} set={setType} opts={["ALL", "B2C", "B2B"]} /><Seg v={mode} set={setMode} opts={["ALL", "AIR", "SURFACE", "TRAIN", "BUS"]} /><span className="grow" />
        <button className="btn line" onClick={() => s.sample("Bulk import")}><Upload size={13} />Bulk Import</button><Link href="/bulk-pickup" className="btn line"><Truck size={13} />Bulk Pickup</Link><Link href="/create-order" className="btn navy">+ Add Order</Link></div>
      <div className="ostatus">{groups.map(([g, items]) => <div key={g}><small>{g}</small><div className="chips">{items.map((l) => <button key={l} className={l === status ? "on" : ""} onClick={() => { setStatus(l); setPage(0); }}>{l}<i className={l === "New" ? "hot" : ""}>{count(l)}</i></button>)}</div></div>)}</div>
      <div className="of">
        <div className="of-find"><select aria-label="Search in" value={f.by} onChange={(e) => put("by", e.target.value)}>{BY.map((b) => <option key={b}>{b}</option>)}</select><Search size={15} />
          <input value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} placeholder={f.by === "Everything" ? "Search AWB, order no., customer, mobile, invoice, city or pincode" : "Search by " + f.by.toLowerCase()} aria-label="Search orders" />{q && <button type="button" aria-label="Clear search" onClick={() => { setQ(""); setPage(0); }}><X size={14} /></button>}</div>
        <label><span>Dates</span><select value={f.when} onChange={(e) => put("when", e.target.value)}>{WHEN.map((w) => <option key={w}>{w}</option>)}</select></label>
        {f.when === "Custom dates" && <label className="dates"><span><CalendarDays size={11} /> From and to</span><i><input type="date" aria-label="From date" value={f.d1} max={f.d2 || undefined} onChange={(e) => put("d1", e.target.value)} /><input type="date" aria-label="To date" value={f.d2} min={f.d1 || undefined} onChange={(e) => put("d2", e.target.value)} /></i></label>}
        <label><span>Customer</span><input list="of-cust" value={f.cust} placeholder="Type a name" onChange={(e) => put("cust", e.target.value)} /></label>
        <label><span>Carrier</span><select value={f.carrier} onChange={(e) => put("carrier", e.target.value)}><option value="">All carriers</option>{carriersAll.map((c) => <option key={c}>{c}</option>)}</select></label>
        <label><span>Pickup location</span><input list="of-from" value={f.from} placeholder="City or pincode" onChange={(e) => put("from", e.target.value)} /></label>
        <label><span>Delivery location</span><input list="of-to" value={f.to} placeholder="City or pincode" onChange={(e) => put("to", e.target.value)} /></label>
        <label><span>Payment</span><select value={f.pay} onChange={(e) => put("pay", e.target.value)}><option value="">All</option>{payAll.map((c) => <option key={c}>{c}</option>)}</select></label>
        <datalist id="of-cust">{custAll.map((c) => <option key={c} value={c} />)}</datalist><datalist id="of-from">{fromAll.map((c) => <option key={c} value={c} />)}</datalist><datalist id="of-to">{toAll.map((c) => <option key={c} value={c} />)}</datalist>
      </div>
      <div className="of-res"><b>{found.length.toLocaleString("en-IN")} {found.length === 1 ? "order" : "orders"}</b>{tags.map(([k, v]) => <button type="button" key={k} className="tag" onClick={() => { if (k === "when") setF((x) => ({ ...x, when: "All time", d1: "", d2: "" })); else put(k, ""); }}>{v}<X size={12} /></button>)}{q && <button type="button" className="tag" onClick={() => setQ("")}>“{q}”<X size={12} /></button>}
        {(tags.length > 0 || q) && <button type="button" className="clr" onClick={clear}>Clear all</button>}<span className="grow" />
        <span className="pager"><button type="button" aria-label="Previous page" disabled={pg === 0} onClick={() => setPage(pg - 1)}><ChevronLeft size={15} /></button>{found.length ? pg * PER + 1 : 0}–{Math.min(found.length, pg * PER + PER)} of {found.length.toLocaleString("en-IN")}<button type="button" aria-label="Next page" disabled={pg >= pages - 1} onClick={() => setPage(pg + 1)}><ChevronRight size={15} /></button></span>
        <button type="button" className="dl" onClick={csv}><Download size={14} />Download list</button></div>
      <div className="table otable" tabIndex={0}><table>
        <thead><tr><th><input type="checkbox" aria-label="Select all" /></th>{cols.map((c, i) => <th key={c}>{c}<ArrowUpDown size={11} className={i === 0 ? "hotsort" : ""} /></th>)}</tr></thead>
        <tbody>{rows.map((o) => <tr key={o.awb}>
          <td><input type="checkbox" aria-label={"Select " + o.no} /></td>
          <td><b className="ono">{o.no}</b><small>{o.date}</small><span className="mode">{o.mode.toUpperCase()}</span></td>
          {[o.from, o.to].map((p, i) => <td key={i}><div className="party"><b>{p.label}</b><em>{p.phone}</em></div><small>{p.name}</small><small>{p.address}</small><strong>{p.city.toUpperCase()}, {p.pin}</strong></td>)}
          <td><b>{o.boxes} {o.boxes === 1 ? "Box" : "Boxes"} - <span className={o.type === "B2B" ? "b2b" : "b2c"}>({o.type})</span></b><small>Dead wt.: <b>{o.kg}.00 Kg</b></small>
            <span className="amt">{money(o.amount)} <i className={o.pay === "To pay" ? "cod" : "pre"}>{o.pay}</i></span></td>
          <td><span className={"new st-" + o.stage.toLowerCase().replace(/ /g, "")}>{o.stage}</span><b>{o.carrier}</b><small>AWB: {o.awb}</small>{o.status === "Delivered" && <em className="hub">Delivered in {o.days} days</em>}</td>
          <td><span className="ship"><button onClick={() => s.sample("Track " + o.no)}>Track</button><button aria-label="More actions" onClick={() => s.sample("More actions")}><EllipsisVertical size={15} /></button></span></td>
        </tr>)}{!rows.length && <tr><td colSpan={7} className="none">No orders found</td></tr>}</tbody>
      </table></div>
    </div>
  );
}
