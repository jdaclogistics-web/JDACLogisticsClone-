"use client";
import { useState } from "react";
import { Banknote, ChevronDown, CircleCheck, Clock, Search, Send, TriangleAlert } from "lucide-react";
import { codByCustomer, codRows } from "@/lib/cod";
import { dayText } from "@/lib/samples";

// COD remittance, franchise view: which of my customers has COD collected, paid or still due from JDAC.
const rupee = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");
const filters = ["All", "Due", "Overdue", "Fully paid"] as const;

export default function CodDesk() {
  const [q, setQ] = useState(""), [f, setF] = useState<(typeof filters)[number]>("All"), [open, setOpen] = useState("");
  const sum = (k: "collected" | "paid" | "due" | "overdue") => codByCustomer.reduce((n, x) => n + x[k], 0), term = q.trim().toLowerCase();
  const list = codByCustomer.filter((x) => (!term || [x.c.company, x.c.contact, x.c.mobile, ...x.rows.map((r) => r.o.awb + " " + r.o.no)].join(" ").toLowerCase().includes(term)) && (f === "All" || (f === "Due" ? x.due > 0 : f === "Overdue" ? x.overdue > 0 : x.due === 0)));
  const tiles: [string, string, string, string][] = [["COD collected", rupee(sum("collected")), `${codRows.length} COD shipments`, ""], ["Paid to customers", rupee(sum("paid")), "By JDAC to their bank", "ok"], ["Due to customers", rupee(sum("due")), `${codByCustomer.filter((x) => x.due > 0).length} customers waiting`, "wait"], ["Overdue · over 7 days", rupee(sum("overdue")), sum("overdue") ? "Follow up with JDAC" : "Nothing overdue", sum("overdue") ? "bad" : "ok"]];
  return (
    <div className="cd">
      <div className="cd-head"><h1>COD remittance</h1><p><Banknote size={14} />JDAC pays COD straight to the customer's bank. This money does not come to the franchise; here you only check that your customers are paid.</p></div>
      <div className="cd-tiles">{tiles.map(([l, v, note, tone]) => <div key={l} className={tone}><small>{l}</small><b>{v}</b><i>{note}</i></div>)}</div>
      <div className="cd-bar"><div className="cd-search"><Search size={16} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search customer, mobile, AWB or order no." aria-label="Search COD" /></div>
        <div className="cd-chips" role="group" aria-label="Filter">{filters.map((x) => <button type="button" key={x} className={x === f ? "on" : ""} aria-pressed={x === f} onClick={() => setF(x)}>{x}</button>)}</div></div>
      <ul className="cd-list">
        {list.map((x) => { const on = open === x.c.company; return <li key={x.c.id} className={on ? "on" : ""}>
          <button type="button" className="row" aria-expanded={on} onClick={() => setOpen(on ? "" : x.c.company)}>
            <span className="who"><b>{x.c.company}</b><small>{x.c.contact} · {x.c.mobile} · {x.rows.length} COD shipment{x.rows.length > 1 ? "s" : ""}</small></span>
            <span className="num"><b>{rupee(x.collected)}</b><small>collected</small></span><span className="num"><b>{rupee(x.paid)}</b><small>paid</small></span>
            <span className={"num due" + (x.due ? "" : " nil")}><b>{rupee(x.due)}</b><small>{x.due ? (x.oldest >= 7 ? `due · ${x.oldest} days old · payout late` : `due · next payout in ${7 - x.oldest} ${7 - x.oldest === 1 ? "day" : "days"}`) : "nothing due"}</small></span>
            <i className={"tag " + (x.overdue ? "bad" : x.due ? "wait" : "ok")}>{x.overdue ? <TriangleAlert size={12} /> : x.due ? <Clock size={12} /> : <CircleCheck size={12} />}{x.overdue ? "Overdue" : x.due ? "Due" : "Paid"}</i><ChevronDown size={16} className="chev" />
          </button>
          {on && <div className="cd-one">
            <ul>{x.rows.map((r) => <li key={r.o.awb}><span><b>{r.o.no} · {r.o.to.label}</b><small>AWB {r.o.awb} · {r.o.to.city} · delivered {dayText(r.delivered)}</small></span><strong>{rupee(r.amt)}</strong>
              <i className={"tag " + (r.state === "Paid" ? "ok" : r.state === "Overdue" ? "bad" : "wait")}>{r.state === "Paid" ? `Paid ${r.paidOn}` : r.state === "Overdue" ? `Overdue · ${r.age} days` : `Due · ${r.age} days`}</i><em>{r.utr || "Payout pending"}</em></li>)}</ul>
            <p className="acts"><a className="wa" href={`https://wa.me/91${x.c.mobile}?text=${encodeURIComponent(`JDAC Logistics · COD statement for ${x.c.company}\nCollected: ${rupee(x.collected)}\nPaid to your bank: ${rupee(x.paid)}\nDue: ${rupee(x.due)}\n` + x.rows.map((r) => `${r.o.no} · ${rupee(r.amt)} · ${r.state === "Paid" ? "paid " + r.paidOn + " " + r.utr : "due"}`).join("\n"))}`} target="_blank" rel="noreferrer"><Send size={14} />Send statement to customer</a></p>
          </div>}
        </li>; })}
        {!list.length && <li className="cd-empty">No customer matches this search or filter.</li>}
      </ul>
    </div>
  );
}
