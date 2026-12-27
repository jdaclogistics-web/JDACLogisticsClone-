"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Banknote, Check, ChevronDown, CircleCheck, CircleX, Clock, Download, Eye, Handshake, Info, ListFilter, MapPin, MessageCircle, Package, Pencil, Phone, Plus, Save, Search, SquareCheck, Trash2, Truck, Warehouse, Zap, Inbox, PackageCheck, Scale, Wallet, Receipt, UserPlus } from "lucide-react";
import { money, people, sellers, warehouses, cities } from "@/lib/data";
import { partner } from "@/lib/brand";
import { DataTable } from "./DataPage";
import { Cell } from "@/lib/pages";
import { useStore } from "./Store";
import Modal from "./Modal";

/* ---------- Bulk Orders / Bulk Pickup: new request ---------- */
export function BulkCreate() {
  const s = useStore();
  const [pick, setPick] = useState(0), [tab, setTab] = useState(0), [find, setFind] = useState(""), [kind, setKind] = useState(0);
  const [drops, setDrops] = useState([{ pin: "", name: "", boxes: "1", kg: "" }]);
  const list = warehouses.filter((w) => (w.name + w.line).toLowerCase().includes(find.trim().toLowerCase())), W = warehouses[pick];
  const filled = drops.filter((d) => d.pin.length === 6 && +d.kg > 0);
  const price = filled.reduce((t, d) => t + 60 + +d.kg * 9 * +d.boxes, 0);
  return (
    <div className="bulk">
      <div className="backhead"><Link href="/bulk-pickup-requests" className="back" aria-label="Back"><ArrowLeft size={17} /></Link><div><h1>New Bulk Pickup Request</h1><p>Same flow as Instant Freight Calculator &amp; Create Order — pickup, drops, package row, optional dimensions/services</p></div></div>
      <div className="hero"><span className="ico"><Truck size={21} /></span><div><b>Bulk Pickup Request</b><p>One pickup → many drops · Save 22% · Single manifest</p></div></div>
      <div className="bulkgrid">
        <div>
          <p className="step"><i className="g" />Step 1 — Pickup Location</p>
          <div className="stepcard">
            <div className="sc-head"><span className="ico"><Warehouse size={19} /></span><div><b>Choose Pickup Warehouse</b><small>Saved warehouses or add new (OTP verified)</small></div></div>
            <div className="toggle">{["Saved Warehouses", "+ Add New"].map((t, i) => <button key={t} className={i === tab ? "on" : ""} onClick={() => { setTab(i); if (i) s.sample("Add warehouse"); }}>{t}</button>)}</div>
            <label className="searchbox"><Search size={15} /><input placeholder="Search saved pickups by name, phone, city…" value={find} onChange={(e) => setFind(e.target.value)} aria-label="Search saved pickups" /></label>
            <div className="whlist">{list.map((w) => { const i = warehouses.indexOf(w); return <button key={w.name} className={i === pick ? "on" : ""} onClick={() => setPick(i)}><span><b>{w.name} - <em>{w.owner}</em></b><small>{w.line}</small><small>{w.city}, {w.pin} - {w.phone}</small></span><ArrowRight size={14} /></button>; })}</div>
            <div className="chosen"><b><SquareCheck size={15} />Selected Warehouse</b><p>{W.name} - {W.owner}</p><small>{W.line} · {W.city}, {W.pin} - {W.phone}</small></div>
          </div>
          <p className="step"><i className="r" />Step 2 — Drops ({drops.length})</p>
          <div className="stepcard plain">
            <small className="lbl">Import Type</small>
            <div className="toggle">{["B2C (Bulk Upload)", "B2B (Bulk Upload)"].map((t, i) => <button key={t} className={i === kind ? "on" : ""} onClick={() => setKind(i)}>{t}</button>)}</div>
            {drops.map((d, i) => <div className="drop" key={i}>{([["pin", "Drop PIN"], ["name", "Consignee"], ["boxes", "Boxes"], ["kg", "Weight (Kg)"]] as const).map(([k, l]) => <label key={k}>{l}<input value={d[k]} inputMode={k === "name" ? "text" : "numeric"} onChange={(e) => setDrops(drops.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)))} /></label>)}
              <button className="sq" aria-label={"Remove drop " + (i + 1)} disabled={drops.length === 1} onClick={() => setDrops(drops.filter((_, j) => j !== i))}><Trash2 size={15} /></button></div>)}
            <div className="droprow"><button className="btn line" onClick={() => setDrops([...drops, { pin: "", name: "", boxes: "1", kg: "" }])}><Plus size={14} />Add Drop</button><button className="btn orange" onClick={() => s.sample("Bulk pickup request")}>Submit Request</button></div>
          </div>
        </div>
        <aside>
          <div className="smart"><b><Zap size={15} />JDAC Smart Carrier</b><strong>Multi-stop allocation</strong><p>{filled.length ? <>{filled.length} {filled.length === 1 ? "drop" : "drops"} · estimated {money(price * 0.78)} <s>{money(price)}</s></> : "Add drops to see live pricing"}</p></div>
          <p className="okline"><CircleCheck size={16} />Single manifest · One pickup · Live tracking. WhatsApp confirmation in 30 mins.</p>
        </aside>
      </div>
    </div>
  );
}

