// Reads an invoice (photo, scan or PDF) in the browser and picks out what a booking needs.
// Digital PDFs are read from their text (left and right halves of the page kept apart); photos and scanned PDFs go through the text reader.
// Built for the usual Indian GST invoice layouts (Tally style and "Bill to / Ship to" style). Every value is shown to the agent to check.
import { ocrText, ocrTexts } from "./card";
import { STATES, stateOfGstin } from "./pin";

export type InvParty = { company: string; person: string; mobile: string; email: string; gstin: string; address: string; address2: string; pin: string; city: string; state: string; raw: string };
export type InvItem = { name: string; qty: string; hsn: string; rate: string };
export type Invoice = { sure?: boolean; no: string; value: string; eway: string; consignor: InvParty; consignee: InvParty; items: InvItem[]; kg: number; boxes: number; raw: string };

const num = (s: string) => +s.replace(/,/g, "") || 0;
const shipM = /\b(consignee|ship(ped|ping|ment)?\s*to|deliver(y|ed)?\s*(to|address|at)|place\s*of\s*delivery)\b/i;
const billM = /\b(buyer|bill(ed|ing)?\s*to|sold\s*to|customer\s*(name|details)|details\s*of\s*(receiver|buyer|recipient)|party\s*(name|details)|invoice\s*to)\b/i;
const fromM = /\b(dispatch(ed)?\s*from|ship(ped)?\s*from|consignor|pick\s*up\s*(from|address)|seller\s*details)\b/i;
const META = /\b(mode\s*\/?\s*terms|buyer'?s?\s*order|invoice\s*(no|number|date|#)|inv\.?\s*no|dated?\b|delivery\s*note|terms\s*of\s*(payment|delivery)|reference\s*no|other\s*references?|order\s*(no|number|date)|dispatch(ed)?\s*(doc|through)|destination|bill\s*of\s*lading|lr-?\s?rr|motor\s*vehicle|vehicle\s*no|e-?\s?way|irn\b|ack\.?\s*(no|date)|place\s*of\s*supply|po\s*(no|number)|challan|original|duplicate|triplicate|tax\s*invoice|page\s*\d|reverse\s*charge|transport\s*mode|supply\s*date)/i;
const NOTADDR = /\b(gstin|gst\s*(no|in|number)|uin|state\s*(name|code)|code\s*:|pan\b|cin\b|fssai|msme|udyam|e-?mail|email|website|www\.|contact|phone|mobile|mob\b|tel\b|ph\b)/i;
const GSTIN = /\b[\dOQ]{2}[A-Z158]{5}[\dOISLB]{4}[A-Z158][A-Z\d][Z27][A-Z\d]\b/;
const PLACE = /\b(road|rd|street|nagar|floor|plot|shop|near|opp|lane|marg|chowk|colony|estate|phase|sector|block|building|bldg|market|bazaar|peth|society|gali|cross|main|industrial|area|dist|village|complex|tower)\b/i;
// A GSTIN carries its own check letter, so a misread one can be spotted and, when one changed letter makes it valid, corrected.
const B36 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
export const gstinOk = (g: string) => { if (!/^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/.test(g)) return false; let sum = 0; for (let i = 0; i < 14; i++) { const p = B36.indexOf(g[i]) * (i % 2 ? 2 : 1); sum += Math.floor(p / 36) + (p % 36); } return B36[(36 - (sum % 36)) % 36] === g[14]; };
const toDigit: Record<string, string> = { O: "0", Q: "0", D: "0", I: "1", L: "1", S: "5", B: "8" }, toLetter: Record<string, string> = { "1": "I", "5": "S", "8": "B", "0": "O" };
const LOOK = ["IJL1", "UV", "OQD0", "BR8", "EF", "S5", "Z27", "G6C", "MN", "PR", "38", "17", "56", "HK", "XK", "AH"];
export function fixGstin(raw: string) {
  if (!raw) return ""; const c = raw.toUpperCase().split("");
  [0, 1, 7, 8, 9, 10].forEach((i) => { c[i] = toDigit[c[i]] ?? c[i]; }); [2, 3, 4, 5, 6, 11].forEach((i) => { c[i] = toLetter[c[i]] ?? c[i]; }); c[13] = "Z";
  const g = c.join(""); if (gstinOk(g)) return g;
  const hits = new Set<string>(); for (let i = 0; i < 15; i++) for (const grp of LOOK) if (grp.includes(g[i])) for (const r of grp) { const t = g.slice(0, i) + r + g.slice(i + 1); if (r !== g[i] && gstinOk(t)) hits.add(t); }
  return hits.size === 1 ? [...hits][0] : g;
}
const UNITS = "nos|no|pcs|pc|pieces|kgs?|units?|box(?:es)?|pkts?|pkt|sets?|mtrs?|mtr|meters?|ltrs?|ltr|bags?|rolls?|dozens?|doz|pairs?|bundles?|cartons?|ctn|btl|bottles?|each|ea";

async function pdfText(file: File, base: string, onProgress?: (pct: number) => void): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = window.location.origin + base + "/ocr/pdf.worker.min.mjs";
  const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise, out: string[] = [];
  for (let n = 1; n <= Math.min(doc.numPages, 3); n++) {
    const page = await doc.getPage(n), tc = await page.getTextContent(), mid = page.getViewport({ scale: 1 }).width / 2, rows = new Map<number, { x: number; s: string }[]>();
    for (const it of tc.items) { if (!("str" in it) || !it.str.trim()) continue; const y = Math.round(it.transform[5] / 3) * 3; rows.set(y, [...(rows.get(y) ?? []), { x: it.transform[4], s: it.str }]); }
    // One line per row of the page; a tab separates what sits in the left half from what sits in the right half.
    let text = [...rows.entries()].sort((a, b) => b[0] - a[0]).map(([, r]) => { r.sort((a, b) => a.x - b.x); const L = r.filter((c) => c.x < mid).map((c) => c.s).join(" "), R = r.filter((c) => c.x >= mid).map((c) => c.s).join(" "); return R ? L + "\t" + R : L; }).join("\n");
    if (text.replace(/\s/g, "").length < 40) { // scanned page: draw it and read the picture
      const vp = page.getViewport({ scale: 2 }), c = document.createElement("canvas"); c.width = vp.width; c.height = vp.height;
      await page.render({ canvas: c, canvasContext: c.getContext("2d")!, viewport: vp }).promise; text = await ocrText(c, base, onProgress);
    }
    out.push(text);
  }
  return out.join("\n");
}

