"use client";
import Link from "next/link";
import { useState } from "react";
import { Check, ClipboardPaste, Plus, Send, Star, Truck, X } from "lucide-react";
import { cities, sellers } from "@/lib/data";
import { bookOf, stores } from "@/lib/samples";
import { carriers, FRANCHISE_MARGIN, modes } from "./QuickBook";
import { useStore } from "./Store";

// Bulk pickup: one customer, one pickup address, many deliveries. Built like New booking: choose, type, see the price at once.
// Sample rates and data, same as New booking. Connect to the bulk booking API.
type Drop = { name: string; phone: string; pin: string; boxes: string; kg: string };
const blank: Drop = { name: "", phone: "", pin: "", boxes: "1", kg: "" };
const rupee = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

export default function BulkBook() {
  const s = useStore();
  const [cid, setCid] = useState(0), [pk, setPk] = useState(0), [carrier, setCarrier] = useState("auto"), [drops, setDrops] = useState<Drop[]>([{ ...blank }]), [paste, setPaste] = useState(false), [text, setText] = useState(""), [done, setDone] = useState<string[] | null>(null);
  const cust = sellers.find((x) => x.id === cid), book = cust ? bookOf(cust.company) : [], pickups = [...book.filter((a) => a.kind === "pickup"), ...stores], receivers = book.filter((a) => a.kind === "delivery").sort((a, b) => b.uses - a.uses), from = pickups[pk];
  const fromCity = cities.find((c) => c.city === from?.city);
  const set = (i: number, patch: Partial<Drop>) => setDrops(drops.map((d, j) => (j === i ? { ...d, ...patch } : d)));
  // Price of one delivery: the chosen transporter, or the cheapest one that takes this load (courier only for a single box).
  const quote = (d: Drop) => {
    const to = cities.find((c) => c.pin === d.pin), kg = +d.kg || 0, boxes = Math.max(1, +d.boxes || 1); if (!fromCity || !to || kg <= 0) return null;
    const zone = fromCity.city === to.city ? 0 : fromCity.state === to.state ? 1 : 2, all = carriers.filter((c) => (c.mode !== "courier" || boxes === 1) && (carrier === "auto" || c.id === carrier)).map((c) => ({ c, total: Math.round(c.kg * kg * [0.7, 0.85, 1][zone]), eta: c.days[zone] })).sort((a, b) => a.total - b.total);
    return all[0] ? { ...all[0], to } : null;
  };
  const quotes = drops.map(quote), ready = quotes.filter(Boolean) as NonNullable<ReturnType<typeof quote>>[], total = ready.reduce((n, q) => n + q.total, 0), kgs = drops.reduce((n, d) => n + (+d.kg || 0), 0), boxes = drops.reduce((n, d) => n + (+d.boxes || 0), 0);
  const addSaved = () => { const have = new Set(drops.map((d) => d.name + d.pin)), next = receivers.filter((r) => !have.has(r.label + r.pin)).slice(0, 5).map((r) => ({ name: r.label, phone: r.phone, pin: r.pin, boxes: "1", kg: "" })); if (!next.length) return s.say("No more saved receivers for this customer."); setDrops([...drops.filter((d) => d.name || d.pin || d.kg), ...next]); };
  // Pasted rows: "Receiver, Pincode, Boxes, Weight" one per line (comma or tab separated), e.g. copied from a sheet.
  const addPasted = () => {
    const rows = text.split(/\n+/).map((l) => l.split(/\t|,/).map((x) => x.trim())).filter((r) => r.length >= 2 && /^\d{6}$/.test(r[1] ?? "")).map((r) => ({ name: r[0], phone: "", pin: r[1], boxes: String(Math.max(1, +r[2] || 1)), kg: String(+r[3] || "") }));
    if (!rows.length) return s.say("No rows read. Use: Receiver, Pincode, Boxes, Weight — one per line.");
    setDrops([...drops.filter((d) => d.name || d.pin || d.kg), ...rows]); setText(""); setPaste(false); s.say(`${rows.length} deliveries added.`);
  };
  const create = () => {
    if (!cust) return s.say("Choose the customer first.");
    if (!ready.length || ready.length !== drops.length) return s.say("Each delivery needs a receiver pincode from the list and a weight.");
    if (drops.some((d) => !d.name.trim())) return s.say("Enter the receiver name for every delivery.");
    setDone(drops.map((_, i) => "JD" + String(Date.now() + i).slice(-10))); s.say(`Bulk pickup created: ${drops.length} deliveries.`);
  };
  const summary = cust && done ? `JDAC Logistics · Bulk pickup for ${cust.company}\nPickup: ${from?.label}, ${from?.city}\n` + drops.map((d, i) => `${i + 1}. ${d.name} · ${quotes[i]?.to.city} ${d.pin} · ${d.boxes} box · ${d.kg} kg · AWB ${done[i]}`).join("\n") + `\nTotal: ${rupee(total)}` : "";

  if (done && cust) return (
    <div className="bb"><section className="bb-card bb-done">
      <header><span><Check size={20} strokeWidth={3} /></span><div><h1>Bulk pickup created · {drops.length} deliveries</h1><p>{cust.company} · pickup from {from?.label}, {from?.city} · {rupee(total)}</p></div></header>
      <ul>{drops.map((d, i) => <li key={i}><b>{i + 1}. {d.name}</b><small>{quotes[i]?.to.city} {d.pin} · {d.boxes} {+d.boxes === 1 ? "box" : "boxes"} · {d.kg} kg · {quotes[i]?.c.name}</small><code>{done[i]}</code><strong>{rupee(quotes[i]?.total ?? 0)}</strong></li>)}</ul>
      <p className="acts"><a className="wa" href={`https://wa.me/91${cust.mobile}?text=${encodeURIComponent(summary)}`} target="_blank" rel="noreferrer"><Send size={14} />Send list to customer</a><Link href="/all-orders?status=New">See in orders</Link><button type="button" onClick={() => { setDone(null); setDrops([{ ...blank }]); }}>New bulk pickup</button></p>
    </section></div>
  );
  return (
    <div className="bb">
      <div className="bb-cols">
        <section className="bb-card bb-left">
          <header><div><h1>Bulk pickup</h1><p>One pickup, many deliveries</p></div><Link href="/bulk-pickup-requests" className="bb-link">Past requests</Link></header>
          <label><i>1</i>Customer<select value={cid} onChange={(e) => { setCid(+e.target.value); setPk(0); }}><option value={0}>Choose customer</option>{sellers.map((x) => <option key={x.id} value={x.id}>{x.company} · {x.mobile}</option>)}</select></label>
          <label><i>2</i>Pickup address<select value={pk} disabled={!cust} onChange={(e) => setPk(+e.target.value)}>{pickups.map((a, i) => <option key={a.label + a.pin} value={i}>{a.label} · {a.city} {a.pin}{a.kind === "store" ? " (drop at store)" : ""}</option>)}</select>
            {cust && from && <small>{from.name} · {from.phone} · {from.address}, {from.city} {from.pin}</small>}</label>
          <label><i>3</i>Transporter<select value={carrier} onChange={(e) => setCarrier(e.target.value)}><option value="auto">Cheapest for each delivery</option>{carriers.map((c) => <option key={c.id} value={c.id}>{c.name} · {modes.find((m) => m.id === c.mode)?.label}</option>)}</select></label>
          <div className="bb-sum"><div><small>Deliveries</small><b>{drops.length}</b></div><div><small>Boxes</small><b>{boxes}</b></div><div><small>Weight</small><b>{kgs} kg</b></div><div className="hot"><small>Total · GST incl.</small><b>{rupee(total)}</b></div></div>
          <p className="earn"><Star size={13} />You earn {rupee(total * FRANCHISE_MARGIN)} · {FRANCHISE_MARGIN * 100}% of freight</p>
          <button type="button" className="bb-go" onClick={create}><Truck size={17} />Create bulk pickup · {drops.length} {drops.length === 1 ? "delivery" : "deliveries"}</button>
        </section>
        <section className="bb-card">
          <header><div><h2>Deliveries <i>{drops.length}</i></h2><p>Receiver, pincode, boxes and weight. The price shows as you type.</p></div>
            <button type="button" className="bb-link" disabled={!receivers.length} onClick={addSaved}><Plus size={13} />Saved receivers</button><button type="button" className="bb-link" aria-expanded={paste} onClick={() => setPaste(!paste)}><ClipboardPaste size={13} />Paste rows</button></header>
          {paste && <div className="bb-paste"><textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} placeholder={"Receiver, Pincode, Boxes, Weight\nMehta Hardware, 395003, 2, 40\nLotus Kitchen Mart, 380001, 1, 18"} aria-label="Paste deliveries" /><button type="button" onClick={addPasted}>Add these deliveries</button></div>}
          <datalist id="bb-recv">{receivers.map((r) => <option key={r.label + r.pin} value={r.label}>{r.city} {r.pin}</option>)}</datalist>
          <div className="bb-head" aria-hidden="true"><span>#</span><span>Receiver</span><span>City · pincode</span><span>Boxes</span><span>Kg</span><span>Price</span><span /></div>
          <ul className="bb-rows">{drops.map((d, i) => { const q = quotes[i]; return <li key={i}>
            <i>{i + 1}</i>
            <input list="bb-recv" value={d.name} placeholder="Receiver name" aria-label={`Delivery ${i + 1} receiver`} onChange={(e) => { const r = receivers.find((x) => x.label === e.target.value); set(i, r ? { name: r.label, phone: r.phone, pin: r.pin } : { name: e.target.value }); }} />
            <select value={d.pin} aria-label={`Delivery ${i + 1} city`} onChange={(e) => set(i, { pin: e.target.value })}><option value="">Choose city</option>{cities.map((c) => <option key={c.pin} value={c.pin}>{c.city} · {c.pin}</option>)}</select>
            <input value={d.boxes} inputMode="numeric" aria-label={`Delivery ${i + 1} boxes`} onChange={(e) => set(i, { boxes: e.target.value.replace(/\D/g, "") })} />
            <input value={d.kg} inputMode="decimal" placeholder="0" aria-label={`Delivery ${i + 1} weight in kg`} onChange={(e) => set(i, { kg: e.target.value.replace(/[^\d.]/g, "") })} />
            <span className="price">{q ? <><b>{rupee(q.total)}</b><small>{q.c.name} · {q.eta}</small></> : <small>{!cust ? "Choose customer" : !d.pin ? "Choose city" : "Enter weight"}</small>}</span>
            <button type="button" aria-label={`Remove delivery ${i + 1}`} disabled={drops.length === 1} onClick={() => setDrops(drops.filter((_, j) => j !== i))}><X size={14} /></button>
          </li>; })}</ul>
          <button type="button" className="bb-add" onClick={() => setDrops([...drops, { ...blank }])}><Plus size={15} />Add delivery</button>
        </section>
      </div>
    </div>
  );
}
