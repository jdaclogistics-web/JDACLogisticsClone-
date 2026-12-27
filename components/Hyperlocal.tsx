"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, Download, Plus, Upload } from "lucide-react";
import { CONFIG, CSV_COLS, CSV_SAMPLE, Draft, HOrder, NEXT, Store, charged, downloadCsv, dt, importCsv, inr, useHyper, validate } from "@/lib/hyperlocal";
import { useStore } from "./Store";
import Modal from "./Modal";

const cls = (s: string) => s.toLowerCase().replace(/\s+/g, "-");
const Badge = ({ s }: { s: string }) => <span className={"hbadge " + cls(s)}>{s}</span>;

/* ---------- Dashboard ---------- */
export function HyperDashboard() {
  const ready = useHyper(), all = ready ? Store.orders() : [];
  const since = Date.now() - 60 * 864e5, day = (d: string | Date) => new Date(d).toDateString();
  const o = all.filter((x) => +new Date(x.created) >= since), live = o.filter((x) => !["Unshipped", "Cancelled"].includes(x.status));
  const on = (d: Date) => all.filter((x) => day(x.created) === day(d)).length;
  const y = new Date(); y.setDate(y.getDate() - 1);
  const cards: [string, string | number, string][] = [["Total Shipments", live.length, "Last 60 days"], ["Today's Orders", on(new Date()), "Created today"], ["Yesterday's Orders", on(y), "Created yesterday"],
    ["Unshipped", o.filter((x) => x.status === "Unshipped").length, "Last 60 days"], ["Total Load", live.reduce((s, x) => s + charged(x), 0).toFixed(2) + " kg", "Shipped orders"], ["Order Value", inr(live.reduce((s, x) => s + x.amount, 0)), "Shipped orders"]];
  const base = o.filter((x) => x.status !== "Unshipped").length;
  return (
    <div className="stack">
      <div className="hstats">{cards.map(([l, v, sub]) => <div className="card" key={l}><small>{l}</small><b>{v}</b><span>{sub}</span></div>)}</div>
      <section className="card"><h2 className="htitle">Shipment Journey</h2>
        {CONFIG.statuses.slice(1).map((st) => { const n = o.filter((x) => x.status === st).length, p = base ? (n / base) * 100 : 0;
          return <div className="hbar" key={st}><span>{st}</span><div><i className={cls(st)} style={{ width: p + "%" }} /></div><b>{n} ({p.toFixed(1)}%)</b></div>; })}
      </section>
      <section className="card flush"><div className="listhead"><h2>Latest Orders</h2><Link href="/hyperlocal-orders" className="viewall">View all orders</Link></div>
        <div className="table"><table><thead><tr>{["Order ID", "CRN", "Receiver", "Status", "Updated"].map((c) => <th key={c}>{c}</th>)}</tr></thead>
          <tbody>{all.slice(0, 5).map((x) => <tr key={x.id}><td>{x.id}</td><td>{x.crn || "-"}</td><td>{x.receiver.name}</td><td><Badge s={x.status} /></td><td>{dt(x.updated)}</td></tr>)}
            {!all.length && <tr><td colSpan={5} className="none">{ready ? "No orders yet" : "Loading…"}</td></tr>}</tbody></table></div></section>
    </div>
  );
}

/* ---------- Add / edit order ---------- */
const empty = { senderName: "", senderPhone: "", senderAddress: "", receiverName: "", receiverPhone: "", receiverAddress: "", type: "", amount: "", weight: "", l: "", w: "", h: "", pay: "Prepaid", channelId: "" };
type Form = typeof empty;
const toDraft = (f: Form): Draft => ({ sender: { name: f.senderName.trim(), phone: f.senderPhone.trim(), address: f.senderAddress.trim() }, receiver: { name: f.receiverName.trim(), phone: f.receiverPhone.trim(), address: f.receiverAddress.trim() },
  type: f.type, amount: +f.amount, weight: +f.weight, l: +f.l, w: +f.w, h: +f.h, pay: f.pay, channelId: f.channelId.trim() });