/* ---------- Bulk Pickup Requests ---------- */
export function BulkRequests() {
  const [tab, setTab] = useState("ALL");
  const stats = [["Total Requests", Truck, "blue"], ["Scheduled", Clock, "amber"], ["Completed (30D)", CircleCheck, "green"], ["Total Boxes Moved", Package, "violet"]] as const;
  return (
    <div className="stack">
      <div className="hero wide"><span className="ico big"><Zap size={26} /></span><div><small>JDAC Bulk Pickup <em>Save 22%</em></small><b>Schedule a Multi-Drop Pickup</b><p>One vehicle, many drops. JDAC auto-allocates the best multi-stop carrier · single manifest · live tracking.</p></div><Link href="/bulk-pickup" className="btn orange lg"><Plus size={17} />New Pickup Request</Link></div>
      <div className="tints">{stats.map(([l, I, t]) => <div key={l} className={t}><I size={19} /><b>0</b><small>{l}</small></div>)}</div>
      <div className="card flush">
        <div className="listhead"><h2>Recent Pickup Requests</h2><label className="searchbox sm"><Search size={14} /><input placeholder="Search request ID or warehouse…" aria-label="Search requests" /></label>
          <div className="pills grey">{["ALL", "SCHEDULED", "COMPLETED", "CANCELLED"].map((t) => <button key={t} className={t === tab ? "on" : ""} onClick={() => setTab(t)}>{t}</button>)}</div></div>
        <div className="table light"><table><thead><tr>{["Request #", "Date", "Pickup Warehouse", "Drops", "Boxes", "Weight", "Status", "Action"].map((c) => <th key={c}>{c}</th>)}</tr></thead><tbody><tr><td colSpan={8} className="none">No bulk pickup requests found.</td></tr></tbody></table></div>
      </div>
    </div>
  );
}

