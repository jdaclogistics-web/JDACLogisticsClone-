"use client";
import Link from "next/link";
import { useState } from "react";
import { ChevronDown, Download, Search, Send, Truck } from "lucide-react";
import { csv, ndrSeed, PAY_LINK, rupee, trackUrl, weightSeed, type NdrState, type WRow, type WState } from "@/lib/desk";
import { useStore } from "./Store";
import { useBase } from "@/lib/useBase";

const wa = (mobile: string, text: string) => `https://wa.me/91${mobile}?text=${encodeURIComponent(text)}`;

// NDR: a delivery failed. The franchise talks to its customer and tells the transporter what to do before the parcel goes back.
const ndrTabs: NdrState[] = ["Need action", "Action taken", "Return advised", "Resolved"], ndrTone: Record<NdrState, string> = { "Need action": "bad", "Action taken": "info", "Return advised": "warn", Resolved: "ok" };
const ndrHint: Record<NdrState, string> = { "Need action": "Delivery failed and nothing has been asked yet. Call your customer, then choose what the transporter should do.", "Action taken": "You have told the transporter what to do. Waiting for the next attempt.", "Return advised": "Three attempts failed. Returning to the sender is advised.", Resolved: "Delivered after action, or returned to the sender." };
export function NdrDesk() {
  const base = useBase(), s = useStore(), [rows, setRows] = useState(ndrSeed), [tab, setTab] = useState<NdrState>("Need action"), [q, setQ] = useState(""), [open, setOpen] = useState(""), [fix, setFix] = useState("");
  const term = q.trim().toLowerCase(), n = (t: NdrState) => rows.filter((r) => r.state === t).length;
  const list = rows.filter((r) => r.state === tab && (!term || [r.o.no, r.o.awb, r.o.cust, r.o.to.label, r.o.to.city, r.o.carrier].join(" ").toLowerCase().includes(term)));
  const act = (awb: string, state: NdrState, action: string) => { setRows(rows.map((r) => (r.o.awb === awb ? { ...r, state, action } : r))); setOpen(""); setFix(""); s.say(action + " · sample, not sent to the transporter yet."); };
  return (
    <div className="cu pk">
      <div className="cu-head"><div><h1>NDR · failed deliveries</h1><p>Act before the parcel goes back to the sender.</p></div><button type="button" className="cu-add ghost" onClick={() => csv("jdac-ndr", [["Order", "AWB", "Customer", "Receiver", "City", "Transporter", "Reason", "Attempts", "Last attempt", "State", "Action"], ...rows.map((r) => [r.o.no, r.o.awb, r.o.cust, r.o.to.label, r.o.to.city, r.o.carrier, r.reason, r.attempts, r.last, r.state, r.action])])}><Download size={15} />Download</button></div>
      <div className="cu-tiles">{ndrTabs.map((t) => <button type="button" key={t} className={t === tab ? "on" : ""} onClick={() => { setTab(t); setOpen(""); }}><small>{t}</small><b className={t === "Need action" && n(t) ? "bad" : t === "Resolved" ? "ok" : ""}>{n(t)}</b><i>{t === "Need action" ? "Act today" : t === "Action taken" ? "With the transporter" : t === "Return advised" ? "3 attempts failed" : "Closed"}</i></button>)}</div>
      <p className="cu-note">{ndrHint[tab]}</p>
      <div className="cu-bar"><div className="cu-search"><Search size={16} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search order, AWB, customer, receiver or city" aria-label="Search NDR" /></div></div>
      <div className="tb-head ndr" aria-hidden="true"><span>Order · booked for</span><span>Receiver</span><span>Why it failed</span><span>Attempts</span><span>Status</span><span>Action</span></div>
      <ul className="pk-list">
        {list.map((r) => { const o = r.o, on = open === o.awb; return <li key={o.awb} className={on ? "on" : ""}>
          <div className="tb-row ndr" role="button" tabIndex={0} aria-expanded={on} onClick={() => { setOpen(on ? "" : o.awb); setFix(""); }} onKeyDown={(e) => { if (e.key === "Enter") setOpen(on ? "" : o.awb); }}>
            <span className="c1"><b>{o.no} · {o.cust}</b><small>{o.mobile} · {o.carrier} · {rupee(o.amount)}</small></span>
            <span data-l="Receiver"><b>{o.to.label}</b><small>{o.to.city} · {o.to.phone}</small></span>
            <span data-l="Why it failed">{r.reason}<small>last tried {r.last}</small></span>
            <span data-l="Attempts"><b className="num">{r.attempts}</b></span>
            <span data-l="Status"><i className={"st " + ndrTone[r.state]}>{r.action || r.state}</i></span>
            <span className="act">{r.state !== "Resolved" ? <a className="call" href={"tel:+91" + o.mobile} onClick={(e) => e.stopPropagation()}>Call {o.mobile}</a> : <em>Closed</em>}<ChevronDown size={16} className="chev" /></span>
          </div>
          {on && <div className="pk-more two">
            <p><span><b>Receiver</b>{o.to.name} · {o.to.phone}<br />{o.to.address}, {o.to.city} {o.to.pin}</span></p>
            <p><span><b>Your customer</b>{o.cust} · {o.mobile}</span></p>
            <p><span><b>Attempts</b>{Array.from({ length: r.attempts }, (_, i) => `Attempt ${i + 1}: ${r.reason.toLowerCase()}`).join(" · ")}</span></p>
            <p><span><b>AWB</b>{o.awb} · {o.kg} kg · {o.boxes} {o.boxes === 1 ? "box" : "boxes"}</span></p>
            {fix === o.awb && <label className="pk-fix">New phone or address for the receiver<input autoFocus placeholder="Type the corrected phone or address" onKeyDown={(e) => { if (e.key === "Enter" && e.currentTarget.value.trim()) act(o.awb, "Action taken", "Re-attempt with corrected details"); }} /><small>Press Enter to send</small></label>}
            <div>{r.state !== "Resolved" && <><button type="button" className="go" onClick={() => act(o.awb, "Action taken", "Re-attempt asked")}>Re-attempt delivery</button><button type="button" onClick={() => setFix(o.awb)}>Change phone or address</button><button type="button" onClick={() => act(o.awb, "Resolved", "Return to sender asked")}>Return to sender</button></>}
              <a className="pkwa" target="_blank" rel="noreferrer" href={wa(o.mobile, `Namaste, your JDAC shipment ${o.no} to ${o.to.label}, ${o.to.city} could not be delivered: ${r.reason.toLowerCase()}. Please confirm the receiver's phone and address, or tell us to return it.\nTrack it here (no login): ${trackUrl(o.awb, base)}\nThank you. JDAC Logistics`)}><Send size={13} />Ask customer on WhatsApp</a><Link href={`/all-orders?q=${o.awb}`}>Open order</Link></div>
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
  const base = useBase(), s = useStore(), [rows, setRows] = useState(weightSeed), [tab, setTab] = useState<WState | "All">("New"), [q, setQ] = useState(""), [open, setOpen] = useState(""), [why, setWhy] = useState("");
  const term = q.trim().toLowerCase(), of = (t: WState) => rows.filter((r) => r.state === t), sum = (l: typeof rows) => l.reduce((n, r) => n + r.extra, 0);
  const list = rows.filter((r) => (tab === "All" || r.state === tab) && (!term || [r.o.no, r.o.awb, r.o.cust, r.o.carrier].join(" ").toLowerCase().includes(term)));
  const set = (awb: string, state: WState, msg: string) => { setRows(rows.map((r) => (r.o.awb === awb ? { ...r, state } : r))); setWhy(""); s.say(msg); };
  const ask = (r: WRow) => `Namaste, for your JDAC shipment ${r.o.no} (${r.o.from.city} to ${r.o.to.city}) the transporter ${r.o.carrier} measured ${r.charged} kg against ${r.applied} kg booked. ${r.note} The revised freight is ${rupee(r.o.amount + r.extra)}, so ${rupee(r.extra)} more is payable. Pay here: ${PAY_LINK}\nTrack the shipment (no login): ${trackUrl(r.o.awb, base)}\nThank you. JDAC Logistics`;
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
      <div className="tb-head wt" aria-hidden="true"><span>Order · booked for</span><span>Booked</span><span>Charged</span><span>Difference</span><span>To collect</span><span>Status</span><span>Action</span></div>
      <ul className="pk-list">
        {list.map((r) => { const o = r.o, on = open === o.awb, live = r.state === "New" || r.state === "Customer informed"; return <li key={o.awb} className={on ? "on" : ""}>
          <div className="tb-row wt" role="button" tabIndex={0} aria-expanded={on} onClick={() => { setOpen(on ? "" : o.awb); setWhy(""); }} onKeyDown={(e) => { if (e.key === "Enter") setOpen(on ? "" : o.awb); }}>
            <span className="c1"><b>{o.no} · {o.cust}</b><small>{o.mobile} · {o.from.city} → {o.to.city} · {o.carrier}</small></span>
            <span data-l="Booked"><b className="num">{r.applied} kg</b><small>{rupee(o.amount)}</small></span>
            <span data-l="Charged"><b className="num">{r.charged} kg</b><small>{rupee(o.amount + r.extra)}</small></span>
            <span data-l="Difference"><b className="num warn">+{r.charged - r.applied} kg</b></span>
            <span data-l="To collect"><b className="num bad">{rupee(r.extra)}</b></span>
            <span data-l="Status"><i className={"st " + wTone[r.state]}>{r.state}</i></span>
            <span className="act">{r.state === "New" ? <a className="call wag" target="_blank" rel="noreferrer" href={wa(o.mobile, ask(r))} onClick={(e) => { e.stopPropagation(); set(o.awb, "Customer informed", "Marked as informed. Collect the payment, then mark it paid."); }}>Send to customer</a> : r.state === "Customer informed" ? <button type="button" className="call go" onClick={(e) => { e.stopPropagation(); set(o.awb, "Paid", `${rupee(r.extra)} marked as collected from ${o.cust} (sample).`); }}>Mark paid</button> : <em>{r.state === "Paid" ? "Closed" : "With JDAC"}</em>}<ChevronDown size={16} className="chev" /></span>
          </div>
          {on && <div className="pk-more">
            <p className="wt-say"><span><b>What to tell the customer</b>Your shipment {o.no} was booked at {r.applied} kg. {o.carrier} measured {r.charged} kg ({r.note.toLowerCase().replace(/\.$/, "")}). That is {r.charged - r.applied} kg more, so {rupee(r.extra)} extra is payable. New total: {rupee(o.amount + r.extra)}.</span></p>
            <div><b className="lbl">Proof from the transporter</b>{r.proof.map((x) => <button type="button" key={x} onClick={() => window.open(URL.createObjectURL(new Blob([proofPage(r, x)], { type: "text/html" })), "_blank")}>{x}</button>)}<span className="dim">Box measured {r.dims} · raised {r.on}</span></div>
            {live && <div><a className="pkwa" target="_blank" rel="noreferrer" href={wa(o.mobile, ask(r))} onClick={() => r.state === "New" && set(o.awb, "Customer informed", "Marked as informed. Collect the payment, then mark it paid.")}><Send size={13} />{r.state === "New" ? "Send to customer on WhatsApp" : "Remind customer"}</a><a href={"tel:+91" + o.mobile}>Call {o.mobile}</a>
              <button type="button" className="go" onClick={() => set(o.awb, "Paid", `${rupee(r.extra)} marked as collected from ${o.cust} (sample).`)}>Customer paid {rupee(r.extra)}</button><Link href={`/all-orders?q=${o.awb}`}>Open order</Link></div>}
            {live && <label className="pk-fix">Customer does not agree? Write why and attach their proof, then dispute<span className="fixrow"><input value={why} onChange={(e) => setWhy(e.target.value)} placeholder="Example: weighed at pickup at 50 kg, photo attached" /><input type="file" accept="image/*,application/pdf" aria-label="Attach the customer's proof" /><button type="button" onClick={() => (why.trim() ? set(o.awb, "Disputed", "Dispute sent to JDAC (sample).") : s.say("Write the reason for the dispute first."))}>Dispute to JDAC</button></span></label>}
          </div>}
        </li>; })}
        {!list.length && <li className="cu-empty">No weight case here.</li>}
      </ul>
      <p className="cu-note">Cases are posted by JDAC with the transporter's photo, sheet or remark. The photos here are sample sheets.</p>
    </div>
  );
}
