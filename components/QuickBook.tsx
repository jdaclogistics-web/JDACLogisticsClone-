"use client";
import Link from "next/link";
import { useRef, useState } from "react";
import { Bus, Check, ChevronDown, ChevronRight, CircleCheck, Clock, FileUp, Home, MapPin, Minus, Package, Plane, Plus, Printer, Search, Send, SlidersHorizontal, Store, TrainFront, Truck, X } from "lucide-react";
import { cities, money, orders, sellers, warehouses } from "@/lib/data";
import { partner } from "@/lib/brand";
import { useStore } from "./Store";

// Franchise booking, built on the same "Check freight" card as the Compare Transporters page:
// customer → pickup / delivery → weight + boxes → dimensions / services → prices → book.
// Everything here is sample data. Connect customer search, places, rates, invoice reading and booking to your API.

type City = (typeof cities)[number];
type Addr = { name: string; phone: string; address: string; address2?: string; email?: string; gstin?: string; pin: string; city: string };
type Cust = { name: string; mobile: string };
type Saved = Addr & { label: string };
// Carrier APIs limit each address line. Sample limit; set it to the real API limit.
const ADDR_MAX = 50;
type Row = { l: string; b: string; h: string; q: number };
type Unit = "CM" | "IN" | "FT";
const noAddr: Addr = { name: "", phone: "", address: "", pin: "", city: "" };
const blank = { invNo: "", value: "", eway: "", cod: "" };
type Item = { name: string; qty: string; hsn: string };
const oneItem: Item[] = [{ name: "", qty: "1", hsn: "" }];
// Sample lines an invoice reader would return.
const sampleItems: Item[] = [["Mango pickle jar 1 kg", "24", "2001"], ["Lemon pickle jar 500 g", "36", "2001"], ["Mixed pickle jar 1 kg", "12", "2001"], ["Garlic chutney 200 g", "48", "2103"], ["Papad pack 250 g", "40", "1905"], ["Gift hamper box", "6", "4819"]].map(([name, qty, hsn]) => ({ name, qty, hsn }));
const noSvc = { cod: false, appt: false, pack: false };
// Insurance: owner risk (no charge), carrier risk, or a third-party policy. Rates here are samples.
// Franchise price control: the franchise may give up to 5% off or add up to 30% on the freight. The markup is the franchise's own extra earning.
const MARKUP_MIN = -5, MARKUP_MAX = 30;
const INS = { owner: "Owner", carrier: "Carrier", third: "Third party" } as const;
// Freight mode. Default is pay after pickup; prepaid gets a discount; to-pay adds the to-pay charge from Other Charges Master (sample value here).
const PAY = { prepaid: "Prepaid", later: "Pay after pickup", topay: "To pay" } as const, PREPAID_DISCOUNT = 0.05, TO_PAY_CHARGE = 50;
const TO_CM: Record<Unit, number> = { CM: 1, IN: 2.54, FT: 30.48 };
const FRANCHISE_MARGIN = 0.08, PACK_PER_KG = 10, FLOOR_PER_KG = 1, VOL_DIVISOR = 4500;

// Sample per-kg rates by mode. Icons and order follow the JDAC brand guide.
const modes = [
  { id: "surface", name: "Smart Surface", label: "Surface", icon: Truck, color: "#F05A25", kg: 12.4, rank: 4, days: ["1–2 days", "3–5 days", "5–7 days"], badge: "Door to door", door: [true, true] },
  { id: "rail", name: "Smart Rail", label: "Rail", icon: TrainFront, color: "#16A37B", kg: 11.5, rank: 5, days: ["2–3 days", "3–5 days", "4–7 days"], badge: "Station to station", door: [false, false] },
  { id: "bus", name: "Smart Bus", label: "Bus", icon: Bus, color: "#7C3AED", kg: 14, rank: 2, days: ["Same day", "Next day", "2–3 days"], badge: "Overnight", door: [false, false] },
  { id: "courier", name: "Smart Courier", label: "Courier", icon: Package, color: "#3B82F6", kg: 22, rank: 3, days: ["1 day", "2 days", "3–4 days"], badge: "Single box", door: [true, true] },
  { id: "air", name: "Smart Air", label: "Air", icon: Plane, color: "#0284C7", kg: 85, rank: 1, days: ["Same day", "Next day", "1–2 days"], badge: "Express", door: [true, true] },
];

// Transporters shown to the franchise, as on the Compare Transporters page. Names are JDAC partners listed on that page.
// Per-kg rates are samples: the first five follow that page's Delhi → Mumbai prices, the rest are placeholders until the rate API is connected.
const carriers = [
  { id: "railparcel", name: "Rail Parcel", mode: "rail", badge: "Indian Railways parcel", star: false, kg: 14.0, rank: 6, days: ["2–3 days", "3–5 days", "4–7 days"], door: [false, false] },
  { id: "regional", name: "Regional Partner", mode: "surface", badge: "Regional specialist", star: false, kg: 14.78, rank: 6, days: ["1–2 days", "3–5 days", "4–7 days"], door: [false, true] },
  { id: "acpl", name: "ACPL", mode: "surface", badge: "Regional specialist", star: false, kg: 15.09, rank: 7, days: ["1–2 days", "3–5 days", "5–7 days"], door: [true, false] },
  { id: "tci", name: "TCI Freight", mode: "surface", badge: "National brand", star: true, kg: 15.4, rank: 8, days: ["2–3 days", "4–6 days", "5–8 days"], door: [true, true] },
  { id: "gati", name: "Gati", mode: "surface", badge: "National brand", star: true, kg: 15.71, rank: 7, days: ["1–2 days", "3–5 days", "5–7 days"], door: [true, true] },
  { id: "vrl", name: "VRL Logistics", mode: "surface", badge: "Regional specialist", star: false, kg: 16.1, rank: 5, days: ["1–2 days", "3–4 days", "4–6 days"], door: [true, true] },
  { id: "delhivery", name: "Delhivery", mode: "surface", badge: "National brand", star: true, kg: 16.6, rank: 5, days: ["1–2 days", "3–4 days", "4–6 days"], door: [true, true] },
  { id: "safexpress", name: "Safexpress", mode: "surface", badge: "National brand", star: true, kg: 17.2, rank: 4, days: ["1–2 days", "2–4 days", "3–5 days"], door: [true, true] },
  { id: "bus", name: "Bus Cargo", mode: "bus", badge: "Overnight bus", star: false, kg: 18.5, rank: 2, days: ["Same day", "Next day", "2–3 days"], door: [false, false] },
  { id: "courier", name: "Courier Express", mode: "courier", badge: "Single box", star: false, kg: 22, rank: 3, days: ["1 day", "2 days", "3–4 days"], door: [true, true] },
  { id: "air", name: "Air Cargo", mode: "air", badge: "Express", star: false, kg: 85, rank: 1, days: ["Same day", "Next day", "1–2 days"], door: [true, true] },
];
// Sample of what the invoice reader returns. The invoice header is the consignor (name, address, email, GSTIN); the "Ship to" block is the consignee.
const sampleInvoice = {
  no: "INV-1042", value: "45000",
  consignor: { name: "Kabir Joshi", company: "Peepal Tree Pickles Co.", phone: "9000000102", email: "accounts@peepaltree.example", gstin: "27ABCDE1234F1Z5", address: "12 Lokmanya Nagar, Sadashiv Peth", address2: "", pin: "411030", city: "Pune" },
  consignee: { name: "Hetal Shah", company: "Sabarmati Kitchenware", phone: "9000000321", email: "purchase@sabarmatikitchen.example", gstin: "24ABCDE5678G1Z2", address: "14 Ashram Road", address2: "Near Income Tax Circle", pin: "380009", city: "Ahmedabad" },
};
const GST = 0.18, rupee = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

