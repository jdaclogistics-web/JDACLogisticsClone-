"use client";
import Link from "next/link";
import { useState } from "react";
import { ChevronDown, Download, Search, Send, Truck } from "lucide-react";
import { csv, ndrSeed, rupee, weightSeed, type NdrState, type WRow, type WState } from "@/lib/desk";
import { useStore } from "./Store";

const wa = (mobile: string, text: string) => `https://wa.me/91${mobile}?text=${encodeURIComponent(text)}`;

// NDR: a delivery failed. The franchise talks to its customer and tells the transporter what to do before the parcel goes back.
const ndrTabs: NdrState[] = ["Need action", "Action taken", "Return advised", "Resolved"], ndrTone: Record<NdrState, string> = { "Need action": "bad", "Action taken": "info", "Return advised": "warn", Resolved: "ok" };
const ndrHint: Record<NdrState, string> = { "Need action": "Delivery failed and nothing has been asked yet. Call your customer, then choose what the transporter should do.", "Action taken": "You have told the transporter what to do. Waiting for the next attempt.", "Return advised": "Three attempts failed. Returning to the sender is advised.", Resolved: "Delivered after action, or returned to the sender." };
export function NdrDesk() {
  const s = useStore(), [rows, setRows] = useState(ndrSeed), [tab, setTab] = useState<NdrState>("Need action"), [q, setQ] = useState(""), [open, setOpen] = useState(""), [fix, setFix] = useState("");
  const term = q.trim().toLowerCase(), n = (t: NdrState) => rows.filter((r) => r.state === t).length;
  const list = rows.filter((r) => r.state === tab && (!term || [r.o.no, r.o.awb, r.o.cust, r.o.to.label, r.o.to.city, r.o.carrier].join(" ").toLowerCase().includes(term)));
  const act = (awb: string, state: NdrState, action: string) => { setRows(rows.map((r) => (r.o.awb === awb ? { ...r, state, action } : r))); setOpen(""); setFix(""); s.say(action + " · sample, not sent to the transporter yet."); };
  return (
    <div className="cu pk">
      <div className="cu-head"><div><h1>NDR · failed deliveries</h1><p>Act before the parcel goes back to the sender.</p></div><button type="button" className="cu-add ghost" onClick={() => csv("jdac-ndr", [["Order", "AWB", "Customer", "Receiver", "City", "Transporter", "Reason", "Attempts", "Last attempt", "State", "Action"], ...rows.map((r) => [r.o.no, r.o.awb, r.o.cust, r.o.to.label, r.o.to.city, r.o.carrier, r.reason, r.attempts, r.last, r.state, r.action])])}><Download size={15} />Download</button></div>
      <div className="cu-tiles">{ndrTabs.map((t) => <button type="button" key={t} className={t === tab ? "on" : ""} onClick={() => { setTab(t); setOpen(""); }}><small>{t}</small><b className={t === "Need action" && n(t) ? "bad" : t === "Resolved" ? "ok" : ""}>{n(t)}</b><i>{t === "Need action" ? "Act today" : t === "Action taken" ? "With the transporter" : t === "Return advised" ? "3 attempts failed" : "Closed"}</i></button>)}</div>
      <p className="cu-note">{ndrHint[tab]}</p>
      <div className="cu-bar"><div className="cu-search"><Search size={16} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search order, AWB, customer, receiver or city" aria-label="Search NDR" /></div></div>
      <ul className="pk-list">
        {list.map((r) => { const o = r.o, on = open === o.awb; return <li key={o.awb} className={on ? "on" : ""}>
          <button type="button" className="row" aria-expanded={on} onClick={() => { setOpen(on ? "" : o.awb); setFix(""); }}>
            <span className="age" style={{ color: "#c62828", borderColor: "#f1b0a5" }}><b>{r.attempts}</b><small>{r.attempts === 1 ? "attempt" : "attempts"}</small></span>
            <span className="pwho"><b>{o.no} · {o.to.label}, {o.to.city}</b><small>{r.reason} · last tried {r.last} · from {o.cust}</small></span>
            <span className="car"><Truck size={13} />{o.carrier}</span>
            <span className="day"><b>{rupee(o.amount)}</b>{o.pay}</span>
            <i className={"st " + ndrTone[r.state]}>{r.action || r.state}</i><ChevronDown size={16} className="chev" />
          </button>
          {on && <div className="pk-more two">
            <p><span><b>Receiver</b>{o.to.name} · {o.to.phone}<br />{o.to.address}, {o.to.city} {o.to.pin}</span></p>
            <p><span><b>Your customer</b>{o.cust} · {o.mobile}</span></p>
            <p><span><b>Attempts</b>{Array.from({ length: r.attempts }, (_, i) => `Attempt ${i + 1}: ${r.reason.toLowerCase()}`).join(" · ")}</span></p>
            <p><span><b>AWB</b>{o.awb} · {o.kg} kg · {o.boxes} {o.boxes === 1 ? "box" : "boxes"}</span></p>
            {fix === o.awb && <label className="pk-fix">New phone or address for the receiver<input autoFocus placeholder="Type the corrected phone or address" onKeyDown={(e) => { if (e.key === "Enter" && e.currentTarget.value.trim()) act(o.awb, "Action taken", "Re-attempt with corrected details"); }} /><small>Press Enter to send</small></label>}
            <div>{r.state !== "Resolved" && <><button type="button" className="go" onClick={() => act(o.awb, "Action taken", "Re-attempt asked")}>Re-attempt delivery</button><button type="button" onClick={() => setFix(o.awb)}>Change phone or address</button><button type="button" onClick={() => act(o.awb, "Resolved", "Return to sender asked")}>Return to sender</button></>}
              <a className="pkwa" target="_blank" rel="noreferrer" href={wa(o.mobile, `Namaste, your JDAC shipment ${o.no} to ${o.to.label}, ${o.to.city} could not be delivered: ${r.reason.toLowerCase()}. Please confirm the receiver's phone and address, or tell us to return it. Thank you.`)}><Send size={13} />Ask customer on WhatsApp</a><Link href={`/all-orders?q=${o.awb}`}>Open order</Link></div>
          </div>}
        </li>; })}
        {!list.length && <li className="cu-empty">Nothing in "{tab}".</li>}
      </ul>
    </div>
  );
}

