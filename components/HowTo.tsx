"use client";
import { useRef, useState } from "react";
import { Eye } from "lucide-react";

// A small eye next to a time-saving feature. Hover (or tap on a phone) plays a short silent loop:
// what goes in on the left, what fills by itself on the right, and one line on why it is there.
const DATA = {
  address: { src: ["Rahul Sharma", "98230 55512", "Shop 14, MG Road", "Pune 411001"], rows: ["Name", "Mobile", "Address", "Pincode"], title: "Paste or upload. The form fills itself.", why: "An address from WhatsApp goes in as text or a screenshot. No typing, no wrong pincode." },
  dims: { src: ["132 x 89 x 81 cm", "99 x 61 x 76 cm", "79 x 48 x 49 cm", "Weight 417 kg"], rows: ["Box 1", "Box 2", "Box 3", "Weight"], title: "Every box size in one go.", why: "Paste the size list or its screenshot. Each line becomes a row and the chargeable weight is worked out." },
  invoice: { src: ["TAX INVOICE", "From · To", "Items · Value", "or a quotation"], rows: ["Pickup", "Delivery", "Products", "Value"], title: "One file starts the whole booking.", why: "An invoice PDF, photo or a WhatsApp quotation fills the route, addresses, products and sizes." },
} as const;

export default function HowTo({ kind, light }: { kind: keyof typeof DATA; light?: boolean }) {
  const [open, setOpen] = useState(false), [shift, setShift] = useState(0), ref = useRef<HTMLSpanElement>(null), d = DATA[kind];
  // keep the card inside the screen: it hangs from the eye's right edge, and slides right when that would cut it off
  const show = (on: boolean) => { if (on && ref.current) { const r = ref.current.getBoundingClientRect(), w = Math.min(248, window.innerWidth * 0.72), left = r.right + 6 - w; setShift(left < 8 ? 8 - left : 0); } setOpen(on); };
  return (
    <span ref={ref} className={"ht" + (open ? " open" : "") + (light ? " light" : "")} onMouseEnter={() => show(true)} onMouseLeave={() => show(false)}>
      <button type="button" aria-label={"See how it works: " + d.title} aria-expanded={open} onClick={(e) => { e.stopPropagation(); show(!open); }} onBlur={() => show(false)}><Eye size={15} /></button>
      {open && <span className="ht-pop" role="tooltip" style={{ right: -6 - shift }}>
        <span className="ht-stage" aria-hidden="true">
          <span className="ht-src">{d.src.map((l, i) => <i key={l} style={{ animationDelay: i * 0.12 + "s" }}>{l}</i>)}</span>
          <span className="ht-beam" />
          <span className="ht-out">{d.rows.map((l, i) => <i key={l}><em>{l}</em><u style={{ animationDelay: 1 + i * 0.35 + "s" }} /></i>)}</span>
        </span>
        <b>{d.title}</b><small>{d.why}</small>
      </span>}
    </span>
  );
}