/* ---------- NDR Orders ---------- */
export function Ndr() {
  const s = useStore(), [tab, setTab] = useState(0), [open, setOpen] = useState(false);
  const tabs: [string, number, string][] = [["Need Action", 1, "Delivery failed and no action has been raised yet - choose re-attempt, new phone or new address."], ["Action Taken", 0, "An action was raised and the courier is working on it."], ["Return Recommendation", 0, "Repeated failures - returning to origin is recommended."], ["Resolved", 2, "Delivered or returned after action."]];
  const rows = tab === 0 ? [{ id: "00424", awb: "HOP2212611281040", co: partner.company, attempts: 2, date: "Dec 02, 2026", st: "NDR" }] : tab === 3 ? [{ id: "00391", awb: "HOP2211611240771", co: sellers[1].company, attempts: 1, date: "Nov 26, 2026", st: "Delivered" }, { id: "00377", awb: "DF60013307", co: sellers[4].company, attempts: 3, date: "Nov 21, 2026", st: "RTO Delivered" }] : [];
  return (
    <div className="card ndr">
      <div className="ndr-head"><div><h1>NDR Management</h1><p>Review failed delivery attempts and take quick action before the shipment goes back (RTO)</p></div><button className="btn line" onClick={() => s.sample("Download")}><Download size={14} />Download</button><button className="btn orange soft" onClick={() => s.say("Select a shipment first.")}><Plus size={15} />Bulk Re-attempt</button></div>
      <div className="utabs">{tabs.map(([t, n], i) => <button key={t} className={i === tab ? "on" : ""} onClick={() => setTab(i)}>{t}<i>{n}</i></button>)}</div>
      <p className="hint">{tabs[tab][2]}</p>
      <div className="ndr-filters"><input placeholder="Search by AWB, Order, Consignee, Seller" aria-label="Search" /><input placeholder="mm/dd/yyyy" aria-label="From date" /><input placeholder="mm/dd/yyyy" aria-label="To date" />
        {["All Couriers", "Action status", "Payment Mode", "Attempt Count"].map((o, i) => <span className={i ? "sel" : "sel long"} key={o}><select aria-label={o}><option>{o}</option></select><ChevronDown size={14} /></span>)}</div>
      <div className="ndr-list">
        <div className="ndr-cols"><input type="checkbox" aria-label="Select all" />{["Order ID & AWB No.", "Product & Courier", "NDR Reason", "Attempts", "Action Taken", "Shipment Status"].map((c) => <span key={c}>{c}</span>)}</div>
        {rows.map((r) => <div className="ndr-row" key={r.id}>
          <div className="ndr-cols"><input type="checkbox" aria-label={"Select " + r.id} /><span><a href="#">{r.id}</a><b>{r.awb}</b><small>{r.co}</small></span><span><b className="big">Goods</b><small>₹2,033 | Prepaid</small><small>HOPLINE 1 SURFACE</small></span><span><b>NDR</b></span><span><b>{r.attempts} attempts</b></span><span>-</span><span><small>{r.date}</small><em className="chip">{r.st}</em></span></div>
          <div className="ndr-act"><button className="hist" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "▼" : "▶"} Attempt history ({r.attempts})</button><span className="grow" />{tab === 0 && <button className="btn outline" onClick={() => s.sample("Take action")}>Take Action</button>}<button className="btn navy" onClick={() => s.sample("Consignee details")}><Eye size={14} />Consignee details</button></div>
          {open && <ol className="history">{Array.from({ length: r.attempts }, (_, i) => <li key={i}>Attempt {i + 1}: customer not available · {i ? "Dec 02, 2026" : "Nov 30, 2026"}</li>)}</ol>}
        </div>)}
        {!rows.length && <p className="none">No shipments in this tab.</p>}
        <div className="pager"><span>Showing {rows.length ? 1 : 0} to {rows.length} of {rows.length}</span><div><button disabled>Previous</button><button disabled>Next</button></div></div>
      </div>
    </div>
  );
}