// Weight discrepancies: JDAC posts the case with the transporter's proof. A booking franchise raises it with its customer,
// collects the difference and marks it paid; if the customer has proof, it is disputed to JDAC.
const wTabs: (WState | "All")[] = ["New", "Customer informed", "Paid", "Disputed", "All"], wTone: Record<WState, string> = { New: "bad", "Customer informed": "warn", Paid: "ok", Disputed: "info" };
const proofPage = (r: WRow, what: string) => `<!doctype html><meta charset="utf-8"><title>${what} · ${r.o.awb}</title><body style="font:15px system-ui;margin:28px;color:#0f1f4d"><h2 style="margin:0">${what}</h2><p style="color:#5b6785">Sample proof sheet · the transporter's real photo or sheet appears here once JDAC attaches it.</p><table style="border-collapse:collapse" cellpadding="8" border="1"><tr><td>AWB</td><td><b>${r.o.awb}</b></td></tr><tr><td>Transporter</td><td>${r.o.carrier}</td></tr><tr><td>Booked weight</td><td>${r.applied} kg</td></tr><tr><td>Weighed</td><td><b>${r.charged} kg</b></td></tr><tr><td>Box size measured</td><td>${r.dims}</td></tr><tr><td>Remark</td><td>${r.note}</td></tr></table></body>`;
export function WeightDesk() {
  const s = useStore(), [rows, setRows] = useState(weightSeed), [tab, setTab] = useState<WState | "All">("New"), [q, setQ] = useState(""), [open, setOpen] = useState(""), [why, setWhy] = useState("");
  const term = q.trim().toLowerCase(), of = (t: WState) => rows.filter((r) => r.state === t), sum = (l: typeof rows) => l.reduce((n, r) => n + r.extra, 0);
  const list = rows.filter((r) => (tab === "All" || r.state === tab) && (!term || [r.o.no, r.o.awb, r.o.cust, r.o.carrier].join(" ").toLowerCase().includes(term)));
  const set = (awb: string, state: WState, msg: string) => { setRows(rows.map((r) => (r.o.awb === awb ? { ...r, state } : r))); setWhy(""); s.say(msg); };
  const ask = (r: WRow) => `Namaste, for your JDAC shipment ${r.o.no} (${r.o.from.city} to ${r.o.to.city}) the transporter ${r.o.carrier} measured ${r.charged} kg against ${r.applied} kg booked. ${r.note} The revised freight is ${rupee(r.o.amount + r.extra)}, so ${rupee(r.extra)} more is payable. Please pay this amount to release the shipment without delay. Thank you.`;
  return (
    <div className="cu pk">
      <div className="cu-head"><div><h1>Weight discrepancies</h1><p>The transporter weighed more than the booking. Raise it with your customer, collect the difference, then mark it paid.</p></div><button type="button" className="cu-add ghost" onClick={() => csv("jdac-weight", [["Order", "AWB", "Customer", "Mobile", "Transporter", "Booked kg", "Charged kg", "Extra kg", "Extra charge", "State", "Raised on", "Remark"], ...rows.map((r) => [r.o.no, r.o.awb, r.o.cust, r.o.mobile, r.o.carrier, r.applied, r.charged, r.charged - r.applied, r.extra, r.state, r.on, r.note])])}><Download size={15} />Download</button></div>
      <div className="cu-tiles">
        <button type="button" className={tab === "New" ? "on" : ""} onClick={() => setTab("New")}><small>New · raise with customer</small><b className={of("New").length ? "bad" : ""}>{of("New").length}</b><i>{rupee(sum(of("New")))} to be asked</i></button>
        <button type="button" className={tab === "Customer informed" ? "on" : ""} onClick={() => setTab("Customer informed")}><small>Payment awaited</small><b className="warn">{rupee(sum(of("Customer informed")))}</b><i>{of("Customer informed").length} customers informed</i></button>
        <button type="button" className={tab === "Paid" ? "on" : ""} onClick={() => setTab("Paid")}><small>Collected</small><b className="ok">{rupee(sum(of("Paid")))}</b><i>{of("Paid").length} cases closed</i></button>
        <button type="button" className={tab === "Disputed" ? "on" : ""} onClick={() => setTab("Disputed")}><small>Disputed with JDAC</small><b>{of("Disputed").length}</b><i>Waiting for the transporter's reply</i></button>
      </div>
      <div className="cu-bar"><div className="cu-search"><Search size={16} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search order, AWB, customer or transporter" aria-label="Search weight cases" /></div>
        <div className="cu-chips" role="group" aria-label="State">{wTabs.map((t) => <button type="button" key={t} className={t === tab ? "on" : ""} onClick={() => setTab(t)}>{t}</button>)}</div></div>
      <ul className="pk-list">
        {list.map((r) => { const o = r.o, on = open === o.awb; return <li key={o.awb} className={on ? "on" : ""}>
          <button type="button" className="row" aria-expanded={on} onClick={() => { setOpen(on ? "" : o.awb); setWhy(""); }}>
            <span className="age" style={{ color: "#b76a00", borderColor: "#f3d38a" }}><b>+{r.charged - r.applied}</b><small>kg extra</small></span>
            <span className="pwho"><b>{o.no} · {o.cust}</b><small>{o.from.city} → {o.to.city} · {r.applied} kg booked → {r.charged} kg charged · raised {r.on}</small></span>
            <span className="car"><Truck size={13} />{o.carrier}</span>
            <span className="day"><b>{rupee(r.extra)}</b>extra to collect</span>
            <i className={"st " + wTone[r.state]}>{r.state}</i><ChevronDown size={16} className="chev" />
          </button>
          {on && <div className="pk-more two">
            <p><span><b>Booked</b>{r.applied} kg · {o.boxes} {o.boxes === 1 ? "box" : "boxes"} · freight {rupee(o.amount)}</span></p>
            <p><span><b>Transporter measured</b>{r.charged} kg · box {r.dims} · revised freight {rupee(o.amount + r.extra)}</span></p>
            <p><span><b>Transporter's remark</b>{r.note}</span></p>
            <p><span><b>Your customer</b>{o.cust} · {o.mobile}</span></p>
            <div><b className="lbl">Proof from the transporter</b>{r.proof.map((x) => <button type="button" key={x} onClick={() => window.open(URL.createObjectURL(new Blob([proofPage(r, x)], { type: "text/html" })), "_blank")}>{x}</button>)}</div>
            {(r.state === "New" || r.state === "Customer informed") && <label className="pk-fix">If the customer disputes it, write why and attach their proof<input value={why} onChange={(e) => setWhy(e.target.value)} placeholder="Example: weighed at pickup at 50 kg, photo attached" /><input type="file" accept="image/*,application/pdf" aria-label="Attach the customer's proof" /></label>}
            <div>{r.state === "New" && <a className="pkwa" target="_blank" rel="noreferrer" href={wa(o.mobile, ask(r))} onClick={() => set(o.awb, "Customer informed", "Marked as informed. Collect the payment, then mark it paid.")}><Send size={13} />Send to customer on WhatsApp</a>}
              {r.state === "Customer informed" && <a className="pkwa" target="_blank" rel="noreferrer" href={wa(o.mobile, ask(r))}><Send size={13} />Remind customer</a>}
              {(r.state === "New" || r.state === "Customer informed") && <><button type="button" className="go" onClick={() => set(o.awb, "Paid", `${rupee(r.extra)} marked as collected from ${o.cust} (sample).`)}>Customer paid {rupee(r.extra)}</button><button type="button" onClick={() => (why.trim() ? set(o.awb, "Disputed", "Dispute sent to JDAC (sample).") : s.say("Write the reason for the dispute first."))}>Dispute to JDAC</button></>}
              <Link href={`/all-orders?q=${o.awb}`}>Open order</Link></div>
            {r.state === "New" && <p><span><b>Time left</b>{r.left} days to answer. After that the extra charge stands.</span></p>}
          </div>}
        </li>; })}
        {!list.length && <li className="cu-empty">No weight case here.</li>}
      </ul>
      <p className="cu-note">Cases are posted by JDAC with the transporter's photo, sheet or remark. The photos here are sample sheets.</p>
    </div>
  );
}
