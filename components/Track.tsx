"use client";
import { useEffect, useState } from "react";
import { Check, MapPin, Package, Truck } from "lucide-react";
import { brand } from "@/lib/brand";
import { allPast, dayText, type Past } from "@/lib/samples";
import { DOCS, docImage, docPage, type DocBooking, type DocKind } from "@/lib/docs";
import { docKey } from "@/lib/desk";

// Public tracking page: opened from a shared link, no login. It shows only what the customer needs for a status check
// (stage, route by city, transporter, load). No names, phone numbers or street addresses. Sample data: connect to the tracking API.
const steps = ["Booked", "Picked up", "In transit", "Out for delivery", "Delivered"];
const at = (o: Past) => (o.status === "Booked" ? 0 : o.status === "In transit" ? 2 : 4);

export default function Track() {
  const [awb, setAwb] = useState<string | null>(null), [q, setQ] = useState(""), [doc, setDoc] = useState(""), [key, setKey] = useState(""), [mine, setMine] = useState<Past[]>([]);
  useEffect(() => { const u = new URLSearchParams(window.location.search), [da, dk] = (u.get("d") ?? "").split("."), v = da || (u.get("awb") ?? ""); setAwb(v); setQ(v); setDoc(u.get("doc") ?? ""); setKey(dk ?? u.get("k") ?? "");
    try { const d = JSON.parse(localStorage.getItem("jdac-booking-draft") ?? "{}"); if (Array.isArray(d.sess)) setMine(d.sess); } catch {} }, []); // bookings made on this device in the demo
  const o = awb ? [...mine, ...allPast].find((x) => x.awb.toLowerCase() === awb.trim().toLowerCase()) : undefined, base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  const kind = (doc in DOCS ? doc : "") as DocKind | "", ok = !!(o && key && key === docKey(o.awb));
  const b: DocBooking | null = o ? { awb: o.awb, no: o.no, date: o.date, carrier: o.carrier, mode: o.mode, cust: o.cust, from: o.from, to: o.to, kg: o.kg, boxes: o.boxes, invNo: o.invNo, value: o.value, eway: "", goods: "As per invoice", total: o.amount, pay: o.pay, cod: 0, franchise: "JDAC Franchise" } : null;
  const print = (k: DocKind) => { if (b) window.open(URL.createObjectURL(new Blob([docPage(k, b)], { type: "text/html" })), "_blank"); };
  const save = async (k: DocKind) => { if (!b) return; const f = await docImage(k, b); if (!f) return print(k); const el = document.createElement("a"); el.href = URL.createObjectURL(f); el.download = f.name; el.click(); };
  const share = async (k: DocKind) => { if (!b) return; const f = await docImage(k, b); if (f && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], title: DOCS[k].full }); return; } catch {} } save(k); };
  return (
    <div className="tk">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <header><img src={base + "/logo.png"} alt={brand.full} width={150} height={29} /><span>Track shipment</span></header>
      <main>
        <form onSubmit={(e) => { e.preventDefault(); setAwb(q); }}><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Enter AWB / tracking number" aria-label="AWB or tracking number" /><button>Track</button></form>
        {awb === null ? null : !awb.trim() ? <p className="msg">Enter the AWB number from your booking message.</p> : !o ? <p className="msg bad">No shipment found for <b>{awb}</b>. Check the number and try again.</p> : <section>
          <div className="top"><div><small>AWB</small><b>{o.awb}</b></div><i className={"st " + o.status.toLowerCase().replace(" ", "")}>{o.status}</i></div>
          <p className="route"><MapPin size={16} /><b>{o.from.city}</b><span>→</span><b>{o.to.city}</b></p>
          {o.status === "Returned" ? <p className="msg bad">This shipment was returned to the sender. Delivery could not be completed.</p> :
            <ol>{steps.map((s, i) => <li key={s} className={i <= at(o) ? "done" : ""}><i>{i <= at(o) && <Check size={12} strokeWidth={3.5} />}</i><span>{s}</span><small>{i === 0 ? o.date : i === 4 && o.status === "Delivered" ? dayText(o.ts + o.days * 864e5) : ""}</small></li>)}</ol>}
          <dl><div><dt><Truck size={13} />Transporter</dt><dd>{o.carrier} · {o.mode}</dd></div><div><dt><Package size={13} />Shipment</dt><dd>{o.boxes} {o.boxes === 1 ? "box" : "boxes"} · {o.kg} kg</dd></div><div><dt>Order no.</dt><dd>{o.no}</dd></div><div><dt>Booked on</dt><dd>{o.date}</dd></div></dl>
        </section>}
        {o && b && key && (ok ? <section className="tk-doc"><div className="top"><div><small>Shipping documents</small><b>Label, LR copy and manifest</b></div></div>
          <ul>{(Object.keys(DOCS) as DocKind[]).map((k) => <li key={k} className={kind === k ? "on" : ""}><b>{DOCS[k].full}</b><span><button type="button" onClick={() => setDoc(kind === k ? "" : k)}>{kind === k ? "Hide" : "View"}</button><button type="button" onClick={() => save(k)}>Download</button><button type="button" onClick={() => print(k)}>Print</button><button type="button" onClick={() => share(k)}>Share</button></span></li>)}</ul>
          {kind && <div className="paper"><iframe title={DOCS[kind].full} srcDoc={docPage(kind, b)} style={{ width: DOCS[kind].w + 40, height: DOCS[kind].h + 40 }} /></div>}
          <small>Paste the shipping label on every box before pickup.</small></section> : <p className="msg bad">This document link is not valid. Ask your JDAC franchise to send it again.</p>)}
      </main>
      <footer>{brand.full} · Anywhere to Everywhere</footer>
    </div>
  );
}
