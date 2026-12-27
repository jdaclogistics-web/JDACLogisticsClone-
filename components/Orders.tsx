"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowUpDown, CalendarDays, ChevronDown, Download, EllipsisVertical, ListFilter, Truck, Upload } from "lucide-react";
import { money } from "@/lib/data";
import { allPast, type Past } from "@/lib/samples";
import { useStore } from "./Store";

// Sample orders with a stage each, so the dashboard journey and the header search can open this page on the right list.
const stageOf = (o: Past, i: number) => (o.status === "Booked" ? ["New", "Manifested", "Pending Pickup"][i % 3] : o.status === "In transit" ? (i % 3 === 0 ? "Out For Delivery" : "In Transit") : o.status === "Returned" ? "RTO Delivered" : "Delivered");
const orders = allPast.map((o, i) => ({ ...o, stage: stageOf(o, i), type: o.boxes > 1 || o.kg > 20 ? "B2B" : "B2C" }));
const count = (l: string) => (l === "All" ? orders.length : orders.filter((o) => o.stage === l).length);
const groups: [string, string[]][] = [["Shipment Booking", ["New", "Manifested"]], ["Shipment Journey", ["Pending Pickup", "In Transit", "Out For Delivery", "Delivered"]], ["NDR Exceptions", ["NDR", "RTO Transit", "RTO Delivered"]], ["View All", ["All", "Cancelled"]]];
const cols = ["Order Details", "Pickup Details", "Delivery Details", "Package", "Status & Tracking", "Action"];

export default function Orders() {
  const s = useStore();
  const [type, setType] = useState("ALL"), [mode, setMode] = useState("ALL"), [status, setStatus] = useState("New"), [q, setQ] = useState("");
  // Opened from the dashboard or the header search: /all-orders?status=In%20Transit or ?q=AWB
  useEffect(() => { const u = new URLSearchParams(window.location.search), st = u.get("status"), find = u.get("q"); if (st) setStatus(st); if (find) { setQ(find); if (!st) setStatus("All"); } }, []);
  const term = q.trim().toLowerCase().replace(/^#/, "");
  const found = orders.filter((o) => (type === "ALL" || o.type === type) && (mode === "ALL" || o.mode.toUpperCase() === mode || (mode === "TRAIN" && o.mode === "Rail")) && (status === "All" || o.stage === status)
    && [o.no, o.awb, o.cust, o.mobile, o.to.label, o.to.name, o.to.phone, o.from.city, o.to.city].join(" ").toLowerCase().includes(term)), rows = found.slice(0, 25);
  const Seg = ({ v, set, opts }: { v: string; set: (x: string) => void; opts: string[] }) => <div className="seg">{opts.map((o) => <button key={o} className={o === v ? "on" : ""} onClick={() => set(o)}>{o}</button>)}</div>;
  return (
    <div className="orders">
      <div className="obar"><Seg v={type} set={setType} opts={["ALL", "B2C", "B2B"]} /><Seg v={mode} set={setMode} opts={["ALL", "AIR", "SURFACE", "TRAIN", "BUS"]} /><span className="grow" />
        <button className="btn line" onClick={() => s.sample("Bulk import")}><Upload size={13} />Bulk Import</button><Link href="/bulk-pickup" className="btn line"><Truck size={13} />Bulk Pickup</Link><Link href="/create-order" className="btn navy">+ Add Order</Link></div>
      <div className="ostatus">{groups.map(([g, items]) => <div key={g}><small>{g}</small><div className="chips">{items.map((l) => <button key={l} className={l === status ? "on" : ""} onClick={() => setStatus(l)}>{l}<i className={l === "New" ? "hot" : ""}>{count(l)}</i></button>)}</div></div>)}</div>
      <div className="ofilter"><button className="sq" aria-label="Pick dates"><CalendarDays size={14} /></button><button className="drop">ALL TIME <ChevronDown size={12} /></button>
        <input placeholder="All Orders" aria-label="Order type" className="short" /><input placeholder="Search AWB…" aria-label="Search AWB" /><input placeholder="AWB / Order / Name / Phone…" aria-label="Search orders" value={q} onChange={(e) => setQ(e.target.value)} className="long" />
        <input placeholder="Carrier…" aria-label="Carrier" /><input placeholder="Pickup…" aria-label="Pickup" /><input placeholder="Delivery…" aria-label="Delivery" /><span className="grow" />
        <button className="sq" aria-label="More filters"><ListFilter size={15} /></button><button className="sq" aria-label="Download" onClick={() => s.sample("Download")}><Download size={15} /></button></div>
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
        </tr>)}{!rows.length && <tr><td colSpan={7} className="none">No orders found</td></tr>}{found.length > rows.length && <tr><td colSpan={7} className="none">Showing 25 of {found.length} · search to narrow</td></tr>}</tbody>
      </table></div>
    </div>
  );
}
