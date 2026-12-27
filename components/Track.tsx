"use client";
import { useEffect, useState } from "react";
import { Check, MapPin, Package, Truck } from "lucide-react";
import { brand } from "@/lib/brand";
import { allPast, dayText, type Past } from "@/lib/samples";

// Public tracking page: opened from a shared link, no login. It shows only what the customer needs for a status check
// (stage, route by city, transporter, load). No names, phone numbers or street addresses. Sample data: connect to the tracking API.
const steps = ["Booked", "Picked up", "In transit", "Out for delivery", "Delivered"];
const at = (o: Past) => (o.status === "Booked" ? 0 : o.status === "In transit" ? 2 : 4);

export default function Track() {
  const [awb, setAwb] = useState<string | null>(null), [q, setQ] = useState("");
  useEffect(() => { const v = new URLSearchParams(window.location.search).get("awb") ?? ""; setAwb(v); setQ(v); }, []);
  const o = awb ? allPast.find((x) => x.awb.toLowerCase() === awb.trim().toLowerCase()) : undefined, base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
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
      </main>
      <footer>{brand.full} · Anywhere to Everywhere</footer>
    </div>
  );
}