/* ---------- Franchise: Pickup Requests ---------- */
const reqs = [{ st: "NEW" }, { st: "NEW" }, { st: "ASSIGNED" }, { st: "NEW" }];
export function PickupRequests() {
  const s = useStore(), [top, setTop] = useState(0), [flow, setFlow] = useState(0), [tab, setTab] = useState("ALL");
  const shown = reqs.filter((r) => tab === "ALL" || r.st === tab);
  const count = (t: string) => (t === "ALL" ? 3 : t === "NEW" ? 2 : t === "ASSIGNED" ? 1 : 0);
  return (
    <div className="preq">
      <div className="toptabs">{[["Incoming - 4", Inbox], ["Book Pickup", PackageCheck]].map(([t, I], i) => { const Ico = I as typeof Inbox; return <button key={t as string} className={i === top ? "on" : ""} onClick={() => { setTop(i); if (i) s.sample("Book pickup"); }}><Ico size={14} />{t as string}</button>; })}</div>
      <div className="flows">
        <button className={flow === 0 ? "on" : ""} onClick={() => setFlow(0)}><Handshake size={26} className="amber" /><b>Broker Flow</b><small>Seller books - You map carrier - Carrier picks up</small><span><i className="y">2 new</i><i className="b">3 total</i></span></button>
        <button className={flow === 1 ? "on" : ""} onClick={() => setFlow(1)}><Truck size={26} className="redt" /><b>Vendor Pickup</b><small>JDAC assigned - You collect - Then map carrier</small><span><i className="y">2 to pickup</i><i className="b">3 total</i></span></button>
      </div>
      <div className="flowbar"><span className="ico">{flow ? <Truck size={18} /> : <Handshake size={18} />}</span><div><b>{flow ? "Vendor Pickup - You collect first" : "Broker Flow - You map carriers"}</b><small>{flow ? "JDAC assigns → You collect from seller → You map carrier" : "Seller → You assign carrier → Carrier picks up directly from seller"}</small></div></div>
      <label className="searchbox wide"><Search size={16} /><input placeholder="Search by ID, seller, city…" aria-label="Search requests" /></label>
      <div className="quad">{["ALL", "NEW", "ASSIGNED", "LIVE"].map((t) => <button key={t} className={t === tab ? "on" : ""} onClick={() => setTab(t)}>{t}<i>{count(t)}</i></button>)}</div>
      <div className="reqgrid">{shown.map((r, i) => <article key={i}>
        <header><b>PR-881501</b><i className="y">{r.st}</i><i className="o"><Handshake size={11} />{flow ? "VENDOR" : "BROKER"}</i><i className="r">URGENT</i><small>Rohan Bhosale - Bright Spanner Tools - 30 Apr - 10:42 AM</small></header>
        <div className="route"><span><small className="g">Pickup (Seller)</small><b>Pune</b><em>411013</em></span><ArrowRight size={14} /><span><small className="rd">Delivery</small><b>Hyderabad</b><em>500001</em></span></div>
        <div className="facts"><i><Package size={12} />2BX</i><i><Scale size={12} />8.5kg</i><i><Banknote size={12} />₹12,500</i><i className="pre">Prepaid</i></div>
        <footer><button className="assign" onClick={() => s.sample("Assign vendor")}>Assign Vendor</button><button className="cancel" onClick={() => s.sample("Cancel request")}>Cancel</button></footer>
      </article>)}{!shown.length && <p className="none">No requests here.</p>}</div>
    </div>
  );
}

