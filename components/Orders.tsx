"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowUpDown, CalendarDays, ChevronDown, Download, EllipsisVertical, ListFilter, Truck, Upload } from "lucide-react";
import { money, orders } from "@/lib/data";
import { useStore } from "./Store";

const groups: [string, [string, number][]][] = [
  ["Shipment Booking", [["New", 8]]],
  ["Shipment Journey", [["Pending Pickup", 2], ["In Transit", 0], ["Out For Delivery", 0], ["Delivered", 9]]],
  ["NDR Exceptions", [["NDR", 1], ["RTO Transit", 0], ["RTO Delivered", 0]]],
  ["View All", [["All", 40], ["Cancelled", 20]]],
];
const cols = ["Order Details", "Pickup Details", "Delivery Details", "Package", "Status & Tracking", "Action"];

export default function Orders() {
  const s = useStore();
  const [type, setType] = useState("ALL"), [mode, setMode] = useState("ALL"), [status, setStatus] = useState("New"), [q, setQ] = useState("");
  const rows = orders.filter((o) => (type === "ALL" || o.type === type) && (mode === "ALL" || o.mode === mode) && (status === "New" || status === "All")
    && (o.no + o.from.name + o.to.name + o.from.phone + o.to.phone).toLowerCase().includes(q.trim().toLowerCase()));
  const Seg = ({ v, set, opts }: { v: string; set: (x: string) => void; opts: string[] }) => <div className="seg">{opts.map((o) => <button key={o} className={o === v ? "on" : ""} onClick={() => set(o)}>{o}</button>)}</div>;
  return (
    <div className="orders">
      <div className="obar"><Seg v={type} set={setType} opts={["ALL", "B2C", "B2B"]} /><Seg v={mode} set={setMode} opts={["ALL", "AIR", "SURFACE", "TRAIN", "BUS"]} /><span className="grow" />
        <button className="btn line" onClick={() => s.sample("Bulk import")}><Upload size={13} />Bulk Import</button><Link href="/bulk-pickup" className="btn line"><Truck size={13} />Bulk Pickup</Link><button className="btn navy" onClick={() => s.sample("Add order")}>+ Add Order</button></div>
      <div className="ostatus">{groups.map(([g, items]) => <div key={g}><small>{g}</small><div className="chips">{items.map(([l, n]) => <button key={l} className={l === status ? "on" : ""} onClick={() => setStatus(l)}>{l}<i className={l === "New" ? "hot" : ""}>{n}</i></button>)}</div></div>)}</div>
      <div className="ofilter"><button className="sq" aria-label="Pick dates"><CalendarDays size={14} /></button><button className="drop">ALL TIME <ChevronDown size={12} /></button>
        <input placeholder="All Orders" aria-label="Order type" className="short" /><input placeholder="Search AWB…" aria-label="Search AWB" /><input placeholder="Ref / Name / Phone…" aria-label="Search name" value={q} onChange={(e) => setQ(e.target.value)} className="long" />
        <input placeholder="Carrier…" aria-label="Carrier" /><input placeholder="Pickup…" aria-label="Pickup" /><input placeholder="Delivery…" aria-label="Delivery" /><span className="grow" />
        <button className="sq" aria-label="More filters"><ListFilter size={15} /></button><button className="sq" aria-label="Download" onClick={() => s.sample("Download")}><Download size={15} /></button></div>
      <div className="table otable" tabIndex={0}><table>
        <thead><tr><th><input type="checkbox" aria-label="Select all" /></th>{cols.map((c, i) => <th key={c}>{c}<ArrowUpDown size={11} className={i === 0 ? "hotsort" : ""} /></th>)}</tr></thead>
        <tbody>{rows.map((o) => <tr key={o.no}>
          <td><input type="checkbox" aria-label={"Select " + o.no} /></td>
          <td><b className="ono">{o.no}</b><small>{o.date}</small><small>{o.time}</small><span className="mode">{o.mode}</span></td>
          {[o.from, o.to].map((p, i) => <td key={i}><div className="party"><b>{p.name}</b><em>{p.phone}</em></div>{p.lines.map((l) => <small key={l}>{l}</small>)}<strong>{p.city}</strong></td>)}
          <td><b>{o.qty} - <span className={o.type === "B2B" ? "b2b" : "b2c"}>({o.type})</span></b><small>Dead{o.dims ? "" : " wt."}: <b>{o.dead}</b></small>{o.dims && <small>{o.dims}</small>}<small>{o.dims ? "Vol" : "Volumetric wt."}: {o.vol}</small>
            <span className="amt">{money(o.amount)} <i className={o.pay === "COD" ? "cod" : "pre"}>{o.pay}</i></span><a href="#" className="vp">View Products</a></td>
          <td><span className="new">{o.status}</span><b>Not Assigned</b><small>AWB: N/A</small><em className="hub">Status updated at Hub</em></td>
          <td><span className="ship"><button onClick={() => s.sample("Ship " + o.no)}>Ship Now</button><button aria-label="More actions" onClick={() => s.sample("More actions")}><EllipsisVertical size={15} /></button></span></td>
        </tr>)}{!rows.length && <tr><td colSpan={7} className="none">No orders found</td></tr>}</tbody>
      </table></div>
    </div>
  );
}
