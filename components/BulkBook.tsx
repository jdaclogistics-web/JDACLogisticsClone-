"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { Check, ClipboardPaste, Download, FileUp, Loader2, Plus, Send, Truck, X } from "lucide-react";
import { readInvoice } from "@/lib/invoice";
import { cities, sellers } from "@/lib/data";
import { bookOf, stores } from "@/lib/samples";
import { lookupPin, type Town } from "@/lib/pin";
import { carriers, modes } from "./QuickBook";
import { useStore } from "./Store";

// Bulk pickup: one customer, one pickup address, many deliveries. Each delivery has its own invoice and its own transporter, picked from a
// price list. Deliveries can be typed, taken from saved receivers, pasted, or imported from a CSV file (a sample file can be downloaded).
// Sample rates, same as New booking. Connect to the bulk booking API.
type Drop = { name: string; phone: string; address: string; pin: string; boxes: string; kg: string; inv: string; value: string; car: string };
const blank: Drop = { name: "", phone: "", address: "", pin: "", boxes: "1", kg: "", inv: "", value: "", car: "auto" };
const rupee = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");
const COLS = ["Receiver name", "Mobile", "Address", "Pincode", "Boxes", "Weight kg", "Invoice no", "Invoice value"];
const SAMPLE = [COLS, ["Mehta Hardware", "9000112201", "14 Ring Road", "395003", "2", "40", "INV-1101", "18500"], ["Lotus Kitchen Mart", "9000112202", "151 Gandhi Chowk", "380001", "1", "18", "INV-1102", "7200"], ["A.K Sports", "9035124847", "Shop 1 Modern Homes, Bhagyanagar", "590006", "5", "100", "INV-1103", "47862"]];
// Splits one CSV line, keeping commas that sit inside quotes.
const cells = (line: string) => { const out: string[] = []; let cur = "", q = false; for (const ch of line) { if (ch === '"') q = !q; else if ((ch === "," || ch === "\t") && !q) { out.push(cur.trim()); cur = ""; } else cur += ch; } out.push(cur.trim()); return out; };