/* ---------- Franchise: Onboard / Contacts ---------- */
const kinds = ["CUSTOMER", "PARTNER", "PARTNER", "RETAIL", "RETAIL", "CUSTOMER", "PARTNER", "RETAIL", "CUSTOMER"];
const contacts = [...people, ...sellers.map((x) => x.contact)].map((name, i) => { const c = cities[i % cities.length], sl = sellers[i % sellers.length]; return { name, kind: kinds[i % kinds.length], addr: `${sl.address}, ${c.city}, ${c.state} - ${c.pin}`, city: c.city, phone: "90000" + String(300 + i).padStart(5, "0"), orders: 1 + (i * 7) % 3 }; }).sort((a, b) => a.name.localeCompare(b.name));
type Contact = (typeof contacts)[number];
function AddContact({ onClose, onAdd }: { onClose: () => void; onAdd: (c: Contact) => void }) {
  const [f, setF] = useState({ pin: "", name: "", phone: "", kind: "Customer", addr: "" }), [err, setErr] = useState("");
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => { setF({ ...f, [k]: e.target.value }); setErr(""); };
  const c = cities.find((x) => x.pin === f.pin);
  const save = () => {
    if (!/^\d{6}$/.test(f.pin)) return setErr("Enter a 6-digit pincode.");
    if (!f.name.trim()) return setErr("Enter the contact name.");
    if (!/^\d{10}$/.test(f.phone)) return setErr("Enter a 10-digit mobile number.");
    if (!f.addr.trim()) return setErr("Enter the full address.");
    onAdd({ name: f.name.trim(), kind: f.kind.toUpperCase(), addr: `${f.addr.trim()}${c ? `, ${c.city}, ${c.state}` : ""} - ${f.pin}`, city: c?.city ?? "Other", phone: f.phone, orders: 0 });
  };
  return (
    <Modal title="Add Delivery Contact" sub="Save recipient details for quick shipping" icon={<UserPlus size={18} />} onClose={onClose}>
      <form className="mform" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <label><span>Pincode <i>*</i></span><input value={f.pin} onChange={set("pin")} placeholder="Enter 6-digit pincode" inputMode="numeric" maxLength={6} autoFocus /></label>
        <div className="pair"><label>City<input value={c?.city ?? ""} placeholder="Auto-filled" readOnly /></label><label>State<input value={c?.state ?? ""} placeholder="Auto-filled" readOnly /></label></div>
        <label><span>Contact Name <i>*</i></span><input value={f.name} onChange={set("name")} placeholder="Business or person name" /></label>
        <div className="pair"><label><span>Phone <i>*</i></span><input value={f.phone} onChange={set("phone")} placeholder="10-digit mobile" inputMode="numeric" maxLength={10} /></label>
          <label>Type<span className="sel"><select value={f.kind} onChange={set("kind")}>{["Customer", "Partner", "Retail"].map((k) => <option key={k}>{k}</option>)}</select><ChevronDown size={15} /></span></label></div>
        <label><span>Full Address <i>*</i></span><textarea value={f.addr} onChange={set("addr")} placeholder="Building, area, landmark" rows={2} /></label>
        {err && <p className="err" role="alert">{err}</p>}
        <footer><button type="button" className="mbtn" onClick={onClose}>Cancel</button><button className="mbtn ok">Add to Contacts</button></footer>
      </form>
    </Modal>
  );
}
export function Contacts() {
  const s = useStore(), [q, setQ] = useState(""), [city, setCity] = useState(""), [all, setAll] = useState(contacts), [add, setAdd] = useState(false);
  const shown = all.filter((c) => (!city || c.city === city) && (c.name + c.addr + c.phone).toLowerCase().includes(q.trim().toLowerCase()));
  const byCity = [...new Set(all.map((c) => c.city))].sort();
  return (
    <div className="contacts">
      {add && <AddContact onClose={() => setAdd(false)} onAdd={(c) => { setAll([c, ...all].sort((x, y) => x.name.localeCompare(y.name))); setAdd(false); s.say(c.name + " added to contacts."); }} />}
      <div className="backhead"><Link href="/" className="back" aria-label="Back"><ArrowLeft size={17} /></Link><div><h1>Delivery Contacts ({all.length})</h1><p>Manage your delivery contacts, customers, partners and vendors in one place.</p></div><button className="btn orange" onClick={() => setAdd(true)}><Plus size={15} />Add Contact</button></div>
      <div className="cfilter"><label className="searchbox"><Search size={16} /><input placeholder="Search name, city, pincode, phone." value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search contacts" /></label>
        <div className="citychips"><button className={!city ? "on" : ""} onClick={() => setCity("")}>All ({all.length})</button>{byCity.map((c) => <button key={c} className={c === city ? "on" : ""} onClick={() => setCity(c)}>{c} ({all.filter((x) => x.city === c).length})</button>)}</div></div>
      <div className="cgrid">{shown.map((c) => <article key={c.name + c.phone}>
        <span className="init">{c.name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase()}</span>
        <div><b>{c.name} <i className={c.kind.toLowerCase()}>{c.kind}</i></b><p><MapPin size={14} />{c.addr}</p><p><Phone size={14} />{c.phone}</p><strong>{c.orders} orders this year</strong></div>
        <MessageCircle size={18} className="wa" />
        <footer><button onClick={() => s.sample("Set default")}>Set Default</button><button onClick={() => s.sample("Edit contact")}><Pencil size={12} />Edit</button><button className="del" aria-label={"Delete " + c.name} onClick={() => s.sample("Delete contact")}><Trash2 size={14} /></button></footer>
      </article>)}{!shown.length && <p className="none">No contacts match.</p>}</div>
    </div>
  );
}

