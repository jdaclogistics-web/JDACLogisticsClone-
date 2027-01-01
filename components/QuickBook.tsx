"use client";
import Link from "next/link";
import { Fragment, useEffect, useRef, useState, useMemo } from "react";
import { Pencil, ImageUp, Mail, Paperclip, Link2, Percent, MessageCircle, Lock, Bus, Camera, Check, ChevronDown, Copy, ChevronRight, CircleCheck, ClipboardList, Clock, FileUp, MapPin, Minus, Package, Plane, Plus, Printer, ScrollText, Search, Send, SlidersHorizontal, Sparkles, Star, Tag, TrainFront, Truck, X, ClipboardPaste } from "lucide-react";
import { cities, money, sellers } from "@/lib/data";
import { allBook, allPast, bookOf, dayText, pastOf, stores, type BookAddr, type Past } from "@/lib/samples";
import { fullName, idLine, transporterId, transporters } from "@/lib/transporters";
import Modal from "./Modal";
import { lookupPin } from "@/lib/pin";
import { readCard } from "@/lib/card";
import { COMMON, remember, shelf } from "@/lib/products";
import HowTo from "@/components/HowTo";
import { parseShipment, pastedImage, shotText, type Shipment } from "@/lib/shot";
import { readInvoice as readInvoiceFile, type Invoice, type InvParty } from "@/lib/invoice";
import { DOCS, docPage, type DocBooking, type DocKind } from "@/lib/docs";
import { brand, partner } from "@/lib/brand";
import { emailHtml } from "@/lib/emailer";
import { docUrl, shipUrl, trackUrl, kycRows, kycUrl, kycAsk } from "@/lib/desk";
import { useBase } from "@/lib/useBase";
import { useStore } from "./Store";

// Franchise booking, built on the same "Check freight" card as the Compare Transporters page:
// customer → pickup / delivery → weight + boxes → dimensions / services → prices → book.
// Everything here is sample data. Connect customer search, places, rates, invoice reading and booking to your API.

type City = { city: string; state: string; pin: string };
type Addr = { name: string; phone: string; address: string; address2?: string; landmark?: string; email?: string; gstin?: string; pin: string; city: string };
type Cust = { name: string; mobile: string; email?: string; city?: string; pin?: string };
type Saved = Addr & { label: string; uses?: number; last?: string; kind?: "pickup" | "delivery" | "store"; owner?: string };
// Carrier APIs limit each address line. Sample limit; set it to the real API limit.
const ADDR_MAX = 50;
type Row = { l: string; b: string; h: string; q: number };
type Unit = "CM" | "IN" | "FT";
const EWAY_FROM = 50000; // from this invoice value an e-way bill is required; below it the number is optional. It does NOT block the booking: it can be added afterwards.
// If a transporter API refuses a booking without it, make it compulsory here for that transporter.
const DRAFT = "jdac-booking-draft";
const noCard = { name: "", address: "", address2: "", pin: "", city: "" };
const noAddr: Addr = { name: "", phone: "", address: "", pin: "", city: "" };
const blank = { invNo: "", ord: "", value: "", eway: "", cod: "" };
type ShipOne = { name: string; mobile: string; email: string; gst: string; addr: CardAddr; have?: string };
type Shipper = (ShipOne & { like: string[]; alt?: ShipOne }) | null;
type CardAddr = { name: string; address: string; address2: string; pin: string; city: string } | null;
type Item = { name: string; qty: string; hsn: string; rate: string };
const sumItems = (list: Item[]) => list.reduce((n, x) => n + (+x.qty || 0) * (+x.rate || 0), 0);
const oneItem: Item[] = [{ name: "", qty: "1", hsn: "", rate: "" }];
const noSvc = { cod: false, appt: false, pack: false };
// Insurance: owner risk (no charge), carrier risk, or a third-party policy. Rates here are samples.
// Franchise price control: the franchise may give up to 5% off or add up to 30% on the freight. The markup is the franchise's own extra earning.
const MARKUP_MIN = -5, MARKUP_MAX = 30;
const INS = { owner: "Owner", carrier: "Carrier", third: "Third party" } as const;
// Freight mode. Default is pay after pickup; prepaid gets a discount; to-pay adds the to-pay charge from Other Charges Master (sample value here).
const PAY = { prepaid: "Prepaid", later: "Pay after pickup", topay: "To pay" } as const, PREPAID_DISCOUNT = 0.05, TO_PAY_CHARGE = 200; // to-pay charge: sample minimum, the real figure comes per transporter from the vendor panel
const TO_CM: Record<Unit, number> = { CM: 1, IN: 2.54, FT: 30.48 };
// Franchise earns 1% of the freight for now (franchise staff are on payroll). The percentage will be set from the admin panel.
export const FRANCHISE_MARGIN = 0.01;
const PACK_PER_KG = 10, FLOOR_PER_KG = 1, VOL_DIVISOR = 4500;
// Volumetric weight = L × B × H (cm) ÷ divisor. JDAC's rule: courier ÷5000 (CFT 5), cargo ÷4500 (CFT 6), dense ÷2700 (CFT 10). Prices in this sample use the cargo figure.
// This is the ONLY place the rule lives: every price, tile and summary reads the charged weight from divisorOf().
const VOL_MODES: [string, number][] = [["Cargo", 4500], ["Dense cargo", 2700], ["Courier · Air", 5000]];
const DENSE_IDS: string[] = []; // no dense carrier in this sample. On the live panel each carrier's divisor comes from the vendor workspace.
const divisorOf = (c: { id: string; mode: string }) => (c.mode === "courier" || c.mode === "air" ? 5000 : DENSE_IDS.includes(c.id) ? 2700 : VOL_DIVISOR);

// Sample per-kg rates by mode. Icons and order follow the JDAC brand guide.
export const modes = [
  { id: "surface", name: "Smart Surface", label: "Surface", icon: Truck, color: "#F05A25", kg: 12.4, rank: 4, days: ["1–2 days", "3–5 days", "5–7 days"], badge: "Door to door", door: [true, true] },
  { id: "rail", name: "Smart Rail", label: "Rail", icon: TrainFront, color: "#16A37B", kg: 11.5, rank: 5, days: ["2–3 days", "3–5 days", "4–7 days"], badge: "Station to station", door: [false, false] },
  { id: "bus", name: "Smart Bus", label: "Bus", icon: Bus, color: "#7C3AED", kg: 14, rank: 2, days: ["Same day", "Next day", "2–3 days"], badge: "Overnight", door: [false, false] },
  { id: "courier", name: "Smart Courier", label: "Courier", icon: Package, color: "#3B82F6", kg: 22, rank: 3, days: ["1 day", "2 days", "3–4 days"], badge: "Single box", door: [true, true] },
  { id: "air", name: "Smart Air", label: "Air", icon: Plane, color: "#0284C7", kg: 85, rank: 1, days: ["Same day", "Next day", "1–2 days"], badge: "Express", door: [true, true] },
];

// Transporters shown to the franchise: for now only the ten that have a Transporter ID on file (lib/transporters.ts), so every choice has its ID.
// Per-kg rates, door pickup / delivery and days are samples until the rate API is connected.
export const carriers = [
  { id: "ekart", name: "Ekart LTL", mode: "surface", badge: "National brand", star: true, kg: 14.6, rank: 6, days: ["1–2 days", "3–5 days", "5–7 days"], door: [true, true] },
  { id: "dpworld", name: "DP World", mode: "surface", badge: "Direct contract", star: true, kg: 14.9, rank: 6, days: ["1–2 days", "3–5 days", "4–7 days"], door: [false, true] },
  { id: "delhivery", name: "Delhivery", mode: "surface", badge: "National brand", star: true, kg: 15.4, rank: 5, days: ["1–2 days", "3–4 days", "4–6 days"], door: [true, true] },
  { id: "gati", name: "Gati", mode: "surface", badge: "National brand", star: true, kg: 15.71, rank: 7, days: ["1–2 days", "3–5 days", "5–7 days"], door: [true, true] },
  { id: "xb", name: "XB", mode: "surface", badge: "National brand", star: true, kg: 16.1, rank: 5, days: ["1–2 days", "3–4 days", "4–6 days"], door: [true, true] },
  { id: "tciexpress", name: "TCI Express", mode: "surface", badge: "National brand", star: true, kg: 16.6, rank: 4, days: ["1–2 days", "2–4 days", "3–5 days"], door: [true, false] },
  { id: "movin", name: "Movin", mode: "surface", badge: "Express", star: true, kg: 17.4, rank: 3, days: ["1 day", "2–3 days", "3–4 days"], door: [true, true] },
  { id: "dtdc", name: "DTDC", mode: "courier", badge: "Single box", star: true, kg: 21, rank: 3, days: ["1 day", "2 days", "3–4 days"], door: [true, true] },
  { id: "ecom", name: "ECOM", mode: "courier", badge: "Single box", star: false, kg: 22, rank: 3, days: ["1 day", "2 days", "3–4 days"], door: [true, true] },
  { id: "bluedart", name: "Bluedart", mode: "air", badge: "Express", star: true, kg: 85, rank: 1, days: ["Next day", "Next day", "1–2 days"], door: [true, true] },
];
// Sample: which transporters pack the goods, and which deliver above the ground floor.
// To pay is offered only by transporters that have switched it on in their vendor panel (sample list until that flag comes from the API).
const TOPAY = ["delhivery", "movin"]; // sample: the real list comes from the vendor panel API
// To pay is for B2B (cargo) shipments only, and only with transporters that offer it in the vendor panel. Courier (B2C) never has it.
const canToPay = (c: { id: string; mode: string }) => c.mode !== "courier" && TOPAY.includes(c.id);
const PACKERS = ["delhivery", "gati", "movin"], FLOORS = ["delhivery", "gati", "movin", "tciexpress", "bluedart"];
const GST = 0.18, rupee = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

