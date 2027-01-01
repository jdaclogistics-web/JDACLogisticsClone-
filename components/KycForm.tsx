"use client";
import { useEffect, useState } from "react";
import { Check, FileUp, ShieldCheck } from "lucide-react";
import { brand } from "@/lib/brand";
import { kycRows, kycCode } from "@/lib/desk";

// Public customer KYC page, opened from the link a franchise sends. No login.
// SAMPLE ONLY: nothing is uploaded or saved here. The server must (1) issue the link token, (2) send and check the OTP,
// (3) store the ID masked and the file encrypted, (4) record the consent with date, time and IP.
// The terms below are a plain-language draft. They MUST be reviewed by JDAC's lawyer before going live.
const IDS: [string, string, RegExp, string][] = [
  ["Aadhaar card", "12 digits", /^\d{12}$/, "numeric"], ["Driving licence", "As printed on the licence", /^[A-Z0-9 -]{8,20}$/i, "text"],
  ["PAN card", "10 characters, e.g. ABCDE1234F", /^[A-Z]{5}\d{4}[A-Z]$/i, "text"], ["Voter ID", "As printed on the card", /^[A-Z0-9]{8,12}$/i, "text"],
];
const TERMS: [string, string][] = [
  ["JDAC is a booking platform only", "JDAC Logistics is an aggregator. It owns no vehicles or warehouses for carriage. JDAC and its franchise act only as your booking agent: they take your booking and arrange the pickup with the transporter you choose. The contract of carriage is between you and that transporter."],
  ["You are responsible for what is inside the box", "You pack and seal the shipment yourself. You confirm that the goods inside match the invoice in description, quantity and value. JDAC and its franchise do not open, check, count or verify the contents and cannot be held responsible for a mismatch, short quantity or wrong item."],
  ["Lawful goods and true documents", "You confirm the goods are yours to send, are legal to transport and are not on the transporter's banned or restricted list, and that the invoice, declared value, weight and e-way bill you give are true. Any penalty, seizure or tax demand arising from wrong goods or documents is yours to bear."],
  ["Carriage is by the transporter", "Pickup, transit and delivery are done by the transporter under its own terms, docket (LR/AWB) and liability limits. Claims for loss, damage, shortage or delay are decided and paid by the transporter. JDAC will help you raise and follow up the claim but is not liable for it."],
  ["Charges", "Freight is charged on the higher of actual and volumetric weight as measured by the transporter. Extra charges raised by the transporter (re-weighing, re-delivery, demurrage, return) are payable by you."],
  ["Insurance", "Goods travel at owner's risk unless you buy transit insurance at the time of booking."],
  ["Your KYC", "Your ID is collected to verify you as the sender, as transporters and the law require. It is used only for this purpose and is shared with the transporter or authorities only when required."],
];
export default function KycForm() {
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  const [who, setWho] = useState<{ name: string; mobile: string } | null>(null), [ready, setReady] = useState(false);
  const [id, setId] = useState(0), [num, setNum] = useState(""), [file, setFile] = useState(""), [agree, setAgree] = useState(false), [sent, setSent] = useState(false), [otp, setOtp] = useState(""), [err, setErr] = useState(""), [done, setDone] = useState(false), [kind, setKind] = useState<"Individual" | "Company">("Individual"), [gst, setGst] = useState(""), [gstFile, setGstFile] = useState("");
  useEffect(() => { const c = new URLSearchParams(window.location.search).get("c") ?? ""; const r = kycRows.find((x) => kycCode(x.c.mobile) === c); if (r) setWho({ name: r.c.company, mobile: r.c.mobile }); else if (c) setWho({ name: "", mobile: "" }); setReady(true); }, []);
  const mask = (m: string) => (m ? "+91 ••••• ••" + m.slice(-3) : "your registered mobile");
  const check = () => (kind === "Company" && !/^\d{2}[A-Z]{5}\d{4}[A-Z][0-9A-Z]Z[0-9A-Z]$/.test(gst.trim()) ? "Enter the company's 15-character GSTIN." : kind === "Company" && !gstFile ? "Upload the GST certificate. It is compulsory for a company." : !IDS[id][2].test(num.trim().replace(/\s/g, "")) ? `Enter a valid ${IDS[id][0]} number.` : !file ? "Upload a clear photo or PDF of the ID." : !agree ? "Please read and accept the terms." : "");
  const send = () => { const e = check(); setErr(e); if (!e) setSent(true); };
  const submit = () => { if (otp !== "123456") return setErr("That OTP is not right. In this sample the OTP is 123456."); setErr(""); setDone(true); };
  return (
    <div className="tk kf">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <header><img src={base + "/logo.png"} alt={brand.full} width={150} height={29} /><span>Customer KYC</span></header>
      <main>
        {!ready ? null : !who ? <p className="msg bad">This KYC link is not valid. Please ask your JDAC franchise to send it again.</p> : done ? <section className="ok"><i><Check size={26} strokeWidth={3} /></i><h1>KYC submitted</h1><p>Thank you{who.name ? ", " + who.name : ""}. Your ID will be checked and your JDAC franchise will be informed. You do not need to do anything else.</p></section> : <section>
          <div><h1>Complete your KYC</h1><p>{who.name ? <><b>{who.name}</b> · </> : null}{kind === "Company" ? "GST certificate and one ID of the owner." : "One ID is enough."} It takes about a minute and is needed only once.</p></div>
          <div className="kf-kind" role="group" aria-label="Who is booking">{(["Individual", "Company"] as const).map((k) => <button type="button" key={k} className={kind === k ? "on" : ""} aria-pressed={kind === k} onClick={() => { setKind(k); setErr(""); }}><b>{k}</b><small>{k === "Individual" ? "Any one ID" : "GST certificate + one ID"}</small></button>)}</div>
          {kind === "Company" && <>
            <label>Company GSTIN <i className="req">compulsory</i><input value={gst} autoComplete="off" placeholder="15 characters, e.g. 27ABCDE1234F1Z5" onChange={(e) => setGst(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 15))} /></label>
            <label className={gstFile ? "up has" : "up"}><input type="file" accept="image/*,application/pdf" hidden onChange={(e) => setGstFile(e.target.files?.[0]?.name ?? "")} />{gstFile ? <Check size={18} /> : <FileUp size={18} />}<span><b>{gstFile ? "GST certificate attached" : "Upload GST certificate"}</b><small>{gstFile || "Photo or PDF of the registration certificate"}</small></span></label>
            <p className="kf-sub">ID of the owner or authorised person</p>
          </>}
          <div className="kf-ids" role="group" aria-label="Choose one ID">{IDS.map((x, i) => <button type="button" key={x[0]} className={id === i ? "on" : ""} aria-pressed={id === i} onClick={() => { setId(i); setNum(""); setErr(""); }}>{x[0]}</button>)}</div>
          <label>{IDS[id][0]} number<input value={num} inputMode={IDS[id][3] === "numeric" ? "numeric" : "text"} autoComplete="off" placeholder={IDS[id][1]} onChange={(e) => setNum(id === 0 ? e.target.value.replace(/\D/g, "").slice(0, 12) : e.target.value.toUpperCase().slice(0, 20))} /></label>
          <label className={file ? "up has" : "up"}><input type="file" accept="image/*,application/pdf" hidden onChange={(e) => setFile(e.target.files?.[0]?.name ?? "")} />{file ? <Check size={18} /> : <FileUp size={18} />}<span><b>{file ? "ID attached" : `Upload ${IDS[id][0]}`}</b><small>{file || "Clear photo or PDF · front side is enough"}</small></span></label>
          <details className="kf-terms" open><summary>Terms of booking through JDAC</summary><ol>{TERMS.map(([h, t]) => <li key={h}><b>{h}.</b> {t}</li>)}</ol></details>
          <label className="kf-agree"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} /><span>I have read and accept these terms, and I confirm the ID belongs to me or my business.</span></label>
          {sent && <label>OTP sent to {mask(who.mobile)}<input value={otp} inputMode="numeric" autoComplete="one-time-code" placeholder="6-digit OTP" onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))} /></label>}
          {err && <p className="msg bad" role="alert">{err}</p>}
          {sent ? <button type="button" className="go" disabled={otp.length !== 6} onClick={submit}><ShieldCheck size={17} />Verify and submit KYC</button> : <button type="button" className="go" onClick={send}>Send OTP to confirm</button>}
          <p className="kf-safe"><ShieldCheck size={13} />Your ID is used only to verify you as the sender.</p>
        </section>}
      </main>
      <footer>{brand.full} · Help: {brand.phone}</footer>
    </div>
  );
}