export default function QuickBook() {
  const s = useStore(), file = useRef<HTMLInputElement>(null), bookRef = useRef<HTMLDivElement>(null), payRef = useRef<HTMLDivElement>(null);
  const [cust, setCust] = useState<Cust | null>(null), [find, setFind] = useState(""), [listOpen, setListOpen] = useState(false), [adding, setAdding] = useState(false), [hist, setHist] = useState(false), [nu, setNu] = useState({ name: "", mobile: "", a1: "", a2: "", gst: "" });
  const [from, setFrom] = useState<City | null>(null), [to, setTo] = useState<City | null>(null), [q, setQ] = useState("");
  const [sheet, setSheet] = useState<"" | "from" | "to" | "dims" | "svc">(""), [edit, setEdit] = useState<"" | "kg" | "boxes">("");
  const [kg, setKg] = useState(100), [unit, setUnit] = useState<Unit>("CM"), [rows, setRows] = useState<Row[]>([{ l: "", b: "", h: "", q: 5 }]), [svc, setSvc] = useState(noSvc), [pay, setPay] = useState<keyof typeof PAY>("later"), [floors, setFloors] = useState(0), [ins, setIns] = useState<keyof typeof INS>("owner"), [markup, setMarkup] = useState(0);
  const [sort, setSort] = useState("cheap"), [filter, setFilter] = useState("all"), [pick, setPick] = useState(""), [open, setOpen] = useState(""), [stage, setStage] = useState<"" | "pay" | "sent">(""), [paid, setPaid] = useState(""), [quote, setQuote] = useState(false), [qsel, setQsel] = useState<string[] | null>(null), [copied, setCopied] = useState("");
  const [f, setF] = useState(blank), [items, setItems] = useState<Item[]>(oneItem), [pk, setPk] = useState(noAddr), [dl, setDl] = useState(noAddr), [fromInvoice, setFromInvoice] = useState(false), [miss, setMiss] = useState({ kg: false, boxes: false }), [invOpen, setInvOpen] = useState(false), [done, setDone] = useState(false), [pkNew, setPkNew] = useState(false), [dlNew, setDlNew] = useState(false), [pend, setPend] = useState({ pk: false, dl: false }), [adrQ, setAdrQ] = useState({ pk: "", dl: "" }), [invCo, setInvCo] = useState({ pk: "", dl: "" }), [morePk, setMorePk] = useState<Saved[]>([]), [moreDl, setMoreDl] = useState<Saved[]>([]);
  const set = (k: keyof typeof blank) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  const boxes = rows.reduce((t, r) => t + r.q, 0);
  // Carrier rate APIs accept centimetres only. Whatever unit the agent types in, send THIS list to the rate API: every side converted to cm.
  const cm = (v: string) => Math.round((+v || 0) * TO_CM[unit] * 10) / 10;
  const apiBoxes = rows.map((r) => ({ length_cm: cm(r.l), breadth_cm: cm(r.b), height_cm: cm(r.h), qty: r.q }));
  const vol = Math.round(rows.reduce((t, r) => t + ((+r.l || 0) * (+r.b || 0) * (+r.h || 0) * TO_CM[unit] ** 3 * r.q) / VOL_DIVISOR, 0) * 100) / 100, bill = Math.max(kg, vol);
  const zone = from && to ? (from.city === to.city ? 0 : from.state === to.state ? 1 : 2) : 2, value = +f.value || 0;
  const extras: [string, number][] = [];
  if (svc.cod) extras.push(["COD handling", Math.max(40, Math.round(value * 0.02))]);
  if (svc.appt) extras.push(["Appointment delivery", 150]);
  if (ins === "carrier") extras.push(["Carrier insurance", Math.max(25, Math.round(value * 0.005))]);
  if (ins === "third") extras.push(["Third-party insurance", Math.max(100, Math.round(value * 0.01))]);
  if (pay === "topay") extras.push(["To-pay charge", TO_PAY_CHARGE]);
  const mine: [string, number][] = [];
  if (svc.pack) mine.push([`Packaging · ₹${PACK_PER_KG}/kg`, PACK_PER_KG * bill]);
  if (floors) mine.push([`Floor delivery · ${floors} × ₹${FLOOR_PER_KG}/kg`, FLOOR_PER_KG * bill * floors]);
  const fees = extras.reduce((n, x) => n + x[1], 0), own = mine.reduce((n, x) => n + x[1], 0);
  const all = carriers.filter((c) => c.mode !== "courier" || boxes === 1).map((c) => {
    const m = modes.find((x) => x.id === c.mode)!, list = Math.round(c.kg * bill * [0.7, 0.85, 1][zone]), up = Math.round((list * markup) / 100), off = pay === "prepaid" ? Math.round((list + up) * PREPAID_DISCOUNT) : 0, freight = list + up - off;
    const lines: [string, number][] = [["Base freight", list / (1 + GST)], ["GST 18% (included)", list - list / (1 + GST)], ...(up ? [[`Your markup ${markup > 0 ? "+" : ""}${markup}%`, up] as [string, number]] : []), ...(off ? [[`Prepaid discount ${PREPAID_DISCOUNT * 100}%`, -off] as [string, number]] : []), ...extras, ...mine];
    return { ...c, icon: m.icon, color: m.color, label: m.label, total: freight + fees + own, earn: Math.round(list * FRANCHISE_MARGIN) + up + own, eta: c.days[zone], lines };
  });
  const sorted = [...all].sort((a, b) => (sort === "cheap" ? a.total - b.total : a.rank - b.rank)), cheapest = [...all].sort((a, b) => a.total - b.total)[0]?.id;
  const shown = sorted.filter((r) => filter === "all" || r.mode === filter), chosen = all.find((r) => r.id === pick), ready = !!from && !!to && bill > 0;
  const route = from && to ? `${from.city} → ${to.city}` : "", short = chosen ? chosen.total - s.op : 0;
  const matches = find.trim().length > 1 ? sellers.filter((x) => (x.company + x.contact + x.mobile).toLowerCase().includes(find.trim().toLowerCase())).slice(0, 8) : sellers.slice(0, 6);
  const places = q.trim() ? cities.filter((c) => c.city.toLowerCase().includes(q.trim().toLowerCase()) || c.pin.startsWith(q.trim())) : cities;
  const svcNote = [svc.cod && "COD", svc.appt && "Appointment", ins !== "owner" && `${INS[ins]} insurance`, svc.pack && "Packaging", floors > 0 && `Floor ${floors}`].filter(Boolean).concat(PAY[pay]).join(" · ");
  const dimNote = vol > 0 ? `${vol} kg volumetric` : "Optional";

  // The selected customer's earlier bookings with this franchise (sample: matched by name against the orders list).
  const me = cust ? sellers.find((x) => x.company === cust.name) : undefined;
  const past = me ? orders.filter((o) => o.from.name === me.user || o.to.name === me.user) : [];
  const cityOf = (label: string) => { const [name, pin] = label.split(",").map((x) => x.trim()); const c = cities.find((x) => x.city.toLowerCase() === name.toLowerCase()); return c ? { ...c, pin: pin || c.pin } : null; };
  const again = (o: (typeof orders)[number]) => {
    const a = cityOf(o.from.city), b = cityOf(o.to.city); if (a) setFrom(a); if (b) setTo(b);
    setKg(Math.max(1, Math.round(parseFloat(o.dead) || 1))); setRows([{ l: "", b: "", h: "", q: Math.max(1, parseInt(o.qty) || 1) }]);
    setPk({ name: o.from.name, phone: o.from.phone, address: o.from.lines.join(" ").replace(/…/g, ""), pin: a?.pin ?? "", city: a?.city ?? "" }); setDl({ name: o.to.name, phone: o.to.phone, address: o.to.lines.join(" ").replace(/…/g, ""), pin: b?.pin ?? "", city: b?.city ?? "" });
    setPkNew(true); setDlNew(true); setPick(""); setStage(""); setDone(false); setHist(false); setMiss({ kg: false, boxes: false }); s.say(`Filled from order ${o.no}. Check the details and pick a transporter.`);
  };
  const choose = (x: (typeof sellers)[number]) => {
    setCust({ name: x.company, mobile: x.mobile }); setFind(""); setAdding(false); setListOpen(false);
    setPk({ name: x.contact, phone: x.mobile, address: x.address, pin: x.pin, city: x.city });
    if (!from) { const c = cities.find((c) => c.city === x.city); setFrom(c ? { ...c, pin: x.pin } : null); }
  };
  const register = () => {
    if (!nu.name.trim() || nu.mobile.replace(/\D/g, "").length !== 10) return s.say("Enter the customer name and a 10-digit mobile number.");
    setCust({ name: nu.name.trim(), mobile: nu.mobile }); setPk({ ...pk, name: nu.name.trim(), phone: nu.mobile, address: nu.a1.trim(), address2: nu.a2.trim(), pin: pk.pin || from?.pin || "", city: pk.city || from?.city || "" }); if (nu.a1.trim()) setPkNew(true); setAdding(false); s.sample("Add customer");
  };
  const place = (c: City) => { setQ(""); if (sheet === "from") { setPk(noAddr); setPkNew(false); } else { setDl(noAddr); setDlNew(false); } if (sheet === "from") { setFrom(c); setSheet(to ? "" : "to"); } else { setTo(c); setSheet(""); } setDone(false); };
  const book = (id: string) => { setPick(id); setDone(false); setStage(""); setQuote(false); if (!pk.address && savedPk[0]) setPk(savedPk[0]); else if (!pk.pin && from) setPk({ ...pk, pin: from.pin, city: from.city }); if (!dl.pin && to) setDl({ ...dl, pin: to.pin, city: to.city }); setTimeout(() => bookRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60); };
  // Sample only: a real build sends the file to an invoice reader and fills the same fields from its answer.
  const readInvoice = () => {
    const { consignor: a, consignee: b } = sampleInvoice, known = sellers.find((x) => x.company === a.company);
    setCust({ name: a.company, mobile: a.phone }); const ca = cities.find((c) => c.city === a.city), cb = cities.find((c) => c.city === b.city); setFrom(ca ? { ...ca, pin: a.pin } : null); setTo(cb ? { ...cb, pin: b.pin } : null);
    // Consignor: if this address is already saved for the customer it is simply selected; otherwise it opens as a new address to verify.
    const samePk = !!known && known.address === a.address && known.pin === a.pin;
    setPk({ name: a.name, phone: a.phone, address: a.address, address2: a.address2, email: a.email, gstin: a.gstin, pin: a.pin, city: a.city }); setPkNew(!samePk);
    // Consignee: not in the saved list, so it opens as a new address to verify.
    const sameDl = sellers.some((x) => x.address === b.address && x.pin === b.pin);
    setDl({ name: b.name, phone: b.phone, address: b.address, address2: b.address2, email: b.email, gstin: b.gstin, pin: b.pin, city: b.city }); setDlNew(!sameDl);
    setPend({ pk: !samePk, dl: !sameDl }); setInvCo({ pk: a.company, dl: b.company });
    setMiss({ kg: true, boxes: true }); setInvOpen(true); setEdit(""); setPick(""); setF({ ...blank, invNo: sampleInvoice.no, value: sampleInvoice.value }); setItems(sampleItems);
    setFromInvoice(true); setDone(false); setAdding(false); setSheet(""); setStage(""); if (file.current) file.current.value = "";
    s.say("Sample invoice read. Check weight and boxes, then pick a transporter.");
  };
  const confirm = () => {
    const bad = (a: Addr) => !a.name.trim() || a.phone.replace(/\D/g, "").length < 10 || !a.address.trim();
    const missing = !cust ? "Choose the customer" : !chosen ? "Choose a transporter" : bad(pk) ? "Fill pickup name, mobile and address" : bad(dl) ? "Fill delivery name, mobile and address" : pend.pk ? "Verify and save the pickup address read from the invoice" : pend.dl ? "Verify and save the delivery address read from the invoice" : !items.some((x) => x.name.trim()) ? "Add at least one product" : "";
    if (missing) return s.say(missing + " to book.");
    setStage("pay"); setTimeout(() => payRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
  };
  const finish = (how: string) => { setPaid(how); setStage(""); setDone(true); s.sample("Book shipment"); };
  // Quotation text for WhatsApp, email or copy: the chosen transporter, or the top 3 in the current order.
  const qIds = qsel ?? (chosen ? [chosen.id] : []), quoted = sorted.filter((r) => qIds.includes(r.id));
  const qToggle = (id: string) => setQsel(qIds.includes(id) ? qIds.filter((x) => x !== id) : [...qIds, id]);
  const quoteText = [`JDAC Logistics · Freight quotation`, cust ? `For: ${cust.name}` : "", `Route: ${from?.city} ${from?.pin} → ${to?.city} ${to?.pin}`, `Shipment: ${bill} kg · ${boxes} ${boxes === 1 ? "box" : "boxes"}`, "",
    ...quoted.map((r, i) => `${quoted.length > 1 ? i + 1 + ". " : ""}${r.name} (${r.label}) · ${rupee(r.total)} · ${r.eta} · ${r.door[0] ? "Door pickup" : "Self drop"} › ${r.door[1] ? "Door delivery" : "Self collect"}`), "",
    `Prices include GST.${pay === "prepaid" ? ` Prepaid ${PREPAID_DISCOUNT * 100}% discount applied.` : pay === "topay" ? " To pay: receiver pays at delivery." : " Pay after pickup."}`, `${partner.name}, JDAC Franchise ${partner.city}`].filter((l, i, a) => l !== "" || a[i - 1] !== "").join("\n");
  const payLink = "https://rzp.io/l/sample-link", payText = chosen ? `JDAC Logistics · Payment request\n${chosen.name} · ${route}\nAmount: ${rupee(chosen.total)}\nPay securely: ${payLink}` : "";
  const wa = (text: string) => `https://wa.me/${cust ? "91" + cust.mobile.replace(/\D/g, "").slice(-10) : ""}?text=${encodeURIComponent(text)}`;
  const mail = (subject: string, text: string) => `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
  const copy = (key: string, text: string) => { try { navigator.clipboard.writeText(text).catch(() => {}); } catch {} setCopied(key); setTimeout(() => setCopied(""), 1800); };
  const reset = () => { setCust(null); setFind(""); setFrom(null); setTo(null); setKg(100); setRows([{ l: "", b: "", h: "", q: 5 }]); setUnit("CM"); setSvc(noSvc); setPay("later"); setFloors(0); setIns("owner"); setMarkup(0); setSort("cheap"); setFilter("all"); setPick(""); setOpen(""); setStage(""); setPaid(""); setQuote(false); setQsel(null); setF(blank); setItems(oneItem); setPk(noAddr); setDl(noAddr); setPkNew(false); setDlNew(false); setPend({ pk: false, dl: false }); setFromInvoice(false); setMiss({ kg: false, boxes: false }); setInvOpen(false); setDone(false); setSheet(""); setEdit(""); };
  const item = (i: number, patch: Partial<Item>) => setItems(items.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const row = (i: number, patch: Partial<Row>) => setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  const Seg = ({ v, opts, on }: { v: string; opts: string[]; on: (x: string) => void }) => <div className="nb-seg" role="group">{opts.map((o) => <button type="button" key={o} className={o === v ? "on" : ""} aria-pressed={o === v} onClick={() => on(o)}>{o}</button>)}</div>;
  const Toggle = ({ title, note, k, opts }: { title: string; note: string; k: keyof typeof noSvc; opts: [string, string] }) => <div className="nb-svc"><div><b>{title}</b><small>{note}</small></div><Seg v={opts[svc[k] ? 1 : 0]} opts={opts} on={(o) => setSvc({ ...svc, [k]: o === opts[1] })} /></div>;
  // Saved addresses for the chosen pincode/city. Sample: the customer's own address and the franchise stores for pickup, earlier receivers for delivery.
  const self = cust ? sellers.find((x) => x.company === cust.name) : undefined;
  const savedPk: Saved[] = from ? [...(self && self.city === from.city ? [{ label: self.company, name: self.contact, phone: self.mobile, address: self.address, pin: self.pin, city: self.city }] : []),
    ...warehouses.filter((w) => w.city === from.city && w.pin).map((w) => ({ label: `${w.name} (drop at store)`, name: w.owner, phone: w.phone, address: w.line.split(",").slice(0, 2).join(","), pin: w.pin, city: w.city }))] : [];
  const savedDl: Saved[] = to ? sellers.filter((x) => x.city === to.city && x.company !== cust?.name).slice(0, 3).map((x) => ({ label: x.company, name: x.contact, phone: x.mobile, address: x.address, pin: x.pin, city: x.city })) : [];
  // One address book for the franchise: addresses saved in this session, every customer address and the stores. Any entry can be a pickup or a delivery.
  const addressBook: Saved[] = [...morePk, ...moreDl, ...sellers.map((x) => ({ label: x.company, name: x.contact, phone: x.mobile, address: x.address, pin: x.pin, city: x.city })),
    ...warehouses.filter((w) => w.pin).map((w) => ({ label: w.name, name: w.owner, phone: w.phone, address: w.line.split(",").slice(0, 2).join(","), pin: w.pin, city: w.city }))].filter((o, i, all) => all.findIndex((z) => z.address === o.address && z.pin === o.pin) === i);
  const addr = (title: string, a: Addr, setA: (x: Addr) => void, base: Saved[], c: City | null, isNew: boolean, setNew: (v: boolean) => void, extra: Saved[], setExtra: (x: Saved[]) => void, k: "pk" | "dl") => {
    // Default: addresses in this card's city. Typing searches the whole address book (every saved pickup, delivery and store address), so any of them can be used here.
    const local = [...extra.filter((o) => !c || o.city === c.city), ...base], query = adrQ[k].trim().toLowerCase();
    const saved = query ? addressBook.filter((o) => (o.label + " " + o.name + " " + o.phone + " " + o.address + " " + (o.address2 ?? "") + " " + o.city + " " + o.pin).toLowerCase().includes(query)).slice(0, 6) : local;
    const picked = [...saved, ...local].find((o) => o.address === a.address && o.phone === a.phone), form = isNew || (!local.length && !query);
    const use = (o: Saved) => { setA(o); setAdrQ({ ...adrQ, [k]: "" }); if (!c || o.city !== c.city || o.pin !== c.pin) { const city = cities.find((x) => x.city === o.city); if (city) (k === "pk" ? setFrom : setTo)({ ...city, pin: o.pin || city.pin }); } };
    const save = () => {
      if (!a.name.trim() || a.phone.replace(/\D/g, "").length !== 10 || !a.address.trim()) return s.say("Enter full name, a 10-digit mobile number and address line 1.");
      setExtra([{ ...a, label: (pend[k] && invCo[k]) || a.name.trim() }, ...extra.filter((o) => o.address !== a.address)]); setNew(false); setPend({ ...pend, [k]: false });
    };
    return (
      <div className="nb-box"><h3>{title}{c && <em>{c.city} · {a.pin || c.pin}</em>}</h3>
        {!form && <div className="nb-saved" role="radiogroup" aria-label={`Saved ${title.toLowerCase()}`}>
          <div className="nb-search sm"><Search size={15} /><input value={adrQ[k]} onChange={(e) => setAdrQ({ ...adrQ, [k]: e.target.value })} placeholder="Search any saved address · name, area, pincode" aria-label={`Search saved addresses for ${title.toLowerCase()}`} /></div>
          <small>{query ? `${saved.length} found in all saved addresses` : `Saved in ${c?.city} · ${local.length} of ${addressBook.length} addresses`}</small>
          {query && !saved.length && <p className="nb-hint">Nothing matches. Add it as a new address below.</p>}
          {saved.map((o) => <button type="button" key={o.label + o.address} role="radio" aria-checked={picked === o} className={picked === o ? "on" : ""} onClick={() => use(o)}><i /><span><b>{o.label}{fromInvoice && picked === o && <em className="match">Matches invoice</em>}</b><small>{o.name} · {o.phone}</small><small>{[o.address, o.address2].filter(Boolean).join(", ")}, {o.city} {o.pin}</small></span></button>)}
          <button type="button" className="add" onClick={() => { setA({ ...noAddr, pin: c?.pin ?? "", city: c?.city ?? "" }); setNew(true); }}><Plus size={16} /><b>Add new address</b></button>
        </div>}
        {form && <div className="nb-grid">
          <div className={pend[k] ? "wide nb-formhead inv" : "wide nb-formhead"}><b>{pend[k] ? `New address from invoice · ${invCo[k]}` : "New address"}</b>{pend[k] && <small>Not in saved addresses. Check each field, then verify and save.</small>}{saved.length > 0 && <button type="button" onClick={() => { setNew(false); setA(saved[0]); setPend({ ...pend, [k]: false }); }}>‹ Saved addresses ({saved.length})</button>}</div>
          <label>Full name<input autoFocus={isNew} value={a.name} onChange={(e) => setA({ ...a, name: e.target.value })} placeholder="Contact person" /></label>
          <label>Mobile number<input value={a.phone} onChange={(e) => setA({ ...a, phone: e.target.value.replace(/\D/g, "").slice(0, 10) })} inputMode="numeric" placeholder="10-digit mobile" /></label>
          <label className="wide">Address line 1<i>{a.address.length}/{ADDR_MAX}</i><input value={a.address} maxLength={ADDR_MAX} onChange={(e) => setA({ ...a, address: e.target.value })} placeholder="Shop / flat no., building" /></label>
          <label className="wide">Address line 2 (optional)<i>{(a.address2 ?? "").length}/{ADDR_MAX}</i><input value={a.address2 ?? ""} maxLength={ADDR_MAX} onChange={(e) => setA({ ...a, address2: e.target.value })} placeholder="Street, area, landmark" /></label>
          <label>Pincode<input value={a.pin} onChange={(e) => setA({ ...a, pin: e.target.value.replace(/\D/g, "").slice(0, 6) })} inputMode="numeric" placeholder="6 digits" /></label>
          <label>City<input value={a.city} onChange={(e) => setA({ ...a, city: e.target.value })} placeholder="City" /></label>
          <label className="wide">Email (optional)<input value={a.email ?? ""} onChange={(e) => setA({ ...a, email: e.target.value })} inputMode="email" placeholder="For invoice and tracking updates" /></label>
          <button type="button" className={pend[k] ? "nb-orange wide" : "nb-navy wide"} onClick={save}>{pend[k] ? "Verify & save address" : "Save address"}</button>
        </div>}
      </div>
    );
  };

  return (
    <section className="nb" aria-label="New booking">
      <div className="nb-cols">
        <div className="nb-calc">
          <div className="nb-top"><div><b>New booking · Franchise</b><small>100+ transporters · GST included</small></div>
            <input ref={file} type="file" accept="application/pdf,image/*" hidden onChange={readInvoice} />
            <button type="button" className={fromInvoice ? "nb-upload ok" : "nb-upload"} onClick={() => file.current?.click()}>{fromInvoice ? <CircleCheck size={16} /> : <FileUp size={16} />}{fromInvoice ? "Invoice read" : "Upload invoice"}</button></div>

          <div className="nb-body">
            <div className="nb-cust">
              <div className="nb-combo">
                <Search size={16} className="lead" />
                <input role="combobox" aria-expanded={listOpen} aria-controls="nb-custlist" aria-label="Customer name or mobile" autoComplete="off" value={cust ? `${cust.name} · ${cust.mobile}` : find} readOnly={!!cust} placeholder="Customer name or mobile"
                  onFocus={() => !cust && setListOpen(true)} onBlur={() => setTimeout(() => setListOpen(false), 150)} onChange={(e) => { setFind(e.target.value); setListOpen(true); }}
                  onKeyDown={(e) => { if (e.key === "Escape") setListOpen(false); if (e.key === "Enter" && matches[0] && !cust) { e.preventDefault(); choose(matches[0]); } }} />
                {cust ? <button type="button" className="clear" aria-label="Change customer" onClick={() => { setCust(null); setFind(""); setHist(false); }}><X size={15} /></button> : <ChevronDown size={16} className="tail" />}
                {listOpen && !cust && <ul id="nb-custlist" role="listbox">
                  {matches.map((x) => <li key={x.id} role="option" aria-selected={false}><button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => choose(x)}><b>{x.company}</b><small>{x.contact} · {x.mobile} · {x.city}</small></button></li>)}
                  {!matches.length && <li className="note">No customer found. Use + to add a new one.</li>}
                  {matches.length > 0 && <li className="note">{find.trim() ? `${matches.length} match${matches.length > 1 ? "es" : ""}` : `Showing ${matches.length} of ${sellers.length} · type to search`}</li>}
                </ul>}
              </div>
              <button type="button" className="nb-plus" aria-label="New walk-in customer" title="New walk-in customer" aria-expanded={adding} onClick={() => { setAdding(!adding); setListOpen(false); }}><Plus size={19} /></button>
              {cust && !adding && <div className="nb-hist">
                <button type="button" aria-expanded={hist} disabled={!past.length} onClick={() => setHist(!hist)}><Clock size={14} />{past.length ? `${past.length} past booking${past.length > 1 ? "s" : ""} with you · last ${past[0].date.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())}` : "No bookings with you yet"}{past.length > 0 && <ChevronDown size={14} className={hist ? "up" : ""} />}</button>
                {hist && <ul>{past.map((o) => <li key={o.no}><span><b>{o.no} · {o.from.city.split(",")[0]} → {o.to.city.split(",")[0]}</b><small>{o.date} · {o.mode} · {o.dead} · {o.qty} · {o.pay}{o.amount ? ` ${rupee(o.amount)}` : ""} · {o.status}</small></span><button type="button" onClick={() => again(o)}>Repeat booking</button></li>)}</ul>}
              </div>}
              {adding && <div className="nb-new">
                <input value={nu.name} onChange={(e) => setNu({ ...nu, name: e.target.value })} placeholder="Full name / business name" aria-label="Full name or business name" />
                <input value={nu.mobile} onChange={(e) => setNu({ ...nu, mobile: e.target.value })} inputMode="numeric" placeholder="Mobile number" aria-label="Mobile number" />
                <input value={nu.gst} onChange={(e) => setNu({ ...nu, gst: e.target.value })} placeholder="GSTIN (optional)" aria-label="GSTIN, optional" />
                <input className="span" maxLength={ADDR_MAX} value={nu.a1} onChange={(e) => setNu({ ...nu, a1: e.target.value })} placeholder="Address line 1 — shop / flat no., building" aria-label="Address line 1" />
                <input className="span" maxLength={ADDR_MAX} value={nu.a2} onChange={(e) => setNu({ ...nu, a2: e.target.value })} placeholder="Address line 2 — street, area, landmark (optional)" aria-label="Address line 2, optional" />
                <span className="span head">New walk-in customer</span>
                <button type="button" className="nb-navy span" onClick={register}>Add customer</button>
              </div>}
            </div>

            {fromInvoice && invOpen && <p className="nb-invline" role="status"><CircleCheck size={15} /><span>Invoice read · <b>{pk.pin}</b> → <b>{dl.pin}</b>{(miss.kg || miss.boxes) && <em> · {[miss.kg && "weight", miss.boxes && "boxes"].filter(Boolean).join(" and ")} not on invoice, please check</em>}</span><button type="button" aria-label="Hide" onClick={() => setInvOpen(false)}><X size={14} /></button></p>}

            <div className="nb-route">
              <button type="button" className={!from ? "start" : ""} onClick={() => { setQ(""); setSheet("from"); }}><i className="dot" /><span><small>Pickup</small><b className={from ? "" : "ph"}>{from ? from.city : "City, area or pincode"}</b></span>{from ? <em>{from.pin}</em> : <em className="hot">Start here</em>}</button>
              <button type="button" onClick={() => { setQ(""); setSheet("to"); }}><i className="sq" /><span><small>Delivery</small><b className={to ? "" : "ph"}>{to ? to.city : "City, area or pincode"}</b></span>{to && <em>{to.pin}</em>}</button>
            </div>

            <div className="nb-two">
              <button type="button" className={"nb-tile" + (edit === "kg" ? " on" : "") + (miss.kg ? " need" : "")} onClick={() => { setEdit(edit === "kg" ? "" : "kg"); setMiss({ ...miss, kg: false }); }}><small>Total weight</small><b>{kg} <i>kg</i></b><span>{miss.kg ? "Not on invoice · check" : "tap to change"}</span></button>
              <button type="button" className={"nb-tile" + (edit === "boxes" ? " on" : "") + (miss.boxes ? " need" : "")} onClick={() => { setEdit(edit === "boxes" ? "" : "boxes"); setMiss({ ...miss, boxes: false }); }}><small>Total boxes</small><b>{boxes} <i>{boxes === 1 ? "box" : "boxes"}</i></b><span>{miss.boxes ? "Not on invoice · check" : `≈ ${Math.round((kg / Math.max(boxes, 1)) * 10) / 10} kg each`}</span></button>
            </div>
            {edit === "kg" && <div className="nb-edit">
              <div><button type="button" aria-label="Less weight" onClick={() => setKg(Math.max(1, kg - 5))}><Minus size={16} /></button><label><input value={kg} onChange={(e) => setKg(Math.max(0, Math.min(20000, +e.target.value.replace(/\D/g, "") || 0)))} inputMode="numeric" aria-label="Total weight in kg" /><i>kg</i></label><button type="button" aria-label="More weight" onClick={() => setKg(kg + 5)}><Plus size={16} /></button></div>
              <input type="range" min={5} max={1000} step={5} value={Math.min(kg, 1000)} onChange={(e) => setKg(+e.target.value)} aria-label="Weight scale" />
              <div className="nb-ticks2" aria-hidden="true"><span>5</span><span>250</span><span>500</span><span>750</span><span>1000</span></div>
              <p><span>← slide the scale →</span><button type="button" className="nb-navy sm" onClick={() => setEdit("")}>Done <Check size={14} /></button></p>
            </div>}
            {edit === "boxes" && <div className="nb-edit">
              <div><button type="button" aria-label="Fewer boxes" onClick={() => row(0, { q: Math.max(1, rows[0].q - 1) })}><Minus size={16} /></button><label><input value={rows[0].q} onChange={(e) => row(0, { q: Math.max(1, Math.min(999, +e.target.value.replace(/\D/g, "") || 1)) })} inputMode="numeric" aria-label="Number of boxes" /><i>boxes</i></label><button type="button" aria-label="More boxes" onClick={() => row(0, { q: rows[0].q + 1 })}><Plus size={16} /></button></div>
              <input type="range" min={1} max={100} step={1} value={Math.min(rows[0].q, 100)} onChange={(e) => row(0, { q: +e.target.value })} aria-label="Boxes scale" />
              <div className="nb-ticks2" aria-hidden="true"><span>1</span><span>25</span><span>50</span><span>75</span><span>100</span></div>
              <p><span>← slide the scale → · courier needs 1 box</span><button type="button" className="nb-navy sm" onClick={() => setEdit("")}>Done <Check size={14} /></button></p>
            </div>}

            <div className="nb-two">
              <button type="button" className={sheet === "dims" ? "nb-link on" : "nb-link"} aria-expanded={sheet === "dims"} onClick={() => setSheet(sheet === "dims" ? "" : "dims")}><span className="ic"><Package size={17} /></span><span><b>Dimensions</b><small>{dimNote}</small></span><ChevronRight size={15} className="chev" /></button>
              <button type="button" className={sheet === "svc" ? "nb-link on" : "nb-link"} aria-expanded={sheet === "svc"} onClick={() => setSheet(sheet === "svc" ? "" : "svc")}><span className="ic"><SlidersHorizontal size={17} /></span><span><b>Services</b><small>{svcNote}</small></span><ChevronRight size={15} className="chev" /></button>
            </div>
            {(sheet === "dims" || sheet === "svc") && <div className="nb-inline">
              <div className="nb-sheethead"><b>{sheet === "dims" ? "Dimensions" : "Services"}</b>{sheet === "dims" && <Seg v={unit} opts={["CM", "IN", "FT"]} on={(u) => setUnit(u as Unit)} />}<button type="button" aria-label="Close" onClick={() => setSheet("")}><X size={17} /></button></div>
            {sheet === "dims" && <>
                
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
                <div className="nb-three"><div className="on"><small>Actual</small><b>{kg} kg</b></div><div><small>Volumetric</small><b>{vol > 0 ? `${vol} kg` : "—"}</b></div><div><small>You pay for</small><b>{bill} kg</b></div></div>
                <p className="nb-hint center">{unit === "CM" ? "Light but bulky boxes are priced by size. Leave blank if unsure." : `Type in ${unit === "IN" ? "inches" : "feet"}. We convert to cm automatically for every transporter price.`}</p>
              </>}
              {sheet === "svc" && <div className="nb-svcgrid">
                <div><b>Goods payment</b><Seg v={svc.cod ? "COD" : "Prepaid"} opts={["Prepaid", "COD"]} on={(o) => setSvc({ ...svc, cod: o === "COD" })} /><small>{svc.cod ? "We collect from the buyer" : "Buyer has already paid"}</small></div>
                <div><b>Appointment delivery</b><Seg v={svc.appt ? "Yes" : "No"} opts={["No", "Yes"]} on={(o) => setSvc({ ...svc, appt: o === "Yes" })} /><small>Fixed time slot at receiver</small></div>
                <div className="full"><b>Freight mode</b><Seg v={PAY[pay]} opts={[PAY.prepaid, PAY.later, PAY.topay]} on={(o) => setPay((Object.keys(PAY) as (keyof typeof PAY)[]).find((k) => PAY[k] === o) ?? "later")} /><small>{pay === "prepaid" ? `Customer pays now · ${PREPAID_DISCOUNT * 100}% discount applied` : pay === "topay" ? `Receiver pays at delivery · ₹${TO_PAY_CHARGE} to-pay charge added` : `Customer pays after pickup · Prepaid gets ${PREPAID_DISCOUNT * 100}% off`}</small></div>
                <div className="full"><b>Insurance</b><Seg v={INS[ins]} opts={[INS.owner, INS.carrier, INS.third]} on={(o) => setIns((Object.keys(INS) as (keyof typeof INS)[]).find((k) => INS[k] === o) ?? "owner")} /><small>{ins === "owner" ? "Owner's risk · no charge" : ins === "carrier" ? "Transporter covers damage · charged on invoice value" : "Separate insurer policy · widest cover, costs the most"}</small></div>
                <div><b>Packaging · ₹{PACK_PER_KG}/kg</b><Seg v={svc.pack ? "Yes" : "No"} opts={["No", "Yes"]} on={(o) => setSvc({ ...svc, pack: o === "Yes" })} /><small>By your franchise · you keep 100%</small></div>
                <div><b>Floor delivery · ₹{FLOOR_PER_KG}/kg per floor</b><div className="nb-floor" role="group" aria-label="Delivery floor"><button type="button" aria-label="Lower floor" onClick={() => setFloors(Math.max(0, floors - 1))}>−</button><b>{floors ? `Floor ${floors}` : "Ground"}</b><button type="button" aria-label="Higher floor" onClick={() => setFloors(Math.min(30, floors + 1))}>+</button></div><small>{floors ? `${rupee(FLOOR_PER_KG * bill * floors)} · you keep 100%` : "No charge on ground floor"}</small></div>
              </div>}
              {(sheet === "dims" || sheet === "svc") && <button type="button" className="nb-navy full" onClick={() => setSheet("")}>Done · update price</button>}
            </div>}
            <p className="nb-ticks">✓ GST included · ✓ Weight checked · ✓ You earn on every booking</p>
          </div>

          {(sheet === "from" || sheet === "to") && <><div className="nb-scrim" onClick={() => setSheet("")} /><div className="nb-sheet" role="dialog" aria-label={sheet === "from" ? "Pickup" : "Delivery"}>
            <div className="nb-sheethead"><i>{sheet === "from" ? 1 : 2}</i><b>{sheet === "from" ? "Pickup — where from?" : "Delivery — where to?"}</b><button type="button" aria-label="Close" onClick={() => setSheet("")}><X size={17} /></button></div>
            {(sheet === "from" || sheet === "to") && <>
              {sheet === "to" && from && <p className="nb-set"><Check size={13} strokeWidth={3} />Pickup set: <b>{from.city}</b> <em>{from.pin}</em><button type="button" onClick={() => { setQ(""); setSheet("from"); }}>Change</button></p>}
              {sheet === "from" && <p className="nb-hint">Type a city, an area name or the 6-digit pincode</p>}
              <div className="nb-search"><Search size={16} /><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Type city, area or 6-digit pincode" aria-label="Search place" onKeyDown={(e) => { if (e.key === "Enter" && places[0]) place(places[0]); if (e.key === "Escape") setSheet(""); }} /></div>
              {!q.trim() && <small className="nb-pop">Popular</small>}
              <ul className="nb-places">{places.map((c) => <li key={c.pin}><button type="button" onClick={() => place(c)}><MapPin size={15} /><span>{c.city}<small> · {c.state}</small></span><em>{c.pin}</em></button></li>)}
                {!places.length && <li className="note">Not in the sample list. Sample cities: {cities.slice(0, 6).map((c) => c.city).join(", ")}…</li>}</ul>
            </>}
          </div></>}
        </div>

        <div className="nb-right">
        <aside className="nb-prices" aria-label="Prices">
          <div className="nb-phead"><b>{ready ? `${all.length} prices found` : "Prices from 100+ transporters"}{ready && <small>{route} · {bill} kg · {boxes} {boxes === 1 ? "box" : "boxes"} · {pay === "prepaid" ? `Prepaid ${PREPAID_DISCOUNT * 100}% off` : pay === "topay" ? "To pay" : "Pay after pickup"}</small>}</b>{ready && <label className={markup ? "nb-markup on" : "nb-markup"}><span>Your markup <b>{markup > 0 ? "+" : ""}{markup}%</b></span><input type="range" min={MARKUP_MIN} max={MARKUP_MAX} step={1} value={markup} onChange={(e) => setMarkup(+e.target.value)} aria-label={`Markup from ${MARKUP_MIN}% to ${MARKUP_MAX}%`} />{markup !== 0 && <button type="button" aria-label="Reset markup" onClick={() => setMarkup(0)}><X size={13} /></button>}</label>}
            {ready && <button type="button" className={quote ? "nb-quote on" : "nb-quote"} aria-expanded={quote} onClick={() => setQuote(!quote)}><Send size={14} />Quotation</button>}
            {chosen && !done ? <button type="button" className="nb-quote" onClick={() => { setPick(""); setStage(""); }}>Change transporter</button> : <Seg v={sort === "cheap" ? "Cheapest" : "Fastest"} opts={["Cheapest", "Fastest"]} on={(o) => setSort(o === "Cheapest" ? "cheap" : "fast")} />}</div>
          {ready && quote && <div className="nb-qbar" role="toolbar" aria-label="Quotation">
            <b>{quoted.length ? `${quoted.length} selected` : "Tick transporters below"}</b>
            {quoted.length > 0 ? <><a className="nbwa" href={wa(quoteText)} target="_blank" rel="noreferrer">WhatsApp</a><a href={mail("JDAC freight quotation", quoteText)}>Email</a><button type="button" onClick={() => copy("q", quoteText)}>{copied === "q" ? "Copied ✓" : "Copy"}</button></> : <small>{cust ? `Quote goes to ${cust.name}` : "Choose a customer to send on WhatsApp directly"}</small>}
            <button type="button" className="x" aria-label="Close quotation" onClick={() => { setQuote(false); setQsel(null); }}><X size={15} /></button>
          </div>}
          {!(chosen && !done) && !quote && <div className="nb-modes"><button type="button" className={filter === "all" ? "on" : ""} onClick={() => setFilter("all")}>All{ready && <i>{all.length}</i>}</button>
            {modes.map((m) => { const n = all.filter((r) => r.mode === m.id).length; return <button type="button" key={m.id} className={filter === m.id ? "on" : ""} disabled={ready && !n} onClick={() => setFilter(m.id)}><m.icon size={14} style={{ color: filter === m.id ? "#fff" : m.color }} />{m.label}{ready && <i>{n}</i>}</button>; })}</div>}
          {!ready && <div className="nb-empty"><b>{from ? "Choose delivery city" : "Choose pickup city"}</b><p>Every transporter's price appears here instantly, with the breakup and what you earn.</p></div>}
          {ready && boxes > 1 && bill <= 70 && <p className="nb-courier"><Package size={14} />Sending just 1 box? Courier prices show only for a single box.<button type="button" onClick={() => setRows([{ ...rows[0], q: 1 }])}>Make it 1 box</button></p>}
          {ready && <div className={chosen && !done && !quote ? "nb-list one" : "nb-list"}>{(chosen && !done && !quote ? [chosen] : quote ? sorted : shown).map((r) => <div key={r.id} className={"nb-card" + (quote ? (qIds.includes(r.id) ? " on" : "") : chosen?.id === r.id ? " on" : "") + (r.id === cheapest ? " best" : "")} style={{ borderLeftColor: r.color }}>
            <div className="r1"><span className="ic" style={{ color: r.color }}><r.icon size={18} aria-hidden="true" /><small>{r.label}</small></span>
              <div className="grow"><b>{r.name}{r.id === cheapest && <i className="flag">Cheapest</i>}</b>
                <p><em className={r.star ? "star" : ""}>{r.star ? "★ " : ""}{r.badge}</em><small><Clock size={11} />{r.eta}</small><small className={r.door[0] ? "door" : "self"}>{r.door[0] ? "Door pickup" : "Self drop"}</small><small className="arr">›</small><small className={r.door[1] ? "door" : "self"}>{r.door[1] ? "Door delivery" : "Self collect"}</small></p></div>
              <div className="amt"><b>{rupee(r.total)}</b><small>₹{(r.total / bill).toFixed(2)}/kg · GST incl.</small><small className="earn">You earn {rupee(r.earn)}</small></div>
              <div className="act">{quote ? <button type="button" role="checkbox" aria-checked={qIds.includes(r.id)} className={qIds.includes(r.id) ? "nb-tick on" : "nb-tick"} onClick={() => qToggle(r.id)}>{qIds.includes(r.id) ? <><Check size={14} strokeWidth={3} />Added</> : "+ Quote"}</button> : <button type="button" className="nb-book" onClick={() => book(r.id)}>{chosen?.id === r.id ? "Selected ✓" : "Book ›"}</button>}<button type="button" className="brk" aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? "" : r.id)}>Breakup <ChevronDown size={12} /></button></div></div>
            {open === r.id && <ul className="brkup">{r.lines.map(([l, v]) => <li key={l}><span>{l}</span><b>{v < 0 ? "− " + rupee(-v) : rupee(v)}</b></li>)}
              <li className="tot"><span>Total · customer pays</span><b>{rupee(r.total)}</b></li>
              <li className="earn"><span>You earn · {FRANCHISE_MARGIN * 100}% of freight{markup ? (markup > 0 ? " + markup" : " − discount") : ""}{own ? " + packaging / floor" : ""}</span><b>{rupee(r.earn)}</b></li></ul>}
          </div>)}</div>}
          {ready && !shown.length && !chosen && <div className="nb-empty"><b>No {modes.find((m) => m.id === filter)?.label} price for this shipment</b><p>Try All, or change the number of boxes.</p></div>}
        </aside>
      {chosen && !done && !stage && <div className="nb-bookstep" ref={bookRef}>
          <div className="nb-bhead"><b>Book · {chosen.name}</b><small>{cust ? `For ${cust.name}` : "Choose the customer at the top"}</small>
            {fromInvoice && <span className="nb-tag">From invoice {f.invNo}</span>}</div>
          {fromInvoice && <div className="nb-invsum"><span><small>Consignor</small><b>{sampleInvoice.consignor.company}</b><i>GSTIN {sampleInvoice.consignor.gstin} · {sampleInvoice.consignor.email}</i></span><span><small>Consignee</small><b>{sampleInvoice.consignee.company}</b><i>GSTIN {sampleInvoice.consignee.gstin} · {sampleInvoice.consignee.email}</i></span><span><small>Invoice</small><b>{f.invNo} · {rupee(+f.value || 0)}</b><i>{items.filter((x) => x.name.trim()).length} products · {items.reduce((n, x) => n + (+x.qty || 0), 0)} pcs</i></span></div>}
        <div className="nb-three3">
            {addr("Pickup address", pk, setPk, savedPk, from, pkNew, setPkNew, morePk, setMorePk, "pk")}
            {addr("Delivery address", dl, setDl, savedDl, to, dlNew, setDlNew, moreDl, setMoreDl, "dl")}
            <div className="nb-box inv"><h3>Invoice details</h3><div className="nb-grid">
              <label>Invoice no.<input value={f.invNo} onChange={set("invNo")} placeholder="INV-0001" /></label>
              <label>Invoice value (₹)<input value={f.value} onChange={set("value")} inputMode="numeric" placeholder="0" /></label>
              <div className="wide nb-items">
                <div className="head"><b>Products <i>{items.filter((x) => x.name.trim()).length}</i></b><small>{items.reduce((n, x) => n + (+x.qty || 0), 0)} pcs in total</small></div>
                <div className="cols" aria-hidden="true"><span>Product name</span><span>Qty</span><span>HSN</span><span /></div>
                <div className="list">{items.map((x, i) => <div key={i} className="item">
                  <input value={x.name} onChange={(e) => item(i, { name: e.target.value })} placeholder="What is being shipped?" aria-label={`Product ${i + 1} name`} />
                  <input value={x.qty} onChange={(e) => item(i, { qty: e.target.value.replace(/\D/g, "") })} inputMode="numeric" placeholder="1" aria-label={`Product ${i + 1} quantity`} />
                  <input value={x.hsn} onChange={(e) => item(i, { hsn: e.target.value })} inputMode="numeric" placeholder="Optional" aria-label={`Product ${i + 1} HSN`} />
                  <button type="button" aria-label={`Remove product ${i + 1}`} disabled={items.length === 1} onClick={() => setItems(items.filter((_, j) => j !== i))}><X size={14} /></button>
                </div>)}</div>
                <button type="button" className="nb-addrow" onClick={() => setItems([...items, { name: "", qty: "1", hsn: "" }])}>+ Add product</button>
              </div>
              <label className="wide">E-way bill (optional)<input value={f.eway} onChange={set("eway")} placeholder="Can add at pickup" /></label>
              {svc.cod && <label className="wide">COD amount to collect (₹)<input value={f.cod} onChange={set("cod")} inputMode="numeric" placeholder="Paid to the customer's bank" /></label>}
            </div></div>
          </div>
          <div className="nb-pay">
            <div className="grow"><b>{chosen.name} · {route}</b><small>{bill} kg · {boxes} {boxes === 1 ? "box" : "boxes"} · {chosen.door[0] ? "Door pickup" : "Self drop"} › {chosen.door[1] ? "Door delivery" : "Self collect"} · {pay === "prepaid" ? "customer pays now" : pay === "topay" ? "receiver pays at delivery" : "customer pays after pickup"}</small>
              {short > 0 && <small className="warn">Wallet short by {money(short)}. <Link href="/passbook">Recharge</Link> before booking (this sample lets you continue).</small>}</div>
            <div className="tot"><b>{money(chosen.total)}</b><small>You earn {money(chosen.earn)}</small></div>
            <button type="button" className="nb-orange" onClick={confirm}>Continue to payment</button>
          </div>
        </div>}

        {chosen && !done && stage && <div className="nb-paystep" ref={payRef}>
          <div className="nb-bhead"><b>Collect payment · {rupee(chosen.total)}</b><small>{cust?.name} · {chosen.name} · {route}</small></div>
          {pay === "topay" ? <div className="nb-payopt"><div><b>To pay · receiver pays at delivery</b><small>Nothing to collect from the customer now.</small></div><button type="button" className="nb-orange" onClick={() => finish("To pay at delivery")}>Book shipment</button></div> : <>
            <div className="nb-payopt"><div><b>Send payment link</b><small>{stage === "sent" ? "Link sent · waiting for the customer to pay" : "Razorpay link to the customer · card, UPI, net banking"}</small></div>
              <p><a className="nbwa" href={wa(payText)} target="_blank" rel="noreferrer" onClick={() => setStage("sent")}>WhatsApp</a><a href={mail("JDAC payment request", payText)} onClick={() => setStage("sent")}>Email</a><button type="button" onClick={() => { copy("p", payLink); setStage("sent"); }}>{copied === "p" ? "Copied ✓" : "Copy link"}</button>
                {stage === "sent" && <button type="button" className="ok" onClick={() => finish("Paid online · Razorpay")}>Mark as paid</button>}</p></div>
            <div className="nb-payopt"><div><b>Received at the counter</b><small>Customer paid you directly</small></div><p><button type="button" onClick={() => finish("Paid · cash at counter")}>Cash</button><button type="button" onClick={() => finish("Paid · UPI at counter")}>UPI</button></p></div>
            <div className="nb-payopt"><div><b>Collect after pickup</b><small>{pay === "later" ? "Customer chose pay after pickup" : "Book now, collect later at your risk"}</small></div><p><button type="button" onClick={() => finish("To collect after pickup")}>Book now</button></p></div>
          </>}
          <small className="nb-fine">Sample: the Razorpay link is a placeholder until billing is connected. The label is generated after this step.</small>
        </div>}

        {done && chosen && <div className="nb-done" role="status">
          <span><Check size={22} strokeWidth={3} /></span>
          <div className="grow"><b>Booking confirmed</b><small>{chosen.name} · {route} · {rupee(chosen.total)} · {paid}</small><small>AWB and label are generated here · {cust?.name} sees this booking and its invoice in their own panel (login: {cust?.mobile})</small></div>
          <button type="button" className="nb-ghost" onClick={() => s.sample("Print label")}><Printer size={15} />Print label</button>
          <button type="button" className="nb-ghost" onClick={() => s.sample("Send on WhatsApp")}><Send size={15} />Send on WhatsApp</button>
          <button type="button" className="nb-orange" onClick={reset}>New booking</button>
        </div>}
        </div>
      </div>

    </section>
  );
}
