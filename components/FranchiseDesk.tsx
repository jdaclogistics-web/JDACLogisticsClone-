"use client";
import Link from "next/link";
import { useState } from "react";
import { Banknote, Plus, Search, Send, X } from "lucide-react";
import { money, sellers } from "@/lib/data";
import { partner } from "@/lib/brand";
import { allPast } from "@/lib/samples";
import { kycOf, rupee } from "@/lib/desk";
import { lookupPin } from "@/lib/pin";
import { FRANCHISE_MARGIN } from "./QuickBook";
import { useStore } from "./Store";

// ---- Onboard customers: invite a business, see who registered, who still owes KYC, and who is booking.
type Lead = { name: string; mobile: string; city: string; state: "Link sent" | "Registered" | "KYC pending" | "Active"; on: string };
const ONBOARD = "https://www.jdac.in/"; // sample: replace with this franchise's own onboarding link
const seed: Lead[] = [...sellers.map((c, i): Lead => ({ name: c.company, mobile: c.mobile, city: c.city, state: kycOf(i).state === "Verified" ? "Active" : kycOf(i).state === "Pending" ? "KYC pending" : "Registered", on: c.created })),
  { name: "Shivneri Auto Spares", mobile: "9000000301", city: "Pune", state: "Link sent", on: "26 Dec 2026" }, { name: "Blue Lotus Garments", mobile: "9000000302", city: "Pune", state: "Link sent", on: "24 Dec 2026" }];
const stages: Lead["state"][] = ["Link sent", "Registered", "KYC pending", "Active"], tone = { "Link sent": "info", Registered: "warn", "KYC pending": "bad", Active: "ok" } as const;
const invite = (l: { name: string }) => `Namaste ${l.name}, this is ${partner.name} from JDAC Logistics, ${partner.city}. Book courier and cargo across India at one place and compare transporters. Register here in 2 minutes: ${ONBOARD}`;
export function Onboard() {
  const s = useStore(), [list, setList] = useState(seed), [tab, setTab] = useState<Lead["state"] | "All">("All"), [q, setQ] = useState(""), [add, setAdd] = useState(false), [f, setF] = useState({ name: "", mobile: "", email: "", gst: "", aadhaar: "", address: "", pin: "", city: "" });
  const term = q.trim().toLowerCase(), shown = list.filter((l) => (tab === "All" || l.state === tab) && (!term || [l.name, l.mobile, l.city].join(" ").toLowerCase().includes(term)));
  const blank = { name: "", mobile: "", email: "", gst: "", aadhaar: "", address: "", pin: "", city: "" };
  const save = () => { if (!f.name.trim() || f.mobile.length !== 10) return s.say("Enter the business name and a 10-digit mobile number."); if (list.some((l) => l.mobile === f.mobile)) return s.say("This mobile number is already in your list.");
    if (f.gst && f.gst.length !== 15) return s.say("GSTIN has 15 characters. Leave it empty if the customer has none."); if (f.aadhaar && f.aadhaar.length !== 12) return s.say("Aadhaar has 12 digits. Leave it empty to do KYC later.");
    const kyc = !!(f.gst || f.aadhaar); setList([{ name: f.name.trim(), mobile: f.mobile, city: f.city || "—", state: kyc ? "KYC pending" : "Registered", on: "Today" }, ...list]); setF(blank); setAdd(false); s.say(kyc ? "Customer added. Upload the KYC documents to finish." : "Customer added. KYC is pending: complete it from Customer KYC."); };
  return (
    <div className="cu pk">
      <div className="cu-head"><div><h1>Onboard customers</h1><p>Add a new customer with their details. KYC is your job: finish it now or keep it pending and complete it later.</p></div><button type="button" className="cu-add" onClick={() => setAdd(!add)}>{add ? <X size={16} /> : <Plus size={16} />}{add ? "Close" : "Add a customer"}</button></div>
      <div className="cu-tiles">{stages.map((t) => <button type="button" key={t} className={t === tab ? "on" : ""} onClick={() => setTab(tab === t ? "All" : t)}><small>{t}</small><b className={t === "Active" ? "ok" : t === "KYC pending" ? "warn" : ""}>{list.filter((l) => l.state === t).length}</b><i>{t === "Link sent" ? "Not registered yet" : t === "Registered" ? "KYC not started" : t === "KYC pending" ? "Documents awaited" : "Booking with you"}</i></button>)}</div>
      {add && <div className="wh-form">
        <label className="wide">Business or person name<input autoFocus value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
        <label>Mobile<input value={f.mobile} inputMode="numeric" placeholder="10 digits" onChange={(e) => setF({ ...f, mobile: e.target.value.replace(/\D/g, "").slice(0, 10) })} /></label>
        <label>Email (optional)<input value={f.email} type="email" placeholder="For invoices and tracking" onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
        <label>GSTIN (optional)<input value={f.gst} placeholder="15 characters" onChange={(e) => setF({ ...f, gst: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 15) })} /></label>
        <label>Aadhaar no. (optional)<input value={f.aadhaar} inputMode="numeric" autoComplete="off" placeholder="12 digits" onChange={(e) => setF({ ...f, aadhaar: e.target.value.replace(/\D/g, "").slice(0, 12) })} /></label>
        <label>Pincode (optional)<input value={f.pin} inputMode="numeric" placeholder="6 digits" onChange={(e) => { const pin = e.target.value.replace(/\D/g, "").slice(0, 6); setF((x) => ({ ...x, pin })); if (pin.length === 6) lookupPin(pin).then((t) => t && setF((x) => (x.pin === pin ? { ...x, city: t.city } : x))); }} /></label>
        <label>City<input value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} /></label>
        <label className="wide">Address (optional)<input value={f.address} placeholder="Shop no., building, road, area" onChange={(e) => setF({ ...f, address: e.target.value })} /></label>
        <div className="acts"><button type="button" className="cu-add" onClick={save}>Add customer</button><small>Only name and mobile are needed now. GSTIN or Aadhaar starts the KYC; without them the customer is saved with KYC pending.</small></div>
      </div>}
      <div className="cu-bar"><div className="cu-search"><Search size={16} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, mobile or city" aria-label="Search" /></div>
        <div className="cu-chips" role="group">{(["All", ...stages] as const).map((t) => <button type="button" key={t} className={t === tab ? "on" : ""} onClick={() => setTab(t)}>{t}</button>)}</div></div>
      <ul className="pk-list">{shown.map((l) => <li key={l.mobile}><div className="row">
        <span className="pwho"><b>{l.name}</b><small>{l.mobile} · {l.city} · since {l.on}</small></span>
        <i className={"st " + tone[l.state]}>{l.state}</i>
        {l.state === "Link sent" && <a className="pkwa mini2" target="_blank" rel="noreferrer" href={`https://wa.me/91${l.mobile}?text=${encodeURIComponent(invite(l))}`}><Send size={13} />Send link</a>}
        {(l.state === "Registered" || l.state === "KYC pending") && <Link className="mini2" href="/kyc-request">Complete KYC</Link>}
        {l.state === "Active" && <Link className="mini2 go" href={`/create-order?cust=${l.mobile}`}><Plus size={13} />Book</Link>}
      </div></li>)}{!shown.length && <li className="cu-empty">No one here yet.</li>}</ul>
      <p className="cu-note">The onboarding link shown is a placeholder until each franchise gets its own link.</p>
    </div>
  );
}

