"use client";
import { useState } from "react";
import { Check, Lock, Plus, UserPlus, X } from "lucide-react";
import { partner } from "@/lib/brand";
import { useStore } from "./Store";

// Staff and roles for one franchise. A role is a set of areas a staff member may use; the owner role cannot be changed.
// Sample data, kept in the browser only. Connect to the staff API.
const areas: [string, string][] = [["Dashboard", "Today's numbers and revenue"], ["New booking", "Check freight, quote and book"], ["Orders", "All orders, labels and tracking"], ["Pickups", "Pickup list, reminders, e-way bill"], ["Customers and KYC", "Customer list, addresses, KYC"], ["Billing and COD", "Invoices, passbook, COD remittance"], ["Reports", "Order and NDR reports"], ["Staff and roles", "Add staff, change roles"]];
type Role = { name: string; note: string; can: boolean[]; fixed?: boolean };
const seedRoles: Role[] = [
  { name: "Owner", note: "Everything, including staff", can: areas.map(() => true), fixed: true },
  { name: "Counter staff", note: "Books shipments at the counter", can: [true, true, true, true, true, false, false, false] },
  { name: "Field executive", note: "Pickup and delivery: collects parcels from customers and delivers them", can: [false, false, true, true, false, false, false, false] },
  { name: "Accounts", note: "Billing, COD and reports", can: [true, false, true, false, true, true, true, false] },
];
type Staff = { name: string; mobile: string; role: string; on: boolean; seen: string };
const seedStaff: Staff[] = [{ name: partner.name, mobile: "9000000001", role: "Owner", on: true, seen: "Today" }, { name: "Pari Naik", mobile: "9000000211", role: "Counter staff", on: true, seen: "Today" }, { name: "Arjun Sethi", mobile: "9000000212", role: "Field executive", on: true, seen: "Yesterday" }, { name: "Mitali Ghosh", mobile: "9000000213", role: "Accounts", on: false, seen: "12 Dec 2026" }];

function TeamView({ start = 0 }: { start?: number }) {
  const s = useStore(), [tab, setTab] = useState(start), [roles, setRoles] = useState(seedRoles), [staff, setStaff] = useState(seedStaff), [add, setAdd] = useState(false), [nu, setNu] = useState({ name: "", mobile: "", role: "Counter staff" }), [nr, setNr] = useState("");
  const addStaff = () => { if (!nu.name.trim() || nu.mobile.length !== 10) return s.say("Enter the staff name and a 10-digit mobile number."); if (staff.some((x) => x.mobile === nu.mobile)) return s.say("This mobile number is already a staff login."); setStaff([...staff, { ...nu, name: nu.name.trim(), on: true, seen: "Not yet" }]); setNu({ name: "", mobile: "", role: nu.role }); setAdd(false); };
  const addRole = () => { const name = nr.trim(); if (!name) return; if (roles.some((r) => r.name.toLowerCase() === name.toLowerCase())) return s.say("A role with this name already exists."); setRoles([...roles, { name, note: "Custom role", can: areas.map((_, i) => i === 0) }]); setNr(""); };
  return (
    <div className="tm">
      <div className="tm-head"><div><h1>Staff and roles</h1><p>Each staff member logs in with their mobile number and sees only what their role allows.</p></div>
        <div className="tm-tabs" role="tablist">{["Staff", "Roles"].map((t, i) => <button type="button" key={t} role="tab" aria-selected={tab === i} className={tab === i ? "on" : ""} onClick={() => setTab(i)}>{t}<i>{i ? roles.length : staff.length}</i></button>)}</div></div>
      {tab === 0 && <section className="tm-card">
        <header><div><h2>Staff</h2><p>{staff.filter((x) => x.on).length} active of {staff.length}</p></div><button type="button" className="tm-add" aria-expanded={add} onClick={() => setAdd(!add)}><UserPlus size={15} />Add staff</button></header>
        {add && <div className="tm-form"><input autoFocus value={nu.name} onChange={(e) => setNu({ ...nu, name: e.target.value })} placeholder="Full name" aria-label="Staff name" /><input value={nu.mobile} onChange={(e) => setNu({ ...nu, mobile: e.target.value.replace(/\D/g, "").slice(0, 10) })} inputMode="numeric" placeholder="Mobile number (login)" aria-label="Staff mobile" />
          <select value={nu.role} onChange={(e) => setNu({ ...nu, role: e.target.value })} aria-label="Role">{roles.filter((r) => !r.fixed).map((r) => <option key={r.name}>{r.name}</option>)}</select><button type="button" onClick={addStaff}>Add</button></div>}
        <ul className="tm-staff">{staff.map((x, i) => <li key={x.mobile} className={x.on ? "" : "off"}>
          <span className="av">{x.name.replace(/^Mr\.?\s*/, "").slice(0, 1)}</span><span className="who"><b>{x.name}</b><small>{x.mobile} · last login {x.seen.toLowerCase()}</small></span>
          {x.role === "Owner" ? <em><Lock size={12} />Owner</em> : <select value={x.role} aria-label={`Role of ${x.name}`} onChange={(e) => setStaff(staff.map((y, j) => (j === i ? { ...y, role: e.target.value } : y)))}>{roles.filter((r) => !r.fixed).map((r) => <option key={r.name}>{r.name}</option>)}</select>}
          <label className="tog" title={x.role === "Owner" ? "The owner is always active" : ""}><input type="checkbox" checked={x.on} disabled={x.role === "Owner"} onChange={(e) => setStaff(staff.map((y, j) => (j === i ? { ...y, on: e.target.checked } : y)))} /><span />{x.on ? "Active" : "Blocked"}</label>
        </li>)}</ul>
      </section>}
      {tab === 1 && <section className="tm-card">
        <header><div><h2>Roles</h2><p>Tick what each role may use. The owner role is fixed.</p></div><div className="tm-form inline"><input value={nr} onChange={(e) => setNr(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") addRole(); }} placeholder="New role name" aria-label="New role name" /><button type="button" onClick={addRole}><Plus size={14} />Add role</button></div></header>
        <div className="tm-matrix" role="table" style={{ gridTemplateColumns: `minmax(150px, 1.4fr) repeat(${roles.length}, minmax(86px, 1fr))` }}>
          <span className="h" />{roles.map((r, j) => <span key={r.name} className="h"><b>{r.name}</b><small>{staff.filter((x) => x.role === r.name).length} staff</small>{!r.fixed && !staff.some((x) => x.role === r.name) && <button type="button" aria-label={`Delete role ${r.name}`} onClick={() => setRoles(roles.filter((_, k) => k !== j))}><X size={12} /></button>}</span>)}
          {areas.map(([a, note], i) => [<span key={a} className="a"><b>{a}</b><small>{note}</small></span>, ...roles.map((r, j) => <span key={a + r.name} className="c"><button type="button" role="checkbox" aria-checked={r.can[i]} aria-label={`${r.name}: ${a}`} disabled={r.fixed} className={r.can[i] ? "on" : ""} onClick={() => setRoles(roles.map((y, k) => (k === j ? { ...y, can: y.can.map((v, m) => (m === i ? !v : v)) } : y)))}>{r.can[i] && <Check size={14} strokeWidth={3} />}</button></span>)])}
        </div>
      </section>}
    </div>
  );
}

export default function Staff() { return <TeamView />; }
export function Roles() { return <TeamView start={1} />; }
