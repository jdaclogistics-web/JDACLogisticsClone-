"use client";
import { kycAsk, kycUrl } from "@/lib/desk";
const kbaseOf = () => (typeof window === "undefined" ? "" : window.location.origin) + (process.env.NEXT_PUBLIC_BASE_PATH ?? "");
import Link from "next/link";
import { useState } from "react";
import { ChevronDown, CircleCheck, Search, Send, ShieldAlert, Upload } from "lucide-react";
import { KYC_DOCS, kycRows } from "@/lib/desk";
import { useStore } from "./Store";

// Customer KYC: who is verified, who is pending, which documents are still needed. The franchise collects and uploads; JDAC approves.
const tabs = ["Pending", "Approved", "All"] as const;
type Tab = (typeof tabs)[number];
function Kyc({ start }: { start: Tab }) {
  const s = useStore(), [rows, setRows] = useState(kycRows), [tab, setTab] = useState<Tab>(start), [q, setQ] = useState(""), [open, setOpen] = useState<number | null>(null), [sent, setSent] = useState<number[]>([]);
  const term = q.trim().toLowerCase(), pend = rows.filter((r) => r.state !== "Verified"), need = (r: (typeof rows)[number]) => KYC_DOCS.filter((d, i) => !r.have[i] && !/optional/.test(d));
  const list = rows.filter((r) => (tab === "All" || (tab === "Approved" ? r.state === "Verified" : r.state !== "Verified")) && (!term || [r.c.company, r.c.contact, r.c.mobile, r.c.city].join(" ").toLowerCase().includes(term)));
  const got = (id: number, d: number) => setRows(rows.map((r) => (r.c.id === id ? { ...r, have: r.have.map((h, i) => (i === d ? true : h)), state: r.state === "Not started" ? "Pending" : r.state } : r)));
  return (
    <div className="cu pk">
      <div className="cu-head"><div><h1>Customer KYC</h1><p>Collect the documents and send them to JDAC. A customer is fully served only after KYC is approved.</p></div><Link className="cu-add ghost" href="/customer-list">My customers</Link></div>
      <div className="cu-tiles">
        <button type="button" className={tab === "Pending" ? "on" : ""} onClick={() => setTab("Pending")}><small>KYC pending</small><b className={pend.length ? "bad" : "ok"}>{pend.length}</b><i>{rows.filter((r) => r.state === "Not started").length} not started</i></button>
        <button type="button" className={tab === "Approved" ? "on" : ""} onClick={() => setTab("Approved")}><small>Approved</small><b className="ok">{rows.length - pend.length}</b><i>Nothing to do</i></button>
        <button type="button" className={tab === "All" ? "on" : ""} onClick={() => setTab("All")}><small>All customers</small><b>{rows.length}</b><i>{Math.round(((rows.length - pend.length) / rows.length) * 100)}% verified</i></button>
        <div><small>Sent to JDAC</small><b>{sent.length}</b><i>Waiting for approval</i></div>
      </div>
      <div className="cu-bar"><div className="cu-search"><Search size={16} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search customer, contact, mobile or city" aria-label="Search KYC" /></div>
        <div className="cu-chips" role="group">{tabs.map((t) => <button type="button" key={t} className={t === tab ? "on" : ""} onClick={() => setTab(t)}>{t}</button>)}</div></div>
      <ul className="pk-list">
        {list.map((r) => { const on = open === r.c.id, n = need(r), ok = r.state === "Verified", wait = sent.includes(r.c.id); return <li key={r.c.id} className={on ? "on" : ""}>
          <button type="button" className="row" aria-expanded={on} onClick={() => setOpen(on ? null : r.c.id)}>
            <span className="pwho"><b>{r.c.company}</b><small>{r.c.contact} · {r.c.mobile} · {r.c.city} · customer since {r.c.created}</small></span>
            <span className="day">{ok ? "All documents verified" : n.length ? `${n.length} ${n.length === 1 ? "document" : "documents"} needed` : "Ready to send"}</span>
            <i className={"st " + (ok ? "ok" : wait ? "info" : r.state === "Pending" ? "warn" : "bad")}>{ok ? "Verified" : wait ? "Sent to JDAC" : r.state}</i><ChevronDown size={16} className="chev" />
          </button>
          {on && <div className="pk-more">
            <ul className="bl-lines">{KYC_DOCS.map((d, i) => <li key={d}><span>{r.have[i] ? <CircleCheck size={14} className="okic" /> : <ShieldAlert size={14} className="noic" />}{d}</span>{r.have[i] ? <i className="st ok">{ok ? "Verified" : "Received"}</i> : <label className="bl-up"><Upload size={13} />Upload<input type="file" accept="image/*,application/pdf" hidden onChange={(e) => { if (e.target.files?.[0]) { got(r.c.id, i); s.say(`${d} added for ${r.c.company} (sample: the file is not uploaded anywhere yet).`); } }} /></label>}</li>)}</ul>
            {!ok && <div>{n.length > 0 && <><a className="pkwa" target="_blank" rel="noreferrer" href={`https://wa.me/91${r.c.mobile}?text=${encodeURIComponent(kycAsk(r.c.contact, kycUrl(r.c.mobile, kbaseOf())))}`}><Send size={13} />WhatsApp KYC link</a><a className="kmail" href={`mailto:?subject=${encodeURIComponent("JDAC Logistics · please complete your KYC")}&body=${encodeURIComponent(kycAsk(r.c.contact, kycUrl(r.c.mobile, kbaseOf())).replace(/\*/g, ""))}`}>Email</a><button type="button" className="kmail" onClick={() => { navigator.clipboard?.writeText(kycUrl(r.c.mobile, kbaseOf())); s.say("KYC link copied."); }}>Copy link</button></>}
              <button type="button" className="go" disabled={n.length > 0 || wait} onClick={() => { setSent([...sent, r.c.id]); s.say("Sent to JDAC for approval (sample)."); }}>{wait ? "Sent to JDAC" : "Send to JDAC for approval"}</button></div>}
          </div>}
        </li>; })}
        {!list.length && <li className="cu-empty">No customer here.</li>}
      </ul>
    </div>
  );
}
export const KycPending = () => <Kyc start="Pending" />;
export const KycApproved = () => <Kyc start="Approved" />;
export const KycAll = () => <Kyc start="All" />;