// ---- Earnings and withdrawals
const byMonth = (() => { const m = new Map<string, number>(); allPast.forEach((o) => { const k = o.date.split(" ").slice(1).join(" "); m.set(k, (m.get(k) ?? 0) + o.amount); }); return [...m.entries()]; })();
export function Earnings() {
  const s = useStore(), [amt, setAmt] = useState(""), [note, setNote] = useState(""), [rows, setRows] = useState<[string, number, string, string][]>([["12 Dec 2026", 4200, "Paid", "UTR 630112441870"], ["14 Nov 2026", 3650, "Paid", "UTR 630098127744"]]);
  const pending = rows.filter((r) => r[2] === "Pending").reduce((n, r) => n + r[1], 0), free = Math.max(0, s.earn - pending);
  const ask = () => { const n = +amt.replace(/[₹,\s]/g, ""); if (!(n > 0)) return s.say("Enter an amount above zero."); if (n > free) return s.say(`You can withdraw up to ${money(free)}.`); setRows([["Today", n, "Pending", note.trim() || "Bank transfer"], ...rows]); setAmt(""); setNote(""); s.say("Withdrawal request added (sample, not sent to JDAC yet)."); };
  return (
    <div className="cu pk">
      <div className="cu-head"><div><h1>Earnings and withdrawals</h1><p>Your share of freight is credited to the earnings wallet. Withdraw it to your bank.</p></div><Link className="cu-add ghost" href="/onboarding-settings"><Banknote size={15} />Bank details</Link></div>
      <div className="cu-tiles">
        <div><small>Earnings wallet</small><b className="ok">{money(s.earn)}</b><i>{pending ? `${money(pending)} already requested` : "Available to withdraw"}</i></div>
        <div><small>Earned so far</small><b>{rupee(allPast.reduce((n, o) => n + o.amount, 0) * FRANCHISE_MARGIN)}</b><i>{FRANCHISE_MARGIN * 100}% of freight on {allPast.length} bookings</i></div>
        <div><small>This month</small><b>{rupee((byMonth[0]?.[1] ?? 0) * FRANCHISE_MARGIN)}</b><i>{byMonth[0]?.[0]}</i></div>
        <div><small>Withdrawn</small><b>{rupee(rows.filter((r) => r[2] === "Paid").reduce((n, r) => n + r[1], 0))}</b><i>{rows.filter((r) => r[2] === "Paid").length} payouts</i></div>
      </div>
      <div className="wh-form"><label>Amount to withdraw (₹)<input value={amt} onChange={(e) => setAmt(e.target.value)} inputMode="decimal" placeholder={`Up to ${money(free)}`} /></label><label className="wide">Note (optional)<input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Anything the accounts team should know" /></label>
        <div className="acts"><button type="button" className="cu-add" onClick={ask}>Request withdrawal</button><button type="button" className="cu-add ghost" onClick={() => setAmt(String(free))}>Withdraw all</button><small>Paid to the bank account in your bank details after JDAC checks it.</small></div></div>
      <div className="bl-two">
        <section className="wh-group"><h2>Withdrawal requests<i>{rows.length}</i></h2><ul className="bl-lines">{rows.map((r, i) => <li key={i}><span>{r[0]} · {r[3]}</span><i className={"st " + (r[2] === "Paid" ? "ok" : "warn")}>{r[2]}</i><b>{rupee(r[1])}</b></li>)}</ul></section>
        <section className="wh-group"><h2>Earning by month<i>{FRANCHISE_MARGIN * 100}% of freight</i></h2><ul className="bl-lines">{byMonth.map(([m, v]) => <li key={m}><span>{m} · freight {rupee(v)}</span><b className="ok">{rupee(v * FRANCHISE_MARGIN)}</b></li>)}</ul></section>
      </div>
    </div>
  );
}