export default function BulkBook() {
  const s = useStore(), file = useRef<HTMLInputElement>(null);
  const [cid, setCid] = useState(0), [pk, setPk] = useState(0), [drops, setDrops] = useState<Drop[]>([{ ...blank }]), [towns, setTowns] = useState<Record<string, Town>>({}), [paste, setPaste] = useState(false), [text, setText] = useState(""), [done, setDone] = useState<string[] | null>(null), [over, setOver] = useState(false), [busy, setBusy] = useState("");
  const cust = sellers.find((x) => x.id === cid), book = cust ? bookOf(cust.company) : [], pickups = [...book.filter((a) => a.kind === "pickup"), ...stores], receivers = book.filter((a) => a.kind === "delivery").sort((a, b) => b.uses - a.uses), from = pickups[pk];
  const fromCity = cities.find((c) => c.city === from?.city), townOf = (pin: string) => cities.find((c) => c.pin === pin) ?? towns[pin];
  const learn = (pins: string[]) => pins.filter((p) => /^[1-9]\d{5}$/.test(p) && !townOf(p)).forEach((p) => lookupPin(p).then((t) => t && setTowns((x) => ({ ...x, [p]: t }))));
  const set = (i: number, patch: Partial<Drop>) => { setDrops(drops.map((d, j) => (j === i ? { ...d, ...patch } : d))); if (patch.pin) learn([patch.pin]); };
  // Prices for one delivery from every transporter that takes the load (courier only for a single box), cheapest first.
  const options = (d: Drop) => { const to = townOf(d.pin), kg = +d.kg || 0, boxes = Math.max(1, +d.boxes || 1); if (!fromCity || !to || kg <= 0) return []; const zone = fromCity.city === to.city ? 0 : fromCity.state === to.state ? 1 : 2; return carriers.filter((c) => c.mode !== "courier" || boxes === 1).map((c) => ({ c, total: Math.round(c.kg * kg * [0.7, 0.85, 1][zone]), eta: c.days[zone] })).sort((a, b) => a.total - b.total); };
  const pickOf = (d: Drop) => { const o = options(d); return o.find((x) => x.c.id === d.car) ?? o[0] ?? null; };
  const picks = drops.map(pickOf), ready = picks.filter(Boolean).length, total = picks.reduce((n, q) => n + (q?.total ?? 0), 0), kgs = drops.reduce((n, d) => n + (+d.kg || 0), 0), boxes = drops.reduce((n, d) => n + (+d.boxes || 0), 0);
  const addRows = (rows: Drop[], how: string) => { if (!rows.length) return s.say("No rows could be read. The pincode must be 6 digits."); setDrops([...drops.filter((d) => d.name || d.pin || d.kg), ...rows]); learn(rows.map((r) => r.pin)); s.say(`${rows.length} ${rows.length === 1 ? "delivery" : "deliveries"} added from ${how}.`); };
  const fromTable = (lines: string[][]) => lines.filter((r) => r.length >= 4 && /^\d{6}$/.test(r[3] ?? "")).map((r): Drop => ({ name: r[0], phone: (r[1] ?? "").replace(/\D/g, "").slice(-10), address: r[2] ?? "", pin: r[3], boxes: String(Math.max(1, +r[4] || 1)), kg: String(+r[5] || ""), inv: r[6] ?? "", value: String(+(r[7] ?? "").replace(/[^\d.]/g, "") || ""), car: "auto" }));
  // Any number of files at once: CSV or text files become rows; invoice PDFs and photos are read and the receiver (bill to) becomes one delivery each.
  const takeFiles = async (list?: FileList | File[] | null) => {
    const files = [...(list ?? [])]; if (!files.length) return; const rows: Drop[] = [], failed: string[] = []; let n = 0;
    for (const f of files) { n++;
      if (/\.(csv|txt|tsv)$/i.test(f.name) || f.type.startsWith("text/")) { const r = fromTable((await f.text()).split(/\r?\n/).filter(Boolean).map(cells)); if (r.length) rows.push(...r); else failed.push(f.name); continue; }
      if (!/\.(pdf|png|jpe?g|webp)$/i.test(f.name) && !f.type.startsWith("image/") && f.type !== "application/pdf") { failed.push(f.name); continue; }
      setBusy(`Reading invoice ${n} of ${files.length}: ${f.name}`);
      try { const v = await readInvoice(f, process.env.NEXT_PUBLIC_BASE_PATH ?? ""), B = v.consignee; if (!B.company && !B.pin) { failed.push(f.name); continue; }
        rows.push({ name: B.company || B.person, phone: B.mobile.replace(/\D/g, "").slice(-10), address: [B.address, B.address2].filter(Boolean).join(", "), pin: B.pin, boxes: String(Math.max(1, v.boxes || 1)), kg: v.kg ? String(v.kg) : "", inv: v.no, value: String(+String(v.value).replace(/[^\d.]/g, "") || ""), car: "auto" }); } catch { failed.push(f.name); }
    }
    setBusy(""); if (file.current) file.current.value = "";
    if (rows.length) { setDrops((d) => [...d.filter((x) => x.name || x.pin || x.kg), ...rows]); learn(rows.map((r) => r.pin)); }
    s.say(rows.length ? `${rows.length} ${rows.length === 1 ? "delivery" : "deliveries"} added from ${files.length} ${files.length === 1 ? "file" : "files"}.${failed.length ? ` Could not read: ${failed.join(", ")}.` : " Check weight and pincode on each row."}` : `Nothing could be read from ${failed.join(", ") || "the files"}.`);
  };
  const sample = () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([SAMPLE.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n")], { type: "text/csv" })); a.download = "jdac-bulk-pickup-sample.csv"; a.click(); URL.revokeObjectURL(a.href); };
  const addSaved = () => { const have = new Set(drops.map((d) => d.name + d.pin)), next = receivers.filter((r) => !have.has(r.label + r.pin)).slice(0, 5).map((r): Drop => ({ ...blank, name: r.label, phone: r.phone, address: r.address, pin: r.pin })); if (!next.length) return s.say("No more saved receivers for this customer."); addRows(next, "saved receivers"); };
  const create = () => {
    if (!cust) return s.say("Choose the customer first.");
    const bad = drops.findIndex((d, i) => !d.name.trim() || !picks[i]);
    if (bad >= 0) return s.say(`Delivery ${bad + 1} needs a receiver name, a 6-digit pincode and a weight.`);
    setDone(drops.map((_, i) => "JD" + String(Date.now() + i).slice(-10))); s.say(`Bulk pickup created: ${drops.length} deliveries.`);
  };
  const summary = cust && done ? `JDAC Logistics · Bulk pickup for ${cust.company}\nPickup: ${from?.label}, ${from?.city}\n` + drops.map((d, i) => `${i + 1}. ${d.name} · ${townOf(d.pin)?.city ?? ""} ${d.pin} · ${d.boxes} box · ${d.kg} kg · ${picks[i]?.c.name} · AWB ${done[i]}`).join("\n") + `\nTotal: ${rupee(total)}` : "";

  if (done && cust) return (
    <div className="bb"><section className="bb-card bb-done">
      <header><span><Check size={20} strokeWidth={3} /></span><div><h1>Bulk pickup created · {drops.length} deliveries</h1><p>{cust.company} · pickup from {from?.label}, {from?.city} · {rupee(total)}</p></div></header>
      <ul>{drops.map((d, i) => <li key={i}><b>{i + 1}. {d.name}</b><small>{townOf(d.pin)?.city} {d.pin} · {d.boxes} {+d.boxes === 1 ? "box" : "boxes"} · {d.kg} kg · {picks[i]?.c.name}{d.inv ? " · invoice " + d.inv : ""}</small><code>{done[i]}</code><strong>{rupee(picks[i]?.total ?? 0)}</strong></li>)}</ul>
      <p className="acts"><a className="wa" href={`https://wa.me/91${cust.mobile}?text=${encodeURIComponent(summary)}`} target="_blank" rel="noreferrer"><Send size={14} />Send list to customer</a><Link href="/all-orders?status=New">See in orders</Link><button type="button" onClick={() => { setDone(null); setDrops([{ ...blank }]); }}>New bulk pickup</button></p>
    </section></div>
  );
  return (
    <div className="bb">
      <div className="bb-cols">
        <section className="bb-card bb-left">
          <header><div><h1>Bulk pickup</h1><p>One pickup, many deliveries, each with its own invoice and transporter</p></div></header>
          <label><i>1</i>Customer<select value={cid} onChange={(e) => { setCid(+e.target.value); setPk(0); }}><option value={0}>Choose customer</option>{sellers.map((x) => <option key={x.id} value={x.id}>{x.company} · {x.mobile}</option>)}</select></label>
          <label><i>2</i>Pickup address<select value={pk} disabled={!cust} onChange={(e) => setPk(+e.target.value)}>{pickups.map((a, i) => <option key={a.label + a.pin} value={i}>{a.label} · {a.city} {a.pin}{a.kind === "store" ? " (drop at store)" : ""}</option>)}</select>
            {cust && from && <small>{from.name} · {from.phone} · {from.address}, {from.city} {from.pin}</small>}</label>
          <label><i>3</i>Transporter for all deliveries<select value="" onChange={(e) => { if (e.target.value) setDrops(drops.map((d) => ({ ...d, car: e.target.value }))); }}><option value="">Change all at once…</option><option value="auto">Cheapest for each delivery</option>{carriers.map((c) => <option key={c.id} value={c.id}>{c.name} · {modes.find((m) => m.id === c.mode)?.label}</option>)}</select><small>Or choose a transporter on each delivery, with its price.</small></label>
          <div className="bb-sum"><div><small>Deliveries</small><b>{drops.length}</b></div><div><small>Boxes</small><b>{boxes}</b></div><div><small>Weight</small><b>{kgs} kg</b></div><div className="hot"><small>Total · GST incl.</small><b>{rupee(total)}</b></div></div>
          <button type="button" className="bb-go" onClick={create}><Truck size={17} />Book {drops.length} {drops.length === 1 ? "delivery" : "deliveries"}{ready < drops.length ? ` · ${drops.length - ready} not ready` : ""}</button>
        </section>
        <section className="bb-card">
          <header><div><h2>Deliveries <i>{drops.length}</i></h2><p>Add them one by one, or bring many at once.</p></div></header>
          <div className={"bb-drop" + (over ? " over" : "") + (busy ? " busy" : "")} role="button" tabIndex={0} onClick={() => !busy && file.current?.click()} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); file.current?.click(); } }}
            onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); if (!busy) takeFiles(e.dataTransfer.files); }}>
            <input ref={file} type="file" multiple accept=".csv,.txt,.tsv,.pdf,image/*,text/csv,text/plain,application/pdf" hidden onChange={(e) => takeFiles(e.target.files)} />
            {busy ? <Loader2 size={20} className="spin" /> : <FileUp size={20} />}<div><b>{busy || "Drop CSV files or invoices here"}</b><small>{busy ? "Keep this page open." : "Any number of files together · CSV sheets add many rows · each invoice (PDF, photo or screenshot) adds one delivery · or click to choose"}</small></div></div>
          <div className="bb-tools"><button type="button" onClick={sample}><Download size={14} />Sample file</button>
            <button type="button" disabled={!receivers.length} onClick={addSaved}><Plus size={14} />Add saved receivers</button><button type="button" aria-expanded={paste} onClick={() => setPaste(!paste)}><ClipboardPaste size={14} />Paste from Excel</button></div>
          {paste && <div className="bb-paste"><textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} placeholder={COLS.join(", ") + "\nMehta Hardware, 9000112201, 14 Ring Road, 395003, 2, 40, INV-1101, 18500"} aria-label="Paste deliveries" /><button type="button" onClick={() => { addRows(fromTable(text.split(/\n+/).map(cells)), "the pasted rows"); setText(""); setPaste(false); }}>Add these deliveries</button></div>}
          <datalist id="bb-recv">{receivers.map((r) => <option key={r.label + r.pin} value={r.label}>{r.city} {r.pin}</option>)}</datalist>
          <ul className="bb-list">{drops.map((d, i) => { const opts = options(d), q = picks[i], to = townOf(d.pin); return <li key={i} className={q ? "ok" : ""}>
            <i>{i + 1}</i>
            <div className="g1">
              <label className="w2">Receiver<input list="bb-recv" value={d.name} placeholder="Name or business" onChange={(e) => { const r = receivers.find((x) => x.label === e.target.value); set(i, r ? { name: r.label, phone: r.phone, address: r.address, pin: r.pin } : { name: e.target.value }); }} /></label>
              <label>Mobile<input value={d.phone} inputMode="numeric" placeholder="10 digits" onChange={(e) => set(i, { phone: e.target.value.replace(/\D/g, "").slice(0, 10) })} /></label>
              <label>Pincode<input value={d.pin} inputMode="numeric" placeholder="6 digits" onChange={(e) => set(i, { pin: e.target.value.replace(/\D/g, "").slice(0, 6) })} /><small>{to ? to.city : d.pin.length === 6 ? "Finding…" : ""}</small></label>
              <label className="w2">Address<input value={d.address} placeholder="Building, street, area" onChange={(e) => set(i, { address: e.target.value })} /></label>
              <label>Boxes<input value={d.boxes} inputMode="numeric" onChange={(e) => set(i, { boxes: e.target.value.replace(/\D/g, "") })} /></label>
              <label>Weight kg<input value={d.kg} inputMode="decimal" placeholder="0" onChange={(e) => set(i, { kg: e.target.value.replace(/[^\d.]/g, "") })} /></label>
              <label>Invoice no.<input value={d.inv} placeholder="Optional" onChange={(e) => set(i, { inv: e.target.value })} /></label>
              <label>Invoice value ₹<input value={d.value} inputMode="numeric" placeholder="Optional" onChange={(e) => set(i, { value: e.target.value.replace(/[^\d.]/g, "") })} />{+d.value > 50000 && <small className="warn">E-way bill needed</small>}</label>
              <label className="w2 car">Transporter{opts.length ? <select value={opts.some((o) => o.c.id === d.car) ? d.car : "auto"} onChange={(e) => set(i, { car: e.target.value })}><option value="auto">Cheapest · {opts[0].c.name} · {rupee(opts[0].total)} · {opts[0].eta}</option>{opts.map((o) => <option key={o.c.id} value={o.c.id}>{o.c.name} · {rupee(o.total)} · {o.eta} · {o.c.door[0] ? "door pickup" : "self drop"}</option>)}</select> : <select disabled><option>{!cust ? "Choose the customer first" : !to ? "Enter the pincode" : "Enter the weight"}</option></select>}</label>
            </div>
            <span className="price">{q ? <><b>{rupee(q.total)}</b><small>{q.c.name}</small></> : <small>—</small>}</span>
            <button type="button" aria-label={`Remove delivery ${i + 1}`} disabled={drops.length === 1} onClick={() => setDrops(drops.filter((_, j) => j !== i))}><X size={14} /></button>
          </li>; })}</ul>
          <button type="button" className="bb-add" onClick={() => setDrops([...drops, { ...blank }])}><Plus size={15} />Add delivery</button>
        </section>
      </div>
    </div>
  );
}