/* ---------- Franchise: Remittance / Withdrawals ---------- */
export function Withdrawals() {
  const s = useStore(), [open, setOpen] = useState(false), [rows, setRows] = useState<Cell[][]>([]);
  const [amount, setAmount] = useState(""), [note, setNote] = useState(""), [err, setErr] = useState("");
  const show = () => { setAmount(s.earn.toFixed(2)); setNote(""); setErr(""); setOpen(true); };
  const submit = () => {
    const n = +amount.replace(/[₹,\s]/g, "");
    if (!(n > 0)) return setErr("Enter an amount above zero.");
    if (n > s.earn) return setErr(`You can withdraw up to ${money(s.earn)}.`);
    setRows([[rows.length + 1, money(n), { badge: "Pending", tone: "wait" }, "Bank transfer", note.trim() || "-", new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })], ...rows]);
    setOpen(false); s.say("Withdrawal request submitted (sample, not sent to the server).");
  };
  return (
    <div className="card">
      {open && <Modal title="Franchise Withdrawal Request" caps onClose={() => setOpen(false)}>
        <form className="mform flat" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <label>Withdraw Amount<span className="rupee"><i>₹</i><input value={amount} onChange={(e) => { setAmount(e.target.value); setErr(""); }} inputMode="decimal" autoFocus /></span></label>
          <label>Note (Optional)<textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Optional notes for admin (e.g. payout bank details confirmation)" rows={3} /></label>
          {err && <p className="err" role="alert">{err}</p>}
          <footer><button type="button" className="btn line" onClick={() => setOpen(false)}>Cancel</button><button className="btn orange lg">Submit Request</button></footer>
        </form>
      </Modal>}
      <p className="note"><Info size={15} />Request, track, and manage your franchise wallet balance withdrawals securely.</p>
      <div className="wd"><div className="balance"><small>Wallet Balance</small><b>₹ {s.earn.toFixed(2)}</b><p>Current wallet balance available for withdrawal request.</p></div>
        <div className="wdact"><small>Withdrawal Action</small><p>Submit your withdrawal request to the administrator. Manual payouts are processed shortly after validation.</p><button className="btn orange lg" onClick={show}>Request Withdrawal</button></div></div>
      <div className="card flush inner"><DataTable cols={["#", "AMOUNT", "STATUS", "PAYMENT DETAILS", "ADMIN NOTE", "DATE"]} rows={rows} noun="entries" /></div>
    </div>
  );
}

/* ---------- Franchise: Onboarding Settings (bank details) ---------- */
export function BankDetails() {
  const s = useStore();
  return (
    <form className="card bank" onSubmit={(e) => { e.preventDefault(); s.sample("Save bank details"); }}>
      <p className="note"><Info size={15} />Add the bank account that should be used for withdrawal and payout processing.</p>
      <div className="two">
        <label>Bank Name<input defaultValue="SAMPLE BANK" /></label><label>Account Holder Name<input defaultValue={partner.name} /></label>
        <label>Account Number<input placeholder="Enter account number" inputMode="numeric" /></label><label>IFSC Code<input placeholder="Enter IFSC code" /></label>
      </div>
      <label>Passbook / Cancelled Cheque<span className="file"><input type="file" /></span></label>
      <div className="right"><button className="btn orange lg"><Save size={15} />Save Bank Details</button></div>
    </form>
  );
}

