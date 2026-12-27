"use client";
import { useState } from "react";
import { ArrowRight, Box, LayoutGrid, MapPin } from "lucide-react";
import { cities } from "@/lib/data";
import { getQuotes, Quote, Unit, volumetric } from "@/lib/rates";

const start = { from: "400001", to: "110001", kg: "10", value: "1500", q: "1", l: "", w: "", h: "" };
const place = (pin: string) => { const c = cities.find((x) => x.pin === pin); return c ? `${c.city}, ${c.state}` : ""; };

export default function Calculator() {
  const [tab, setTab] = useState(0), [f, setF] = useState(start), [unit, setUnit] = useState<Unit>("CM");
  const [pay, setPay] = useState("Prepaid"), [appt, setAppt] = useState("No"), [quotes, setQuotes] = useState<Quote[] | null>(null), [err, setErr] = useState("");
  const set = (k: keyof typeof start) => (e: { target: { value: string } }) => { setF({ ...f, [k]: e.target.value }); setQuotes(null); setErr(""); };
  const vol = volumetric([{ l: +f.l || 0, w: +f.w || 0, h: +f.h || 0, q: +f.q || 1 }], unit), bill = Math.max(+f.kg || 0, vol);
  const calc = () => {
    const a = cities.find((c) => c.pin === f.from), b = cities.find((c) => c.pin === f.to);
    if (!a || !b) return setErr("Enter a PIN from the sample list: " + cities.map((c) => c.pin).join(", ") + ".");
    if (!(bill > 0)) return setErr("Enter the weight in Kg.");
    const all = getQuotes({ from: a.city, to: b.city, kg: bill, value: +f.value || 0, cod: pay === "COD", appointment: appt === "Yes", carrierInsurance: false });
    setQuotes(all.filter((x) => (tab === 0 ? x.mode === "Courier" || x.mode === "Air" : x.mode !== "Courier")));
  };
  const Toggle = ({ v, set, opts }: { v: string; set: (x: string) => void; opts: string[] }) => <div className="toggle">{opts.map((o) => <button type="button" key={o} className={o === v ? "on" : ""} onClick={() => { set(o); setQuotes(null); }}>{o}</button>)}</div>;
  return (
    <div className="calc">
      <div className="hero slim"><LayoutGrid size={20} /><b>Freight / Rate Calculator</b></div>
      <form className="card" onSubmit={(e) => { e.preventDefault(); calc(); }}>
        <div className="toggle big">{["Courier (Single Box <20Kg)", "B2B Cargo (Multi-Box >20Kg)"].map((t, i) => <button type="button" key={t} className={i === tab ? "on" : ""} onClick={() => { setTab(i); setQuotes(null); }}>{t}</button>)}</div>
        <div className="four">
          <label>Origin PIN<input value={f.from} onChange={set("from")} inputMode="numeric" />{place(f.from) && <em><MapPin size={11} />{place(f.from)}</em>}</label>
          <label>Dest PIN<input value={f.to} onChange={set("to")} inputMode="numeric" />{place(f.to) && <em><MapPin size={11} />{place(f.to)}</em>}</label>
          <label>Weight<span className="unit"><input value={f.kg} onChange={set("kg")} inputMode="decimal" /><i>Kg</i></span></label>
          <label>Invoice Val<input value={f.value} onChange={set("value")} inputMode="numeric" /></label>
        </div>
        <fieldset><legend><Box size={15} />Dimensions <span className="units">{(["CM", "IN", "FT"] as Unit[]).map((u) => <button type="button" key={u} className={u === unit ? "on" : ""} onClick={() => setUnit(u)}>{u}</button>)}</span></legend>
          <div className="four dims">{([["q", "Qty", "1"], ["l", "L", "0.0"], ["w", "W", "0.0"], ["h", "H", "0.0"]] as const).map(([k, l, ph]) => <label key={k}>{l}<input value={k === "q" ? f.q : f[k]} placeholder={ph} onChange={set(k)} inputMode="decimal" /></label>)}</div>
          <div className="wts"><span><small>Volumetric wt.</small><b>{vol.toFixed(2)} Kg</b></span><span className="hot"><small>Chargeable wt.</small><b>{bill.toFixed(2)} Kg</b></span></div>
        </fieldset>
        <fieldset className="two"><label>Payment Type<Toggle v={pay} set={setPay} opts={["Prepaid", "COD"]} /></label><label>Appt Delivery<Toggle v={appt} set={setAppt} opts={["No", "Yes"]} /></label></fieldset>
        {err && <p className="err" role="alert">{err}</p>}
        <div className="go"><button type="button" className="reset" onClick={() => { setF(start); setQuotes(null); setErr(""); setPay("Prepaid"); setAppt("No"); }}>Reset</button><button className="rates">Calculate Rates <ArrowRight size={17} /></button></div>
        {quotes && <div className="quotes" aria-live="polite">{quotes.length ? quotes.map((q) => <div key={q.carrier} className="quote"><div><b>{q.carrier}</b><small>{q.mode} · {q.days} {q.days === 1 ? "day" : "days"}</small></div>
          <ul>{q.lines.map(([l, v]) => <li key={l}>{l}<span>₹{v}</span></li>)}</ul><strong>₹{q.total.toLocaleString("en-IN")}</strong></div>) : <p className="none">No carrier in this tab takes {bill.toFixed(2)} Kg. Try the other tab.</p>}</div>}
      </form>
    </div>
  );
}
