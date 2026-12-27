"use client";
// Settings for the franchise login. Sample screen: the morning report choice is kept on this device, the rest is checked on screen and not sent anywhere until the API is connected.
import { useEffect, useState } from "react";
import Link from "next/link";
import { brand, partner } from "@/lib/brand";
import { FRANCHISE_MARGIN } from "./QuickBook";
import { useStore } from "./Store";

const KEY = "jdac-morning-report", TIMES = ["7:00 AM", "8:00 AM", "9:00 AM", "10:00 AM"];
const PREF = "jdac-print";

export default function Settings() {
  const s = useStore();
  const [pro, setPro] = useState({ owner: partner.name, shop: `JDAC Franchise ${partner.city}`, mobile: "", email: "", gst: "", address: "", pin: "" });
  const [rep, setRep] = useState({ on: true, time: "8:00 AM", email: "", whatsapp: true }), [print, setPrint] = useState("A4"), [pw, setPw] = useState({ old: "", a: "", b: "" });
  useEffect(() => { try { const v = localStorage.getItem(KEY); if (v) setRep(JSON.parse(v)); const p = localStorage.getItem(PREF); if (p) setPrint(p); } catch {} }, []);
  const saveRep = (v: typeof rep) => { setRep(v); try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} };
  const savePrint = (v: string) => { setPrint(v); try { localStorage.setItem(PREF, v); } catch {} };
  const set = (k: keyof typeof pro) => (e: { target: { value: string } }) => setPro({ ...pro, [k]: e.target.value });
  const saveProfile = () => { if (!pro.owner.trim() || !/^[6-9]\d{9}$/.test(pro.mobile)) return s.say("Enter the owner name and a 10-digit mobile number."); if (pro.email && !/^\S+@\S+\.\S+$/.test(pro.email)) return s.say("That email address does not look right."); s.say("Profile checked (sample: not saved to a server yet)."); };
  const savePw = () => { if (!pw.old) return s.say("Enter your current password."); if (pw.a.length < 8) return s.say("The new password needs at least 8 characters."); if (pw.a !== pw.b) return s.say("The two new passwords do not match."); setPw({ old: "", a: "", b: "" }); s.say("Password checked (sample: login is not connected yet)."); };
  return (
    <div className="cu pk st">
      <div className="cu-head"><div><h1>Settings</h1><p>Your franchise profile, password, morning report and printing.</p></div></div>

      <section className="st-card"><header><h2>Franchise profile</h2><p>Franchise ID {partner.id} · {partner.role} · {partner.city}</p></header>
        <div className="wh-form">
          <label className="wide">Owner name<input value={pro.owner} onChange={set("owner")} /></label><label className="wide">Franchise name<input value={pro.shop} onChange={set("shop")} /></label>
          <label>Mobile number<input value={pro.mobile} onChange={(e) => set("mobile")({ target: { value: e.target.value.replace(/\D/g, "").slice(0, 10) } })} inputMode="numeric" placeholder="10 digits" /></label>
          <label>Email<input value={pro.email} onChange={set("email")} type="email" placeholder="name@example.com" /></label>
          <label>GSTIN (optional)<input value={pro.gst} onChange={(e) => set("gst")({ target: { value: e.target.value.toUpperCase().slice(0, 15) } })} placeholder="15 characters" /></label>
          <label>Pincode<input value={pro.pin} onChange={(e) => set("pin")({ target: { value: e.target.value.replace(/\D/g, "").slice(0, 6) } })} inputMode="numeric" /></label>
          <label className="full">Store address<input value={pro.address} onChange={set("address")} placeholder="Shop no., building, road, area" /></label>
          <div className="acts"><button type="button" className="cu-add" onClick={saveProfile}>Save profile</button><small>Bank account is under <Link href="/onboarding-settings">Bank details</Link>. Staff logins are under <Link href="/staff">Staff</Link>.</small></div>
        </div></section>

      <section className="st-card"><header><h2>Morning report</h2><p>A daily summary of pickups booked, picked up and pending, with how old each pending one is.</p></header>
        <div className="wh-form">
          <label className="st-check wide"><input type="checkbox" checked={rep.on} onChange={(e) => saveRep({ ...rep, on: e.target.checked })} /><span>Send me the morning report every day</span></label>
          <label>Time<select value={rep.time} disabled={!rep.on} onChange={(e) => saveRep({ ...rep, time: e.target.value })}>{TIMES.map((t) => <option key={t}>{t}</option>)}</select></label>
          <label>Email it to<input value={rep.email} disabled={!rep.on} onChange={(e) => saveRep({ ...rep, email: e.target.value })} type="email" placeholder="Your login email" /></label>
          <label className="st-check wide"><input type="checkbox" checked={rep.whatsapp} disabled={!rep.on} onChange={(e) => saveRep({ ...rep, whatsapp: e.target.checked })} /><span>Also send it on WhatsApp</span></label>
          <div className="acts"><small>Your choice is kept on this device. Sending starts when JDAC&apos;s mail server is connected.</small></div>
        </div></section>

      <section className="st-card"><header><h2>Quotation and booking</h2><p>These are set by JDAC and are the same for every franchise.</p></header>
        <dl className="st-facts">
          <div><dt>Contact number on quotations</dt><dd>{brand.phone || "Not set"}</dd></div>
          <div><dt>Your earning on freight</dt><dd>{FRANCHISE_MARGIN * 100}%</dd></div>
          <div><dt>Markup you can add</dt><dd>−5% to +30%</dd></div>
          <div><dt>E-way bill required from</dt><dd>₹50,000 invoice value</dd></div>
        </dl></section>

      <section className="st-card"><header><h2>Label printing</h2><p>The paper your label, LR copy and manifest are made for.</p></header>
        <div className="st-seg" role="group" aria-label="Printer">{[["A4", "A4 sheet"], ["A5", "A5 sheet"], ["Thermal", "Thermal 4 × 6"]].map(([k, l]) => <button type="button" key={k} className={print === k ? "on" : ""} aria-pressed={print === k} onClick={() => savePrint(k)}>{l}</button>)}</div></section>

      <section className="st-card"><header><h2>Change password</h2><p>Use at least 8 characters.</p></header>
        <div className="wh-form">
          <label className="wide">Current password<input type="password" autoComplete="current-password" value={pw.old} onChange={(e) => setPw({ ...pw, old: e.target.value })} /></label><span className="wide" />
          <label className="wide">New password<input type="password" autoComplete="new-password" value={pw.a} onChange={(e) => setPw({ ...pw, a: e.target.value })} /></label>
          <label className="wide">New password again<input type="password" autoComplete="new-password" value={pw.b} onChange={(e) => setPw({ ...pw, b: e.target.value })} /></label>
          <div className="acts"><button type="button" className="cu-add" onClick={savePw}>Change password</button><button type="button" className="cu-add ghost" onClick={() => s.sample("Log out")}>Log out</button></div>
        </div></section>
    </div>
  );
}