// "Fifty Three Thousand Nine Hundred Twenty Six" → 53926 (Indian wording: lakh, crore).
const W: Record<string, number> = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fourty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, ninty: 90 };
const BIG: Record<string, number> = { thousand: 1e3, lakh: 1e5, lakhs: 1e5, lac: 1e5, lacs: 1e5, crore: 1e7, crores: 1e7 };
export function wordsToNumber(s: string) {
  let total = 0, cur = 0, seen = 0;
  for (const w of s.toLowerCase().replace(/\band\s+[a-z\s-]*paise.*$/, "").replace(/[^a-z]+/g, " ").split(" ")) {
    if (w in W) { cur += W[w]; seen++; } else if (w === "hundred") { cur = (cur || 1) * 100; seen++; } else if (w in BIG) { total += (cur || 1) * BIG[w]; cur = 0; seen++; }
  }
  return seen >= 2 ? total + cur : 0;
}

const packAddr = (parts: string[]) => { let one = "", i = 0; for (; i < parts.length; i++) { const next = one ? one + ", " + parts[i] : parts[i]; if (next.length > 50 && one) break; one = next.slice(0, 50); } return [one, parts.slice(i).join(", ")]; };
function party(ls: string[]): InvParty {
  const lines = ls.map((l) => l.replace(/^[\s:.,-]+|[\s:,-]+$/g, "")).filter((l) => l.length > 1), all = lines.join("\n");
  const gs = [...all.toUpperCase().matchAll(new RegExp(GSTIN.source, "g"))].map((m) => fixGstin(m[0])), gstin = gs.find(gstinOk) ?? gs[0] ?? "";
  const email = (all.match(/[A-Za-z0-9._%+-]+\s?@\s?[A-Za-z0-9.-]+\.[A-Za-z]{2,}/)?.[0] ?? "").replace(/\s/g, "").toLowerCase();
  const phoneRe = /(?:\+?\s?91[\s-]*|\b0)?([6-9]\d(?:[\s-]?\d){8})(?!\d)/g; let mobile = "";
  for (const m of all.matchAll(phoneRe)) { const d = m[1].replace(/\D/g, ""); if (d.length === 10) { mobile = d; break; } }
  const bare = all.replace(phoneRe, " ").replace(new RegExp(GSTIN.source, "gi"), " ");
  const pins = [...bare.matchAll(/(?<![\d\/-])[1-9]\d{2}\s?\d{3}(?![\d\/])/g)].map((m) => m[0].replace(/\s/g, "")), pin = (bare.match(/pin\s*(?:code)?\s*[:.-]?\s*([1-9]\d{2}\s?\d{3})/i)?.[1] ?? pins[pins.length - 1] ?? "").replace(/\s/g, "");
  const state = (all.match(/state\s*(?:name)?\s*[:-]\s*([A-Za-z][A-Za-z &]+?)(?=\s*(?:,|\(|code|$))/im)?.[1] ?? "").trim() || stateOfGstin(gstin) || STATES.find((s) => new RegExp("\\b" + s + "\\b", "i").test(all)) || "";
  const person = (all.match(/\b(?:contact\s*person|attn|attention|kind\s*attn?|c\/o)\b\.?\s*[:.-]?\s*([A-Za-z][A-Za-z .]{2,40})/i)?.[1] ?? "").trim();
  const usable = lines;
  const addrLike = (l: string) => /(?<!\d)[1-9]\d{5}(?!\d)/.test(l) || (PLACE.test(l) && /[,\d]/.test(l));
  const c0 = usable.findIndex((l) => /[A-Za-z]{3}/.test(l) && !NOTADDR.test(l) && !/^\d/.test(l)), ci = c0 >= 0 && !addrLike(usable[c0]) ? c0 : -1, company = ci >= 0 ? usable[ci].replace(/^m\/s\.?\s*/i, "").replace(/^(name|company)\s*[:.-]\s*/i, "").slice(0, 60) : "";
  const stRe = state ? new RegExp("\\b" + state.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b", "ig") : null, parts: string[] = [];
  for (const l of usable.slice(ci >= 0 ? ci + 1 : Math.max(c0, 0))) {
    let t = l.replace(phoneRe, " ").replace(new RegExp(GSTIN.source, "gi"), " "); if (!/[A-Za-z]{2}/.test(t)) continue; if (NOTADDR.test(t) && !/\d{6}/.test(t)) continue;
    t = t.replace(/\b(gstin|gst\s*(no|in)|uin|state\s*(name|code)|e-?mail|mobile|phone|contact)\b.*$/i, "").replace(/\b(address|addr|regd\.?\s*office|office|pin\s*code|pincode|pin|india)\b\s*[:.-]?/gi, " ").replace(/(?<![\d\/-])[1-9]\d{2}\s?\d{3}(?![\d\/])/g, " ");
    for (const p of t.split(/\s*,\s*/)) { const q = p.replace(/\s+/g, " ").replace(/^[\s:.()-]+|[\s:.(-]+$/g, ""); if (q.length > 1 && /[A-Za-z\d]/.test(q)) parts.push(q); }
    if (parts.join(", ").length > 140) break;
  }
  // City: the word(s) written just before the pincode, or the last part of the address that is not the state.
  const beforePin = pin ? (bare.match(new RegExp("([A-Za-z][A-Za-z .]{2,24}?)[\\s,.:-]*(?:pin\\s*(?:code)?\\s*[:.-]?\\s*)?" + pin.slice(0, 3) + "\\s?" + pin.slice(3)))?.[1] ?? "").trim() : "";
  const notState = (x: string) => !!x && !(state && x.toLowerCase() === state.toLowerCase()) && !/\d/.test(x) && x.length <= 24;
  const city = notState(beforePin.replace(/^(dist|district|city)\.?\s*/i, "")) ? beforePin.replace(/^(dist|district|city)\.?\s*/i, "") : [...parts].reverse().map((p) => p.replace(/^(dist|district)\.?\s*/i, "")).find(notState) ?? "";
  const clean = parts.map((p) => (stRe ? p.replace(stRe, "") : p).replace(/\s+/g, " ").replace(/^[\s:.()-]+|[\s:.(-]+$/g, "")).filter((p) => p.length > 1), [address, address2] = packAddr(clean);
  return { company, person, mobile, email, gstin, address, address2, pin, city, state, raw: all };
}

const tableStart = (lines: string[]) => { const i = lines.findIndex((l) => /\b(description|particulars|item|product|goods)\b/i.test(l) && /\b(qty|quantity|rate|amount|hsn|price)\b/i.test(l)); return i >= 0 ? i : Math.min(lines.length, 18); };
export function parseInvoice(raw: string): Invoice {
  const tidy = (l: string) => l.replace(/[\u2018\u2019`´]/g, "'").replace(/[|_~`¦\[\]{}]+/g, " ").replace(/[ \u00a0]+/g, " ").trim();
  const rows = raw.split(/\n+/).map((l) => { const [a, ...b] = l.split("\t"), L = tidy(a), R = tidy(b.join(" ")); return { L, R, F: tidy(L + " " + R) }; }).filter((r) => r.F.length > 1);
  const lines = rows.map((r) => r.F), text = lines.join("\n");
  const isDate = (t: string) => /^\d{1,2}[-\/. ]?(?:[A-Za-z]{3,9}|\d{1,2})[-\/. ,]?\d{2,4}$/.test(t);
  // Invoice number: on the label's own line, or (Tally style) on the line below it.
  const noRe = /\b(?:tax\s*)?(?:invoice|inv|bill)\s*(?:no|number|num|#)\.?\s*[:#-]?\s*([A-Z0-9][A-Z0-9\/\\-]{0,24})?/i; let no = "";
  for (let i = 0; i < lines.length && !no; i++) {
    const m = lines[i].match(noRe); if (!m) continue;
    if (m[1] && /\d/.test(m[1]) && !isDate(m[1])) { no = m[1]; break; }
    const shape = (t: string) => /\d/.test(t) && /^[A-Za-z0-9\/\\-]{3,}$/.test(t) && !isDate(t) && !/^[1-9]\d{5}$/.test(t) && (/[A-Za-z\/\\-]/.test(t) || t.length >= 3);
    for (let j = i + 1; j <= i + 4 && j < lines.length && !no; j++) { const toks = lines[j].split(/\s+/), di = toks.findIndex(isDate); if (di > 0 && shape(toks[di - 1])) no = toks[di - 1]; }
    for (let j = i + 1; j <= i + 2 && j < lines.length && !no; j++) no = lines[j].split(/\s+/).filter((t) => !/[,.:]$/.test(t)).find(shape) ?? "";
  }
  if (!no) no = lines.slice(0, tableStart(lines)).flatMap((l) => l.split(/\s+/)).find((t) => /^[A-Z]{1,8}[\/-]\d{1,6}(?:[\/-]\d{2,4}(?:-\d{2,4})?)?$|^\d{1,6}[\/-][A-Z]{2,8}(?:[\/-]\d{2,4}(?:-\d{2,4})?)?$|^[A-Z]{2,8}[\/-][A-Z0-9]{1,6}[\/-]\d{1,6}$/i.test(t) && !isDate(t)) ?? "";
  no = no.replace(/[-\/\\]$/, "");
  let eway = (text.match(/e-?\s?way\s*bill\s*(?:no|number|#)?\.?\s*[:#-]?\s*((?:\d[\s-]?){12})/i)?.[1] ?? "").replace(/\D/g, "");
  if (!eway) { const i = lines.findIndex((l) => /e-?\s?way\s*bill/i.test(l)); if (i >= 0) eway = ((lines[i + 1] ?? "").match(/(?<!\d)(?:\d[\s-]?){12}(?!\d)/)?.[0] ?? "").replace(/\D/g, ""); }

  // Invoice value: the amount written in words when it also appears as a figure; else the grand-total line; else the largest "total".
  const dec = (t: string) => (/^\d{1,3},\d{2}$/.test(t) ? +t.replace(",", ".") : num(t));
  const amounts = (l: string) => [...l.matchAll(/(?<![\d.A-Za-z])\d{1,3}(?:,\d{2,3})+(?:\.\d{1,2})?(?![\d.A-Za-z])|(?<![\d.,A-Za-z])\d+(?:\.\d{1,2})?(?![\d.,%A-Za-z])/g)].map((m) => num(m[0]));
  const strong = lines.filter((l) => /\b(grand\s*total|invoice\s*(value|total|amount)|total\s*amount|net\s*(amount|payable)|amount\s*payable|total\s*payable|bill\s*amount|total\s*invoice)\b/i.test(l)), loose = lines.filter((l) => /\btotal\b/i.test(l) && !/\b(qty|quantity|weight|boxes|packages|tax|pcs|nos)\b/i.test(l));
  const money = (ls: string[]) => Math.max(0, ...ls.flatMap(amounts).filter((n) => n >= 10)), figure = money(strong) || money(loose), every = new Set(lines.flatMap(amounts).map(Math.round));
  const inWords = Math.max(0, ...lines.map((l, i) => (/\b(rupees|inr|rs)\b/i.test(l) || /in\s*words/i.test(lines[i - 1] ?? "") || /in\s*words/i.test(l) ? wordsToNumber(l.replace(/^.*in\s*words\)?\s*[:.-]?/i, "") + " " + (/only/i.test(l) ? "" : lines[i + 1] ?? "")) : 0)));
  // Tax summary line under a "Taxable ... Tax" heading: taxable amount + tax = invoice value.
  let taxSum = 0; lines.forEach((l, i) => { if (!/taxable/i.test(l)) return; for (const c of [l, lines[i + 1] ?? "", lines[i + 2] ?? ""]) { const a = amounts(c).filter((n) => n >= 10); if (a.length >= 2 && a[1] < a[0]) { taxSum = Math.max(taxSum, a[0] + a[1]); break; } } });
  const taxLine = Math.max(0, ...lines.filter((l) => /\b(igst|cgst|sgst|utgst)\b/i.test(l) && !/taxable/i.test(l)).map((l) => { const a = amounts(l).filter((n) => n >= 1 && !Number.isInteger(n) || n >= 10); return a.length ? a[a.length - 1] : 0; }));
  const scrub = (l: string) => { const m = l.match(META); let t = m && (m.index ?? 0) > 0 ? l.slice(0, m.index) : m ? "" : l; if (no) t = t.split(no).join(" "); return t.replace(/\b\d{1,2}[-\/.](?:[A-Za-z]{3,9}|\d{1,2})[-\/.]\d{2,4}\b/g, " ").replace(/\s+/g, " ").replace(/(\s+[^A-Za-z0-9\s]\S{0,2}|\s+[a-z])$/, "").replace(/[\s.,:;!\/-]+$/, "").trim(); };
  // Parties. Consignor = the seller at the top (or a "dispatch from" block). Consignee = "ship to / consignee", else "bill to / buyer".
  const tableIdx = lines.findIndex((l) => /\b(description|particulars|item|product|goods)\b/i.test(l) && /\b(qty|quantity|rate|amount|hsn|price)\b/i.test(l));
  const findM = (re: RegExp) => { for (let i = 0; i < rows.length; i++) { if (tableIdx >= 0 && i >= tableIdx) break; if (rows[i].R && re.test(rows[i].R) && !re.test(rows[i].L)) return { i, col: "R" as const }; if (re.test(rows[i].F)) return { i, col: (rows[i].R && !rows[i].L ? "R" : "L") as "L" | "R" }; } return null; };
  const strip = (l: string) => l.replace(/\(\s*(ship|bill)\s*to\s*\)/gi, " ").replace(new RegExp([shipM, billM, fromM].map((r) => r.source).join("|"), "gi"), " ").replace(/\b(details|name|address|party)\b\s*[:.-]?/gi, " ").replace(/^[\s:.,()&-]+/, "").trim();
  const block = (m: { i: number; col: "L" | "R" } | null) => {
    if (!m) return [] as string[]; const out: string[] = [], twoCol = rows.slice(m.i, m.i + 6).some((r) => r.R && r.L);
    for (let i = m.i; i < rows.length && out.length < 9 && i < m.i + 12; i++) {
      if (tableIdx >= 0 && i >= tableIdx) break; const cell = twoCol ? rows[i][m.col] : rows[i].F; if (!cell) continue;
      if (i > m.i && (/\b(grand\s*total|igst|cgst|sgst|rupees|hsn)\b|^\W*add\s*:/i.test(cell) || (cell.match(/\d+\.\d{2}\b/g) ?? []).length >= 2)) break; const lead = cell.slice(0, 26); if (i > m.i && (shipM.test(lead) || billM.test(lead) || fromM.test(lead)) && !/buyer'?s?\s*order/i.test(lead)) break;
      const t = scrub(i === m.i ? strip(cell) : cell); if (t.length > 1) out.push(t);
    }
    return out;
  };
  const sM = findM(shipM), bM = findM(billM), fM = findM(fromM), first = Math.min(...[sM, bM, fM].filter(Boolean).map((m) => m!.i), tableIdx >= 0 ? tableIdx : 99, 14);
  const headRows = rows.slice(0, first), twoHead = headRows.filter((r) => r.L && r.R).length >= 2;
  const head = headRows.map((r) => (twoHead ? r.L : r.F)).map(scrub).filter((l) => l.length > 1);
  const gi = head.findIndex((l) => GSTIN.test(l.toUpperCase())); const fullHead = [...head]; if (gi >= 1 && gi <= 8 && head.slice(0, gi + 1).some((l) => /(?<!\d)[1-9]\d{5}(?!\d)/.test(l))) head.length = gi + 1;
  const k10 = (x: string) => x.toLowerCase().replace(/[^a-z]/g, "").slice(0, 10), same = (a: string, b: string) => !!a && k10(a) === k10(b);
  let consignee = party(block(sM)); const buyer = party(block(bM));
  if (!consignee.company && !consignee.pin) consignee = buyer;
  else { if (!consignee.gstin) consignee.gstin = same(buyer.company, consignee.company) ? buyer.gstin : consignee.gstin; if (!consignee.mobile && same(buyer.company, consignee.company)) consignee.mobile = buyer.mobile; }
  let consignor = party(head); if (!consignor.mobile || !consignor.email) { const more = party(fullHead); consignor.mobile ||= more.mobile; consignor.email ||= more.email; } const disp = party(block(fM)); if (disp.pin && disp.address) consignor = { ...disp, gstin: disp.gstin || consignor.gstin, company: disp.company || consignor.company, mobile: disp.mobile || consignor.mobile, email: disp.email || consignor.email };

  // Product lines: a name followed by figures where quantity × rate = amount. Tax, total and charge rows are left out.
  const items: InvItem[] = [], endIdx = lines.findIndex((l, i) => i > tableIdx && tableIdx >= 0 && /^\W*(sub\s*-?\s*)?total\b|\bgrand\s*total\b|amount\s*chargeable|in\s*words|^\W*add\s*:/i.test(l));
  const region = tableIdx >= 0 ? lines.slice(tableIdx + 1, endIdx > tableIdx ? endIdx : undefined) : lines; let itemSum = 0;
  const taxRow = /^\W*(\d{1,3}\W+)?(cgst|sgst|igst|utgst|cess|gst\b|total|sub\s*-?\s*total|grand|round(ed)?\s*off|add\s*:|less\s*:|taxable|amount\s*chargeable)/i, other = /^\W*(\d{1,3}\W+)?(freight|transport|packing|forwarding|discount|output|tax\b|amount|bank|a\/c|ifsc|declaration|terms|e\s*&\s*o)/i;
  // A leading 1, 2, 3… is a serial number only when the rows really count up from 1; otherwise it is part of the product name.
  const lead = region.map((l) => l.match(/^\s*(\d{1,3})\s*[.)]?\s+(?=[A-Za-z(])/)?.[1]).filter(Boolean).map(Number), serial = lead.length > 0 && lead.every((n, i) => n === i + 1);
  const numRe = new RegExp(String.raw`(?<![A-Za-z\d.,\/-])\d[\d,]*(?:\.\d+)?(?!\d|\/|\s*%|[.,-]\d)(?:(?=(?:${UNITS})\b)|(?![A-Za-z]))`, "gi");
  for (const l0 of region) {
    const l = (serial ? l0.replace(/^\s*\d{1,3}\s*[.)]?\s+(?=[A-Za-z(])/, "") : l0).replace(/[₹]|\bRs\.?\s*/g, " ");
    if (taxRow.test(l) || !/[A-Za-z]{2}/.test(l)) continue;
    const ns = [...l.matchAll(numRe)].map((m) => ({ v: dec(m[0]), raw: m[0], at: m.index ?? 0 })).filter((n) => n.v > 0.009);
    if (ns.length < 2) continue;
    const isHsn = (n: (typeof ns)[number]) => /^\d{4}$|^\d{6}$|^\d{8}$/.test(n.raw);
    let q = -1, r = -1, exact = false;
    find: for (let k = ns.length - 1; k >= 2; k--) for (let j = k - 1; j >= 1; j--) for (let i = j - 1; i >= 0; i--) if (Math.abs(ns[i].v * ns[j].v - ns[k].v) <= Math.max(0.6, ns[k].v * 0.011) && !(ns[i].v === 1 && isHsn(ns[j]) && j < k - 1)) { q = i; r = j; exact = true; break find; }
    if (!exact && other.test(l)) continue;
    if (q < 0 && ns.length === 2 && tableIdx >= 0 && ns[0].v !== ns[1].v && ns[0].v <= 99999 && Number.isInteger(ns[0].v) && !isHsn(ns[0])) { q = 0; } // "name qty amount"
    if (q < 0 && tableIdx >= 0) { // figures do not multiply (discount column or a misread digit): take the first small whole number after the HSN as the quantity
      const h = ns.findIndex(isHsn), c = ns.findIndex((n, i) => i > h && Number.isInteger(n.v) && n.v <= 99999 && i < ns.length - 1); if (c >= 0 && (h >= 0 || ns.length >= 3)) { q = c; r = c + 1 < ns.length - 1 ? c + 1 : -1; }
    }
    if (q < 0) continue;
    const hs = ns.slice(0, q).filter(isHsn), hsn = (hs[hs.length - 1] ?? ns.find((n, i) => i > q && i !== r && isHsn(n) && n.raw.length >= 6))?.raw ?? "", cutAt = hs.length ? hs[hs.length - 1].at : ns[q].at;
    const name = l.slice(0, cutAt).replace(/\s+/g, " ").replace(/^[\s.,:)(-]+|[\s.,:(-]+$/g, "");
    if (name.length < 2 || !/[A-Za-z]{2}/.test(name) || /\btotal\b/i.test(name)) continue;
    const amount = ns[ns.length - 1].v, rate = ns[q].v ? Math.round(((exact ? ns[r].v * ns[q].v > 0 && Math.abs(amount - ns[q].v * ns[r].v) < Math.max(0.6, amount * 0.011) ? amount : ns[q].v * ns[r].v : amount) / ns[q].v) * 100) / 100 : 0;
    itemSum += exact ? ns[q].v * rate : amount;
    items.push({ name: name.slice(0, 60), qty: String(ns[q].v), hsn, rate: rate ? String(rate) : "" });
  }
  // Invoice value: the amount in words when it matches a figure; else the grand total; else taxable + tax; else the product lines plus tax.
  const grand = inWords && (every.has(inWords) || !figure) ? inWords : figure, built = taxSum || (itemSum ? itemSum + taxLine : 0);
  const value = grand && (!itemSum || grand >= itemSum * 0.95) ? grand : built || grand;
  const kg = num(text.match(/\b(?:gross|total|net|actual|chargeable)?\s*(?:weight|wt)\.?\s*[:(-]?\s*(?:in\s*kgs?\)?\s*[:-]?\s*)?([\d,.]+)\s*(?:kgs?|kilograms?)?\b/i)?.[1] ?? "");
  const boxes = num(text.match(/\b(?:no\.?\s*of\s*)?(?:boxes|box|cartons?|packages?|pkgs?|cases|bags)\s*[:#-]?\s*(\d{1,4})\b/i)?.[1] ?? text.match(/\b(\d{1,4})\s*(?:boxes|cartons|packages|pkgs|cases|bags)\b/i)?.[1] ?? "");
  return { sure: !!grand && value === grand, no, value: value ? String(Math.round(value)) : "", eway, consignor, consignee, items, kg: kg > 0 && kg < 50000 ? Math.round(kg) : 0, boxes: boxes > 0 ? boxes : 0, raw: text };
}

// Two readings of the same picture are joined: whichever reading found more of each part wins, and gaps are filled from the other.
function merge(a: Invoice, b: Invoice): Invoice {
  const score = (p: InvParty) => +!!p.company * 2 + +!!p.address * 2 + +!!p.pin * 2 + +!!p.gstin + +!!p.mobile, fill = (x: InvParty, y: InvParty): InvParty => { const [m, o] = score(x) >= score(y) ? [x, y] : [y, x]; return { ...m, company: m.company || o.company, gstin: gstinOk(m.gstin) || !gstinOk(o.gstin) ? m.gstin || o.gstin : o.gstin, mobile: m.mobile || o.mobile, email: m.email || o.email, pin: m.pin || o.pin, city: m.city || o.city, state: m.state || o.state, person: m.person || o.person }; };
  const val = +((a.sure ? a.value : b.sure ? b.value : a.value || b.value)) || 0, sum = (i: InvItem[]) => i.reduce((n, x) => n + (+x.qty || 0) * (+x.rate || 0), 0), fits = (i: InvItem[]) => !val || (sum(i) <= val * 1.02 && sum(i) >= val * 0.6);
  const good = (i: InvItem[]) => (i.length && fits(i) ? 1000 : 0) + i.filter((x) => x.rate).length * 2 + i.length;
  return { no: /[\/-]/.test(a.no) || !b.no ? a.no : b.no, value: val ? String(val) : "", eway: a.eway || b.eway, consignor: fill(a.consignor, b.consignor), consignee: fill(a.consignee, b.consignee), items: good(a.items) >= good(b.items) ? a.items : b.items, kg: a.kg || b.kg, boxes: a.boxes || b.boxes, raw: a.raw + "\n\n----- second reading -----\n" + b.raw };
}
export async function readInvoice(file: File, base: string, onProgress?: (pct: number) => void): Promise<Invoice> {
  const pdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
  if (pdf) return parseInvoice(await pdfText(file, base, onProgress));
  const [rows, blocks] = await ocrTexts(file, base, [6, 3], onProgress);
  return merge(parseInvoice(rows), parseInvoice(blocks));
}