const toForm = (o: HOrder): Form => ({ senderName: o.sender.name, senderPhone: o.sender.phone, senderAddress: o.sender.address, receiverName: o.receiver.name, receiverPhone: o.receiver.phone, receiverAddress: o.receiver.address,
  type: o.type, amount: String(o.amount), weight: String(o.weight), l: o.l ? String(o.l) : "", w: o.w ? String(o.w) : "", h: o.h ? String(o.h) : "", pay: o.pay, channelId: o.channelId });

export function HyperAdd() {
  const s = useStore(), router = useRouter(), ready = useHyper();
  const [f, setF] = useState(empty), [err, setErr] = useState<Record<string, string>>({}), [editId, setEditId] = useState("");
  const [csv, setCsv] = useState<{ missing: string[]; ok: number; errors: string[] } | null>(null);
  // "Edit" on the orders screen opens this page with the order ID after a # in the address.
  useEffect(() => {
    const read = () => {
      const id = location.hash.slice(1), o = id ? Store.get(id) : undefined;
      if (id && (!o || o.status !== "Unshipped")) { s.say("Only unshipped orders can be edited"); router.replace("/hyperlocal-orders"); return; }
      setEditId(o ? o.id : ""); setF(o ? toForm(o) : empty); setErr({});
    };
    read(); addEventListener("hashchange", read); return () => removeEventListener("hashchange", read);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const set = (k: keyof Form) => (e: { target: { value: string } }) => { setF({ ...f, [k]: e.target.value }); setErr({ ...err, [k]: "" }); };
  const d = toDraft(f);
  const submit = (ship: boolean) => {
    const e = validate(d); setErr(e);
    const first = Object.keys(e)[0];
    if (first) { (document.querySelector(`[name="${first}"]`) as HTMLElement | null)?.focus(); return; }
    const r = editId ? Store.update(editId, d) : Store.add(d);
    if (!r) return s.say("This order no longer exists.");
    if (ship) Store.setStatus(r.id, "Pickup Scheduled");
    s.say(`Order ${r.id} ${ship ? "scheduled for pickup" : "saved"}`);
    router.push("/hyperlocal-orders#" + encodeURIComponent(ship ? "Pickup Scheduled" : "Unshipped"));
  };
  const In = (k: keyof Form, label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => <label>{label}<input name={k} value={f[k]} onChange={set(k)} aria-invalid={!!err[k]} {...extra} />{err[k] && <em className="bad">{err[k]}</em>}</label>;
  const num = { inputMode: "decimal" as const, placeholder: "0" };
  const party = (k: "sender" | "receiver", l: string) => <fieldset className="hparty"><legend>{l}</legend>
    {In((k + "Name") as keyof Form, "Contact name *")}{In((k + "Phone") as keyof Form, "Mobile number *", { inputMode: "numeric", maxLength: 10 })}{In((k + "Address") as keyof Form, "Full address *")}</fieldset>;
  return (
    <div className="hcols">
      <form className="card hform" noValidate onSubmit={(e) => { e.preventDefault(); submit(((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value === "ship"); }}>
        <h2 className="htitle">1. Location Details</h2><div className="fgrid two">{party("sender", "Pickup")}{party("receiver", "Drop")}</div>
        <h2 className="htitle">2. Package Details</h2>
        <div className="fgrid two"><label>Package type *<span className="sel"><select name="type" value={f.type} onChange={set("type")} aria-invalid={!!err.type}><option value="">Select the package type</option>{CONFIG.packageTypes.map((t) => <option key={t}>{t}</option>)}</select><ChevronDown size={15} /></span>{err.type && <em className="bad">{err.type}</em>}</label>
          {In("amount", "Package amount (₹) *", num)}</div>
        <div className="fgrid four">{In("weight", "Dead weight (kg) *", num)}{In("l", "Length (cm)", num)}{In("w", "Width (cm)", num)}{In("h", "Height (cm)", num)}</div>
        <p className="hnote">Charged weight: <b>{charged(d)}</b> kg</p>
        <div className="fgrid two"><label>Pay for shipping *<span className="sel"><select name="pay" value={f.pay} onChange={set("pay")}><option>Prepaid</option><option value="COD" disabled={!CONFIG.codEnabled}>Cash on delivery</option></select><ChevronDown size={15} /></span>{err.pay && <em className="bad">{err.pay}</em>}</label>
          {In("channelId", "Channel order ID")}</div>
        <div className="hactions"><button className="btn navy lg" value="draft" disabled={!ready}>{editId ? "Save Changes" : "Save as Draft"}</button><button className="btn orange lg" value="ship" disabled={!ready}>Ship Now</button></div>
      </form>
      <div className="stack">
        <section className="card"><h2 className="htitle">Bulk Upload via CSV</h2><p className="mute">Download the template, fill it in and upload it. Valid rows are added as unshipped orders.</p>
          <div className="hactions left"><button type="button" className="btn line" onClick={() => downloadCsv("hyperlocal-sample.csv", [CSV_COLS, CSV_SAMPLE])}><Download size={14} />Sample CSV</button>
            <label className="btn green hfile"><Upload size={14} />Upload CSV<input type="file" accept=".csv" onChange={async (e) => { const file = e.target.files?.[0]; if (file) setCsv(importCsv(await file.text(), file.name)); e.target.value = ""; }} /></label></div>
          {csv && (csv.missing.length ? <p className="err" role="alert">Missing columns: {csv.missing.join(", ")}</p>
            : <div aria-live="polite"><p className="hres"><b>{csv.ok}</b> added, <b>{csv.errors.length}</b> with errors.</p>{csv.errors.map((x) => <p className="err" key={x}>{x}</p>)}</div>)}</section>
        <section className="card"><h2 className="htitle">Instructions</h2><ul className="hlist"><li>Dead or volumetric weight can&apos;t be more than {CONFIG.maxWeightKg} kg.</li><li>The fare may change if the route or location changes.</li><li>An order can&apos;t be cancelled after pickup.</li></ul></section>
      </div>
    </div>
  );
}

/* ---------- Orders ---------- */
export function HyperOrders() {
  const s = useStore(), ready = useHyper(), all = ready ? Store.orders() : [];
  const [tab, setTab] = useState("Unshipped"), [page, setPage] = useState(1), [size, setSize] = useState(10), [q, setQ] = useState(""), [from, setFrom] = useState(""), [to, setTo] = useState(""), [ask, setAsk] = useState("");
  // After saving an order, the form sends us here with the tab to show after a # in the address.
  useEffect(() => { const t = decodeURIComponent(location.hash.slice(1)); if ([...CONFIG.statuses, "All Orders"].includes(t)) setTab(t); }, []);
  const list = all.filter((o) => (tab === "All Orders" || o.status === tab) && (!q || (o.receiver.name + " " + o.receiver.phone + " " + o.id).toLowerCase().includes(q.toLowerCase()))
    && (!from || +new Date(o.created) >= +new Date(from + "T00:00")) && (!to || +new Date(o.created) <= +new Date(to + "T23:59:59.999")));
  const pages = Math.max(1, Math.ceil(list.length / size)), at = Math.min(page, pages), st = (at - 1) * size, cut = list.slice(st, st + size);
  const go = (t: string) => { setTab(t); setPage(1); };
  const move = (o: HOrder, status: string) => { Store.setStatus(o.id, status); s.say(`Order ${o.id}: ${status}`); };
  const who = (p: HOrder["sender"]) => <>{p.name}<small title={p.address}>{p.phone}</small></>;
  return (
    <div className="card flush">
      {ask && <Modal title="Cancel order" caps onClose={() => setAsk("")}><div className="mform flat"><p className="hconfirm">Cancel order <b>{ask}</b>? This can&apos;t be undone.</p>
        <footer><button type="button" className="btn line" onClick={() => setAsk("")}>Keep Order</button><button type="button" className="btn red" onClick={() => { const o = Store.get(ask); if (o) move(o, "Cancelled"); setAsk(""); }}>Cancel Order</button></footer></div></Modal>}
      <div className="listhead"><div className="htabs">{[...CONFIG.statuses, "All Orders"].map((t) => <button key={t} className={t === tab ? "on" : ""} onClick={() => go(t)}>{t} <i>{t === "All Orders" ? all.length : all.filter((o) => o.status === t).length}</i></button>)}</div><span className="grow" />
        <Link href="/hyperlocal-add-order" className="btn orange"><Plus size={15} />Create Order</Link></div>
      <div className="filters"><label className="fld">From<input type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} /></label><label className="fld">To<input type="date" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} /></label>
        <label className="fld wider">Search<input value={q} onChange={(e) => { setQ(e.target.value.trim()); setPage(1); }} placeholder="Receiver name, mobile or order ID" /></label>
        <button className="btn line" onClick={() => { setQ(""); setFrom(""); setTo(""); setPage(1); }}>Clear</button>
        <button className="btn green" onClick={() => downloadCsv("hyperlocal-orders.csv", [["Order ID", "CRN", "Status", "Amount", "Charged Weight (kg)", "Sender", "Sender Phone", "Receiver", "Receiver Phone", "Created", "Updated"], ...list.map((o) => [o.id, o.crn, o.status, o.amount, charged(o), o.sender.name, o.sender.phone, o.receiver.name, o.receiver.phone, dt(o.created), dt(o.updated)])])}>Export CSV</button></div>
      <div className="table htable" tabIndex={0}><table><thead><tr>{["Order ID", "CRN", "Invoice Value", "Sender", "Receiver", "Charged Weight", "Status", "Last Updated", "Action"].map((c) => <th key={c}>{c}</th>)}</tr></thead>
        <tbody>{cut.map((o) => <tr key={o.id}><td><b>{o.id}</b><small>{dt(o.created)}</small></td><td>{o.crn || "-"}</td><td>{inr(o.amount)}</td><td>{who(o.sender)}</td><td>{who(o.receiver)}</td><td>{charged(o)} kg</td><td><Badge s={o.status} /></td><td>{dt(o.updated)}</td>
          <td><span className="hacts">{NEXT[o.status] && <button className="ok" onClick={() => move(o, NEXT[o.status])}>{o.status === "Unshipped" ? "Ship" : "Mark " + NEXT[o.status]}</button>}
            {o.status === "Unshipped" && <Link href={"/hyperlocal-add-order#" + o.id}>Edit</Link>}{CONFIG.cancellable.includes(o.status) && <button className="no" onClick={() => setAsk(o.id)}>Cancel</button>}</span></td></tr>)}
          {!cut.length && <tr><td colSpan={9} className="none">{ready ? "No orders found" : "Loading…"}</td></tr>}</tbody></table></div>
      <div className="pager"><span className="show">Items per page <span className="sel"><select value={size} onChange={(e) => { setSize(+e.target.value); setPage(1); }} aria-label="Items per page">{[10, 25, 50].map((n) => <option key={n}>{n}</option>)}</select><ChevronDown size={15} /></span></span>
        <span>{list.length ? st + 1 : 0} – {st + cut.length} of {list.length}</span>
        <div><button aria-label="Previous page" disabled={at <= 1} onClick={() => setPage(at - 1)}><ChevronLeft size={15} /></button><button aria-label="Next page" disabled={at >= pages} onClick={() => setPage(at + 1)}><ChevronRight size={15} /></button></div></div>
    </div>
  );
}

/* ---------- Download Center ---------- */
export function HyperDownloads() {
  const ready = useHyper(), jobs = ready ? Store.jobs() : [];
  return (
    <div className="card flush"><div className="listhead"><h2>Bulk Upload History</h2><Link href="/hyperlocal-add-order" className="btn line"><Upload size={14} />Upload CSV</Link></div>
      <div className="table"><table><thead><tr>{["S.No.", "ID", "File", "Status", "Uploaded", "Errors", "Processed", "Completed At"].map((c) => <th key={c}>{c}</th>)}</tr></thead>
        <tbody>{jobs.map((j, i) => <tr key={j.id}><td>{i + 1}</td><td>{j.id}</td><td>{j.name}</td><td><Badge s="Completed" /></td><td>{j.total}</td><td>{j.errors}</td><td>{j.ok}</td><td>{dt(j.at)}</td></tr>)}
          {!jobs.length && <tr><td colSpan={8} className="none">{ready ? "No uploads yet. Upload a CSV from Add Order." : "Loading…"}</td></tr>}</tbody></table></div></div>
  );
}