/* ---------- Other Charges Master ---------- */
const charges: [name: string, sub: string, code: string, calc: string, cond?: boolean][] = [
  ["APPOINTMENT DELIVERY", "Flat (500)", "APPOINTMENT DELIVERY", "FLAT"], ["AWB Charges", "Flat (100)", "AWB_CHARGES", "FLAT"], ["Divisor", "Divisor (4500)", "DIVISOR", "DIVISOR", true],
  ["First Mile Cost", "Per Kg OR Min (kg:1, min:50)", "FIRST_MILE_COST", "PER KG OR MIN"], ["Fuel Surcharge", "Percent OR Min (%:10, min:-) • Shipping Charges", "FUEL_SURCHARGE", "PERCENT OR MIN"], ["Gst", "GST Percent (18%)", "GST", "GST PERCENT", true],
  ["Handling Charges", "Per Kg OR Min (kg:2, min:100)", "HANDLING_CHARGES", "PER KG OR MIN"], ["Insurance (ROV)", "Percent OR Min (%:0.2, min:100) • Invoice Value", "ROV", "PERCENT OR MIN"], ["Last Mile Cost", "Per Kg OR Min (kg:1, min:50)", "LAST_MILE_COST", "PER KG OR MIN"],
  ["ODA Charges", "Flat (750)", "ODA_CHARGES", "FLAT"], ["COD Charges", "Percent OR Min (%:2, min:40) • COD Amount", "COD_CHARGES", "PERCENT OR MIN"],
];
export function Charges() {
  const s = useStore(), [tab, setTab] = useState(0), [q, setQ] = useState("");
  const cond = charges.filter((c) => c[4]).length;
  const shown = charges.filter((c) => (tab === 0 || (tab === 1) === !!c[4]) && (c[0] + c[2]).toLowerCase().includes(q.trim().toLowerCase()));
  const stats = [[charges.length, "Total Charges", Receipt, "o"], [charges.length, "Active", CircleCheck, "g"], [0, "Inactive", CircleX, "r"], [cond, "Conditions", ListFilter, "b"]] as const;
  return (
    <div className="stack">
      <div className="hero wide deco"><span className="ico big"><Wallet size={26} /></span><div><b>Other Charges Master</b><p>Configure surcharges, conditions &amp; calculation rules</p></div></div>
      <div className="mini">{stats.map(([n, l, I, t]) => <div key={l}><span className={"ico " + t}><I size={19} /></span><div><b>{n}</b><small>{l}</small></div></div>)}</div>
      <div className="card flush">
        <div className="listhead"><div className="pills">{[["All", charges.length], ["Condition", cond], ["Charges", charges.length - cond]].map(([t, n], i) => <button key={t} className={i === tab ? "on" : ""} onClick={() => setTab(i)}>{t} <i>{n}</i></button>)}</div><span className="grow" /><label className="searchbox sm"><Search size={14} /><input placeholder="Search charges…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search charges" /></label></div>
        <div className="table chg"><table><thead><tr>{["#", "Name", "Code", "Calc Type", "Status", "Action"].map((c) => <th key={c}>{c}</th>)}</tr></thead>
          <tbody>{shown.map((c, i) => <tr key={c[2]}><td><i className="num">{i + 1}</i></td><td><b>{c[0]}</b><small>{c[1]}</small></td><td><code>{c[2]}</code></td><td><em>{c[3]}</em></td><td><span className="active"><Check size={0} />Active</span></td>
            <td><button className="round" aria-label={"Edit " + c[0]} onClick={() => s.sample("Edit charge")}><Pencil size={14} /></button><button className="round" aria-label={"Delete " + c[0]} onClick={() => s.sample("Delete charge")}><Trash2 size={14} /></button></td></tr>)}
            {!shown.length && <tr><td colSpan={6} className="none">No charges match.</td></tr>}</tbody></table></div>
      </div>
    </div>
  );
}
