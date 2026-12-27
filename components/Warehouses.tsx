"use client";
import Link from "next/link";
import { useState } from "react";
import { MapPin, Plus, Search, Store, X } from "lucide-react";
import { sellers } from "@/lib/data";
import { allBook, stores, type BookAddr } from "@/lib/samples";
import { lookupPin } from "@/lib/pin";

// Warehouses = the pickup points of this franchise's customers, plus the franchise's own stores.
// Seen from the franchise: how many customers, how many warehouses, in which cities, and which ones are used the most.
type W = BookAddr & { mine?: boolean };
const seed: W[] = [...allBook.filter((a) => a.kind === "pickup"), ...stores.map((x) => ({ ...x, mine: true }))];
const views = ["City wise", "Customer wise"] as const, empty = { owner: "", label: "", name: "", phone: "", address: "", pin: "", city: "" };

export default function Warehouses() {
  const [list, setList] = useState(seed), [view, setView] = useState<(typeof views)[number]>("City wise"), [q, setQ] = useState(""), [city, setCity] = useState(""), [add, setAdd] = useState(false), [f, setF] = useState(empty), [err, setErr] = useState("");
  const term = q.trim().toLowerCase(), cust = list.filter((w) => !w.mine), owners = new Set(cust.map((w) => w.owner)), cityCount: Record<string, number> = {};
  list.forEach((w) => { cityCount[w.city] = (cityCount[w.city] || 0) + 1; });
  const cities = Object.entries(cityCount).sort((a, b) => b[1] - a[1]), busiest = [...list].sort((a, b) => b.uses - a.uses)[0], pickups = list.reduce((n, w) => n + w.uses, 0);
  const shown = list.filter((w) => (!city || w.city === city) && (!term || [w.label, w.owner, w.name, w.phone, w.address, w.city, w.pin].join(" ").toLowerCase().includes(term)));
  const groups: Record<string, W[]> = {}; shown.forEach((w) => { (groups[view === "City wise" ? w.city : w.mine ? "Your franchise stores" : w.owner] ??= []).push(w); });
  const keys = Object.keys(groups).sort((a, b) => groups[b].length - groups[a].length || a.localeCompare(b));
  const mobileOf = (w: W) => sellers.find((x) => x.company === w.owner)?.mobile;
  const save = () => {
    if (!f.owner || !f.name.trim() || f.phone.replace(/\D/g, "").length !== 10 || !f.address.trim() || f.pin.length !== 6) return setErr("Choose the customer and fill contact name, 10-digit mobile, address and 6-digit pincode.");
    setList([{ label: f.label.trim() || f.owner + " · Warehouse", name: f.name.trim(), phone: f.phone.replace(/\D/g, ""), address: f.address.trim(), pin: f.pin, city: f.city || "PIN " + f.pin, owner: f.owner, kind: "pickup", uses: 0, last: "" }, ...list]); setF(empty); setAdd(false); setErr("");
  };
  return (
    <div className="cu wh">
      <div className="cu-head"><div><h1>Warehouses</h1><p>Pickup points of your customers and your own stores, city by city.</p></div><button type="button" className="cu-add" onClick={() => setAdd(!add)}>{add ? <X size={16} /> : <Plus size={16} />}{add ? "Close" : "Add warehouse"}</button></div>
      <div className="cu-tiles">
        <div><small>Warehouses</small><b>{list.length}</b><i>{list.filter((w) => w.mine).length} are your own stores</i></div>
        <div><small>Customers with a warehouse</small><b>{owners.size}</b><i>of {sellers.length} customers · {sellers.length - owners.size} have none yet</i></div>
        <div><small>Cities covered</small><b>{cities.length}</b><i>Most in {cities[0]?.[0]} · {cities[0]?.[1]}</i></div>
        <div><small>Pickups from them</small><b>{pickups}</b><i>{busiest ? `Busiest: ${busiest.label}` : ""}</i></div>
      </div>
      {add && <div className="wh-form">
        <label>Customer<select value={f.owner} onChange={(e) => setF({ ...f, owner: e.target.value })}><option value="">Choose customer</option>{sellers.map((x) => <option key={x.id}>{x.company}</option>)}</select></label>
        <label>Warehouse name<input value={f.label} onChange={(e) => setF({ ...f, label: e.target.value })} placeholder="Godown, factory, shop…" /></label>
        <label>Contact person<input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
        <label>Mobile<input value={f.phone} inputMode="numeric" onChange={(e) => setF({ ...f, phone: e.target.value.replace(/\D/g, "").slice(0, 10) })} placeholder="10 digits" /></label>
        <label className="wide">Address<input value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} placeholder="Building, street, area" /></label>
        <label>Pincode<input value={f.pin} inputMode="numeric" placeholder="6 digits" onChange={(e) => { const pin = e.target.value.replace(/\D/g, "").slice(0, 6); setF((x) => ({ ...x, pin })); if (pin.length === 6) lookupPin(pin).then((t) => t && setF((x) => (x.pin === pin ? { ...x, city: t.city } : x))); }} /></label>
        <label>City<input value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} placeholder="Filled from the pincode" /></label>
        {err && <p className="err">{err}</p>}
        <div className="acts"><button type="button" className="cu-add" onClick={save}>Save warehouse</button><small>The pickup address is verified with the customer before the first pickup.</small></div>
      </div>}
      <div className="cu-bar">
        <div className="cu-search"><Search size={16} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search warehouse, customer, contact, mobile, area or pincode" aria-label="Search warehouses" /></div>
        <div className="cu-chips" role="group" aria-label="Group by">{views.map((x) => <button type="button" key={x} className={x === view ? "on" : ""} aria-pressed={x === view} onClick={() => setView(x)}>{x}</button>)}</div>
        <label>City<select value={city} onChange={(e) => setCity(e.target.value)}><option value="">All cities</option>{cities.map(([c, n]) => <option key={c} value={c}>{c} · {n}</option>)}</select></label>
      </div>
      <div className="wh-cities" role="group" aria-label="Cities">{cities.map(([c, n]) => <button type="button" key={c} className={c === city ? "on" : ""} onClick={() => setCity(c === city ? "" : c)}>{c}<i>{n}</i></button>)}</div>
      {keys.map((k) => <section key={k} className="wh-group">
        <h2>{view === "City wise" ? <MapPin size={15} /> : <Store size={15} />}{k}<i>{groups[k].length} {groups[k].length === 1 ? "warehouse" : "warehouses"}{view === "City wise" ? ` · ${new Set(groups[k].filter((w) => !w.mine).map((w) => w.owner)).size} customers` : ""}</i></h2>
        <ul>{groups[k].sort((a, b) => b.uses - a.uses).map((w) => { const m = mobileOf(w); return <li key={w.label + w.address + w.pin}>
          <span className="who"><b>{w.label}{w.mine && <em>Your store</em>}</b><small>{view === "City wise" ? (w.mine ? "Franchise store" : w.owner) : w.city} · {w.name} · {w.phone}</small><small>{w.address}, {w.city} {w.pin}</small></span>
          <span className="num"><b>{w.uses}</b><small>{w.uses === 1 ? "pickup" : "pickups"}</small></span>
          <span className="num last"><b>{w.last || "—"}</b><small>last pickup</small></span>
          <Link className="book" href={`/create-order?from=${w.pin}${m ? "&cust=" + m : ""}`}><Plus size={14} />Book from here</Link>
        </li>; })}</ul>
      </section>)}
      {!keys.length && <p className="cu-empty">No warehouse matches. Try the customer name, mobile or pincode.</p>}
    </div>
  );
}
