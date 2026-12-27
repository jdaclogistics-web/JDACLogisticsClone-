"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ChevronDown, Plus, Search, X } from "lucide-react";
import { allPast } from "@/lib/samples";
import { TICKET_TYPES, ticketSeed } from "@/lib/desk";
import { useStore } from "./Store";

// Support tickets: the franchise talks to JDAC here. Each ticket goes to the right team by its group, carries the shipment when it is about one,
// and keeps the whole conversation. JDAC's admin panel sees the same tickets.
const tabs = ["Open", "Resolved", "All"] as const, tone = { Open: "bad", "In progress": "warn", Resolved: "ok" } as const;
export function Tickets() {
  const s = useStore(), [rows, setRows] = useState(ticketSeed), [tab, setTab] = useState<(typeof tabs)[number]>("Open"), [q, setQ] = useState(""), [add, setAdd] = useState(false), [open, setOpen] = useState(""), [reply, setReply] = useState("");
  const [g, setG] = useState(0), [f, setF] = useState({ reason: TICKET_TYPES[0][2][0], awb: "", note: "" });
  useEffect(() => { const u = new URLSearchParams(window.location.search), a = u.get("awb"); if (a) { setAdd(true); setF((x) => ({ ...x, awb: a })); } }, []);
  const term = q.trim().toLowerCase(), live = rows.filter((r) => r.state !== "Resolved"), [group, needsAwb, reasons] = TICKET_TYPES[g];
  const list = rows.filter((r) => (tab === "All" || (tab === "Open" ? r.state !== "Resolved" : r.state === "Resolved")) && (!term || [r.no, r.group, r.reason, r.awb, r.cust].join(" ").toLowerCase().includes(term)));
  const raise = () => {
    const key = f.awb.trim().toLowerCase().replace(/^#/, ""), o = key ? allPast.find((x) => x.awb.toLowerCase() === key || x.no.replace("#", "") === key) : undefined;
    if (needsAwb && !o) return s.say("Enter the AWB or order number of one of your own shipments.");
    if (f.note.trim().length < 10) return s.say("Describe the problem in a line or two.");
    const no = "TKT-" + (2042 + rows.length); setRows([{ no, group, reason: f.reason, awb: o?.awb ?? "", cust: o?.cust ?? "", state: "Open", on: "Today", thread: [{ by: "You", text: f.note.trim(), at: "Today" }] }, ...rows]);
    setF({ reason: reasons[0], awb: "", note: "" }); setAdd(false); setTab("Open"); setOpen(no); s.say(`Ticket ${no} raised (sample, not sent to JDAC yet).`);
  };
  const send = (no: string) => { if (!reply.trim()) return; setRows(rows.map((r) => (r.no === no ? { ...r, state: r.state === "Resolved" ? "Open" : r.state, thread: [...r.thread, { by: "You", text: reply.trim(), at: "Today" }] } : r))); setReply(""); };
  return (
    <div className="cu pk">
      <div className="cu-head"><div><h1>Support tickets</h1><p>Tell JDAC about a problem and follow the reply here until it is closed.</p></div><button type="button" className="cu-add" onClick={() => setAdd(!add)}>{add ? <X size={16} /> : <Plus size={16} />}{add ? "Close" : "Raise a ticket"}</button></div>
      <div className="cu-tiles">
        <button type="button" className={tab === "Open" ? "on" : ""} onClick={() => setTab("Open")}><small>Open</small><b className={live.length ? "warn" : "ok"}>{live.length}</b><i>{rows.filter((r) => r.state === "In progress").length} being worked on by JDAC</i></button>
        <button type="button" className={tab === "Resolved" ? "on" : ""} onClick={() => setTab("Resolved")}><small>Resolved</small><b className="ok">{rows.length - live.length}</b><i>Closed</i></button>
        <button type="button" className={tab === "All" ? "on" : ""} onClick={() => setTab("All")}><small>All tickets</small><b>{rows.length}</b><i>Since you started</i></button>
        <div><small>JDAC support hours</small><b>10 AM to 7 PM</b><i>Lunch 1:30 to 2:30 PM · no Sunday pickups</i></div>
      </div>
      {add && <div className="wh-form tk-form">
        <div className="tk-groups" role="group" aria-label="What is it about">{TICKET_TYPES.map(([name], i) => <button type="button" key={name} className={i === g ? "on" : ""} onClick={() => { setG(i); setF({ ...f, reason: TICKET_TYPES[i][2][0] }); }}>{name}</button>)}</div>
        <label className="wide">Problem<select value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })}>{reasons.map((t) => <option key={t}>{t}</option>)}</select></label>
        <label className="wide">AWB or order no.{needsAwb ? "" : " (optional)"}<input value={f.awb} onChange={(e) => setF({ ...f, awb: e.target.value })} placeholder="Example: JD7001837004 or 00644" /></label>
        <label className="full">What happened<textarea rows={3} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="Write what happened and what you need from JDAC" /></label>
        <label className="wide">Photo or document (optional)<input type="file" accept="image/*,application/pdf" /></label>
        <div className="acts"><button type="button" className="cu-add" onClick={raise}>Raise ticket</button><small>Only your own shipments can be raised. JDAC replies in this ticket.</small></div>
      </div>}
      <div className="cu-bar"><div className="cu-search"><Search size={16} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search ticket no., AWB, customer or problem" aria-label="Search tickets" /></div>
        <div className="cu-chips" role="group">{tabs.map((t) => <button type="button" key={t} className={t === tab ? "on" : ""} onClick={() => setTab(t)}>{t}</button>)}</div></div>
      <ul className="pk-list">{list.map((r) => { const on = open === r.no, last = r.thread[r.thread.length - 1]; return <li key={r.no} className={on ? "on" : ""}>
        <button type="button" className="row" aria-expanded={on} onClick={() => { setOpen(on ? "" : r.no); setReply(""); }}>
          <span className="pwho"><b>{r.no} · {r.reason}</b><small>{r.group}{r.awb ? ` · AWB ${r.awb} · ${r.cust}` : ""} · raised {r.on} · {last.by === "JDAC" ? "JDAC replied" : "waiting for JDAC"}</small></span>
          <i className={"st " + tone[r.state]}>{r.state}</i><ChevronDown size={16} className="chev" />
        </button>
        {on && <div className="pk-more">
          <ol className="tk-thread">{r.thread.map((m, i) => <li key={i} className={m.by === "You" ? "me" : ""}><small>{m.by} · {m.at}</small>{m.text}</li>)}</ol>
          <div className="tk-reply"><input value={reply} onChange={(e) => setReply(e.target.value)} placeholder={r.state === "Resolved" ? "Write here to reopen this ticket" : "Write a reply to JDAC"} aria-label="Reply" onKeyDown={(e) => { if (e.key === "Enter") send(r.no); }} /><button type="button" className="go" onClick={() => send(r.no)}>Send</button>
            {r.state !== "Resolved" && <button type="button" onClick={() => setRows(rows.map((x) => (x.no === r.no ? { ...x, state: "Resolved" } : x)))}>Mark resolved</button>}{r.awb && <Link href={`/all-orders?q=${r.awb}`}>Open order</Link>}</div>
        </div>}
      </li>; })}{!list.length && <li className="cu-empty">No ticket here.</li>}</ul>
    </div>
  );
}