// ---- Bank details for payouts. Kept only on this screen in the sample; nothing is stored or sent.
export function BankSettings() {
  const s = useStore(), [f, setF] = useState({ holder: partner.name, bank: "", acc: "", acc2: "", ifsc: "", upi: "" }), [saved, setSaved] = useState(false);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => { setF({ ...f, [k]: e.target.value }); setSaved(false); };
  const save = () => { if (!f.holder.trim() || !f.bank.trim() || f.acc.length < 6 || !/^[A-Za-z]{4}0[A-Za-z0-9]{6}$/.test(f.ifsc)) return s.say("Fill holder name, bank, account number and a valid 11-character IFSC."); if (f.acc !== f.acc2) return s.say("The two account numbers do not match."); setSaved(true); s.say("Bank details checked (sample: not saved or sent anywhere yet)."); };
  return (
    <div className="cu pk">
      <div className="cu-head"><div><h1>Bank details</h1><p>The account your withdrawals are paid to.</p></div><Link className="cu-add ghost" href="/withdrawals">Earnings and withdrawals</Link></div>
      <div className="wh-form">
        <label className="wide">Account holder name<input value={f.holder} onChange={set("holder")} /></label><label className="wide">Bank name<input value={f.bank} onChange={set("bank")} placeholder="Bank and branch" /></label>
        <label className="wide">Account number<input value={f.acc} onChange={(e) => set("acc")({ target: { value: e.target.value.replace(/\D/g, "").slice(0, 18) } })} inputMode="numeric" type="password" autoComplete="off" /></label>
        <label className="wide">Account number again<input value={f.acc2} onChange={(e) => set("acc2")({ target: { value: e.target.value.replace(/\D/g, "").slice(0, 18) } })} inputMode="numeric" autoComplete="off" /></label>
        <label>IFSC code<input value={f.ifsc} onChange={(e) => set("ifsc")({ target: { value: e.target.value.toUpperCase().slice(0, 11) } })} placeholder="11 characters" /></label><label>UPI ID (optional)<input value={f.upi} onChange={set("upi")} placeholder="name@bank" /></label>
        <label className="wide">Cancelled cheque or passbook photo<input type="file" accept="image/*,application/pdf" /></label>
        <div className="acts"><button type="button" className="cu-add" onClick={save}>Save bank details</button><small>{saved ? "Checked. JDAC verifies the account before the first payout." : "Type the account number twice so a wrong digit is caught."}</small></div>
      </div>
    </div>
  );
}
