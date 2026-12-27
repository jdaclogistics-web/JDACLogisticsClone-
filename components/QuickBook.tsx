"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { ArrowRight, Bus, Check, CircleCheck, FileUp, ChevronDown, MapPin, Package, Plane, Plus, Printer, Search, Send, TrainFront, Truck, X } from "lucide-react";
import { cities, money, sellers } from "@/lib/data";
import { useStore } from "./Store";

// 60-second booking on the dashboard: customer → freight → compare → addresses & invoice → confirm.
// Everything here is sample data. Connect customer search, rates, invoice reading and booking to your API.

type Addr = { name: string; phone: string; address: string; pin: string; city: string };
type Cust = { name: string; mobile: string; tag: string };
const noAddr: Addr = { name: "", phone: "", address: "", pin: "", city: "" };
const blank = { from: "", to: "", boxes: "1", kg: "", value: "", l: "", w: "", h: "", invNo: "", product: "", hsn: "", eway: "", cod: "" };
const TO_CM = { cm: 1, inch: 2.54, feet: 30.48 };
// Sample box presets in cm (L × B × H). Replace with the sizes used on Compare Transporters.
const PRESETS: [string, number, number, number][] = [["Small carton", 30, 20, 20], ["Big carton", 60, 45, 45], ["Pallet", 120, 100, 100], ["Machine crate", 150, 120, 120]];
const FRANCHISE_MARGIN = 0.08, PACK_PER_KG = 10, FLOOR_PER_KG = 1, VOL_DIVISOR = 4500;

// Sample per-kg rates by mode. Order and icons follow the JDAC brand guide: Rail · Bus · Surface · Courier · Air.
const modes = [
  { id: "rail", rank: 5, name: "Smart Rail", label: "Rail", icon: TrainFront, color: "#16A37B", kg: 6.5, days: ["2 days", "3 days", "4–5 days"] },
  { id: "bus", rank: 2, name: "Smart Bus", label: "Bus", icon: Bus, color: "#7C3AED", kg: 9, days: ["Same day", "Next day", "2–3 days"] },
  { id: "surface", rank: 4, name: "Smart Surface", label: "Surface", icon: Truck, color: "#F05A25", kg: 13, days: ["1 day", "2–3 days", "4–6 days"] },
  { id: "courier", rank: 3, name: "Smart Courier", label: "Courier", icon: Package, color: "#3B82F6", kg: 22, days: ["1 day", "2 days", "3–4 days"] },
  { id: "air", rank: 1, name: "Smart Air", label: "Air", icon: Plane, color: "#0284C7", kg: 85, days: ["Same day", "Next day", "1–2 days"] },
];

// Accepts a city name or a PIN code. The sample list only knows a few cities.
const place = (q: string) => {
  const t = q.trim().toLowerCase();
  if (t.length < 3) return undefined;
  const pin = t.match(/\d{6}/)?.[0];
  if (pin) return cities.find((c) => c.pin === pin) ?? cities.find((c) => c.pin.slice(0, 3) === pin.slice(0, 3));
  return cities.find((c) => t.includes(c.city.toLowerCase())) ?? cities.find((c) => c.city.toLowerCase().startsWith(t));
};