export default function QuickBook() {
  const s = useStore(), file = useRef<HTMLInputElement>(null), bookRef = useRef<HTMLDivElement>(null), doneRef = useRef<HTMLDivElement>(null), payRef = useRef<HTMLDivElement>(null);
  const [cust, setCust] = useState<Cust | null>(null), [find, setFind] = useState(""), [listOpen, setListOpen] = useState(false), [adding, setAdding] = useState(false), [hist, setHist] = useState(false), [nu, setNu] = useState({ name: "", mobile: "", email: "", gst: "" });
  const [from, setFrom] = useState<City | null>(null), [to, setTo] = useState<City | null>(null), [q, setQ] = useState("");
  const [sheet, setSheet] = useState<"" | "from" | "to" | "dims" | "svc">(""), [edit, setEdit] = useState<"" | "kg" | "boxes">("");
  const [kg, setKg] = useState(100), [unit, setUnit] = useState<Unit>("CM"), [rows, setRows] = useState<Row[]>([{ l: "", b: "", h: "", q: 5 }]), [svc, setSvc] = useState(noSvc), [pay, setPay] = useState<keyof typeof PAY>("later"), [floors, setFloors] = useState(0), [ins, setIns] = useState<keyof typeof INS>("owner"), [markup, setMarkup] = useState(0);
  const [sort, setSort] = useState("cheap"), [filter, setFilter] = useState("all"), [pick, setPick] = useState(""), [open, setOpen] = useState(""), [stage, setStage] = useState<"" | "pay" | "sent">(""), [paid, setPaid] = useState(""), [quote, setQuote] = useState(false), [qsel, setQsel] = useState<string[] | null>(null), [copied, setCopied] = useState("");
  const [f, setF] = useState(blank), [items, setItems] = useState<Item[]>(oneItem), [pk, setPk] = useState(noAddr), [dl, setDl] = useState(noAddr), [fromInvoice, setFromInvoice] = useState(false), [miss, setMiss] = useState({ kg: false, boxes: false }), [invOpen, setInvOpen] = useState(false), [done, setDone] = useState(false), [pkNew, setPkNew] = useState(false), [dlNew, setDlNew] = useState(false), [pend, setPend] = useState({ pk: false, dl: false }), [adrQ, setAdrQ] = useState({ pk: "", dl: "" }), [invCo, setInvCo] = useState({ pk: "", dl: "" }), [morePk, setMorePk] = useState<Saved[]>([]), [moreDl, setMoreDl] = useState<Saved[]>([]);
  const [view, setView] = useState<"prices" | "orders">("prices"), [hq, setHq] = useState(""), [hroute, setHroute] = useState(""), [hshow, setHshow] = useState(8), [stars, setStars] = useState<Record<string, number>>({}), [docs, setDocs] = useState(""), [sess, setSess] = useState<Past[]>([]), [awb, setAwb] = useState(""), [seq, setSeq] = useState(101), [shot, setShot] = useState<{ at: string; pct: number } | null>(null), [pickSrc, setPickSrc] = useState(false), [goodsAt, setGoodsAt] = useState(-1), [pbox, setPbox] = useState(false), [swap, setSwap] = useState<{ name: string; adr: Addr } | null>(null);
  // Documents attached to the booking: goods invoice, e-way bill and shipment photos. All optional. Kept in the browser here; the server must store them against the AWB.
  type Att = { name: string; url: string; img: boolean };
  const [att, setAtt] = useState<{ inv: Att[]; eway: Att[]; photos: Att[] }>({ inv: [], eway: [], photos: [] }), [docsKept, setDocsKept] = useState<{ inv: Att[]; eway: Att[]; photos: Att[] } | null>(null);
  const mkAtt = (x: File): Att => ({ name: x.name || "Pasted image", url: URL.createObjectURL(x), img: x.type.startsWith("image/") });
  const addAtt = (k: "inv" | "eway" | "photos", list?: FileList | null) => { const fs = [...(list ?? [])]; if (!fs.length) return; setAtt((a) => ({ ...a, [k]: k === "photos" ? [...a.photos, ...fs.map(mkAtt)].slice(0, 12) : [mkAtt(fs[0])] })); };
  const dropAtt = (k: "inv" | "eway" | "photos", i: number) => setAtt((a) => ({ ...a, [k]: a[k].filter((_, n) => n !== i) }));
  const [invScan, setInvScan] = useState(-1), [inv, setInv] = useState<Invoice | null>(null), [invMore, setInvMore] = useState(false), [invShow, setInvShow] = useState<"auto" | "open" | "closed">("auto");
  const cardFile = useRef<HTMLInputElement>(null), [scan, setScan] = useState(-1), [cardAddr, setCardAddr] = useState<CardAddr>(null), [ewayLater, setEwayLater] = useState(false), [shipper, setShipper] = useState<Shipper>(null), [invMatch, setInvMatch] = useState(""), [idsOpen, setIdsOpen] = useState(false), [mailBox, setMailBox] = useState<{ subject: string; body: string; src: string; q?: boolean } | null>(null), [mailTo, setMailTo] = useState(""), [added, setAdded] = useState<Cust[]>([]), [idQ, setIdQ] = useState("");
  const pasteRef = useRef<(f?: File) => void>(() => {});
  useEffect(() => { const on = (e: ClipboardEvent) => { if ((e.target as Element | null)?.closest?.(".nb-shot")) return; /* a screenshot pasted into an address or dimensions box is not an invoice */ const f = Array.from(e.clipboardData?.files ?? []).find((x) => x.type.startsWith("image/") || x.type === "application/pdf"); if (f) { e.preventDefault(); pasteRef.current(f); } }; window.addEventListener("paste", on); return () => window.removeEventListener("paste", on); }, []);
  const base = useBase();
  const [otp, setOtp] = useState<{ sent: boolean; code: string }>({ sent: false, code: "" }), [viaWallet, setViaWallet] = useState(false);
  const [mkOpen, setMkOpen] = useState(false), [aadhaar, setAadhaar] = useState("");
  const [qSent, setQSent] = useState<{ at: string; via: string } | null>(null);
  const sentNow = (via: string) => setQSent({ at: new Date().toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }), via });
  const [adrOpen, setAdrOpen] = useState({ pk: false, dl: false }), [adrTab, setAdrTab] = useState({ pk: "", dl: "" });
  // Opened from the dashboard rate check: /create-order?from=PIN&to=PIN&kg=..&boxes=.. arrives with the route and weight filled.
  // The booking in hand is kept on this device, so leaving the page (to copy a transporter ID, check an order…) and coming back loses nothing.
  const [loaded, setLoaded] = useState(false), [kept, setKept] = useState(false);
  useEffect(() => {
    const fresh = /[?&](from|to|cust|kg)=/.test(window.location.search);
    try {
      const d = JSON.parse(localStorage.getItem(DRAFT) ?? "null");
      if (d) {
        if (d.sess) setSess(d.sess); if (d.morePk) setMorePk(d.morePk); if (d.moreDl) setMoreDl(d.moreDl); if (d.seq) setSeq(d.seq); if (d.stars) setStars(d.stars); if (d.added) setAdded(d.added);
        if (d.form && !fresh) { const x = d.form;
          setCust(x.cust); setFrom(x.from); setTo(x.to); setKg(x.kg); setUnit(d.dv === 2 ? x.unit : "CM"); setRows(d.dv === 2 ? x.rows : [{ l: "", b: "", h: "", q: Math.max(1, (x.rows as { q: number }[]).reduce((n, r) => n + (r.q || 0), 0)) }]); setSvc(x.svc); setPay(x.pay); setFloors(x.floors); setIns(x.ins); setMarkup(x.markup); setQSent(x.qSent ?? null); setPick(x.pick); setF(x.f); setItems(x.items); setPk(x.pk); setDl(x.dl);
          setFromInvoice(x.fromInvoice); setMiss(x.miss); setPend(x.pend); setInvCo(x.invCo); setInv(x.inv); setEwayLater(x.ewayLater); setStage(x.stage === "pay" ? "pay" : ""); setQsel(x.qsel ?? null); setShipper(x.shipper ?? null); setInvOpen(!!x.fromInvoice);
          setKept(!!(x.cust || x.from || x.to || x.pick)); }
      }
    } catch {}
    setLoaded(true);
    const q = new URLSearchParams(window.location.search), a = cities.find((c) => c.pin === q.get("from")), b = cities.find((c) => c.pin === q.get("to")), w = +(q.get("kg") ?? 0), n = +(q.get("boxes") ?? 0);
    const who = sellers.find((x) => x.mobile === q.get("cust")); if (who) choose(who);
    if (a) setFrom(a); if (b) setTo(b); if (w > 0) setKg(Math.round(w)); const u = q.get("u") as Unit | null; if (u && TO_CM[u]) setUnit(u);
    if (n > 0) setRows([{ l: q.get("l") ?? "", b: q.get("b") ?? "", h: q.get("h") ?? "", q: Math.round(n) }]);
  }, []);
  const set = (k: keyof typeof blank) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  useEffect(() => {
    if (!loaded) return;
    const form = done ? null : { cust, from, to, kg, unit, rows, svc, pay, floors, ins, markup, qSent, pick, f, items, pk, dl, fromInvoice, miss, pend, invCo, inv: inv ? { ...inv, raw: "" } : null, ewayLater, stage, qsel, shipper };
    try { localStorage.setItem(DRAFT, JSON.stringify({ dv: 2, form, sess, morePk, moreDl, seq, stars, added })); } catch {}
  }, [loaded, done, cust, from, to, kg, unit, rows, svc, pay, floors, ins, markup, qSent, pick, f, items, pk, dl, fromInvoice, miss, pend, invCo, inv, ewayLater, stage, qsel, shipper, sess, morePk, moreDl, seq, stars, added]); // eslint-disable-line react-hooks/exhaustive-deps

  const boxes = rows.reduce((t, r) => t + r.q, 0);
  // Carrier rate APIs accept centimetres only. Whatever unit the agent types in, send THIS list to the rate API: every side converted to cm.
  const cm = (v: string) => Math.round((+v || 0) * TO_CM[unit] * 10) / 10;
  const apiBoxes = rows.map((r) => ({ length_cm: cm(r.l), breadth_cm: cm(r.b), height_cm: cm(r.h), qty: r.q }));
  const vol = Math.round(rows.reduce((t, r) => t + ((+r.l || 0) * (+r.b || 0) * (+r.h || 0) * TO_CM[unit] ** 3 * r.q) / VOL_DIVISOR, 0) * 100) / 100, bill = Math.ceil(Math.max(kg, vol) - 1e-9);
  const zone = from && to ? (from.city === to.city ? 0 : from.state === to.state ? 1 : 2) : 2, value = +f.value || 0;
  const extras: [string, number][] = [];
  if (svc.cod) extras.push(["COD handling", Math.max(40, Math.round(value * 0.02))]);
  if (svc.appt) extras.push(["Appointment delivery", 150]);
  if (ins === "carrier") extras.push(["Carrier insurance", Math.max(25, Math.round(value * 0.005))]);
  if (ins === "third") extras.push(["Third-party insurance", Math.max(100, Math.round(value * 0.01))]);
  if (pay === "topay") extras.push(["To-pay charge", TO_PAY_CHARGE]);
  // Packaging and floor delivery are done by the transporter (the vendor), not by a booking-only franchise: the charge goes to the transporter and
  // only transporters that offer the service are listed. A franchise that is also a pickup / delivery agency would appear here as a vendor later.
  const mine: [string, number][] = [];
  const flat = extras.reduce((n, x) => n + x[1], 0), own = mine.reduce((n, x) => n + x[1], 0);
  // charged weight for one transporter: the higher of actual and its own volumetric weight, rounded up to a full kg
  const volOf = (d: number) => Math.round(((vol * VOL_DIVISOR) / d) * 100) / 100, billOf = (c: { id: string; mode: string }) => Math.ceil(Math.max(kg, volOf(divisorOf(c))) - 1e-9);
  const all = carriers.filter((c) => (c.mode !== "courier" || boxes === 1) && (!svc.pack || PACKERS.includes(c.id)) && (!floors || FLOORS.includes(c.id)) && (pay !== "topay" || canToPay(c))).map((c) => {
    const wt = billOf(c), byKg: [string, number][] = [...(svc.pack ? [[`Packaging by transporter · ₹${PACK_PER_KG}/kg`, PACK_PER_KG * wt] as [string, number]] : []), ...(floors ? [[`Floor delivery by transporter · ${floors} × ₹${FLOOR_PER_KG}/kg`, FLOOR_PER_KG * wt * floors] as [string, number]] : [])], fees = flat + byKg.reduce((n, x) => n + x[1], 0);
    const m = modes.find((x) => x.id === c.mode)!, list = Math.round(c.kg * wt * [0.7, 0.85, 1][zone]), up = Math.round((list * markup) / 100), off = pay === "prepaid" ? Math.round((list + up) * PREPAID_DISCOUNT) : 0, freight = list + up - off;
    const lines: [string, number][] = [["Base freight", list / (1 + GST)], ["GST 18% (included)", list - list / (1 + GST)], ...(up ? [[`Your markup ${markup > 0 ? "+" : ""}${markup}%`, up] as [string, number]] : []), ...(off ? [[`Prepaid discount ${PREPAID_DISCOUNT * 100}%`, -off] as [string, number]] : []), ...extras, ...byKg, ...mine];
    return { ...c, wt, div: divisorOf(c), icon: m.icon, color: m.color, label: m.label, off0: Math.round((list + up) * PREPAID_DISCOUNT), total: freight + fees + own, due: freight + fees - up, pre: freight + fees + own - (off ? 0 : Math.round((list + up) * PREPAID_DISCOUNT)), earn: Math.round(list * FRANCHISE_MARGIN) + up + own, eta: c.days[zone], lines };
  });
  // Transporter rating = average of the stars this franchise gave on delivered shipments (including ones rated in this session), with the count.
  const rated = [...sess, ...allPast].reduce<Record<string, [number, number]>>((m, o) => { const v = stars[o.awb] ?? o.rating; if (v) { const x = m[o.carrier] ?? [0, 0]; m[o.carrier] = [x[0] + v, x[1] + 1]; } return m; }, {});
  const sorted = [...all].sort((a, b) => (sort === "cheap" ? a.total - b.total : a.rank - b.rank)), cheapest = [...all].sort((a, b) => a.total - b.total)[0]?.id;
  const shown = sorted.filter((r) => filter === "all" || r.mode === filter), chosen = all.find((r) => r.id === pick), ready = !!from && !!to && bill > 0;
  const cw = chosen?.wt ?? bill, cdiv = chosen?.div ?? VOL_DIVISOR;
  const route = from && to ? `${from.city} → ${to.city}` : "", short = chosen ? Math.max(0, Math.round((chosen.due - s.op) * 100) / 100) : 0;
  const matches = find.trim().length > 1 ? sellers.filter((x) => (x.company + x.contact + x.mobile + x.city + x.pin).toLowerCase().includes(find.trim().toLowerCase())).slice(0, 8) : sellers.slice(0, 6);
  const places = q.trim() ? cities.filter((c) => c.city.toLowerCase().includes(q.trim().toLowerCase()) || c.pin.startsWith(q.trim())) : cities;
  const svcNote = [svc.cod && "COD", svc.appt && "Appointment", ins !== "owner" && `${INS[ins]} insurance`, svc.pack && "Packaging", floors > 0 && `Floor ${floors}`].filter(Boolean).concat(PAY[pay]).join(" · ");
  const dimNote = vol > 0 ? `${vol} kg volumetric` : "Optional";

  // Old shipments: the selected customer's, or every customer's when none is selected. Bookings made in this session come first.
  const past: Past[] = cust ? [...sess.filter((o) => o.cust === cust.name), ...pastOf(cust.name)] : [...sess, ...allPast];
  const routeKey = (o: Past) => `${o.from.city} → ${o.to.city}`, bx = (n: number) => n + (n === 1 ? " box" : " boxes");
  const topRoutes = Object.entries(past.reduce<Record<string, number>>((m, o) => { m[routeKey(o)] = (m[routeKey(o)] || 0) + 1; return m; }, {})).sort((x, y) => y[1] - x[1]).slice(0, 4);
  const hql = hq.trim().toLowerCase(), found = past.filter((o) => (!hroute || routeKey(o) === hroute) && (!hql || [o.no, o.awb, o.cust, o.from.city, o.to.city, o.to.label, o.to.name, o.carrier, o.status, o.date].join(" ").toLowerCase().includes(hql)));
  // Repeat booking: route, weight, boxes, both addresses and the same transporter come back filled, so only the differences need changing.
  const again = (o: Past) => {
    const cityFor = (a: BookAddr) => { const c = cities.find((x) => x.city === a.city); return c ? { ...c, pin: a.pin } : null; };
    if (cust?.name !== o.cust) setCust({ name: o.cust, mobile: o.mobile });
    setFrom(cityFor(o.from)); setTo(cityFor(o.to)); setKg(o.kg); setRows([{ l: "", b: "", h: "", q: o.boxes }]); setPk(o.from); setDl(o.to);
    setPkNew(false); setDlNew(false); setPend({ pk: false, dl: false }); setAdrOpen({ pk: false, dl: false }); setF({ ...blank, value: String(o.value) }); setItems(o.items?.length ? o.items.map((x) => ({ ...x })) : oneItem); setFromInvoice(false); setInv(null); setShipper(null);
    setPick(carriers.find((x) => x.name === o.carrier && (x.mode !== "courier" || o.boxes === 1))?.id ?? ""); setStage(""); setDone(false); setQuote(false); setView("prices"); setDocs(""); setMiss({ kg: false, boxes: false });
    s.say(`Filled from order ${o.no}. Change only what is different.`);
  };
  const choose = (x: (typeof sellers)[number]) => {
    setCust({ name: x.company, mobile: x.mobile }); setFind(""); setAdding(false); setListOpen(false);
    setHq(""); setHroute(""); setHshow(8); if (!(from && to) && pastOf(x.company).length) setView("orders");
    // The customer's own saved address is selected as pickup (never opened as a "new address" form). If a pickup city is already chosen and differs, the pickup is left for the agent to pick.
    // A booking that is already filled in is never changed by picking the customer afterwards: the addresses stay, and the agent is asked whether to switch the pickup to this customer's saved address.
    const own: Addr = { name: x.contact, phone: x.mobile, address: x.address, pin: x.pin, city: x.city };
    if (pk.address.trim()) { setSwap(pk.address.trim() === own.address && pk.pin === own.pin ? null : { name: x.company, adr: own }); return; }
    setSwap(null);
    setPk(!from || from.city === x.city ? own : { ...noAddr, pin: from.pin, city: from.city });
    setPkNew(false); setPend({ ...pend, pk: false }); setAdrOpen({ pk: false, dl: false }); setAdrQ({ pk: "", dl: "" });
    if (!from) { const c = cities.find((c) => c.city === x.city); setFrom(c ? { ...c, pin: x.pin } : null); }
  };
  // Visiting card → customer. The photo is read in the browser; the agent checks the boxes before adding.
  const scanCard = async (file?: File) => {
    if (!file) return; setScan(0);
    try {
      const c = await readCard(file, process.env.NEXT_PUBLIC_BASE_PATH ?? "", setScan);
      if (!c.mobile && !c.email && !c.company && !c.person) { s.say("Could not read this card. Try a sharper, straight photo, or type the details."); }
      else {
        // Town from the pincode or a city name printed on the card; the town and state are then dropped from the address lines.
        const town = cities.find((x) => x.pin === c.pin) ?? cities.find((x) => new RegExp("\\b" + x.city + "\\b", "i").test(c.raw));
        const parts = [c.address, c.address2].filter(Boolean).join(", ").split(/\s*,\s*/).filter((x) => !town || ![town.city.toLowerCase(), town.state.toLowerCase()].includes(x.toLowerCase()));
        let one = "", i = 0; for (; i < parts.length; i++) { const next = one ? one + ", " + parts[i] : parts[i]; if (next.length > ADDR_MAX && one) break; one = next.slice(0, ADDR_MAX); }
        setNu({ name: c.company || c.person, mobile: c.mobile, email: c.email, gst: c.gstin });
        setCardAddr(one ? { name: c.person || c.company, address: one, address2: parts.slice(i).join(", ").slice(0, ADDR_MAX), pin: c.pin, city: town?.city ?? "" } : null);
        s.say("Card read. Check each box, then add the customer.");
      }
    } catch { s.say("The card reader could not start. Check the internet connection and try again."); }
    setScan(-1); if (cardFile.current) cardFile.current.value = "";
  };
  const register = () => {
    if (!nu.name.trim() || nu.mobile.replace(/\D/g, "").length !== 10) return s.say("Enter the customer name and a 10-digit mobile number.");
    // Only who the customer is, is asked here. An address read from a visiting card is saved as the customer's pickup address; otherwise the
    // address is taken in the pickup step, where "Same as customer" fills the name and mobile.
    const name = nu.name.trim(), mobile = nu.mobile.replace(/\D/g, "").slice(-10), has = !!cardAddr?.address.trim();
    const fromCard: Addr | null = has && cardAddr ? { name: cardAddr.name || name, phone: mobile, address: cardAddr.address.trim(), address2: cardAddr.address2, email: nu.email.trim(), gstin: nu.gst.trim() || undefined, pin: cardAddr.pin || from?.pin || "", city: cardAddr.city || from?.city || "" } : null;
    setCust({ name, mobile, email: nu.email.trim() || undefined }); setAdded([{ name, mobile, email: nu.email.trim() || undefined, city: cardAddr?.city || undefined, pin: cardAddr?.pin || undefined }, ...added.filter((x) => x.mobile !== mobile)]); setPkNew(false); setShipper(null);
    if (fromCard) { setMorePk([{ ...fromCard, label: name, owner: name, kind: "pickup" }, ...morePk.filter((o) => !sameAddr(o, fromCard))]); if (!pend.pk || !pk.address) { setPk(fromCard); setPend({ ...pend, pk: false }); } else if (sameAddr(pk, fromCard) || pk.address === fromCard.address) { setPk(fromCard); setPend({ ...pend, pk: false }); }
      if (!from && fromCard.pin.length === 6) lookupPin(fromCard.pin, fromCard.city).then((t) => t && setFrom(t)); }
    else if (!pend.pk) setPk({ ...noAddr, pin: from?.pin ?? "", city: from?.city ?? "" });
    setAdding(false); setNu({ name: "", mobile: "", email: "", gst: "" }); setAadhaar(""); setCardAddr(null); s.say("Customer added. Their login is the mobile number.");
  };
  const anyPin = /^[1-9]\d{5}$/.test(q.trim()), [pinBusy, setPinBusy] = useState(false);
  const usePin = async () => { setPinBusy(true); const town = await lookupPin(q.trim()); setPinBusy(false); if (town) place(town); };
  const place = (c: City) => { setQ(""); if (sheet === "from") { setPk(noAddr); setPkNew(false); } else { setDl(noAddr); setDlNew(false); } if (sheet === "from") { setFrom(c); setSheet(to ? "" : "to"); } else { setTo(c); setSheet(""); } setDone(false); setView("prices"); };
  const book = (id: string) => { setPick(id); setDone(false); setStage(""); setQuote(false); setView("prices"); setAdrOpen({ pk: false, dl: false }); if (!pk.address && pkDefault) setPk(pkDefault); else if (!pk.pin && from) setPk({ ...pk, pin: from.pin, city: from.city }); if (!dl.pin && to) setDl({ ...dl, pin: to.pin, city: to.city }); setTimeout(() => bookRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60); };
  // Invoice → booking. The file is read in the browser (lib/invoice.ts). Whatever is found is filled in; whatever is not found is listed for the agent.
  // An address that is already saved is selected directly. A new one is only proposed: the agent confirms it with the customer before it is used.
  const readInvoice = async (file?: File) => {
    if (!file) return; setInvScan(0); setAtt((a) => ({ ...a, inv: [mkAtt(file)] }));
    try {
      const v = await readInvoiceFile(file, process.env.NEXT_PUBLIC_BASE_PATH ?? "", setInvScan), A = v.consignor, B = v.consignee;
      const ship = parseShipment(v.raw), isMsg = ship.found >= 3 && !A.gstin && !B.gstin && (!!(ship.pickupPin && ship.deliveryPin) || /quotation|shipment details/i.test(v.raw));
      if (isMsg) { setAtt((a) => ({ ...a, inv: [] })); let q = ship; if (file.type.startsWith("image/")) { try { const again = parseShipment(await shotText(file, process.env.NEXT_PUBLIC_BASE_PATH ?? "", setInvScan)); if (again.found >= q.found) q = again; } catch { /* keep the first reading */ } } await fillShipment(q, "the screenshot", true); setView("prices"); setSheet(""); }
      else if (!v.no && !v.value && !A.gstin && !A.pin && !B.pin && !A.company && !B.company) { s.say("Could not read this invoice. Try a sharper, straight photo or the PDF, or fill the details by hand."); }
      else {
        const townOf = async (x: InvParty): Promise<City | null> => { const byPin = x.pin ? await lookupPin(x.pin, x.city, x.state) : null; if (byPin) return byPin; const c = cities.find((q) => new RegExp("\\b" + q.city + "\\b", "i").test(x.raw)); return c ?? null; };
        const [ta, tb] = await Promise.all([townOf(A), townOf(B)]), strip = (x: InvParty, t: City | null) => { const parts = [x.address, x.address2].filter(Boolean).join(", ").split(/\s*,\s*/).filter((q) => !t || ![t.city.toLowerCase(), t.state.toLowerCase()].includes(q.toLowerCase())); let one = "", i = 0; for (; i < parts.length; i++) { const next = one ? one + ", " + parts[i] : parts[i]; if (next.length > ADDR_MAX && one) break; one = next.slice(0, ADDR_MAX); } return [one, parts.slice(i).join(", ").slice(0, ADDR_MAX)]; };
        const asAddr = (x: InvParty, t: City | null): Addr => { const [l1, l2] = strip(x, t); return { name: x.person || x.company, phone: x.mobile, address: l1, address2: l2, email: x.email, gstin: x.gstin, pin: x.pin || t?.pin || "", city: t?.city ?? "" }; };
        const known = sellers.find((x) => (A.company && x.company.toLowerCase().replace(/[^a-z]/g, "").includes(A.company.toLowerCase().replace(/[^a-z]/g, "").slice(0, 12))) || (A.mobile && x.mobile === A.mobile));
        const k12 = (t: string) => t.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12), mine = known ? null : added.find((x) => (A.mobile && x.mobile === A.mobile) || (A.company && k12(x.name) === k12(A.company))) ?? null;
        const who = cust ?? (known ? { name: known.company, mobile: known.mobile } : mine);
        if (!cust && who) setCust(who); setInvMatch(!cust && who ? who.name : "");
        const words = (t: string) => t.toLowerCase().split(/[^a-z]+/).filter((w) => w.length >= 4 && !/^(traders?|enterprises?|company|store|stores|india|private|limited|industries|sports|wear)$/.test(w));
        const like = known || mine || cust ? [] : sellers.filter((x) => words(A.company).some((w) => words(x.company).includes(w)) || (!!A.pin && x.pin === A.pin)).slice(0, 3).map((x) => x.company);
        const bookFor = [...morePk, ...moreDl, ...(who ? bookOf(who.name) : []), ...stores], key = (t: string) => t.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 14);
        const place = (x: Addr, k: "pk" | "dl", setA: (a: Addr) => void, setNew: (b: boolean) => void) => {
          const hit = x.address ? bookFor.find((o) => (x.pin && o.pin === x.pin && key(o.address) === key(x.address)) || (x.phone && o.phone === x.phone && o.city === x.city)) : undefined;
          setNew(false); if (hit) { setA(hit); return false; } const some = !!(x.address || x.name || x.phone); setA(some ? x : { ...noAddr, pin: x.pin, city: x.city }); return some;
        };
        const pA = asAddr(A, ta), dA = asAddr(B, tb); setShipper(!cust && !known && !mine && (A.company || A.mobile) ? { name: A.company, mobile: A.mobile, email: A.email, gst: A.gstin, addr: pA.address ? { name: A.person || A.company, address: pA.address, address2: pA.address2 ?? "", pin: pA.pin, city: pA.city } : null, like, alt: B.company || B.mobile ? { have: (sellers.find((x) => (B.company && k12(x.company) === k12(B.company)) || (B.mobile && x.mobile === B.mobile))?.company) ?? added.find((x) => (B.mobile && x.mobile === B.mobile) || (B.company && k12(x.name) === k12(B.company)))?.name, name: B.company, mobile: B.mobile, email: B.email, gst: B.gstin, addr: dA.address ? { name: B.person || B.company, address: dA.address, address2: dA.address2 ?? "", pin: dA.pin, city: dA.city } : null } : undefined } : null);
        const pendPk = place(pA, "pk", setPk, setPkNew), pendDl = place(dA, "dl", setDl, setDlNew);
        setPend({ pk: pendPk, dl: pendDl }); setInvCo({ pk: A.company, dl: B.company }); setAdrOpen({ pk: false, dl: false }); if (ta) setFrom(ta); if (tb) setTo(tb);
        if (v.kg) setKg(v.kg); if (v.boxes) setRows([{ l: "", b: "", h: "", q: v.boxes }]); setMiss({ kg: !v.kg, boxes: !v.boxes });
        setF({ ...blank, invNo: v.no, value: v.value || (sumItems(v.items) ? String(sumItems(v.items)) : ""), eway: v.eway }); setItems(v.items.length ? v.items : oneItem); if (v.eway) setEwayLater(false);
        setInv(v); setFromInvoice(true); setInvOpen(true); setInvMore(true); setInvShow("auto"); setEdit(""); setPick(""); setDone(false); setAdding(false); setSheet(""); setStage(""); setView("prices");
        s.say(ta && tb ? `Invoice read. ${ta.city} to ${tb.city}. Check what was found, then pick a transporter.` : "Invoice read. Some details were not found. Check the list and fill the rest.");
      }
    } catch { s.say("The invoice reader could not start. Check the internet connection and try again."); }
    setInvScan(-1); if (file && fileRefClear) fileRefClear();
  };
  const fileRefClear = () => { if (file.current) file.current.value = ""; };
  // From the confirm step back to the form, nothing lost; "pk" or "dl" opens that address to change it.
  const backTo = (k: "" | "pk" | "dl") => { setStage(""); if (k) setAdrOpen({ pk: k === "pk", dl: k === "dl" }); setTimeout(() => bookRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60); };
  const confirm = () => {
    const bad = (a: Addr) => !a.name.trim() || a.phone.replace(/\D/g, "").length < 10 || !a.address.trim();
    const missing = !cust ? "Choose the customer" : !chosen ? "Choose a transporter" : bad(pk) ? "Fill pickup name, mobile and address" : bad(dl) ? "Fill delivery name, mobile and address" : pend.pk ? "Verify and save the pickup address read from the invoice" : pend.dl ? "Verify and save the delivery address read from the invoice" : !items.some((x) => x.name.trim()) ? "Add at least one product" : "";
    if (missing) return s.say(missing + " to book.");
    setStage("pay"); setTimeout(() => payRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
  };
  const stamp = () => { const d = new Date(); return String(d.getFullYear()).slice(2) + String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0"); };
  const nextNo = (k: "invNo" | "ord") => `${k === "invNo" ? "INV" : "ORD"}-${stamp()}-${seq}`;
  const auto = (k: "invNo" | "ord") => { setF({ ...f, invNo: nextNo(k) }); setSeq(seq + 1); };
  const finish = (how: string, counter = false) => {
    if (counter && chosen && !s.spend(chosen.due, `${chosen.name} · ${route}`)) return s.say("Operational wallet balance is too low. Recharge it to take cash or UPI.");
    setDocsKept(att);
    const now = Date.now(), id = "JD" + String(now).slice(-10), ord = f.invNo.trim() || nextNo("ord"), asBook = (a: Addr, kind: "pickup" | "delivery"): BookAddr => ({ ...a, label: everyBook.find((o) => sameAddr(o, a))?.label ?? a.name, owner: cust?.name ?? "", kind, uses: 1, last: dayText(now + 198e5) });
    setF({ ...f, ord, invNo: f.invNo.trim() || ord }); if (!f.invNo.trim()) setSeq(seq + 1);
    if (chosen && cust) setSess([{ no: ord, awb: id, date: dayText(now + 198e5), ts: now, cust: cust.name, mobile: cust.mobile, from: asBook(pk, "pickup"), to: asBook(dl, "delivery"), kg: chosen.wt, boxes, carrier: chosen.name, mode: chosen.label, amount: chosen.total, pay: PAY[pay], status: "Booked", days: 0, rating: 0, invNo: f.invNo, value, items: items.filter((x) => x.name.trim()) }, ...sess]);
    if (cust) remember(cust.name, items, dayText(now + 198e5));
    if (chosen) s.credit(chosen.earn, `Earning · ${ord}`);
    setAwb(id); setPaid(counter && chosen ? `${how} · ${rupee(chosen.due)} deducted from operational wallet` : how); setStage(""); setDone(true); setTimeout(() => doneRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 80); s.say("Booking confirmed. Label, LR copy and manifest are ready to share.");
  };
  pasteRef.current = readInvoice;
  // Quotation text for WhatsApp, email or copy: the chosen transporter, or the top 3 in the current order.
  const qIds = qsel ?? (chosen ? [chosen.id] : []), quoted = sorted.filter((r) => qIds.includes(r.id));
  const qToggle = (id: string) => setQsel(qIds.includes(id) ? qIds.filter((x) => x !== id) : [...qIds, id]);
  const myPhone = brand.phone; // JDAC's single company number (lib/brand.ts), the same on every quotation
  const today = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  const quoteText = ["*JDAC Logistics* · The Logistics Aggregator", "*Freight quotation* · " + today, "",
    cust ? `*For:* ${cust.name}` : "", `*From:* ${from?.city}, ${from?.state} - ${from?.pin}`, `*To:* ${to?.city}, ${to?.state} - ${to?.pin}`, `*Shipment:* ${cw} kg, ${boxes} ${boxes === 1 ? "box" : "boxes"}`, value ? `*Invoice value:* ${rupee(value)}` : "", "",
    quoted.length > 1 ? `*${quoted.length} options*` : "*Price*",
    ...quoted.flatMap((r, i) => [`${quoted.length > 1 ? i + 1 + ". " : ""}*${r.name}* (${r.label})`, `   ${rupee(r.total)} incl. GST · ${r.eta}`, `   ${r.door[0] ? "Door pickup" : "Self drop"} → ${r.door[1] ? "Door delivery" : "Self collect"}`]), "",
    "*Terms*", "• Prices include GST.", pay === "prepaid" ? `• Prepaid: ${PREPAID_DISCOUNT * 100}% discount applied.` : pay === "topay" ? "• To pay: the receiver pays at delivery." : "• Payment after pickup.", "• Final charge is on the weight checked at our warehouse.", "",
    `To book, reply here${myPhone.trim() ? ` or call ${myPhone.trim()}` : ""}.`, `${partner.name}, JDAC Franchise ${partner.city}`, "www.jdac.in"].filter((l, i, a) => l !== "" || a[i - 1] !== "").join("\n");
  const payLink = "https://rzp.io/l/sample-link";
  const payText = chosen ? ["*JDAC Logistics* · Payment request", "", cust ? `*For:* ${cust.name}` : "", `*Route:* ${from?.city} ${from?.pin} → ${to?.city} ${to?.pin}`, `*Shipment:* ${cw} kg, ${boxes} ${boxes === 1 ? "box" : "boxes"}`, f.invNo ? `*Invoice / order no.:* ${f.invNo}` : "", `*Amount:* ${rupee(chosen.total)} (GST included)`, "", `Pay securely here: ${payLink}`, "Card, UPI and net banking accepted.", "", `${partner.name}, JDAC Franchise ${partner.city}${myPhone.trim() ? " · " + myPhone.trim() : ""}`, "www.jdac.in"].filter((l, i, a) => l !== "" || a[i - 1] !== "").join("\n") : "";
  const wa = (text: string) => `https://wa.me/${cust ? "91" + cust.mobile.replace(/\D/g, "").slice(-10) : ""}?text=${encodeURIComponent(text)}`;
  const plain = (t: string) => t.replace(/\*/g, "");
  const bookText = (b: DocBooking) => ["*JDAC Logistics* · Booking confirmed", "", `*AWB:* ${b.awb}`, `*Order no.:* ${b.no}`, `*Transporter:* ${fullName(b.carrier)}`, `*Route:* ${b.from.city} ${b.from.pin} → ${b.to.city} ${b.to.pin}`,
    `*Shipment:* ${b.kg} kg, ${b.boxes} ${b.boxes === 1 ? "box" : "boxes"}${b.goods ? " · " + b.goods : ""}`, `*Pickup from:* ${[b.from.name, b.from.address, b.from.city, b.from.pin].filter(Boolean).join(", ")}`, `*Deliver to:* ${[b.to.name, b.to.address, b.to.city, b.to.pin].filter(Boolean).join(", ")}`,
    b.invNo ? `*Goods invoice no.:* ${b.invNo}` : "", b.eway ? `*E-way bill:* ${b.eway}` : "", `*Payment:* ${b.pay}`, "", `*Track shipment:* ${trackUrl(b.awb, base)}`, "", "*Documents* (tap to download)", `Shipping label: ${docUrl(b.awb, "label", base)}`, `LR copy: ${docUrl(b.awb, "lr", base)}`, `Manifest: ${docUrl(b.awb, "manifest", base)}`, "",
    "*Please note*", "• The shipping label must be pasted on every box before pickup.", "• The freight invoice is raised by JDAC after delivery, once a month for all your shipments.",
    brand.phone ? `• For help call ${brand.phone}.` : "", "", `${partner.name}, JDAC Franchise ${partner.city}`, "www.jdac.in"].filter((l, i, a) => l !== "" || a[i - 1] !== "").join("\n");
  const copyDesign = async (m: { src: string; body: string; q?: boolean }, gmail: string) => {
    if (m.q) sentNow("email");
    const win = window.open(gmail, "_blank"); // opened first, inside the click, so the browser does not block it
    try { await navigator.clipboard.write([new ClipboardItem({ "text/html": new Blob([emailHtml(m.src, base + "/logo.png")], { type: "text/html" }), "text/plain": new Blob([m.body], { type: "text/plain" }) })]); setCopied("design"); setTimeout(() => setCopied(""), 4000); }
    catch { copy("mail", m.body); s.say("This browser copied the plain text only. Paste it in Gmail."); }
    if (!win) s.say("Allow pop-ups for this site to open Gmail from here.");
  };
  const mail = (subject: string, text: string) => `mailto:${cust?.email ?? ""}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
  // Copy with a fallback for browsers and in-app views where the clipboard API is missing or refused.
  const copy = (key: string, text: string) => {
    const legacy = () => { const t = document.createElement("textarea"); t.value = text; t.setAttribute("readonly", ""); t.style.cssText = "position:fixed;top:0;left:0;opacity:0"; document.body.appendChild(t); t.select(); t.setSelectionRange(0, text.length); let ok = false; try { ok = document.execCommand("copy"); } catch {} t.remove(); if (!ok) s.say("Could not copy here. Use WhatsApp or Email instead."); };
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).catch(legacy); else legacy();
    setCopied(key); setTimeout(() => setCopied(""), 2200);
  };
  // A shipment message or quotation fills the booking: box sizes (each "L x B x H" line a row), boxes, weight, unit, and when "route" is on also the pickup and delivery pincodes, invoice value and payment.
  const fillShipment = async (q: Shipment, from: string, route: boolean) => {
    const d = q.dims, got: string[] = []; let unsure = false;
    if (d.rows.length) { const sum = d.rows.reduce((n, r) => n + r.q, 0); setRows(d.rows.length === 1 && q.boxes > sum ? [{ ...d.rows[0], q: q.boxes }] : d.rows); if (d.unit) setUnit(d.unit); got.push(`${d.rows.length} box ${d.rows.length === 1 ? "size" : "sizes"}`); }
    else if (q.boxes) setRows([{ l: "", b: "", h: "", q: q.boxes }]);
    const nb = d.rows.length ? Math.max(q.boxes, d.rows.reduce((n, r) => n + r.q, 0)) : q.boxes; if (nb) got.push(`${nb} ${nb === 1 ? "box" : "boxes"}`);
    if (q.kg > 0) { setKg(Math.round(q.kg)); got.push(`${Math.round(q.kg)} kg`); }
    if (route) {
      const [a, b] = await Promise.all([q.pickupPin ? lookupPin(q.pickupPin) : null, q.deliveryPin ? lookupPin(q.deliveryPin) : null]);
      if (a) { setFrom({ ...a, pin: q.pickupPin }); got.unshift(`pickup ${a.city} ${q.pickupPin}`); } if (b) { setTo({ ...b, pin: q.deliveryPin }); got.splice(a ? 1 : 0, 0, `delivery ${b.city} ${q.deliveryPin}`); }
      // a picture reader can take the rupee sign for a digit (₹1,000 read as 31,000): fill the value only when the sign was read as a sign
      if (q.value && (q.valueSure || !/screenshot/.test(from))) { setF((x) => ({ ...x, value: q.value })); got.push(`invoice value ₹${q.value}`); } else if (q.value) unsure = true; if (q.pay) { setPay(q.pay); got.push(PAY[q.pay].toLowerCase()); }
    }
    s.say(got.length ? `Filled from ${from}: ${got.join(", ")}.${unsure ? " Invoice value was not clear, type it." : " Check them."}` : `Nothing to fill was found in ${from}.`); return got.length > 0;
  };
  const dimText = (text: string, from: string) => { const q = parseShipment(text); if (!q.dims.rows.length && !q.boxes && !q.kg) return s.say(`No box size like 24 x 18 x 12 was found in ${from}.`); fillShipment(q, from, !(from && to) && !!(q.pickupPin || q.deliveryPin)); };
  const dimShot = async (file?: File | null) => { if (!file) return; setShot({ at: "dims", pct: 0 }); try { dimText(await shotText(file, process.env.NEXT_PUBLIC_BASE_PATH ?? "", (pct) => setShot({ at: "dims", pct })), "the screenshot"); } catch { s.say("That picture could not be read. Try a clearer screenshot."); } setShot(null); };
  const reset = () => { setSwap(null); setAtt({ inv: [], eway: [], photos: [] }); setDocsKept(null); setCust(null); setFind(""); setFrom(null); setTo(null); setKg(100); setRows([{ l: "", b: "", h: "", q: 5 }]); setUnit("CM"); setSvc(noSvc); setPay("later"); setFloors(0); setIns("owner"); setMarkup(0); setQSent(null); setSort("cheap"); setFilter("all"); setPick(""); setOpen(""); setStage(""); setPaid(""); setQuote(false); setQsel(null); setF(blank); setItems(oneItem); setPk(noAddr); setDl(noAddr); setPkNew(false); setDlNew(false); setPend({ pk: false, dl: false }); setFromInvoice(false); setInv(null); setInvShow("auto"); setMiss({ kg: false, boxes: false }); setInvOpen(false); setDone(false); setSheet(""); setEdit(""); setView("prices"); setAdrOpen({ pk: false, dl: false }); setAdrTab({ pk: "", dl: "" }); setAdrQ({ pk: "", dl: "" }); setAwb(""); setDocs(""); setHq(""); setHroute(""); setKept(false); setShipper(null); setAdding(false); setInvMatch(""); };
  // Products carry a rate; once any rate is entered the invoice value is the sum of quantity × rate and is no longer typed by hand.
  const invTotal = fromInvoice && !!inv?.value;
  const putItems = (next: Item[]) => { setItems(next); const t = sumItems(next); if (!invTotal && (t > 0 || sumItems(items) > 0)) setF((v) => ({ ...v, value: t > 0 ? String(t) : "" })); };
  const goods = useMemo(() => (cust && typeof window !== "undefined" ? shelf()[cust.name] ?? [] : []), [cust, awb]);
  const item = (i: number, patch: Partial<Item>) => putItems(items.map((x, j) => (j === i ? { ...x, ...patch } : x))), priced = sumItems(items) > 0 && !invTotal;
  const row = (i: number, patch: Partial<Row>) => setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  const Seg = ({ v, opts, on }: { v: string; opts: string[]; on: (x: string) => void }) => <div className="nb-seg" role="group">{opts.map((o) => <button type="button" key={o} className={o === v ? "on" : ""} aria-pressed={o === v} onClick={() => on(o)}>{o}</button>)}</div>;
  const Toggle = ({ title, note, k, opts }: { title: string; note: string; k: keyof typeof noSvc; opts: [string, string] }) => <div className="nb-svc"><div><b>{title}</b><small>{note}</small></div><Seg v={opts[svc[k] ? 1 : 0]} opts={opts} on={(o) => setSvc({ ...svc, [k]: o === opts[1] })} /></div>;
  // Address book. "mine" = this customer's own pickup points and earlier receivers (plus anything saved in this session);
  // "every" = all customers' addresses and the franchise stores. Any entry can be used as a pickup or as a delivery.
  const sameAddr = (x: Addr, y: Addr) => x.address === y.address && x.phone === y.phone && x.pin === y.pin;
  // Privacy rule: the address picker lists ONLY the selected customer's addresses saved through this franchise, plus the franchise's own stores.
  // everyBook is used only to find the label of an address that is already selected, never to list or search other customers.
  const uniq = (o: Saved, i: number, list: Saved[]) => list.findIndex((z) => sameAddr(z, o)) === i;
  const mineBook: Saved[] = [...morePk, ...moreDl, ...(cust ? bookOf(cust.name) : [])].filter(uniq), everyBook: Saved[] = [...morePk, ...moreDl, ...allBook, ...stores].filter(uniq);
  const adrList = (k: "pk" | "dl", tab: string, c: City | null) => {
    const want = k === "pk" ? "pickup" : "delivery", src = tab === "cust" ? mineBook : [...mineBook, ...(k === "pk" ? stores : [])].filter((o) => !!c && o.city === c.city);
    return [...src].sort((x, y) => +(y.kind === want) - +(x.kind === want) || (y.uses ?? 0) - (x.uses ?? 0));
  };
  const pkDefault = adrList("pk", "city", from).find((o) => o.kind === "pickup");
  const addr = (n: number, title: string, a: Addr, setA: (x: Addr) => void, c: City | null, isNew: boolean, setNew: (v: boolean) => void, extra: Saved[], setExtra: (x: Saved[]) => void, k: "pk" | "dl") => {
    const counts = { city: adrList(k, "city", c).length, cust: mineBook.length }, tab = adrTab[k] === "cust" || !counts.city ? "cust" : "city";
    const query = adrQ[k].trim().toLowerCase(), hit = (o: Saved) => !query || [o.label, o.name, o.phone, o.address, o.address2 ?? "", o.city, o.pin].join(" ").toLowerCase().includes(query);
    const list = adrList(k, tab, c).filter(hit);
    const active = k === "pk" ? pkBusy : !pkBusy && dlBusy, got = k === "pk" ? pkGot : dlGot, picker = active && !isNew && !pend[k], sel = got ? everyBook.find((o) => sameAddr(o, a)) : undefined;
    const use = (o: Saved) => {
      setA(o); setAdrQ({ ...adrQ, [k]: "" }); setAdrOpen({ pk: false, dl: false }); setPend({ ...pend, [k]: false }); setNew(false);
      if (!c || o.city !== c.city || o.pin !== c.pin) { const city = cities.find((x) => x.city === o.city); if (city) { (k === "pk" ? setFrom : setTo)({ ...city, pin: o.pin || city.pin }); if (c && o.city !== c.city) s.say(`${title} changed to ${o.city}. Prices updated.`); } }
    };
    const a0 = a;
    // Clean text for an address box: labels ("Pickup:", "Address -"), bullets, emoji, pins and stray dashes go; letters, digits, space and / # & ( ) . ' - stay, with no mark left hanging at either end.
    const LABEL = /^\s*(?:pick\s*-?\s*up|delivery|deliver to|drop|ship to|from|to|seller|buyer|consignor|consignee|shipper|receiver|customer|client|party|name|full name|contact person|contact name|contact no|contact|attn|kind attn|address line ?\d?|address|addr|location|landmark|city|state|district|dist|mobile no|mobile|mob|phone no|phone|ph|whatsapp|pin ?code|pincode|pin)\b\.?(?:\s*(?:address|location|point|details?|name|no|number))?\s*[:=.\-–—>]*\s*/i;
    const tidy = (x: string) => { let v = x.normalize("NFKC").replace(/[–—−_|•·*~`^<>\[\]{}"“”‘’!?;=+\\]/g, (m) => (/[‘’]/.test(m) ? "'" : /[–—−]/.test(m) ? "-" : " ")).replace(/[^\p{L}\p{M}\p{N}\s\/#&().,'-]/gu, " "); for (let i = 0; i < 3; i++) v = v.replace(LABEL, ""); return v.replace(/\s*-\s*-+/g, " -").replace(/\s+([,.)])/g, "$1").replace(/\(\s*\)/g, " ").replace(/\s+/g, " ").replace(/^[\s,.:\/&'-]+|[\s,:\/&(#'-]+$/g, ""); };
    const tidyAddr = (x: Addr): Addr => ({ ...x, name: tidy(x.name).replace(/[^\p{L}\p{M}\s.&'-]/gu, " ").replace(/\s+/g, " ").trim(), phone: x.phone.replace(/\D/g, "").slice(-10), address: tidy(x.address).slice(0, ADDR_MAX), address2: tidy(x.address2 ?? "").slice(0, ADDR_MAX), landmark: tidy(x.landmark ?? ""), pin: x.pin.replace(/\D/g, "").slice(0, 6), city: tidy(x.city) });
    const save = () => {
      const a = tidyAddr(a0); setA(a);
      if (!a.name.trim() || a.phone.replace(/\D/g, "").length !== 10 || !a.address.trim()) { if (!isNew) setNew(true); return s.say("Enter full name, a 10-digit mobile number and address line 1."); }
      setExtra([{ ...a, label: (pend[k] && invCo[k]) || a.name.trim(), owner: cust?.name, kind: k === "pk" ? "pickup" : "delivery" }, ...extra.filter((o) => !sameAddr(o, a))]); setNew(false); setPend({ ...pend, [k]: false }); setAdrOpen({ pk: false, dl: false });
    };
    // Quick fill for the new-address form: the customer's own name and mobile with one toggle, and a pasted address split into the boxes.
    const acct = cust ? sellers.find((x) => x.company === cust.name) : undefined, cName = acct?.contact ?? cust?.name ?? "", cPhone = (cust?.mobile ?? "").replace(/\D/g, "").slice(-10), same = !!cust && a.name === cName && a.phone === cPhone;
    const cut = (parts: string[]) => { let one = "", i = 0; for (; i < parts.length; i++) { const next = one ? one + ", " + parts[i] : parts[i]; if (next.length > ADDR_MAX && one) break; one = next.slice(0, ADDR_MAX); } return [one, parts.slice(i).join(", ").slice(0, ADDR_MAX)]; };
    // Pasted text, or the text read from a screenshot, split into the boxes: mobile, pincode, city, name, landmark and two address lines.
    const PLACE = /\b(north|south|east|west|central|nagar|road|rd|street|st|lane|marg|chowk|colony|society|sector|phase|block|plot|floor|shop|flat|house|building|bldg|complex|tower|market|bazaar|estate|midc|gidc|industrial|village|taluka|tehsil|district|dist|near|opp|india)\b/i;
    const smart = (raw: string, from = "the pasted text") => {
      if (/booking confirmed|\bawb\b|track your shipment/i.test(raw)) { s.say("That is a booking message, not an address. Copy only the address and paste again."); return false; }
      // a whole quotation pasted into one address: keep only this side's line ("Pickup: 110016 - South West Delhi, Delhi")
      const side = raw.match(k === "pk" ? /(?:^|\n)\s*pick\s*-?\s*up\s*[:=-][^\n]*(?:\n(?!\s*(?:delivery|boxes|weight|invoice|payment|dimensions|seller)\b)[^\n:]*)?/i : /(?:^|\n)\s*delivery\s*[:=-][^\n]*(?:\n(?!\s*(?:pick\s*-?\s*up|boxes|weight|invoice|payment|dimensions|seller)\b)[^\n:]*)?/i);
      if (side && /(?:^|\n)\s*(?:boxes|weight|dimensions|invoice value)\s*[:=-]/i.test(raw)) raw = side[0].replace(/\n/g, " ");
      let t = raw.replace(/\r/g, ""); const phone = t.match(/(?:\+?91[\s-]?)?([6-9]\d{4}[\s-]?\d{5})(?!\d)/), ph = phone ? phone[1].replace(/\D/g, "") : ""; if (phone) t = t.replace(phone[0], " ");
      const pin = t.match(/(?<!\d)[1-9]\d{2}\s?\d{3}(?!\d)/), pn = pin ? pin[0].replace(/\s/g, "") : ""; if (pin) t = t.replace(pin[0], " ");
      const named = t.match(/(?:^|\n)\s*(?:name|contact person|contact name|receiver|consignee|attn|kind attn)\s*[:=-]\s*([^\n,]{2,40})/i); if (named) t = t.replace(named[0], "\n");
      let parts = t.split(/[\n,]+/).map((x) => x.replace(/\b(mobile no|mobile|mob|phone no|phone|ph|contact no|contact|whatsapp|pin ?code|pincode|pin|address|addr|delivery address|pickup address|ship to|deliver to)\b\.?\s*[:=.-]*/gi, "").replace(/\s+/g, " ").replace(/^[\s:.-]+|[\s:.-]+$/g, "")).map(tidy).filter((x) => x.length > 1);
      const town = cities.find((x) => x.pin === pn) ?? cities.find((x) => parts.some((q) => q.toLowerCase() === x.city.toLowerCase()));
      if (town) parts = parts.filter((q) => q.toLowerCase() !== town.city.toLowerCase() && q.toLowerCase() !== town.state.toLowerCase());
      const lmAt = parts.findIndex((q) => /^(landmark|near|nr\.?|opp\.?|opposite|behind|beside|next to|above|below|in front of|adjacent to)\b/i.test(q)), lm = lmAt >= 0 ? parts.splice(lmAt, 1)[0].replace(/^landmark\s*[:=-]?\s*/i, "") : "";
      let name = a.name; if (named) name = named[1].trim(); else if (!name.trim() && parts.length > 1 && !/\d/.test(parts[0]) && parts[0].length <= 40 && (!!ph || parts.length > 2) && !PLACE.test(parts[0]) && !cities.some((x) => [x.city, x.state].some((w) => parts[0].toLowerCase().includes(w.toLowerCase())))) name = parts.shift()!;
      name = tidy(name);
      const [l1, l2] = cut(parts);
      const next: Addr = { ...a, name, phone: ph || a.phone, address: l1 || a.address, address2: l2 || a.address2, landmark: lm || a.landmark, pin: pn || a.pin, city: town?.city ?? a.city }; setA(next);
      // a pincode outside the built-in list: look the town up, then set the route so prices follow the address
      if (pn) (town ? Promise.resolve(town) : lookupPin(pn)).then((tw) => { if (!tw) return; if (!town) { const drop = (v: string) => v.split(/\s*,\s*/).filter((q) => ![tw.city.toLowerCase(), tw.state.toLowerCase()].includes(q.toLowerCase())).join(", "); setA({ ...next, city: tw.city, address: drop(next.address) || next.address, address2: drop(next.address2 ?? "") }); } if (!c || c.pin !== pn) (k === "pk" ? setFrom : setTo)({ ...tw, pin: pn }); });
      s.say(l1 ? `Address filled from ${from}${lm ? ", with the landmark" : ""}. Check each box.` : pn ? `Only the pincode ${pn} was found in ${from}. Add the name, mobile and street.` : `Could not read an address from ${from}.`);
      return !!(l1 || pn);
    };
    const fromShot = async (file?: File | null) => { if (!file) return; setShot({ at: k, pct: 0 }); try { const text = await shotText(file, process.env.NEXT_PUBLIC_BASE_PATH ?? "", (pct) => setShot({ at: k, pct })); smart(text, "the screenshot"); } catch { s.say("That picture could not be read. Try a clearer screenshot."); } setShot(null); };
    const tabs: [string, string, number][] = [["city", c ? `In ${c.city}` : "This city", counts.city], ["cust", "This customer", counts.cust]];
    return (
      <div className={"nb-adr" + (got ? " ok" : "") + (active ? " open" : "")}>
        <div className="hd"><i>{got ? <Check size={12} strokeWidth={3.5} /> : n}</i><b>{title} address</b>{c && <em>{c.city} · {a.pin || c.pin}</em>}<span className="grow" />
          {got && <button type="button" aria-expanded={active} onClick={() => setAdrOpen({ pk: false, dl: false, [k]: !adrOpen[k] })}>{adrOpen[k] ? "Done" : "Change"}</button>}
          {got && !active && <button type="button" onClick={() => { setNew(true); setAdrOpen({ pk: false, dl: false }); }}>Edit</button>}</div>
        {got && !active && <p className="sel"><b>{sel?.label ?? a.name}{fromInvoice && <em className="match">From invoice</em>}</b><small>{a.name} · {a.phone} · {[a.address, a.address2, a.landmark].filter(Boolean).join(", ")}, {a.city} {a.pin}</small></p>}
        {!got && !active && <p className="wait">Next step, after the pickup address</p>}
        {active && pend[k] && !isNew && <div className="nb-prop">
          <small>Read from the invoice · not in saved addresses. {k === "pk" ? "Confirm the pickup address with the customer before using it." : "Check the delivery address with the customer, then confirm."}</small>
          <p><b>{invCo[k] || a.name || "Name not found"}</b><span>{[a.name, a.phone || "mobile not found", [a.address, a.address2, a.landmark].filter(Boolean).join(", "), [a.city, a.pin].filter(Boolean).join(" "), a.gstin ? "GSTIN " + a.gstin : ""].filter(Boolean).join(" · ")}</span></p>
          <div><button type="button" className="nb-orange" onClick={save}>Confirm and use</button><button type="button" onClick={() => setNew(true)}>Edit</button><button type="button" onClick={() => { setPend({ ...pend, [k]: false }); setA({ ...noAddr, pin: c?.pin ?? "", city: c?.city ?? "" }); }}>Choose a saved address</button></div>
        </div>}
        {picker && <div className="nb-pickr">
          <div className="find"><div className="nb-search sm"><Search size={15} /><input value={adrQ[k]} onChange={(e) => setAdrQ({ ...adrQ, [k]: e.target.value })} placeholder="Search name, mobile, area or pincode" aria-label={`Search saved addresses for ${title.toLowerCase()}`} /></div>
            <button type="button" className="new" aria-label="New address" title="New address" onClick={() => { setA({ ...noAddr, pin: c?.pin ?? "", city: c?.city ?? "" }); setNew(true); }}><Plus size={15} />New address</button></div>
          <div className="tabs" role="tablist">{tabs.map(([id, label, cnt]) => <button type="button" key={id} role="tab" aria-selected={tab === id} className={tab === id ? "on" : ""} onClick={() => setAdrTab({ ...adrTab, [k]: id })}>{label}<i>{cnt}</i></button>)}</div>
          <ul>{list.slice(0, 30).map((o) => <li key={o.label + o.address + o.pin + o.phone}><button type="button" className={got && sameAddr(o, a) ? "on" : ""} onClick={() => use(o)}><b>{o.label}{o.kind === "store" && <em>Drop at store</em>}{o.uses ? <em>Used {o.uses}× · {o.last}</em> : null}</b><small>{o.name} · {o.phone} · {[o.address, o.address2].filter(Boolean).join(", ")}, {o.city} {o.pin}</small></button></li>)}
            {!list.length && <li className="note">{query ? `Nothing here for “${adrQ[k].trim()}”.` : tab === "city" ? `No saved address in ${c?.city ?? "this city"} yet.` : "No saved address yet."}</li>}</ul>
          {list.length > 0 && <small className="cnt">{list.length > 30 ? `Showing 30 of ${list.length} · type to narrow` : `${list.length} address${list.length === 1 ? "" : "es"}`} · most used first</small>}
        </div>}
        {active && isNew && <div className="nb-grid form">
          <div className={pend[k] ? "wide nb-formhead inv" : "wide nb-formhead"}><b>{pend[k] ? `New address from invoice · ${invCo[k]}` : "New address"}</b>{pend[k] && <small>Not in saved addresses. Check each field, then verify and save.</small>}<button type="button" onClick={() => { setNew(false); setPend({ ...pend, [k]: false }); setA({ ...noAddr, pin: c?.pin ?? "", city: c?.city ?? "" }); }}>‹ Saved addresses</button></div>
          <div className="nb-quick">
            <div className="qh"><b>Fill it in one tap</b><small>Pick one way. You can edit after.</small><HowTo kind="address" /></div>
            {cust && <label className="tog"><input type="checkbox" checked={same} onChange={(e) => setA({ ...a, name: e.target.checked ? cName : "", phone: e.target.checked ? cPhone : "" })} /><span /><em>Same as customer<small>{cName} · {cPhone}</small><small className="h">Name and mobile</small></em></label>}
            <div className={(shot?.at === k ? "nb-shot busy" : "nb-shot") + (pbox ? " show" : "")}><input className="paste" value="" readOnly={shot?.at === k} onChange={() => {}} onPaste={(e) => { e.preventDefault(); const img = pastedImage(e.clipboardData); if (img) fromShot(img); else smart(e.clipboardData.getData("text")); }} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); fromShot(pastedImage(e.dataTransfer)); }}
              placeholder={shot?.at === k ? `Reading the screenshot… ${shot.pct}%` : "Paste the address here"} aria-label="Paste an address or a screenshot of it to fill the form" />
              <button type="button" className="pb" disabled={!!shot} title="Paste the copied address or screenshot" onClick={async () => {
                try {
                  const items = navigator.clipboard.read ? await navigator.clipboard.read() : [];
                  for (const it of items) { const ty = it.types.find((q) => q.startsWith("image/")); if (ty) return fromShot(new File([await it.getType(ty)], "pasted.png", { type: ty })); }
                  const txt = await navigator.clipboard.readText(); if (txt.trim()) smart(txt); else s.say("Nothing is copied yet. Copy the address first, then tap Paste.");
                } catch { setPbox(true); s.say("Press and hold the dotted box, then tap Paste."); }
              }}><ClipboardPaste size={15} /><span>Paste<i> address</i><small>Copied text</small></span></button>
              <label className="up" title="Choose a screenshot or photo of the address"><input type="file" accept="image/*" hidden disabled={!!shot} onChange={(e) => { fromShot(e.target.files?.[0]); e.target.value = ""; }} /><ImageUp size={15} /><span><s className="d">Upload screenshot</s><s className="m">Upload photo</s><small>Screenshot or photo</small></span></label></div>
            <small className="qn">Copy the address in WhatsApp and paste it here. Every box fills by itself.</small>
          </div>
          <label>Full name<input autoFocus value={a.name} onChange={(e) => setA({ ...a, name: e.target.value })} placeholder="Contact person" /></label>
          <label>Mobile number<input value={a.phone} onChange={(e) => setA({ ...a, phone: e.target.value.replace(/\D/g, "").slice(0, 10) })} inputMode="numeric" placeholder="10-digit mobile" /></label>
          <label className="wide">Address line 1<i>{a.address.length}/{ADDR_MAX}</i><input value={a.address} maxLength={ADDR_MAX} onChange={(e) => setA({ ...a, address: e.target.value })} placeholder="Shop / flat no., building" /></label>
          <label className="wide">Address line 2 (optional)<i>{(a.address2 ?? "").length}/{ADDR_MAX}</i><input value={a.address2 ?? ""} maxLength={ADDR_MAX} onChange={(e) => setA({ ...a, address2: e.target.value })} placeholder="Street, area" /></label>
          <label className="wide">Landmark (optional)<input value={a.landmark ?? ""} maxLength={ADDR_MAX} onChange={(e) => setA({ ...a, landmark: e.target.value })} placeholder="Near, opposite or behind a known place" /></label>
          <label>Pincode<input value={a.pin} onChange={(e) => { const pin = e.target.value.replace(/\D/g, "").slice(0, 6); setA({ ...a, pin }); if (pin.length === 6) lookupPin(pin).then((town) => { if (!town) return; setA({ ...a, pin, city: town.city }); if (!c || c.pin !== pin) (k === "pk" ? setFrom : setTo)(town); }); }} inputMode="numeric" placeholder="6 digits" /></label>
          <label>City<input value={a.city} onChange={(e) => setA({ ...a, city: e.target.value })} placeholder="City" /></label>
          <label>Email (optional)<input value={a.email ?? ""} onChange={(e) => setA({ ...a, email: e.target.value })} inputMode="email" placeholder="For tracking updates" /></label>
          <label>GSTIN (optional)<input value={a.gstin ?? ""} maxLength={15} onChange={(e) => setA({ ...a, gstin: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "") })} placeholder="15 characters" /></label>
          <button type="button" className={pend[k] ? "nb-orange wide" : "nb-navy wide"} onClick={save}>{pend[k] ? "Verify & save address" : "Save address"}</button>
        </div>}
      </div>
    );
  };
  const tid = chosen ? transporterId(chosen.name) : "";
  // What the invoice reader found, for the agent to check. An empty value is shown as "not found".
  const partyLine = (x: InvParty) => [x.company, x.person && x.person !== x.company ? x.person : "", x.mobile, [x.address, x.address2].filter(Boolean).join(", "), x.pin, x.gstin && "GSTIN " + x.gstin].filter(Boolean).join(" · ");
  const invFacts: [string, string][] = inv ? [["Invoice no.", inv.no], ["Invoice value", inv.value ? rupee(+inv.value) : ""], ["Consignor (pickup)", partyLine(inv.consignor)], ["Consignee (delivery)", partyLine(inv.consignee)],
    ["Products", inv.items.length ? `${inv.items.length} ${inv.items.length === 1 ? "line" : "lines"} · ` + inv.items.map((x) => `${x.name} × ${x.qty}${x.rate ? " @ ₹" + x.rate : ""}${x.hsn ? " (HSN " + x.hsn + ")" : ""}`).join("; ") : ""], ["Weight", inv.kg ? inv.kg + " kg" : ""], ["Boxes", inv.boxes ? String(inv.boxes) : ""], ["E-way bill", inv.eway]] : [];
  // Booking steps: pickup → delivery → invoice. One address step is open at a time; the invoice opens once both addresses are settled, or when the agent opens it.
  const pkGot = !!pk.address.trim() && !pkNew && !pend.pk, dlGot = !!dl.address.trim() && !dlNew && !pend.dl, pkBusy = pkNew || adrOpen.pk || !pkGot, dlBusy = dlNew || adrOpen.dl || !dlGot;
  const invNow = invShow === "open" || (invShow === "auto" && !pkBusy && !dlBusy), invGot = items.some((x) => x.name.trim());
  // Label, LR copy and manifest: view / print in a new tab, or share the picture on WhatsApp.
  const franchise = `${partner.name}, JDAC Franchise ${partner.city}`;
  const pastDoc = (o: Past): DocBooking => ({ awb: o.awb, no: o.no, date: o.date, carrier: o.carrier, mode: o.mode, cust: o.cust, from: o.from, to: o.to, kg: o.kg, boxes: o.boxes, invNo: o.invNo, value: o.value, eway: "", goods: "As per invoice", total: o.amount, pay: o.pay, cod: 0, franchise });
  const named = items.filter((x) => x.name.trim());
  const cur: DocBooking | null = done && chosen ? { awb, no: f.ord, date: dayText(Date.now() + 198e5), carrier: chosen.name, mode: chosen.label, cust: cust?.name ?? "", from: { ...pk, label: everyBook.find((o) => sameAddr(o, pk))?.label }, to: { ...dl, label: everyBook.find((o) => sameAddr(o, dl))?.label },
    kg: cw, boxes, invNo: f.invNo, value, eway: f.eway, goods: named.slice(0, 3).map((x) => `${x.name} × ${x.qty}`).join(", ") + (named.length > 3 ? ` + ${named.length - 3} more` : ""), total: chosen.total, pay: PAY[pay], cod: svc.cod ? +f.cod || 0 : 0, franchise } : null;
  const [docView, setDocView] = useState<{ kind: DocKind; b: DocBooking } | null>(null);
  const openDoc = (kind: DocKind, b: DocBooking) => setDocView({ kind, b });
  const printDoc = (kind: DocKind, b: DocBooking) => window.open(URL.createObjectURL(new Blob([docPage(kind, b)], { type: "text/html" })), "_blank");
  // Documents go to the customer as links (no login): nothing is downloaded, WhatsApp opens with the message ready.
  const docLinks = (kinds: DocKind[], b: DocBooking) => `*JDAC Logistics* · ${kinds.length === 3 ? "Shipping documents" : kinds.map((x) => DOCS[x].full).join(", ")}\nAWB ${b.awb} · ${b.from.city} → ${b.to.city} · ${b.kg} kg · ${bx(b.boxes)} · ${fullName(b.carrier)}\n\n${kinds.map((x) => `${DOCS[x].full}: ${docUrl(b.awb, x, base)}`).join("\n")}\n\nTap a link to download.`;
  const shareDoc = (kinds: DocKind[], b: DocBooking, mobile: string) => { window.open(`https://wa.me/${mobile ? "91" + mobile.replace(/\D/g, "").slice(-10) : ""}?text=${encodeURIComponent(docLinks(kinds, b))}`, "_blank"); };
  const docIcons = { label: Tag, lr: ScrollText, manifest: ClipboardList };
  // Documents: one button each. It opens the preview, where the document can be printed, shared or its link copied.
  const docBar = (b: DocBooking, mobile: string) => <div className="nb-docs1"><span>Documents</span>
    {(Object.keys(DOCS) as DocKind[]).map((x) => { const I = docIcons[x]; return <button type="button" key={x} onClick={() => openDoc(x, b)}><I size={14} />{DOCS[x].full}</button>; })}</div>;

  const vtabs = <div className="nb-vtabs" role="tablist"><button type="button" role="tab" aria-selected={view === "prices"} className={view === "prices" ? "on" : ""} onClick={() => setView("prices")}>Prices{ready && <i>{all.length}</i>}</button><button type="button" role="tab" aria-selected={view === "orders"} className={view === "orders" ? "on" : ""} onClick={() => setView("orders")}>{cust ? "Past bookings" : "All orders"}<i>{past.length}</i></button></div>;
  return (
    <section className="nb" aria-label="New booking">
      <div className="nb-cols">
        <div className="nb-calc">
          <div className="nb-top"><div><b>New booking</b><small>{kept ? "Unfinished booking restored" : "Franchise · GST included"}</small></div>
            {(cust || from || to) && !done && <button type="button" className="nb-clear" title="Clear this booking" onClick={reset}><X size={14} />Clear</button>}
            <input ref={file} type="file" accept="application/pdf,image/*,.pdf,.jpg,.jpeg,.png,.webp" hidden onChange={(e) => { readInvoice(e.target.files?.[0]); e.target.value = ""; }} />
            {/* On a phone the browser's own chooser is two steps deep, so the three sources are offered straight away: gallery, camera, PDF. */}
            {pickSrc && <div className="nb-src" role="dialog" aria-label="Choose the invoice from"><button type="button" className="shade" aria-label="Close" onClick={() => setPickSrc(false)} /><div className="box"><b>Add the invoice</b><small>Invoice, photo or a WhatsApp screenshot</small><div className="row">
              {([["Gallery", "Photos", "image/*", false, <ImageUp size={22} key="g" />], ["Camera", "Take a photo", "image/*", true, <Camera size={22} key="c" />], ["PDF", "From files", "application/pdf,.pdf", false, <FileUp size={22} key="p" />]] as [string, string, string, boolean, React.ReactNode][]).map(([l, d, acc, cam, ic]) => <label key={l}><input type="file" accept={acc} capture={cam ? "environment" : undefined} hidden onChange={(e) => { setPickSrc(false); readInvoice(e.target.files?.[0]); e.target.value = ""; }} />{ic}<b>{l}</b><small>{d}</small></label>)}
            </div><button type="button" className="x" onClick={() => setPickSrc(false)}>Cancel</button></div></div>}
            <button type="button" className={fromInvoice ? "nb-upload ok" : "nb-upload"} disabled={invScan >= 0} title="PDF, photo or screenshot (a WhatsApp screenshot also works). You can also paste a copied screenshot with Ctrl+V." onClick={() => (window.matchMedia("(pointer: coarse)").matches ? setPickSrc(true) : file.current?.click())}>{fromInvoice ? <CircleCheck size={16} /> : <FileUp size={16} />}{invScan >= 0 ? `Reading… ${invScan}%` : fromInvoice ? "Invoice read" : "Upload invoice"}</button><HowTo kind="invoice" light /></div>

          <div className="nb-body">
            <div className="nb-cust">
              <div className="nb-combo">
                <Search size={16} className="lead" />
                <input role="combobox" aria-expanded={listOpen} aria-controls="nb-custlist" aria-label="Customer name or mobile" autoComplete="off" value={cust ? `${cust.name} · ${cust.mobile}` : find} readOnly={!!cust} placeholder="Customer name or mobile"
                  onFocus={() => !cust && setListOpen(true)} onBlur={() => setTimeout(() => setListOpen(false), 150)} onChange={(e) => { setFind(e.target.value); setListOpen(true); }}
                  onKeyDown={(e) => { if (e.key === "Escape") setListOpen(false); if (e.key === "Enter" && matches[0] && !cust) { e.preventDefault(); choose(matches[0]); } }} />
                {cust ? <button type="button" className="clear" aria-label="Change customer" onClick={() => { setCust(null); setFind(""); setHist(false); setPk(from ? { ...noAddr, pin: from.pin, city: from.city } : noAddr); setPkNew(false); setPend({ ...pend, pk: false }); }}><X size={15} /></button> : <ChevronDown size={16} className="tail" />}
                {listOpen && !cust && <ul id="nb-custlist" role="listbox">
                  {added.filter((x) => !find.trim() || (x.name + x.mobile + (x.city ?? "") + (x.pin ?? "")).toLowerCase().includes(find.trim().toLowerCase())).slice(0, 4).map((x) => <li key={"a" + x.mobile} role="option" aria-selected={false}><button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { setCust(x); setListOpen(false); setFind(""); setShipper(null); const a = morePk.find((o) => o.owner === x.name); if (a && !pk.address) setPk(a); }}><b>{x.name}</b><small>{x.mobile}{x.city || x.pin ? ` · ${[x.city, x.pin].filter(Boolean).join(" ")}` : ""} · added by you</small></button></li>)}
                  {matches.map((x) => <li key={x.id} role="option" aria-selected={false}><button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => choose(x)}><b>{x.company}</b><small>{x.contact} · {x.mobile} · {x.city} {x.pin}</small></button></li>)}
                  {!matches.length && <li className="note">No customer found. Use + to add a new one.</li>}
                  {matches.length > 0 && <li className="note">{find.trim() ? `${matches.length} match${matches.length > 1 ? "es" : ""}` : `Showing ${matches.length} of ${sellers.length} · type to search`}</li>}
                </ul>}
              </div>
              <button type="button" className="nb-plus" aria-label="New walk-in customer" title="New walk-in customer" aria-expanded={adding} onClick={() => { setAdding(!adding); setListOpen(false); }}><Plus size={19} /></button>
              {cust && !adding && <button type="button" className="nb-histbtn" disabled={!past.length} onClick={() => { setView("orders"); setHq(""); setHroute(""); }}><Clock size={14} />{past.length ? `${past.length} past booking${past.length > 1 ? "s" : ""} · last ${past[0].date}` : "No bookings with you yet"}{past.length > 0 && <ChevronRight size={14} />}</button>}
              {invMatch && cust?.name === invMatch && !adding && <p className="nb-match"><CircleCheck size={14} />Shipper on the invoice is your customer <b>{invMatch}</b>. Their saved pickup address is selected.</p>}
              {shipper && !cust && !adding && <div className="nb-ship">
                <small>Two parties on this invoice · who is your customer?</small>
                <div className="two">{([["Sender · bill from", shipper], ["Receiver · bill to", shipper.alt]] as const).map(([lab, x]) => x && <button type="button" key={lab} className="party" onClick={() => {
                  const old = x.have ? sellers.find((q) => q.company === x.have) : undefined, mine = x.have ? added.find((q) => q.name === x.have) : undefined;
                  if (old) { setCust({ name: old.company, mobile: old.mobile }); setShipper(null); } else if (mine) { setCust(mine); setShipper(null); }
                  else { setNu({ name: x.name, mobile: x.mobile, email: x.email, gst: x.gst }); setCardAddr(x.addr); setAdding(true); setListOpen(false); } }}>
                  <i>{lab}</i><b>{x.name || "Name not found"}</b><span>{[x.mobile, x.gst && "GSTIN " + x.gst, x.addr && [x.addr.city, x.addr.pin].filter(Boolean).join(" ")].filter(Boolean).join(" · ") || "No contact details read"}</span>
                  <em className={x.have ? "have" : ""}>{x.have ? <><CircleCheck size={13} />Your customer · select</> : <><Plus size={13} />Add as customer</>}</em></button>)}</div>
                <div>{shipper.like.map((n) => <button type="button" key={n} onClick={() => { const x = sellers.find((q) => q.company === n); if (x) { setCust({ name: x.company, mobile: x.mobile }); setShipper(null); } }}>Use {n}</button>)}
                  <button type="button" onClick={() => setListOpen(true)}>Someone else</button><button type="button" onClick={() => setShipper(null)}>Ignore</button></div>
              </div>}
              {adding && <div className="nb-new">
                <span className="span head">{shipper && nu.name === shipper.name ? "New customer from the invoice" : "New walk-in customer"}<input ref={cardFile} type="file" accept="image/*" hidden onChange={(e) => { scanCard(e.target.files?.[0]); e.target.value = ""; }} />
                  <button type="button" className="card" disabled={scan >= 0} onClick={() => cardFile.current?.click()}><Camera size={14} />{scan >= 0 ? `Reading card… ${scan}%` : "Scan visiting card"}</button><button type="button" className="card clr" onClick={() => { setNu({ name: "", mobile: "", email: "", gst: "" }); setCardAddr(null); }}>Clear form</button><button type="button" aria-label="Close" onClick={() => setAdding(false)}><X size={15} /></button></span>
                <label className="span"><span>Name / business name</span><input autoFocus value={nu.name} onChange={(e) => setNu({ ...nu, name: e.target.value })} placeholder="Full name / business name" aria-label="Full name or business name" /></label>
                <label><span>Mobile number</span><input value={nu.mobile} onChange={(e) => setNu({ ...nu, mobile: e.target.value.replace(/\D/g, "").slice(0, 10) })} inputMode="numeric" placeholder="Mobile number" aria-label="Mobile number" onKeyDown={(e) => { if (e.key === "Enter") register(); }} /></label>
                <label><span>Email ID <i>optional</i></span><input value={nu.email} onChange={(e) => setNu({ ...nu, email: e.target.value })} inputMode="email" placeholder="Email ID (optional)" aria-label="Email ID, optional" /></label>
                <label><span>GSTIN <i>optional</i></span><input value={nu.gst} onChange={(e) => setNu({ ...nu, gst: e.target.value.toUpperCase() })} placeholder="GSTIN (optional)" aria-label="GSTIN, optional" /></label>
                <label><span>Aadhaar no. <i>optional · for KYC</i></span><input value={aadhaar} onChange={(e) => setAadhaar(e.target.value.replace(/\D/g, "").slice(0, 12))} inputMode="numeric" autoComplete="off" placeholder="12 digits" aria-label="Aadhaar number, optional" /></label>
                <label className="span"><span>Address <i>optional · saved as default pickup address</i></span><input value={cardAddr?.address ?? ""} maxLength={ADDR_MAX} onChange={(e) => setCardAddr({ ...(cardAddr ?? noCard), address: e.target.value })} placeholder="Shop / building, street, area" aria-label="Address, optional" /></label>
                <label><span>Pincode <i>optional</i></span><input value={cardAddr?.pin ?? ""} inputMode="numeric" placeholder="Pincode" aria-label="Pincode, optional" onChange={(e) => { const pin = e.target.value.replace(/\D/g, "").slice(0, 6); setCardAddr((c) => ({ ...(c ?? noCard), pin })); if (pin.length === 6) lookupPin(pin).then((t) => t && setCardAddr((c) => (c && c.pin === pin ? { ...c, city: t.city } : c))); }} /></label>
                <label><span>City <i>optional</i></span><input value={cardAddr?.city ?? ""} onChange={(e) => setCardAddr({ ...(cardAddr ?? noCard), city: e.target.value })} placeholder="City" aria-label="City, optional" /></label>
                <button type="button" className="nb-navy span" onClick={register}>Add customer</button>
              </div>}
            </div>

            {fromInvoice && invOpen && inv && <div className="nb-invbox" role="status">
              <button type="button" className="nb-invline" aria-expanded={invMore} onClick={() => setInvMore(!invMore)}><CircleCheck size={15} /><span>Invoice read · {invFacts.filter((x) => x[1]).length} of {invFacts.length} details found</span><ChevronDown size={15} className={invMore ? "up" : ""} /></button>
              {inv && <pre hidden data-invraw>{inv.raw}</pre>}{invMore && <dl>{invFacts.map(([label, val]) => <div key={label} className={val ? "" : "no"}><dt>{label}</dt><dd>{val || "Not found on the invoice"}</dd></div>)}</dl>}
            </div>}

            <div className="nb-route">
              <button type="button" className={!from ? "start" : ""} onClick={() => { setQ(""); setSheet("from"); }}><i className="dot" /><span><small>Pickup</small><b className={from ? "" : "ph"}>{from ? from.city : "City, area or pincode"}</b></span>{from ? <em>{from.pin}</em> : <em className="hot">Start here</em>}</button>
              <button type="button" onClick={() => { setQ(""); setSheet("to"); }}><i className="sq" /><span><small>Delivery</small><b className={to ? "" : "ph"}>{to ? to.city : "City, area or pincode"}</b></span>{to && <em>{to.pin}</em>}</button>
            </div>

            <div className="nb-two">
              <button type="button" className={"nb-tile" + (edit === "kg" ? " on" : "") + (miss.kg ? " need" : "")} onClick={() => { setEdit(edit === "kg" ? "" : "kg"); setMiss({ ...miss, kg: false }); }}><small>Total weight</small><b>{kg} <i>kg</i></b><span>{miss.kg ? "Not on invoice · check" : cw > kg ? `Charged ${cw.toLocaleString("en-IN")} kg by size` : "tap to change"}</span></button>
              <button type="button" className={"nb-tile" + (edit === "boxes" ? " on" : "") + (miss.boxes ? " need" : "")} onClick={() => { setEdit(edit === "boxes" ? "" : "boxes"); setMiss({ ...miss, boxes: false }); }}><small>Total boxes</small><b>{boxes} <i>{boxes === 1 ? "box" : "boxes"}</i></b><span>{miss.boxes ? "Not on invoice · check" : `≈ ${Math.round((cw / Math.max(boxes, 1)) * 10) / 10} kg each${cw > kg ? " charged" : ""}`}</span></button>
            </div>
            {edit === "kg" && <div className="nb-edit">
              <div><button type="button" aria-label="Less weight" onClick={() => setKg(Math.max(1, kg - 5))}><Minus size={16} /></button><label><input value={kg} onChange={(e) => setKg(Math.max(0, Math.min(20000, +e.target.value.replace(/\D/g, "") || 0)))} inputMode="numeric" aria-label="Total weight in kg" /><i>kg</i></label><button type="button" aria-label="More weight" onClick={() => setKg(kg + 5)}><Plus size={16} /></button></div>
              <input type="range" min={5} max={1000} step={5} value={Math.min(kg, 1000)} style={{ "--p": (Math.min(kg, 1000) / 1000) * 100 + "%" } as React.CSSProperties} onChange={(e) => setKg(+e.target.value)} aria-label="Weight scale" />
              <div className="nb-ticks2" aria-hidden="true"><span>5</span><span>250</span><span>500</span><span>750</span><span>1000</span></div>
              <p className="pick">{[25, 50, 100, 250, 500].map((v) => <button type="button" key={v} className={kg === v ? "on" : ""} onClick={() => setKg(v)}>{v}</button>)}<button type="button" className="nb-navy sm" onClick={() => setEdit("")}>Done <Check size={14} /></button></p>
            </div>}
            {edit === "boxes" && <div className="nb-edit">
              <div><button type="button" aria-label="Fewer boxes" onClick={() => row(0, { q: Math.max(1, rows[0].q - 1) })}><Minus size={16} /></button><label><input value={rows[0].q} onChange={(e) => row(0, { q: Math.max(1, Math.min(999, +e.target.value.replace(/\D/g, "") || 1)) })} inputMode="numeric" aria-label="Number of boxes" /><i>boxes</i></label><button type="button" aria-label="More boxes" onClick={() => row(0, { q: rows[0].q + 1 })}><Plus size={16} /></button></div>
              <input type="range" min={1} max={100} step={1} value={Math.min(rows[0].q, 100)} style={{ "--p": Math.min(rows[0].q, 100) + "%" } as React.CSSProperties} onChange={(e) => row(0, { q: +e.target.value })} aria-label="Boxes scale" />
              <div className="nb-ticks2" aria-hidden="true"><span>1</span><span>25</span><span>50</span><span>75</span><span>100</span></div>
              <p className="pick">{[1, 2, 5, 10, 20].map((v) => <button type="button" key={v} className={rows[0].q === v ? "on" : ""} onClick={() => row(0, { q: v })}>{v}</button>)}<button type="button" className="nb-navy sm" onClick={() => setEdit("")}>Done <Check size={14} /></button></p>
            </div>}

            <div className="nb-two">
              <button type="button" className={sheet === "dims" ? "nb-link on" : "nb-link"} aria-expanded={sheet === "dims"} onClick={() => setSheet(sheet === "dims" ? "" : "dims")}><span className="ic"><Package size={17} /></span><span><b>Dimensions</b><small>{dimNote}</small></span><ChevronRight size={15} className="chev" /></button>
              <button type="button" className={sheet === "svc" ? "nb-link on" : "nb-link"} aria-expanded={sheet === "svc"} onClick={() => setSheet(sheet === "svc" ? "" : "svc")}><span className="ic"><SlidersHorizontal size={17} /></span><span><b>Services</b><small>{svcNote}</small></span><ChevronRight size={15} className="chev" /></button>
            </div>
            {(sheet === "dims" || sheet === "svc") && <div className="nb-inline">
              <div className="nb-sheethead"><b>{sheet === "dims" ? "Dimensions" : "Services"}</b>{sheet === "dims" && <div className="nb-seg fill" role="group" aria-label="Measure in">{([["CM", "cm"], ["IN", "inch"], ["FT", "feet"]] as [Unit, string][]).map(([u, l]) => <button type="button" key={u} className={u === unit ? "on" : ""} aria-pressed={u === unit} onClick={() => setUnit(u)}>{l}</button>)}</div>}<button type="button" aria-label="Close" onClick={() => setSheet("")}><X size={17} /></button></div>
            {sheet === "dims" && <>
                <div className="nb-quick dq"><div className="qh"><b>Quick fill</b><small>Or type them below.</small><HowTo kind="dims" /></div>
                <div className={shot?.at === "dims" ? "nb-shot dm busy" : "nb-shot dm"}><input className="paste" value="" readOnly={shot?.at === "dims"} onChange={() => {}} onPaste={(e) => { e.preventDefault(); const img = pastedImage(e.clipboardData); if (img) dimShot(img); else dimText(e.clipboardData.getData("text"), "the pasted text"); }} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); dimShot(pastedImage(e.dataTransfer)); }}
                  placeholder={shot?.at === "dims" ? `Reading the screenshot… ${shot.pct}%` : "Paste the sizes here"} aria-label="Paste box sizes or a screenshot of them" />
                  <button type="button" className="pb" disabled={!!shot} title="Paste the copied sizes or their screenshot" onClick={async () => {
                    try { const items = navigator.clipboard.read ? await navigator.clipboard.read() : []; for (const it of items) { const ty = it.types.find((q) => q.startsWith("image/")); if (ty) return dimShot(new File([await it.getType(ty)], "pasted.png", { type: ty })); }
                      const txt = await navigator.clipboard.readText(); if (txt.trim()) dimText(txt, "the pasted text"); else s.say("Nothing is copied yet. Copy the sizes first, then tap Paste."); } catch { s.say("Press and hold the dotted box, then tap Paste."); }
                  }}><ClipboardPaste size={15} /><span>Paste<i> sizes</i><small>Copied text</small></span></button>
                  <label className="up" title="Choose a screenshot or photo of the sizes"><input type="file" accept="image/*" hidden disabled={!!shot} onChange={(e) => { dimShot(e.target.files?.[0]); e.target.value = ""; }} /><ImageUp size={15} /><span><s className="d">Upload screenshot</s><s className="m">Upload photo</s><small>Screenshot or photo</small></span></label></div></div>
                <div className="nb-dimhead"><small>Length × Breadth × Height</small><small>Qty</small></div>
                {rows.map((r, i) => <div key={i} className="nb-dim">
                  <i>{i + 1}</i>
                  <input value={r.l} onChange={(e) => row(i, { l: e.target.value })} inputMode="decimal" placeholder="L" aria-label={`Box ${i + 1} length`} /><span>×</span>
                  <input value={r.b} onChange={(e) => row(i, { b: e.target.value })} inputMode="decimal" placeholder="B" aria-label={`Box ${i + 1} breadth`} /><span>×</span>
                  <input value={r.h} onChange={(e) => row(i, { h: e.target.value })} inputMode="decimal" placeholder="H" aria-label={`Box ${i + 1} height`} />
                  <div className="qty"><button type="button" aria-label="Fewer" onClick={() => row(i, { q: Math.max(1, r.q - 1) })}>−</button><b>{r.q}</b><button type="button" aria-label="More" onClick={() => row(i, { q: r.q + 1 })}>+</button></div>
                  {rows.length > 1 && <button type="button" className="rm" aria-label={`Remove box size ${i + 1}`} onClick={() => setRows(rows.filter((_, j) => j !== i))}><X size={14} /></button>}
                  {unit !== "CM" && (apiBoxes[i].length_cm > 0 || apiBoxes[i].breadth_cm > 0 || apiBoxes[i].height_cm > 0) && <small className="cm">= {apiBoxes[i].length_cm} × {apiBoxes[i].breadth_cm} × {apiBoxes[i].height_cm} cm · sent to transporters in cm</small>}
                </div>)}
                <button type="button" className="nb-addrow" onClick={() => setRows([...rows, { l: "", b: "", h: "", q: 1 }])}>+ Add another box size</button>
                {/* One small table: the weight on the scale, then what each kind of transporter charges for these sizes. */}
                <div className="nb-wt" role="table" aria-label="Weight you pay for">
                  <div className="act" role="row"><span>Actual weight</span><b>{kg.toLocaleString("en-IN")} kg</b></div>
                  {vol > 0 && <div className="hd" role="row"><span>Type</span><span>By size</span><span>You pay</span></div>}
                  {vol > 0 && VOL_MODES.filter(([, d]) => d !== 5000 || boxes === 1).map(([l, d]) => { const v = volOf(d), pay = Math.ceil(Math.max(kg, v) - 1e-9); return <div key={l} role="row" className={"r" + (d === cdiv ? " on" : "")}><span>{l}</span><span>{v.toLocaleString("en-IN")} kg</span><b>{pay.toLocaleString("en-IN")} kg</b></div>; })}
                </div>
                <p className="nb-hint center">{unit === "CM" ? (vol > 0 ? "You pay the higher of actual and size weight." : "Add box sizes to see the weight by size.") : `Type in ${unit === "IN" ? "inches" : "feet"}. We convert to cm automatically for every transporter price.`}</p>
              </>}
              {sheet === "svc" && <div className="nb-svcgrid">
                <div><b>Goods payment</b><Seg v={svc.cod ? "COD" : "Prepaid"} opts={["Prepaid", "COD"]} on={(o) => setSvc({ ...svc, cod: o === "COD" })} /><small>{svc.cod ? "We collect from the buyer" : "Buyer has already paid"}</small></div>
                <div><b>Appointment delivery</b><Seg v={svc.appt ? "Yes" : "No"} opts={["No", "Yes"]} on={(o) => setSvc({ ...svc, appt: o === "Yes" })} /><small>Fixed time slot at receiver</small></div>
                <div className="full"><b>Freight mode</b><Seg v={PAY[pay]} opts={[PAY.prepaid, PAY.later, PAY.topay]} on={(o) => setPay((Object.keys(PAY) as (keyof typeof PAY)[]).find((k) => PAY[k] === o) ?? "later")} /><small>{pay === "prepaid" ? `Customer pays now · ${PREPAID_DISCOUNT * 100}% discount applied` : pay === "topay" ? `Receiver pays at delivery · ₹${TO_PAY_CHARGE} charge added · only transporters that accept To pay are shown` : `Customer pays after pickup · Prepaid gets ${PREPAID_DISCOUNT * 100}% off`}</small></div>
                <div className="full"><b>Insurance</b><Seg v={INS[ins]} opts={[INS.owner, INS.carrier, INS.third]} on={(o) => setIns((Object.keys(INS) as (keyof typeof INS)[]).find((k) => INS[k] === o) ?? "owner")} /><small>{ins === "owner" ? "Owner's risk · no charge" : ins === "carrier" ? "Transporter covers damage · charged on invoice value" : "Separate insurer policy · widest cover, costs the most"}</small></div>
                <div><b>Packaging</b><Seg v={svc.pack ? "Yes" : "No"} opts={["No", "Yes"]} on={(o) => setSvc({ ...svc, pack: o === "Yes" })} /><small>{svc.pack ? `${rupee(PACK_PER_KG * bill)} · only transporters that pack are shown` : `₹${PACK_PER_KG}/kg · done by the transporter`}</small></div>
                <div><b>Floor delivery</b><div className="nb-floor" role="group" aria-label="Delivery floor"><button type="button" aria-label="Lower floor" onClick={() => setFloors(Math.max(0, floors - 1))}>−</button><b>{floors ? `Floor ${floors}` : "Ground"}</b><button type="button" aria-label="Higher floor" onClick={() => setFloors(Math.min(30, floors + 1))}>+</button></div><small>{floors ? `${rupee(FLOOR_PER_KG * bill * floors)} · only transporters that deliver upstairs` : `₹${FLOOR_PER_KG}/kg per floor · ground free`}</small></div>
              </div>}
              {(sheet === "dims" || sheet === "svc") && <button type="button" className="nb-navy full" onClick={() => setSheet("")}>Done · update price</button>}
            </div>}
            <p className="nb-ticks">✓ GST included · ✓ Weight checked · ✓ Label, LR and manifest ready</p>
          </div>

          {(sheet === "from" || sheet === "to") && <><div className="nb-scrim" onClick={() => setSheet("")} /><div className="nb-sheet" role="dialog" aria-label={sheet === "from" ? "Pickup" : "Delivery"}>
            <div className="nb-sheethead"><i>{sheet === "from" ? 1 : 2}</i><b>{sheet === "from" ? "Pickup — where from?" : "Delivery — where to?"}</b><button type="button" aria-label="Close" onClick={() => setSheet("")}><X size={17} /></button></div>
            {(sheet === "from" || sheet === "to") && <>
              {sheet === "to" && from && <p className="nb-set"><Check size={13} strokeWidth={3} />Pickup set: <b>{from.city}</b> <em>{from.pin}</em><button type="button" onClick={() => { setQ(""); setSheet("from"); }}>Change</button></p>}
              {sheet === "from" && <p className="nb-hint">Type a city, an area name or the 6-digit pincode</p>}
              <div className="nb-search"><Search size={16} /><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Type city, area or 6-digit pincode" aria-label="Search place" onKeyDown={(e) => { if (e.key === "Enter" && places[0]) place(places[0]); else if (e.key === "Enter" && anyPin) usePin(); if (e.key === "Escape") setSheet(""); }} /></div>
              {!q.trim() && <small className="nb-pop">Popular</small>}
              <ul className="nb-places">{places.map((c) => <li key={c.pin}><button type="button" onClick={() => place(c)}><MapPin size={15} /><span>{c.city}<small> · {c.state}</small></span><em>{c.pin}</em></button></li>)}
                {!places.length && anyPin && <li><button type="button" onClick={usePin}><MapPin size={15} /><span>Use pincode {q.trim()}<small> · city and state are filled from the pincode</small></span><em>{pinBusy ? "Finding…" : "Select"}</em></button></li>}
                {!places.length && !anyPin && <li className="note">Type the full 6-digit pincode to use any place in India.</li>}</ul>
            </>}
          </div></>}
        </div>

        <div className="nb-right">
        <aside className="nb-prices" aria-label="Prices">
          {view !== "prices" && <div className="nb-phead">{vtabs}</div>}
          {view === "prices" && <>
          <div className="nb-phead">{vtabs}<b>{ready ? `${all.length} prices found` : "Prices from your transporters"}{ready && <small>{route} · {bill} kg · {boxes} {boxes === 1 ? "box" : "boxes"} · {pay === "prepaid" ? `Prepaid ${PREPAID_DISCOUNT * 100}% off` : pay === "topay" ? "To pay" : "Pay after pickup"} · {INS[ins]} insurance</small>}</b>
            {ready && <button type="button" className={quote ? "nb-quote on" : "nb-quote"} aria-expanded={quote} onClick={() => setQuote(!quote)}><Send size={14} />Quotation</button>}
            {ready && !qSent && <button type="button" className={markup ? "nb-quote mk on" : "nb-quote mk"} aria-expanded={mkOpen} onClick={() => setMkOpen(!mkOpen)}><Percent size={14} />{markup ? `Markup ${markup > 0 ? "+" : ""}${markup}%` : "Markup"}</button>}
            {chosen && !done ? <button type="button" className="nb-quote" onClick={() => { setPick(""); setStage(""); }}>Change transporter</button> : <Seg v={sort === "cheap" ? "Cheapest" : "Fastest"} opts={["Cheapest", "Fastest"]} on={(o) => setSort(o === "Cheapest" ? "cheap" : "fast")} />}</div>
          {ready && qSent && <div className="nb-qlock" role="status"><Lock size={15} /><span>Quotation sent {qSent.via === "copied" ? "(copied)" : "by " + qSent.via} at {qSent.at} · price fixed{markup ? ` with markup ${markup > 0 ? "+" : ""}${markup}%` : ""}</span><button type="button" onClick={() => setQSent(null)}>Change price</button></div>}
          {ready && !qSent && mkOpen && <div className={markup ? "nb-markup on" : "nb-markup"} role="group" aria-label="Your markup">
              <span>Your markup</span>
              <button type="button" aria-label="Lower markup" disabled={markup <= MARKUP_MIN} onClick={() => setMarkup(markup - 1)}><Minus size={14} /></button>
              <small>{MARKUP_MIN}%</small><input type="range" min={MARKUP_MIN} max={MARKUP_MAX} step={1} value={markup} style={{ "--p": ((markup - MARKUP_MIN) / (MARKUP_MAX - MARKUP_MIN)) * 100 + "%" } as React.CSSProperties} onChange={(e) => setMarkup(+e.target.value)} aria-label={`Markup from ${MARKUP_MIN}% to ${MARKUP_MAX}%`} /><small>+{MARKUP_MAX}%</small>
              <button type="button" aria-label="Raise markup" disabled={markup >= MARKUP_MAX} onClick={() => setMarkup(markup + 1)}><Plus size={14} /></button>
              <b className={markup === MARKUP_MAX || markup === MARKUP_MIN ? "end" : ""} aria-live="polite">{markup > 0 ? "+" : ""}{markup}%</b>
              <button type="button" className="reset" disabled={markup === 0} title="Back to the JDAC price, no markup" onClick={() => setMarkup(0)}>{markup === 0 ? "No markup" : "Reset to 0%"}</button></div>}
          {ready && quote && <div className="nb-qbar" role="toolbar" aria-label="Quotation">
            <b>{quoted.length ? `${quoted.length} selected` : "Tick transporters below"}</b>
            {quoted.length > 0 ? <><a className="nbwa" href={wa(quoteText)} target="_blank" rel="noreferrer" onClick={() => sentNow("WhatsApp")}>WhatsApp</a><button type="button" onClick={() => setMailBox({ subject: "JDAC freight quotation", body: plain(quoteText), src: quoteText, q: true })}>Email</button><button type="button" onClick={() => { copy("q", quoteText); sentNow("copied"); }}>{copied === "q" ? `Copied ${quoted.length} ✓` : "Copy"}</button></> : <small>{cust ? `Quote goes to ${cust.name}` : "Choose a customer to send on WhatsApp directly"}</small>}
            <button type="button" className="x" aria-label="Close quotation" onClick={() => { setQuote(false); setQsel(null); }}><X size={15} /></button>

          </div>}
          {!(chosen && !done) && !quote && <div className="nb-modes"><button type="button" className={filter === "all" ? "on" : ""} onClick={() => setFilter("all")}>All{ready && <i>{all.length}</i>}</button>
            {modes.filter((m) => carriers.some((c) => c.mode === m.id)).map((m) => { const n = all.filter((r) => r.mode === m.id).length; return <button type="button" key={m.id} className={filter === m.id ? "on" : ""} disabled={ready && !n} onClick={() => setFilter(m.id)}><m.icon size={14} style={{ color: filter === m.id ? "#fff" : m.color }} />{m.label}{ready && <i>{n}</i>}</button>; })}</div>}
          {!ready && <div className="nb-empty"><b>{from ? "Choose delivery city" : "Choose pickup city"}</b><p>Every transporter's price appears here instantly, with the breakup.</p></div>}
          {ready && boxes > 1 && bill <= 70 && <p className="nb-courier"><Package size={14} />Sending just 1 box? Courier prices show only for a single box.<button type="button" onClick={() => setRows([{ ...rows[0], q: 1 }])}>Make it 1 box</button></p>}
          {ready && <div className={chosen && !quote ? "nb-list one" : "nb-list"}>{(chosen && !quote ? [chosen] : quote ? sorted : shown).map((r) => <div key={r.id} className={"nb-card" + (quote ? (qIds.includes(r.id) ? " on" : "") : chosen?.id === r.id ? " on" : "") + (r.id === cheapest ? " best" : "")} style={{ borderLeftColor: r.color }}>
            <div className="r1"><span className="ic" style={{ color: r.color }}><r.icon size={18} aria-hidden="true" /><small>{r.label}</small></span>
              <div className="grow"><b>{r.name}{r.id === cheapest && <i className="flag">Cheapest</i>}</b>
                <p className="rt">{rated[r.name] ? <small className="rate" title={`${rated[r.name][1]} ratings from your delivered shipments`}><Star size={11} fill="currentColor" />{(rated[r.name][0] / rated[r.name][1]).toFixed(1)}<i>({rated[r.name][1]})</i></small> : <small className="norate">No ratings yet</small>}<small><Clock size={11} />{r.eta}</small></p>
                <p className="svc"><span className={r.door[0] ? "door" : "self"}>{r.door[0] ? <Truck size={12} /> : <Package size={12} />}{r.door[0] ? "Door pickup" : "Self drop"}</span><i>→</i><span className={r.door[1] ? "door" : "self"}>{r.door[1] ? <Truck size={12} /> : <Package size={12} />}{r.door[1] ? "Door delivery" : "Self collect"}</span></p></div>
              <div className="amt"><b>{rupee(r.total)}</b><small title={`Charged weight ${r.wt} kg (volumetric ÷ ${r.div}) at ₹${(r.total / r.wt).toFixed(2)} per kg, GST included`}><u>{r.wt.toLocaleString("en-IN")} kg</u> × ₹{(r.total / r.wt).toFixed(2)}</small></div>
              <div className="act">{quote ? <button type="button" role="checkbox" aria-checked={qIds.includes(r.id)} className={qIds.includes(r.id) ? "nb-tick on" : "nb-tick"} onClick={() => qToggle(r.id)}>{qIds.includes(r.id) ? <><Check size={14} strokeWidth={3} />Added</> : "+ Quote"}</button> : <button type="button" className="nb-book" onClick={() => book(r.id)}>{chosen?.id === r.id ? "Selected ✓" : "Book ›"}</button>}<button type="button" className="brk" aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? "" : r.id)}>Breakup <ChevronDown size={12} /></button></div></div>
            {open === r.id && <ul className="brkup"><li><span>Transporter type</span><b>{r.badge}</b></li>{r.lines.map(([l, v]) => <li key={l}><span>{l}</span><b>{v < 0 ? "− " + rupee(-v) : rupee(v)}</b></li>)}
              <li className="tot"><span>Total · customer pays</span><b>{rupee(r.total)}</b></li>
</ul>}
          </div>)}</div>}
          {ready && !shown.length && !chosen && <div className="nb-empty"><b>No {modes.find((m) => m.id === filter)?.label} price for this shipment</b><p>Try All, or change the number of boxes.</p></div>}
          </>}
          {view === "orders" && <div className="nb-ords">
            <div className="nb-search sm"><Search size={15} /><input value={hq} onChange={(e) => { setHq(e.target.value); setHshow(8); }} placeholder={cust ? "Search order no., AWB, city, receiver or transporter" : "Search order no., AWB, customer, city or receiver"} aria-label="Search orders" /></div>
            {topRoutes.length > 1 && <div className="nb-modes"><button type="button" className={!hroute ? "on" : ""} onClick={() => setHroute("")}>All<i>{past.length}</i></button>{topRoutes.map(([r, n]) => <button type="button" key={r} className={hroute === r ? "on" : ""} onClick={() => { setHroute(hroute === r ? "" : r); setHshow(8); }}>{r}<i>{n}</i></button>)}</div>}
            {!past.length ? <div className="nb-empty"><b>No bookings with you yet</b><p>{cust?.name}'s shipments will be listed here after the first booking.</p></div> : <ul>
              {found.slice(0, hshow).map((o) => { const M = modes.find((m) => m.label === o.mode) ?? modes[0], rate = stars[o.awb] ?? o.rating; return <li key={o.awb} className="nb-ord" style={{ borderLeftColor: M.color }}>
                <div className="r1"><span className="ic" style={{ color: M.color }}><M.icon size={17} aria-hidden="true" /><small>{o.mode}</small></span>
                  <div className="grow"><b>{o.no} · {o.from.city} → {o.to.city}</b><small>{o.date} · {!cust && o.cust + " to "}{o.to.label} · {o.kg} kg · {bx(o.boxes)} · {o.carrier}{o.items?.length ? " · " + o.items.map((x) => `${x.name} × ${x.qty}`).join(", ") : ""}</small>
                    <p><i className={"st " + o.status.toLowerCase().replace(" ", "")}>{o.status === "Delivered" ? `Delivered in ${o.days} days` : o.status}</i>{o.status === "Delivered" && <span className="nb-stars" role="group" aria-label={`Rating for ${o.no}: ${rate || "not rated"}`}>{[1, 2, 3, 4, 5].map((v) => <button type="button" key={v} aria-label={`${v} star${v > 1 ? "s" : ""}`} className={v <= rate ? "on" : ""} onClick={() => setStars({ ...stars, [o.awb]: v })}><Star size={14} fill={v <= rate ? "currentColor" : "none"} /></button>)}{!rate && <small>Rate it</small>}</span>}</p></div>
                  <div className="amt"><b>{rupee(o.amount)}</b><small>₹{(o.amount / o.kg).toFixed(2)}/kg</small><small>{o.pay}</small></div>
                  <div className="act"><button type="button" className="nb-book" onClick={() => again(o)}>Repeat ›</button><button type="button" className="brk" aria-expanded={docs === o.awb} onClick={() => setDocs(docs === o.awb ? "" : o.awb)}>Label · LR <ChevronDown size={12} /></button></div></div>
                {docs === o.awb && docBar(pastDoc(o), o.mobile)}
              </li>; })}
              {!found.length && <li className="note">No order matches. Try the order number, a city or the receiver's name.</li>}
            </ul>}
            {found.length > hshow && <button type="button" className="nb-addrow" onClick={() => setHshow(hshow + 10)}>Show 10 more · {found.length - hshow} left</button>}
            {past.length > 0 && <small className="cnt">Showing {Math.min(hshow, found.length)} of {found.length}{found.length !== past.length ? ` (from ${past.length})` : ""} · newest first</small>}
          </div>}
        </aside>
      {chosen && !done && !stage && <div className="nb-bookstep" ref={bookRef}>
          <div className="nb-bhead"><b>Book · {chosen.name}</b><small>{cust ? `For ${cust.name}` : "Choose the customer at the top"}</small>
            {fromInvoice && <span className="nb-tag">From invoice{f.invNo ? " " + f.invNo : ""}</span>}</div>
          <ol className="nb-steps">{([["Pickup", pkGot, !pkGot || pkBusy, () => setAdrOpen({ pk: true, dl: false })], ["Delivery", dlGot, pkGot && !pkBusy && dlBusy, () => setAdrOpen({ pk: false, dl: true })], ["Invoice", invGot, invNow, () => setInvShow("open")]] as [string, boolean, boolean, () => void][]).map(([label, ok, now, go], i) => <li key={label} className={(ok ? "ok" : "") + (now ? " now" : "")}><button type="button" onClick={go}><i>{ok ? <Check size={12} strokeWidth={3.5} /> : i + 1}</i>{label}</button></li>)}</ol>
        <div className="nb-bk2">
            {swap && cust?.name === swap.name && <div className="nb-swap" role="status"><span><b>Your pickup and delivery are kept as you filled them.</b><small>{swap.name}&apos;s saved address: {swap.adr.address}, {swap.adr.city} {swap.adr.pin}</small></span>
              <button type="button" onClick={() => setSwap(null)}>Keep mine</button>
              <button type="button" className="use" onClick={() => { setPk(swap.adr); setPkNew(false); setPend({ ...pend, pk: false }); const c = cities.find((c) => c.city === swap.adr.city); if (c) setFrom({ ...c, pin: swap.adr.pin }); setSwap(null); s.say(`Pickup changed to ${swap.name}'s saved address. Prices updated.`); }}>Use customer&apos;s pickup</button></div>}
            <div className="nb-adrs">
              {addr(1, "Pickup", pk, setPk, from, pkNew, setPkNew, morePk, setMorePk, "pk")}
              {addr(2, "Delivery", dl, setDl, to, dlNew, setDlNew, moreDl, setMoreDl, "dl")}
            </div>
            <div className={"nb-adr inv" + (invGot ? " ok" : "") + (invNow ? " open" : "")}><div className="hd"><i>{invGot ? <Check size={12} strokeWidth={3.5} /> : 3}</i><b>Invoice details</b><span className="grow" /><button type="button" aria-expanded={invNow} onClick={() => setInvShow(invNow ? "closed" : "open")}>{invNow ? "Close" : "Open"}</button></div>
              {!invNow && <p className="sel"><b>{f.invNo || "No invoice or order no. yet"}</b><small>{value ? rupee(value) : "Value not entered"} · {items.filter((x) => x.name.trim()).length} product{items.filter((x) => x.name.trim()).length === 1 ? "" : "s"} · e-way bill {ewayLater ? "at pickup" : f.eway || "not entered"}</small></p>}
              {invNow && <div className="nb-grid">
              <label>Invoice or order no.<span className="nb-auto"><input value={f.invNo} onChange={set("invNo")} placeholder="Either number" /><button type="button" onClick={() => auto("ord")}><Sparkles size={13} />Auto</button></span></label>
              <label>Invoice value (₹){priced && <i>Auto · qty × rate</i>}<input value={f.value} onChange={set("value")} readOnly={priced} className={priced ? "auto" : ""} inputMode="numeric" placeholder="0" /></label>
              <div className="wide nb-ewrow">
                <label className={value >= EWAY_FROM ? "ew must" : "ew"}><span>E-way bill no.<em>{value >= EWAY_FROM ? `Required from ${rupee(EWAY_FROM)} · can be added later` : "optional"}</em></span><input value={f.eway} onChange={set("eway")} inputMode="numeric" placeholder="12 digits, if the customer has it" maxLength={12} /></label>
                <div className="nb-tid"><small>{fullName(chosen.name)} · Transporter ID</small>
                {tid ? <><code>{tid}</code><a className="nbwa" href={wa(`JDAC Logistics · Transporter ID for your e-way bill\nTransporter: *${fullName(chosen.name)}*\nTransporter ID: *${tid}*`)} target="_blank" rel="noreferrer" title={cust ? `Opens WhatsApp to ${cust.name} · ${cust.mobile}` : "Opens WhatsApp"}><MessageCircle size={13} />WhatsApp</a><button type="button" onClick={() => copy("tid", idLine(chosen.name, tid))}>{copied === "tid" ? <Check size={13} /> : <Copy size={13} />}{copied === "tid" ? "Copied" : "Copy"}</button></> : <b>ID not added for this transporter yet</b>}</div>
              </div>
              <div className="wide nb-att" role="group" aria-label="Documents attached to this booking">
                <span className="lead"><Paperclip size={14} /><b>Attach documents</b><small>optional · saved with the booking</small></span>
                {([["inv", "Invoice", "application/pdf,image/*", false], ["eway", "E-way bill", "application/pdf,image/*", false], ["photos", "Shipment photos", "image/*", true]] as const).map(([k, l, acc, many]) => <div key={k} className={att[k].length ? "slot has" : "slot"}>
                  <label><input type="file" accept={acc} multiple={many} hidden onChange={(e) => { addAtt(k, e.target.files); e.target.value = ""; }} />{att[k].length ? <CircleCheck size={14} /> : <FileUp size={14} />}<b>{l}</b><small>{att[k].length ? (many ? `${att[k].length} added · + more` : "Added · replace") : many ? "Add photos" : "Add file"}</small></label>
                  {att[k].length > 0 && <ul>{att[k].map((x, n) => <li key={x.url}>{x.img ? <a href={x.url} target="_blank" rel="noreferrer" title={"View " + x.name}><img src={x.url} alt={x.name} /></a> : <a href={x.url} target="_blank" rel="noreferrer" className="pdf" title={"View " + x.name}>PDF</a>}<button type="button" aria-label={"Remove " + x.name} onClick={() => dropAtt(k, n)}><X size={11} /></button></li>)}</ul>}
                </div>)}
              </div>
              {svc.cod && <label className="wide">COD amount to collect (₹)<input value={f.cod} onChange={set("cod")} inputMode="numeric" placeholder="Paid to the customer's bank" /></label>}
              <div className="wide nb-items">
                <div className="head"><b>Products <i>{items.filter((x) => x.name.trim()).length}</i></b><small>{items.reduce((n, x) => n + (+x.qty || 0), 0)} pcs{priced ? ` · ${rupee(sumItems(items))}` : ""}</small></div>
                <div className="cols" aria-hidden="true"><span>Product name</span><span>Qty</span><span>Rate ₹</span><span>HSN</span><span>Amount</span><span /></div>
                <div className="list">{items.map((x, i) => <Fragment key={i}><div className="item">
                  <input value={x.name} onChange={(e) => { const v = e.target.value, hit = goods.find((q) => q.name === v); item(i, hit ? { name: v, rate: x.rate || hit.rate, hsn: x.hsn || hit.hsn } : { name: v }); }} placeholder="What is being shipped?" autoComplete="off" onFocus={() => setGoodsAt(i)} onBlur={() => setGoodsAt(-1)} aria-label={`Product ${i + 1} name`} />
                  <input value={x.qty} onChange={(e) => item(i, { qty: e.target.value.replace(/\D/g, "") })} inputMode="numeric" placeholder="1" aria-label={`Product ${i + 1} quantity`} />
                  <input value={x.rate} onChange={(e) => item(i, { rate: e.target.value.replace(/[^\d.]/g, "") })} inputMode="decimal" placeholder="0" aria-label={`Product ${i + 1} rate per piece`} />
                  <input value={x.hsn} onChange={(e) => item(i, { hsn: e.target.value })} inputMode="numeric" placeholder="—" aria-label={`Product ${i + 1} HSN`} />
                  <b>{(+x.qty || 0) * (+x.rate || 0) > 0 ? rupee((+x.qty || 0) * (+x.rate || 0)) : "—"}</b>
                  <button type="button" aria-label={`Remove product ${i + 1}`} disabled={items.length === 1} onClick={() => putItems(items.filter((_, j) => j !== i))}><X size={14} /></button>
                  {goodsAt === i && (() => { const t = x.name.trim().toLowerCase(), all = [...goods.map((q) => ({ name: q.name, mine: true, rate: q.rate, hsn: q.hsn })), ...COMMON.filter((q) => !goods.some((m) => m.name.toLowerCase() === q.toLowerCase())).map((q) => ({ name: q, mine: false, rate: "", hsn: "" }))].filter((q) => q.name.toLowerCase() !== t && (!t || q.name.toLowerCase().includes(t))).slice(0, 8);
                    return all.length ? <div className="nb-goods" role="listbox" aria-label="Product suggestions">{all.map((q) => <button type="button" role="option" aria-selected="false" key={q.name} className={q.mine ? "mine" : ""} onPointerDown={(e) => e.preventDefault()} onClick={() => { item(i, { name: q.name, rate: x.rate || q.rate, hsn: x.hsn || q.hsn }); setGoodsAt(-1); }}>{q.name}{q.mine && <small>used before</small>}</button>)}</div> : null; })()}
                  <i className="lb lbq" aria-hidden="true">Qty</i><i className="lb lbr" aria-hidden="true">Rate ₹ each</i><i className="lb lbh" aria-hidden="true">HSN</i>
                </div>
                </Fragment>)}</div>
                <button type="button" className="nb-addrow" onClick={() => setItems([...items, { name: "", qty: "1", hsn: "", rate: "" }])}>+ Add another product</button>
                <button type="button" className="nb-navy nb-invsave" onClick={() => { if (!items.some((x) => x.name.trim())) return s.say("Add at least one product, then save."); setGoodsAt(-1); setInvShow("closed"); s.say(`Invoice details saved · ${items.filter((x) => x.name.trim()).length} ${items.filter((x) => x.name.trim()).length === 1 ? "product" : "products"}.`); }}><Check size={16} />Save invoice details</button>
              </div>
            </div>}</div>
          </div>
          <div className="nb-pay">
            <div className="grow"><b>{chosen.name} · {route}</b><small>{cw} kg · {boxes} {boxes === 1 ? "box" : "boxes"} · {chosen.door[0] ? "Door pickup" : "Self drop"} › {chosen.door[1] ? "Door delivery" : "Self collect"} · {pay === "prepaid" ? "customer pays now" : pay === "topay" ? "receiver pays at delivery" : "customer pays after pickup"}</small>
              {short > 0 && <small className="warn">Wallet short by {money(short)}. <Link href="/passbook">Recharge</Link> before booking (this sample lets you continue).</small>}</div>
            <div className="tot"><b>{money(chosen.total)}</b><small>GST included</small></div>
            <button type="button" className="nb-orange" onClick={confirm}>{pay === "prepaid" ? "Continue to payment" : "Continue to confirm"}</button>
          </div>
        </div>}

        {docView && <Modal title={DOCS[docView.kind].full} sub={`AWB ${docView.b.awb} · ${fullName(docView.b.carrier)} · sample layout`} onClose={() => setDocView(null)}>
          <div className="nb-docview">
            <div className="tabs" role="tablist">{(Object.keys(DOCS) as DocKind[]).map((k) => <button type="button" key={k} role="tab" aria-selected={docView.kind === k} className={docView.kind === k ? "on" : ""} onClick={() => setDocView({ ...docView, kind: k })}>{DOCS[k].full}</button>)}</div>
            <div className="paper"><iframe title={DOCS[docView.kind].full} srcDoc={docPage(docView.kind, docView.b)} style={{ width: DOCS[docView.kind].w + 40, height: DOCS[docView.kind].h + 40 }} /></div>
            <div className="acts"><button type="button" className="go" onClick={() => printDoc(docView.kind, docView.b)}><Printer size={14} />Print or save as PDF</button>
              <button type="button" className="nbwa" onClick={() => shareDoc([docView.kind], docView.b, cust?.mobile ?? "")}><Send size={14} />WhatsApp link</button>
              <button type="button" onClick={() => copy("dv", docUrl(docView.b.awb, docView.kind, base))}>{copied === "dv" ? <Check size={14} /> : <Link2 size={14} />}{copied === "dv" ? "Link copied" : "Copy link"}</button></div>
          </div>
        </Modal>}
        {mailBox && <Modal title="Email to the customer" sub="Check the message, then send it from Gmail or your mail app" icon={<Send size={18} />} onClose={() => setMailBox(null)}>
          <div className="nb-mail">
            <label>To<input value={mailTo || cust?.email || ""} onChange={(e) => setMailTo(e.target.value)} inputMode="email" placeholder="Customer's email ID" /></label>
            <label>Subject<input value={mailBox.subject} onChange={(e) => setMailBox({ ...mailBox, subject: e.target.value })} /></label>
            <iframe title="Email preview" srcDoc={emailHtml(mailBox.src, base + "/logo.png")} />
            <div><button type="button" className="go" onClick={() => copyDesign(mailBox, `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(mailTo || cust?.email || "")}&su=${encodeURIComponent(mailBox.subject)}`)}>{copied === "design" ? "Copied ✓ · paste in Gmail" : "Copy design and open Gmail"}</button>
              <a href={`mailto:${mailTo || cust?.email || ""}?subject=${encodeURIComponent(mailBox.subject)}&body=${encodeURIComponent(mailBox.body)}`} onClick={() => mailBox.q && sentNow("email")}>Mail app (plain text)</a>
              <button type="button" onClick={() => copy("mail", mailBox.body)}>{copied === "mail" ? "Copied ✓" : "Copy text"}</button></div>
            <small>Gmail opens in the account you are signed in to, with the customer and subject filled. Press Ctrl+V (or long-press and Paste) in the message box to drop this design in, then Send. Nothing is sent from this panel by itself.</small>
          </div>
        </Modal>}
        {idsOpen && <Modal title="Transporter IDs" sub="For the customer's e-way bill. Your booking stays as it is." icon={<Truck size={18} />} onClose={() => setIdsOpen(false)}>
          <div className="nb-ids"><input autoFocus value={idQ} onChange={(e) => setIdQ(e.target.value)} placeholder="Search transporter" aria-label="Search transporter" />
            <ul>{transporters.filter(([n]) => n.toLowerCase().includes(idQ.trim().toLowerCase())).map(([n, id]) => <li key={n} className={n === chosen?.name ? "on" : ""}><b>{n}</b><code>{id}</code><button type="button" onClick={() => copy("id" + n, id)}>{copied === "id" + n ? "Copied" : "Copy"}</button></li>)}</ul></div>
        </Modal>}
        {chosen && !done && stage && <div className="nb-paystep" ref={payRef}>
          <div className="nb-bhead bk"><b>Confirm booking</b><small>Check the details, choose how the customer pays, then book.</small><button type="button" className="nb-back" onClick={() => backTo("")}>‹ Edit details</button></div>
          <ul className="nb-rev">
            <li><small>Customer</small><b>{cust?.name}</b><button type="button" onClick={() => { setStage(""); window.scrollTo({ top: 0, behavior: "smooth" }); }} aria-label="Change customer" title="Change"><Pencil size={14} /></button></li>
            <li><small>Transporter</small><b>{fullName(chosen.name)}</b><button type="button" onClick={() => { setPick(""); setStage(""); window.scrollTo({ top: 0, behavior: "smooth" }); }} aria-label="Change transporter" title="Change"><Pencil size={14} /></button></li>
            <li><small>Shipment</small><b>{route} · {cw} kg · {boxes} {boxes === 1 ? "box" : "boxes"}</b><button type="button" onClick={() => { setStage(""); window.scrollTo({ top: 0, behavior: "smooth" }); }} aria-label="Change shipment" title="Change"><Pencil size={14} /></button></li>
            <li className="adr pk"><small>Pickup</small><b title={[pk.name, pk.address, pk.address2, pk.landmark, `${pk.city} ${pk.pin}`].filter(Boolean).join(", ")}>{pk.name} · {pk.city} {pk.pin}<i>{[pk.address, pk.address2, pk.landmark].filter(Boolean).join(", ")}</i></b><button type="button" onClick={() => backTo("pk")} aria-label="Change pickup" title="Change"><Pencil size={14} /></button></li>
            <li className="adr dl"><small>Delivery</small><b title={[dl.name, dl.address, dl.address2, dl.landmark, `${dl.city} ${dl.pin}`].filter(Boolean).join(", ")}>{dl.name} · {dl.city} {dl.pin}<i>{[dl.address, dl.address2, dl.landmark].filter(Boolean).join(", ")}</i></b><button type="button" onClick={() => backTo("dl")} aria-label="Change delivery" title="Change"><Pencil size={14} /></button></li>
            <li><small>Invoice</small><b>{[f.invNo || "No invoice no.", value ? rupee(value) : "", `${items.filter((q) => q.name.trim()).length} ${items.filter((q) => q.name.trim()).length === 1 ? "product" : "products"}`, f.eway ? "E-way " + f.eway : ""].filter(Boolean).join(" · ")}</b><button type="button" onClick={() => backTo("")} aria-label="Change invoice" title="Change"><Pencil size={14} /></button></li>
            <li className="amt"><small>Amount · GST included</small><b>{rupee(chosen.total)}</b></li>
          </ul>
          {/* The payment step follows the freight mode: Pay after pickup, Prepaid or To pay. It can be changed here. */}
          <div className="nb-paymode" role="group" aria-label="How the customer pays">
            {(() => { const L = chosen.total + (pay === "prepaid" ? chosen.off0 : 0) - (pay === "topay" ? TO_PAY_CHARGE : 0), P = L - chosen.off0, T = L + TO_PAY_CHARGE, tp = canToPay(chosen), w = sellers.find((x) => x.mobile === cust?.mobile)?.wallet ?? 0;
              const opts: [string, string, number, string, boolean, boolean][] = [["later", "Pay after pickup", L, "Customer pays once picked up", pay === "later", false], ["prepaid", "Prepaid", P, `${PREPAID_DISCOUNT * 100}% off · pays now by link, cash or UPI`, pay === "prepaid" && !viaWallet, false],
                ["topay", "To pay", T, tp ? `B2B only · receiver pays · includes ${rupee(TO_PAY_CHARGE)} to-pay charge` : chosen.mode === "courier" ? "Only for B2B cargo shipments" : `Not offered by ${fullName(chosen.name)}`, pay === "topay", !tp], ["wallet", "Customer wallet", P, w >= P ? `Balance ${money(w)} · debited with the customer's OTP` : `Balance ${money(w)} · needs ${rupee(P)}`, pay === "prepaid" && viaWallet, w < P]];
              return opts.map(([k, l, amt, d, on, off]) => <button type="button" key={k} className={on ? "on" : ""} aria-pressed={on} disabled={off} onClick={() => { setViaWallet(k === "wallet"); setPay(k === "wallet" ? "prepaid" : (k as "later" | "prepaid" | "topay")); setStage("pay"); }}><b>{l}</b>{off ? <i className="ne">Not eligible</i> : <em>{rupee(amt)}</em>}<small>{d}</small></button>); })()}
          </div>
          {pay === "topay" && <div className="nb-payopt go"><div><b>Nothing to collect now</b><small>The receiver pays {rupee(chosen.total)} to the transporter at delivery.</small></div><p><button type="button" className="nb-orange" onClick={() => finish("To pay at delivery")}>Book shipment</button></p></div>}
          {pay === "later" && <div className="nb-payopt go"><div><b>Nothing to collect now</b><small>{rupee(chosen.total)} shows under Pending payments after pickup, with a payment link to send. Paying now instead saves {rupee(chosen.total - chosen.pre)}.</small></div><p><button type="button" className="nb-orange" onClick={() => finish("To collect after pickup")}>Book shipment</button></p></div>}
          {pay === "prepaid" && <>
            {!viaWallet && <><div className="nb-payopt"><div><b>Send payment link · {rupee(chosen.total)}</b><small>{stage === "sent" ? "Link sent · waiting for the customer to pay" : `Prepaid ${PREPAID_DISCOUNT * 100}% discount applied · card, UPI, net banking`}</small></div>
              <p><a className="nbwa" href={wa(payText)} target="_blank" rel="noreferrer" onClick={() => setStage("sent")}>WhatsApp</a><button type="button" onClick={() => { setMailBox({ subject: "JDAC payment request", body: plain(payText), src: payText }); setStage("sent"); }}>Email</button><button type="button" onClick={() => { copy("p", payText); setStage("sent"); }}>{copied === "p" ? "Copied ✓" : "Copy message"}</button>
                {stage === "sent" && <button type="button" className="ok" onClick={() => finish("Paid online · Razorpay")}>Mark as paid</button>}</p></div>
            <div className={short > 0 ? "nb-payopt lowbal" : "nb-payopt"}><div><b>Received at the counter</b><small>{short > 0 ? `Operational wallet has ${money(s.op)}. It is short by ${money(short)} for this booking.` : `${rupee(chosen.due)} (JDAC price, before your markup) is deducted from your operational wallet · balance ${money(s.op)}`}</small></div>
              <p>{short > 0 ? <button type="button" className="ok" onClick={() => { const add = Math.ceil(short / 100) * 100; s.topUp(add); s.say(`${rupee(add)} added to the operational wallet (sample recharge).`); }}>Recharge {rupee(Math.ceil(short / 100) * 100)}</button> : null}<button type="button" disabled={short > 0} onClick={() => finish("Paid · cash at counter", true)}>Cash</button><button type="button" disabled={short > 0} onClick={() => finish("Paid · UPI at counter", true)}>UPI</button></p></div></>}
            {viaWallet && (() => { const w = sellers.find((x) => x.mobile === cust?.mobile)?.wallet ?? 0, low = w < chosen.total; return <div className={low ? "nb-payopt lowbal" : "nb-payopt"}><div><b>Customer&apos;s JDAC wallet · {money(w)}</b><small>{low ? `Not enough balance for ${rupee(chosen.total)}. The customer can add money from their own panel.` : otp.sent ? `OTP sent to ${cust?.mobile}. Ask the customer for it. ${rupee(chosen.total)} is debited only after the OTP is right.` : `${rupee(chosen.total)} is debited from the customer's wallet after they share the OTP sent to ${cust?.mobile}.`}</small></div>
              <p>{!otp.sent ? <button type="button" disabled={low} onClick={() => { setOtp({ sent: true, code: "" }); s.say("OTP sent to the customer (sample: use 123456)."); }}>Send OTP</button> : <><input className="nb-otp" value={otp.code} onChange={(e) => setOtp({ sent: true, code: e.target.value.replace(/\D/g, "").slice(0, 6) })} inputMode="numeric" autoComplete="one-time-code" placeholder="6-digit OTP" aria-label="OTP from the customer" />
                <button type="button" className="ok" disabled={otp.code.length !== 6} onClick={() => { if (otp.code !== "123456") return s.say("That OTP is not right. Ask the customer again."); setOtp({ sent: false, code: "" }); finish("Paid · customer wallet (OTP verified)"); }}>Debit and book</button><button type="button" onClick={() => { setOtp({ sent: true, code: "" }); s.say("OTP sent again (sample: use 123456)."); }}>Resend</button></>}</p></div>; })()}
          </>}
          <small className="nb-fine">Cash or UPI taken at the counter is deducted from your operational wallet. Sample: the Razorpay link and the wallet recharge are placeholders until billing is connected.</small>
        </div>}

        {done && chosen && cur && <div className="nb-done2" role="status" ref={doneRef}>
          <div className="dhero"><span className="tick"><Check size={26} strokeWidth={3} /></span><b>Booking confirmed</b><small>{cust?.name} · {route}</small>
            <button type="button" className="awb" title="Copy AWB" onClick={() => copy("awb", awb)}><i>AWB</i><code>{awb}</code><em>{copied === "awb" ? "Copied" : "Copy"}</em></button></div>
          <dl className="dfacts"><div><dt>Order no.</dt><dd>{f.ord}</dd></div><div><dt>Transporter</dt><dd>{chosen.name}</dd></div><div><dt>Shipment</dt><dd>{cw} kg · {boxes} {boxes === 1 ? "box" : "boxes"}</dd></div><div><dt>Amount</dt><dd>{rupee(chosen.total)}<small>{paid}</small></dd></div></dl>
          {docsKept && docsKept.inv.length + docsKept.eway.length + docsKept.photos.length > 0 && <div className="nb-kept"><span><Paperclip size={14} /><b>Attached to this booking</b></span>
            {([["inv", "Invoice"], ["eway", "E-way bill"], ["photos", "Shipment photo"]] as const).flatMap(([k, l]) => docsKept[k].map((x, n) => <a key={x.url} href={x.url} target="_blank" rel="noreferrer" title={x.name}>{x.img ? <img src={x.url} alt="" /> : <i>PDF</i>}{l}{docsKept[k].length > 1 ? " " + (n + 1) : ""}</a>))}</div>}
          <div className="nb-send"><span><b>Send to customer</b><small>Booking details, tracking link and document links · no price</small></span>
            <a className="nbwa" href={wa(bookText(cur))} target="_blank" rel="noreferrer"><MessageCircle size={14} />WhatsApp</a>
            <button type="button" onClick={() => { setMailTo(cust?.email ?? ""); setMailBox({ subject: `JDAC booking confirmed · AWB ${cur.awb}`, body: plain(bookText(cur)), src: bookText(cur) }); }}><Mail size={14} />Email</button>
            <button type="button" onClick={() => copy("bk", plain(bookText(cur)))}>{copied === "bk" ? <Check size={14} /> : <Copy size={14} />}{copied === "bk" ? "Copied" : "Copy"}</button></div>
          {cust && kycRows.find((r) => r.c.mobile === cust.mobile)?.state !== "Verified" && (() => { const link = kycUrl(cust.mobile, base), msg = kycAsk(cust.name, link); return <div className="nb-send kyc"><span><b>KYC pending</b><small>Send {cust.name} the KYC link</small></span>
            <a className="nbwa" href={wa(msg)} target="_blank" rel="noreferrer"><MessageCircle size={14} />WhatsApp</a>
            <button type="button" onClick={() => { setMailTo(cust.email ?? ""); setMailBox({ subject: "JDAC Logistics · please complete your KYC", body: plain(msg), src: msg }); }}><Mail size={14} />Email</button>
            <button type="button" onClick={() => copy("kyc", plain(msg))}>{copied === "kyc" ? <Check size={14} /> : <Copy size={14} />}{copied === "kyc" ? "Copied" : "Copy"}</button></div>; })()}
          {docBar(cur, cust?.mobile ?? "")}
          <div className="dnext"><button type="button" className="nb-orange" onClick={reset}><Plus size={16} />New booking</button><Link href={`/all-orders/?q=${awb}`}>See it in All orders</Link></div>
        </div>}
        </div>
      </div>

    </section>
  );
}
