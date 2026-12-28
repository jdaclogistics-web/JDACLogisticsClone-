"use client";
import { useEffect, useRef, useState } from "react";
import { Download, Printer } from "lucide-react";
import { brand } from "@/lib/brand";
import { allPast, type Past } from "@/lib/samples";
import { DOCS, docImage, docPage, type DocBooking, type DocKind } from "@/lib/docs";
import { docKey } from "@/lib/desk";

// One short link per document: /d/?l=AWB.key (label), ?r= (LR copy), ?m= (manifest). Opening it downloads that one document straight away.
// It is separate from the tracking link on purpose: tracking is shared widely, documents are not.
// SAMPLE: the key is a hash; the server must issue a random key per booking and serve the real PDF.
const LET: Record<string, DocKind> = { l: "label", r: "lr", m: "manifest" };
export default function DocGet() {
  const [st, setSt] = useState<{ kind: DocKind; b: DocBooking } | "bad" | null>(null), once = useRef(false), base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  const save = async (kind: DocKind, b: DocBooking) => { const f = await docImage(kind, b); if (!f) return window.open(URL.createObjectURL(new Blob([docPage(kind, b)], { type: "text/html" })), "_blank"); const el = document.createElement("a"); el.href = URL.createObjectURL(f); el.download = f.name; el.click(); };
  useEffect(() => {
    const u = new URLSearchParams(window.location.search), k = Object.keys(LET).find((x) => u.get(x)); if (!k) return setSt("bad");
    const [awb, key] = (u.get(k) ?? "").split("."); let mine: Past[] = []; try { const d = JSON.parse(localStorage.getItem("jdac-booking-draft") ?? "{}"); if (Array.isArray(d.sess)) mine = d.sess; } catch {}
    const o = [...mine, ...allPast].find((x) => x.awb.toLowerCase() === (awb ?? "").toLowerCase()); if (!o || key !== docKey(o.awb)) return setSt("bad");
    const b: DocBooking = { awb: o.awb, no: o.no, date: o.date, carrier: o.carrier, mode: o.mode, cust: o.cust, from: o.from, to: o.to, kg: o.kg, boxes: o.boxes, invNo: o.invNo, value: o.value, eway: "", goods: "As per invoice", total: o.amount, pay: o.pay, cod: 0, franchise: "JDAC Franchise" };
    setSt({ kind: LET[k], b }); if (!once.current) { once.current = true; save(LET[k], b); }
  }, []);
  return (
    <div className="tk dg">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <header><img src={base + "/logo.png"} alt={brand.full} width={150} height={29} /><span>Shipping document</span></header>
      <main>{st === null ? null : st === "bad" ? <p className="msg bad">This document link is not valid. Ask your JDAC franchise to send it again.</p> : <section>
        <div className="top"><div><small>AWB {st.b.awb}</small><b>{DOCS[st.kind].full}</b></div></div>
        <p className="msg">Your download has started. If it did not, use the button below.</p>
        <div className="dg-acts"><button type="button" className="go" onClick={() => save(st.kind, st.b)}><Download size={16} />Download</button><button type="button" onClick={() => window.open(URL.createObjectURL(new Blob([docPage(st.kind, st.b)], { type: "text/html" })), "_blank")}><Printer size={16} />Print</button></div>
        <div className="paper"><iframe title={DOCS[st.kind].full} srcDoc={docPage(st.kind, st.b)} style={{ width: DOCS[st.kind].w + 40, height: DOCS[st.kind].h + 40 }} /></div>
        {st.kind === "label" && <small>Paste the shipping label on every box before pickup.</small>}
      </section>}</main>
      <footer>{brand.full} · Help: {brand.phone}</footer>
    </div>
  );
}