export default function QuickBook() {
  const s = useStore(), file = useRef<HTMLInputElement>(null);
  const [cust, setCust] = useState<Cust | null>(null), [find, setFind] = useState(""), [adding, setAdding] = useState(false), [listOpen, setListOpen] = useState(false), [nu, setNu] = useState({ name: "", mobile: "", gst: "" });
  const [f, setF] = useState(blank), [dims, setDims] = useState(false), [svc, setSvc] = useState(false), [unit, setUnit] = useState<"cm" | "inch" | "feet">("cm"), [shown, setShown] = useState(false), [filter, setFilter] = useState("all"), [sort, setSort] = useState("cheap"), [pick, setPick] = useState("");
  const [door, setDoor] = useState({ pickup: true, delivery: true }), [add, setAdd] = useState({ pack: false, floor: false, ins: false, cod: false, appt: false });
  const [pk, setPk] = useState(noAddr), [dl, setDl] = useState(noAddr), [fromInvoice, setFromInvoice] = useState(false), [done, setDone] = useState(false);
  const set = (k: keyof typeof blank) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  const A = place(f.from), B = place(f.to), boxes = +f.boxes || 0, vol = dims ? ((+f.l || 0) * (+f.w || 0) * (+f.h || 0) * TO_CM[unit] ** 3 * boxes) / VOL_DIVISOR : 0, bill = Math.max(+f.kg || 0, Math.round(vol * 100) / 100);
  const zone = A && B ? (A.city === B.city ? 0 : A.state === B.state ? 1 : 2) : 2, extra = (add.pack ? PACK_PER_KG * bill : 0) + (add.floor ? FLOOR_PER_KG * bill : 0);
  const priced = modes.map((m) => { const freight = Math.round(m.kg * bill * [0.7, 1, 1.35][zone]); return { ...m, off: m.id === "courier" && boxes !== 1, total: freight + extra, earn: Math.round(freight * FRANCHISE_MARGIN) + extra, eta: m.days[zone] }; });
  const open = priced.filter((r) => !r.off), cheapest = [...open].sort((a, b) => a.total - b.total)[0]?.id, fastest = [...open].sort((a, b) => a.rank - b.rank)[0]?.id;
  const rates = [...priced].sort((a, b) => +a.off - +b.off || (sort === "cheap" ? a.total - b.total : a.rank - b.rank)).map((r) => ({ ...r, tag: r.id === cheapest ? "Cheapest" : r.id === fastest ? "Fastest" : "" }));
  const extras = Object.values(add).filter(Boolean).length;
  const chosen = rates.find((r) => r.id === pick && !r.off), matches = find.trim().length > 1 ? sellers.filter((x) => (x.company + x.contact + x.mobile).toLowerCase().includes(find.trim().toLowerCase())).slice(0, 8) : sellers.slice(0, 6);
  const route = A && B ? `${A.city} → ${B.city}` : "", short = chosen ? chosen.total - s.op : 0;

  const choose = (x: (typeof sellers)[number]) => {
    setCust({ name: x.company, mobile: x.mobile, tag: "Saved" }); setFind(""); setAdding(false);
    setPk({ name: x.contact, phone: x.mobile, address: x.address, pin: x.pin, city: x.city }); if (!f.from) setF({ ...f, from: `${x.city} ${x.pin}` });
  };
  const register = () => {
    if (!nu.name.trim() || nu.mobile.replace(/\D/g, "").length !== 10) return s.say("Enter the customer name and a 10-digit mobile number.");
    setCust({ name: nu.name.trim(), mobile: nu.mobile, tag: "New" }); setPk({ ...pk, name: nu.name.trim(), phone: nu.mobile }); setAdding(false); s.sample("Register customer");
  };
  const check = () => {
    if (!A || !B) return s.say("Enter pickup and delivery as a city or PIN. Sample cities: " + cities.map((c) => c.city).join(", ") + ".");
    if (!(bill > 0)) return s.say("Enter the weight in Kg.");
    setShown(true); setDone(false);
  };
  // Sample only: a real build sends the file to an invoice reader and fills the same fields from its answer.
  const readInvoice = () => {
    const a = sellers[1], b = sellers[7];
    setCust({ name: a.company, mobile: a.mobile, tag: "Saved" });
    setPk({ name: a.contact, phone: a.mobile, address: a.address, pin: a.pin, city: a.city }); setDl({ name: b.contact, phone: b.mobile, address: b.address, pin: b.pin, city: b.city });
    setF({ ...blank, from: `${a.city} ${a.pin}`, to: `${b.city} ${b.pin}`, boxes: "4", kg: "120", value: "45000", invNo: "INV-1042", product: "Mango pickle jars, 1 kg (packed)", hsn: "2001" });
    setFromInvoice(true); setShown(true); setDone(false); setAdding(false); if (file.current) file.current.value = "";
    s.say("Sample: invoice reading is not connected yet, so demo details were filled.");
  };
  const confirm = () => {
    const bad = (a: Addr) => !a.name.trim() || a.phone.replace(/\D/g, "").length < 10 || !a.address.trim();
    const missing = !cust ? "Select or register the customer" : !chosen ? "Choose a service" : bad(pk) ? "Fill pickup name, mobile and address" : bad(dl) ? "Fill delivery name, mobile and address" : !f.product.trim() ? "Enter the product name" : "";
    if (missing) return s.say(missing + " to book.");
    setDone(true); s.sample("Book shipment");
  };
  const reset = () => { setCust(null); setFind(""); setF(blank); setDims(false); setShown(false); setFilter("all"); setSort("cheap"); setPick(""); setDoor({ pickup: true, delivery: true }); setAdd({ pack: false, floor: false, ins: false, cod: false, appt: false }); setSvc(false); setUnit("cm"); setPk(noAddr); setDl(noAddr); setFromInvoice(false); setDone(false); };

  const Chip = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) => <button type="button" className={on ? "qb-chip on" : "qb-chip"} aria-pressed={on} onClick={onClick}>{children}</button>;
  const addr = (title: string, a: Addr, setA: (x: Addr) => void, extra?: React.ReactNode) => (
    <div className="qb-box">
      <div className="qb-boxhead"><h3>{title}</h3>{extra}</div>
      <div className="qb-grid">
        <label>Contact name<input value={a.name} onChange={(e) => setA({ ...a, name: e.target.value })} placeholder="Full name" /></label>
        <label>Mobile<input value={a.phone} onChange={(e) => setA({ ...a, phone: e.target.value })} inputMode="numeric" placeholder="10-digit mobile" /></label>
        <label className="wide">Address<input value={a.address} onChange={(e) => setA({ ...a, address: e.target.value })} placeholder="Building, street, area" /></label>
        <label>Pincode<input value={a.pin} onChange={(e) => setA({ ...a, pin: e.target.value })} inputMode="numeric" placeholder="6 digits" /></label>
        <label>City<input value={a.city} onChange={(e) => setA({ ...a, city: e.target.value })} placeholder="City" /></label>
      </div>
    </div>
  );

  return (
    <section className="qb" aria-label="New booking">
      <div className="qb-head">
        <div><h1>New booking</h1><p>Choose the customer, check freight, pick a transporter on the right, book.</p></div>
        <input ref={file} type="file" accept="application/pdf,image/*" hidden onChange={readInvoice} />
        <button type="button" className={fromInvoice ? "qb-upload ok" : "qb-upload"} onClick={() => file.current?.click()}>{fromInvoice ? <CircleCheck size={20} /> : <FileUp size={20} />}<span><b>{fromInvoice ? "Invoice read" : "Upload invoice"}</b><small>{fromInvoice ? "Route, addresses and products filled" : "PDF or photo — fills everything"}</small></span></button>
      </div>

      <div className="qb-cols">
        <div className="qb-left">
      <div className="qb-step tint">
        <span className="qb-n">1</span><b className="qb-t">Customer</b>
        <div className="qb-combo">
          <Search size={17} className="lead" />
          <input className="qb-find" role="combobox" aria-expanded={listOpen} aria-controls="qb-custlist" aria-label="Customer name or mobile" autoComplete="off"
            value={cust ? `${cust.name} · ${cust.mobile}` : find} readOnly={!!cust} placeholder="Customer name or mobile"
            onFocus={() => !cust && setListOpen(true)} onBlur={() => setTimeout(() => setListOpen(false), 150)} onChange={(e) => { setFind(e.target.value); setListOpen(true); }}
            onKeyDown={(e) => { if (e.key === "Escape") setListOpen(false); if (e.key === "Enter" && matches[0] && !cust) { e.preventDefault(); choose(matches[0]); setListOpen(false); } }} />
          {cust ? <button type="button" className="clear" aria-label="Change customer" onClick={() => { setCust(null); setFind(""); }}><X size={16} /></button> : <ChevronDown size={17} className="tail" />}
          {listOpen && !cust && <ul id="qb-custlist" role="listbox">
            {matches.map((x) => <li key={x.id} role="option" aria-selected={false}><button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { choose(x); setListOpen(false); }}><b>{x.company}</b><small>{x.contact} · {x.mobile} · {x.city}</small></button></li>)}
            {!matches.length && <li className="none">No customer found. Use + to add a new one.</li>}
            {matches.length > 0 && <li className="more">{find.trim() ? `${matches.length} match${matches.length > 1 ? "es" : ""}` : `Showing ${matches.length} of ${sellers.length} · type to search`}</li>}
          </ul>}
        </div>
        <button type="button" className={adding ? "qb-plus on" : "qb-plus"} aria-label="New walk-in customer" title="New walk-in customer" aria-expanded={adding} onClick={() => { setAdding(!adding); setListOpen(false); }}><Plus size={20} /></button>
        {adding && <div className="qb-new">
          <label>Customer / business name<input value={nu.name} onChange={(e) => setNu({ ...nu, name: e.target.value })} placeholder="e.g. Sharma Electricals" /></label>
          <label>Mobile number<input value={nu.mobile} onChange={(e) => setNu({ ...nu, mobile: e.target.value })} inputMode="numeric" placeholder="10-digit mobile" /></label>
          <label>GSTIN (optional)<input value={nu.gst} onChange={(e) => setNu({ ...nu, gst: e.target.value })} placeholder="For B2B invoice" /></label>
          <button type="button" className="qb-solid" onClick={register}>Add customer</button>
        </div>}
      </div>

      <form className="qb-ship" onSubmit={(e) => { e.preventDefault(); check(); }}>
        <span className="qb-n">2</span>
        <label>Pickup — city or pincode<input value={f.from} onChange={set("from")} placeholder="Pune or 411001" /><em>{A && <><MapPin size={11} />{A.city}, {A.state}</>}</em></label>
        <label>Drop — city or pincode<input value={f.to} onChange={set("to")} placeholder="Ahmedabad or 380001" /><em>{B && <><MapPin size={11} />{B.city}, {B.state}</>}</em></label>
        <label>Total weight<span className="qb-unit"><input value={f.kg} onChange={set("kg")} inputMode="decimal" placeholder="0" /><i>kg</i></span><em>{dims && vol > 0 && <>Volumetric {Math.round(vol * 100) / 100} kg</>}</em></label>
        <div className="qb-field"><span id="qb-boxes">No. of boxes</span><div className="qb-stepper" role="group" aria-labelledby="qb-boxes">
          <button type="button" aria-label="Fewer boxes" onClick={() => setF({ ...f, boxes: String(Math.max(1, boxes - 1)) })}>−</button>
          <input value={f.boxes} onChange={set("boxes")} inputMode="numeric" aria-labelledby="qb-boxes" />
          <button type="button" aria-label="More boxes" onClick={() => setF({ ...f, boxes: String(boxes + 1) })}>+</button></div><em /></div>
        <button className="qb-cta">Compare transporters <ArrowRight size={17} /></button>
      </form>
      <div className="qb-more">
        <button type="button" className={dims ? "qb-fold on" : "qb-fold"} aria-expanded={dims} onClick={() => setDims(!dims)}><Package size={16} />Box size <small>{dims ? "optional" : "optional · add L × B × H"}</small></button>
        <button type="button" className={svc ? "qb-fold on" : "qb-fold"} aria-expanded={svc} onClick={() => setSvc(!svc)}><Truck size={16} />Services <small>{door.pickup ? "Door pickup" : "Drop at store"} · {door.delivery ? "Door delivery" : "Self collect"}{extras ? ` · ${extras} extra${extras > 1 ? "s" : ""}` : ""}</small></button>
        <span className="qb-note">Chargeable weight <b>{bill || 0} kg</b></span>
      </div>
      {dims && <div className="qb-panel">
        <div className="qb-line"><small>Unit</small>{(["cm", "inch", "feet"] as const).map((u) => <Chip key={u} on={unit === u} onClick={() => setUnit(u)}>{u}</Chip>)}
          <small>Quick size</small>{PRESETS.map(([n, l, w, h]) => <Chip key={n} on={unit === "cm" && +f.l === l && +f.w === w && +f.h === h} onClick={() => { setUnit("cm"); setF({ ...f, l: String(l), w: String(w), h: String(h) }); }}>{n}</Chip>)}</div>
        <div className="qb-lbh">{(["l", "w", "h"] as const).map((k) => <label key={k}>{{ l: "Length", w: "Breadth", h: "Height" }[k]}<span className="qb-unit"><input value={f[k]} onChange={set(k)} inputMode="decimal" placeholder="0" /><i>{unit}</i></span></label>)}
          <p>Per box. Volumetric = L × B × H ÷ {VOL_DIVISOR} × boxes. We charge the higher of actual and volumetric weight.</p></div>
      </div>}
      {svc && <div className="qb-panel">
        <div className="qb-line"><small>Pickup</small><Chip on={door.pickup} onClick={() => setDoor({ ...door, pickup: true })}>Door pickup</Chip><Chip on={!door.pickup} onClick={() => setDoor({ ...door, pickup: false })}>Drop at store</Chip></div>
        <div className="qb-line"><small>Delivery</small><Chip on={door.delivery} onClick={() => setDoor({ ...door, delivery: true })}>Door delivery</Chip><Chip on={!door.delivery} onClick={() => setDoor({ ...door, delivery: false })}>Self collect</Chip></div>
        <div className="qb-line"><small>Extras</small><Chip on={add.cod} onClick={() => setAdd({ ...add, cod: !add.cod })}>COD</Chip><Chip on={add.appt} onClick={() => setAdd({ ...add, appt: !add.appt })}>Appointment delivery</Chip><Chip on={add.ins} onClick={() => setAdd({ ...add, ins: !add.ins })}>Insurance</Chip>
          <Chip on={add.pack} onClick={() => setAdd({ ...add, pack: !add.pack })}>Packaging ₹{PACK_PER_KG}/kg</Chip><Chip on={add.floor} onClick={() => setAdd({ ...add, floor: !add.floor })}>Floor delivery ₹{FLOOR_PER_KG}/kg</Chip></div>
      </div>}

        </div>
        <aside className="qb-right" aria-label="Transporters">
          <div className="qb-row"><span className="qb-n">3</span><b className="qb-t grow">Pick a transporter</b>
            <div className="qb-seg" role="group" aria-label="Sort"><button type="button" className={sort === "cheap" ? "on" : ""} aria-pressed={sort === "cheap"} onClick={() => setSort("cheap")}>Cheapest</button><button type="button" className={sort === "fast" ? "on" : ""} aria-pressed={sort === "fast"} onClick={() => setSort("fast")}>Fastest</button></div></div>
          {shown && A && B ? <>
            <p className="qb-sum">{route} · {bill} kg · {boxes} {boxes === 1 ? "box" : "boxes"} · GST included</p>
            <div className="qb-row modes">{[["all", "All"], ...modes.map((m) => [m.id, m.label])].map(([id, l]) => <Chip key={id} on={filter === id} onClick={() => setFilter(id)}>{l}</Chip>)}</div>
        {rates.filter((r) => filter === "all" || r.id === filter).map((r) => <div key={r.id} className={chosen?.id === r.id ? "qb-rate on" : "qb-rate"}>
              <span className="qb-ico" style={{ color: r.color }}><r.icon size={24} aria-label={r.label} /></span>
              <div className="grow"><b>{r.name}{r.tag && <i>{r.tag}</i>}</b><small>{r.off ? "Single box only" : `${r.label} · ${r.eta}`}</small></div>
              <div className="qb-price"><b>{r.off ? "—" : money(r.total)}</b><small>{r.off ? "Use cargo modes" : `You earn ${money(r.earn)}`}</small></div>
              <button type="button" className={chosen?.id === r.id ? "qb-book on" : "qb-book"} disabled={r.off} onClick={() => { setPick(r.id); setDone(false); }}>{r.off ? "1 box only" : chosen?.id === r.id ? "Selected" : "Book"}</button>
            </div>)}
          </> : <div className="qb-empty"><Truck size={30} /><b>Prices appear here</b><p>Enter pickup, drop and weight, then press Compare transporters. All 5 modes show on one screen with what you earn.</p></div>}
        </aside>
      </div>

      {shown && chosen && !done && <div className="qb-block">
        <div className="qb-row"><span className="qb-n">4</span><b className="qb-t grow">Book <small>· addresses and invoice{cust ? ` for ${cust.name}` : ""}</small></b>
          {fromInvoice ? <span className="qb-tag">Filled from invoice — please verify</span> : <button type="button" className="qb-ghost blue dashed" onClick={() => file.current?.click()}><FileUp size={16} />Upload invoice to auto-fill</button>}</div>
        <div className="qb-three">
          {addr("Pickup address", pk, setPk)}
          {addr("Delivery address", dl, setDl)}
          <div className="qb-box">
            <div className="qb-boxhead"><h3>Invoice details</h3></div>
            <div className="qb-grid">
              <label>Invoice no.<input value={f.invNo} onChange={set("invNo")} placeholder="INV-0001" /></label>
              <label>Invoice value (₹)<input value={f.value} onChange={set("value")} inputMode="numeric" placeholder="0" /></label>
              <label className="wide">Product name (as on invoice)<input value={f.product} onChange={set("product")} placeholder="What is being shipped?" /></label>
              <label>HSN (optional)<input value={f.hsn} onChange={set("hsn")} placeholder="4–8 digits" /></label>
              <label>E-way bill (optional)<input value={f.eway} onChange={set("eway")} placeholder="Can add at pickup" /></label>
              {add.cod && <label className="wide">COD amount to collect (₹)<input value={f.cod} onChange={set("cod")} inputMode="numeric" placeholder="Paid to the customer's bank" /></label>}
            </div>
          </div>
        </div>
        <div className="qb-pay">
          <div className="grow"><b>JDAC {chosen.name} · {route}</b><small>{bill} kg · {boxes} {boxes === 1 ? "box" : "boxes"} · {door.pickup ? "Door pickup" : "Drop at store"} + {door.delivery ? "door delivery" : "self collect"} · paid from Operational wallet</small>
            {short > 0 && <small className="warn">Wallet short by {money(short)}. <Link href="/passbook">Recharge</Link> before booking (this sample lets you continue).</small>}</div>
          <div className="qb-price"><b>{money(chosen.total)}</b><small>You earn {money(chosen.earn)}</small></div>
          <button type="button" className="qb-cta" onClick={confirm}>Confirm booking</button>
        </div>
      </div>}

      {done && chosen && <div className="qb-done" role="status">
        <span><Check size={22} strokeWidth={3} /></span>
        <div className="grow"><b>Booking confirmed</b><small>JDAC {chosen.name} · {route} · {money(chosen.total)} · AWB and label are generated here</small></div>
        <button type="button" className="qb-ghost" onClick={() => s.sample("Print label")}><Printer size={16} />Print label</button>
        <button type="button" className="qb-ghost" onClick={() => s.sample("Send on WhatsApp")}><Send size={16} />Send on WhatsApp</button>
        <button type="button" className="qb-cta" onClick={reset}>New booking</button>
      </div>}
    </section>
  );
}