// Other charges: the extra charges JDAC applies, for the franchise to look up while quoting. Set by JDAC; view only here.
const charges: [string, string, string, boolean?][] = [["Appointment delivery", "Flat ₹500", "Delivery on a fixed day or time"], ["AWB charges", "Flat ₹100", "Per shipment"], ["Volumetric divisor", "4500", "L × B × H in cm ÷ 4500 = kg", true], ["First mile", "₹1 per kg, minimum ₹50", "Pickup to the hub"], ["Fuel surcharge", "10% of shipping charges", "Added to freight"], ["GST", "18%", "On all charges", true],
  ["Handling", "₹2 per kg, minimum ₹100", "Loading and unloading"], ["Insurance (ROV)", "0.2% of invoice value, minimum ₹100", "When carrier insurance is chosen"], ["Last mile", "₹1 per kg, minimum ₹50", "Hub to the receiver"], ["ODA", "Flat ₹750", "Out-of-delivery-area pincodes"], ["COD", "2% of COD amount, minimum ₹40", "Cash on delivery handling"]];
export function ChargeList() {
  const [q, setQ] = useState(""), [tab, setTab] = useState("All"), term = q.trim().toLowerCase();
  const list = charges.filter((c) => (tab === "All" || (tab === "Rules") === !!c[3]) && (!term || (c[0] + c[1] + c[2]).toLowerCase().includes(term)));
  return (
    <div className="cu pk">
      <div className="cu-head"><div><h1>Other charges</h1><p>Extra charges and rules used in pricing. Set by JDAC; shown here so you can explain a price to a customer.</p></div></div>
      <div className="cu-bar"><div className="cu-search"><Search size={16} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a charge" aria-label="Search charges" /></div>
        <div className="cu-chips" role="group">{["All", "Charges", "Rules"].map((t) => <button type="button" key={t} className={t === tab ? "on" : ""} onClick={() => setTab(t)}>{t}<i>{t === "All" ? charges.length : charges.filter((c) => (t === "Rules") === !!c[3]).length}</i></button>)}</div></div>
      <ul className="pk-list">{list.map((c) => <li key={c[0]}><div className="row"><span className="pwho"><b>{c[0]}</b><small>{c[2]}</small></span><span className="day wide2"><b>{c[1]}</b>{c[3] ? "Rule" : "Charge"}</span><i className="st ok">Active</i></div></li>)}{!list.length && <li className="cu-empty">No charge matches.</li>}</ul>
      <p className="cu-note">Sample values from the existing panel. Only JDAC can change them.</p>
    </div>
  );
}
