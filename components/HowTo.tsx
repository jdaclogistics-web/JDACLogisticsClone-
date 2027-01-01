"use client";
import { useRef, useState } from "react";
import { Eye } from "lucide-react";

// A small "How it works" eye next to a time-saving feature. Hover (or tap on a phone) plays a short silent loop:
// the real thing that goes in on the left (a PDF invoice, a WhatsApp message), the boxes of the form filling with its values on the right,
// then three numbered steps and one line on why it is there.
type Scene = { src: "pdf" | "chat"; lines: string[]; rows: [label: string, value: string][]; steps: string[]; title: string; why: string };
const DATA: Record<"address" | "dims" | "invoice", Scene> = {
  address: { src: "chat", lines: ["Rahul Sharma", "98230 55512", "Shop 14, MG Road", "Near HDFC Bank", "Pune 411001"], rows: [["Name", "Rahul Sharma"], ["Mobile", "9823055512"], ["Address", "Shop 14, MG Road"], ["Landmark", "Near HDFC Bank"], ["Pincode · City", "411001 · Pune"]],
    steps: ["Copy the address in WhatsApp, or take its screenshot", "Tap Paste, or pick the screenshot", "Check the boxes and save"], title: "Paste or upload. The form fills itself.", why: "No typing and no wrong pincode. Extra marks and labels are cleaned out." },
  dims: { src: "chat", lines: ["Boxes: 3", "Weight: 417 kg", "132 x 89 x 81 cm", "99 x 61 x 76 cm", "79 x 48 x 49 cm"], rows: [["Box 1", "132|89|81"], ["Box 2", "99|61|76"], ["Box 3", "79|48|49"], ["Boxes · weight", "3 boxes · 417 kg"]],
    steps: ["Copy the size list in WhatsApp, or take its screenshot", "Paste it here, or upload the screenshot", "Every size goes into its own row, with boxes and weight"], title: "Every box size in one go.", why: "Nobody types lengths one by one, and the chargeable weight is worked out for you." },
  invoice: { src: "pdf", lines: ["TAX INVOICE", "Godavari Handlooms, Nashik", "To: Farhan Ali, Surat", "Cotton sarees × 20", "Total ₹20,000"], rows: [["Pickup", "Nashik 422001"], ["Delivery", "Surat 395003"], ["Product", "Cotton sarees × 20"], ["Invoice value", "₹20,000"], ["Sizes", "if written on it"]],
    steps: ["Tap Upload invoice", "Pick the invoice PDF, its photo, or a WhatsApp quotation screenshot", "Route, addresses, products, value and sizes are filled. Check and pick a transporter"], title: "One file fills the whole booking.", why: "The invoice already has everything, so you do not type it again." },
};

export default function HowTo({ kind, light }: { kind: keyof typeof DATA; light?: boolean }) {
  const [open, setOpen] = useState(false), [shift, setShift] = useState(0), ref = useRef<HTMLSpanElement>(null), hover = useRef(false), d = DATA[kind];
  // keep the card inside the screen: it hangs from the eye's right edge, and slides right when that would cut it off
  const show = (on: boolean) => { if (on && ref.current) { const r = ref.current.getBoundingClientRect(), w = Math.min(280, window.innerWidth * 0.8), left = r.right + 6 - w; setShift(left < 8 ? 8 - left : 0); } setOpen(on); };
  return (
    <span ref={ref} className={"ht" + (open ? " open" : "") + (light ? " light" : "")} onMouseEnter={() => { hover.current = true; show(true); }} onMouseLeave={() => { hover.current = false; show(false); }}>
      <button type="button" aria-label={"How it works: " + d.title} aria-expanded={open} onClick={(e) => { e.stopPropagation(); if (open && hover.current) { hover.current = false; return; } show(!open); }} onBlur={() => show(false)}><Eye size={15} />{!light && <span>How it works</span>}</button>
      {open && <span className="ht-pop" role="tooltip" style={{ right: -6 - shift }}>
        <span className="ht-stage" aria-hidden="true">
          <span className={"ht-src " + d.src}>{d.src === "pdf" && <em>PDF</em>}{d.lines.map((l, i) => <i key={l} className={d.src === "pdf" && i === 0 ? "h" : ""}>{l}</i>)}</span>
          <span className="ht-beam" />
          <span className="ht-out">{d.rows.map(([l, v], i) => <i key={l}><em>{l}</em>{v.includes("|") ? <u className="cells">{v.split("|").map((c, j) => <b key={j} style={{ animationDelay: 0.9 + i * 0.5 + j * 0.12 + "s" }}>{c}</b>)}</u> : <u><b style={{ animationDelay: 0.9 + i * 0.5 + "s" }}>{v}</b></u>}</i>)}</span>
        </span>
        <b>{d.title}</b><small>{d.why}</small><span className="ht-steps">{d.steps.map((t, i) => <span key={t}><i>{i + 1}</i>{t}</span>)}</span>
      </span>}
    </span>
  );
}
