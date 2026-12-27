"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, Copy, Search, Send, X } from "lucide-react";
import { allPast, dayText, type Past } from "@/lib/samples";

// Header search: when a customer calls, type the AWB, order number, their name or mobile, the receiver or a city,
// and read out the status. Sample data: connect to the orders / tracking API.
const steps = ["Booked", "Picked up", "In transit", "Out for delivery", "Delivered"];
const at = (o: Past) => (o.status === "Booked" ? 0 : o.status === "In transit" ? 2 : 4);
const text = (o: Past) => [o.awb, o.no, o.cust, o.mobile, o.from.city, o.to.city, o.to.label, o.to.name, o.to.phone, o.carrier, o.invNo].join(" ").toLowerCase();

export default function TrackSearch() {
  const [q, setQ] = useState(""), [open, setOpen] = useState(false), [sel, setSel] = useState<Past | null>(null), [wide, setWide] = useState(false), box = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const away = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) { setOpen(false); setWide(false); } };
    document.addEventListener("mousedown", away); return () => document.removeEventListener("mousedown", away);
  }, []);
  const term = q.trim().toLowerCase().replace(/^#/, ""), hits = term.length > 1 ? allPast.filter((o) => text(o).includes(term)) : [];
  const [copied, setCopied] = useState("");
  // Public status link for the customer: no login needed.
  const link = (o: Past) => `${window.location.origin}${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/track/?awb=${o.awb}`;
  const copy = (key: string, text: string) => {
    const legacy = () => { const t = document.createElement("textarea"); t.value = text; t.style.cssText = "position:fixed;top:0;left:0;opacity:0"; document.body.appendChild(t); t.select(); try { document.execCommand("copy"); } catch {} t.remove(); };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).catch(legacy); else legacy();
    setCopied(key); setTimeout(() => setCopied(""), 2000);
  };
  const close = () => { setOpen(false); setWide(false); setSel(null); setQ(""); };
  return (
    <div className={wide ? "ts wide" : "ts"} ref={box}>
      <button type="button" className="ts-ico" aria-label="Search shipments" onClick={() => { setWide(true); setOpen(true); setTimeout(() => input.current?.focus(), 30); }}><Search size={19} /></button>
      <div className="ts-in"><Search size={16} />
        <input ref={input} value={q} onChange={(e) => { setQ(e.target.value); setSel(null); setOpen(true); }} onFocus={() => setOpen(true)} onKeyDown={(e) => { if (e.key === "Escape") close(); if (e.key === "Enter" && hits.length === 1) setSel(hits[0]); }}
          placeholder="Search AWB, order no., customer, mobile or city" aria-label="Search shipments by AWB, order number, customer, mobile or city" role="combobox" aria-expanded={open && term.length > 1} aria-controls="ts-panel" autoComplete="off" />
        {(q || wide) && <button type="button" aria-label="Clear search" onClick={close}><X size={15} /></button>}</div>
      {open && term.length > 1 && <div className="ts-panel" id="ts-panel">
        {!sel && <>
          <small className="ts-cnt">{hits.length ? `${hits.length} shipment${hits.length > 1 ? "s" : ""} found${hits.length > 8 ? " · showing the newest 8" : ""}` : "No shipment matches. Check the number, or try the customer's mobile."}</small>
          <ul>{hits.slice(0, 8).map((o) => <li key={o.awb}><button type="button" onClick={() => setSel(o)}><span><b>{o.no} · {o.cust}</b><small>{o.awb} · {o.from.city} → {o.to.city} · {o.to.label} · {o.date}</small></span><i className={"st " + o.status.toLowerCase().replace(" ", "")}>{o.status}</i></button></li>)}</ul>
        </>}
        {sel && <div className="ts-one">
          <div className="hd"><button type="button" aria-label="Back to results" onClick={() => setSel(null)}><ArrowLeft size={16} /></button><span><b>{sel.no} · AWB {sel.awb}</b><small>{sel.carrier} · {sel.mode} · booked {sel.date}</small></span><i className={"st " + sel.status.toLowerCase().replace(" ", "")}>{sel.status}</i></div>
          {sel.status === "Returned" ? <p className="ret">Returned to the sender. Delivery could not be completed.</p> :
            <ol>{steps.map((s, i) => <li key={s} className={i <= at(sel) ? "done" : ""}><i>{i <= at(sel) && <Check size={11} strokeWidth={3.5} />}</i><span>{s}</span><small>{i === 0 ? sel.date : i === 4 && sel.status === "Delivered" ? dayText(sel.ts + sel.days * 864e5) : ""}</small></li>)}</ol>}
          <dl><div><dt>From · customer</dt><dd>{sel.cust}<small>{sel.mobile} · {sel.from.city} {sel.from.pin}</small></dd></div><div><dt>To · receiver</dt><dd>{sel.to.label}<small>{sel.to.name} · {sel.to.phone} · {sel.to.city} {sel.to.pin}</small></dd></div>
            <div><dt>Shipment</dt><dd>{sel.kg} kg · {sel.boxes} {sel.boxes === 1 ? "box" : "boxes"}<small>Invoice {sel.invNo}</small></dd></div><div><dt>Freight</dt><dd>₹{sel.amount.toLocaleString("en-IN")}<small>{sel.pay}</small></dd></div></dl>
          <p className="acts"><button type="button" className="main" onClick={() => copy("link", link(sel))}>{copied === "link" ? <Check size={14} /> : <Copy size={14} />}{copied === "link" ? "Link copied" : "Copy tracking link"}</button>
            <a className="wa" href={`https://wa.me/91${sel.mobile}?text=${encodeURIComponent(`JDAC Logistics · Track your shipment ${sel.awb}\n${link(sel)}`)}`} target="_blank" rel="noreferrer"><Send size={14} />Send link</a>
            <button type="button" onClick={() => copy("awb", sel.awb)}>{copied === "awb" ? "Copied" : "Copy AWB"}</button><Link href={"/all-orders?q=" + sel.awb} onClick={close}>Open in orders</Link></p>
          <small className="ts-cnt">The link opens the status page without any login. It shows the stage, cities and transporter only.</small>
        </div>}
      </div>}
    </div>
  );
}
