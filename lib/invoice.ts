// Reads an invoice (photo, scan or PDF) in the browser and picks out what a booking needs.
// Digital PDFs are read from their text; photos and scanned PDFs are read with the same text reader as visiting cards.
// It is a best-effort reader: every value is shown to the agent to check, and anything it cannot find is listed as "not found".
import { ocrText, parseCard } from "./card";

export type InvParty = { company: string; person: string; mobile: string; email: string; gstin: string; address: string; address2: string; pin: string; raw: string };
export type InvItem = { name: string; qty: string; hsn: string; rate: string };
export type Invoice = { no: string; value: string; eway: string; consignor: InvParty; consignee: InvParty; items: InvItem[]; kg: number; boxes: number; raw: string };

const num = (s: string) => +s.replace(/,/g, "") || 0;
const toMarker = /\b(ship(ped)?\s*to|deliver(y|ed)?\s*(to|address)|consignee|bill(ed)?\s*to|buyer|customer\s*(name|details)?)\b/i;

async function pdfText(file: File, base: string, onProgress?: (pct: number) => void): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = window.location.origin + base + "/ocr/pdf.worker.min.mjs";
  const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise, out: string[] = [];
  for (let n = 1; n <= Math.min(doc.numPages, 3); n++) {
    const page = await doc.getPage(n), tc = await page.getTextContent(), rows = new Map<number, { x: number; s: string }[]>();
    for (const it of tc.items) { if (!("str" in it) || !it.str.trim()) continue; const y = Math.round(it.transform[5] / 4) * 4; rows.set(y, [...(rows.get(y) ?? []), { x: it.transform[4], s: it.str }]); }
    let text = [...rows.entries()].sort((a, b) => b[0] - a[0]).map(([, r]) => r.sort((a, b) => a.x - b.x).map((x) => x.s).join(" ")).join("\n");
    if (text.replace(/\s/g, "").length < 40) { // scanned page: draw it and read the picture
      const vp = page.getViewport({ scale: 2 }), c = document.createElement("canvas"); c.width = vp.width; c.height = vp.height;
      await page.render({ canvas: c, canvasContext: c.getContext("2d")!, viewport: vp }).promise; text = await ocrText(c, base, onProgress);
    }
    out.push(text);
  }
  return out.join("\n");
}

export function parseInvoice(raw: string): Invoice {
  const lines = raw.split(/\n+/).map((l) => l.replace(/[|_~`]+/g, " ").replace(/\s+/g, " ").trim()).filter((l) => l.length > 1), text = lines.join("\n");
  const no = (text.match(/\b(?:tax\s*)?(?:invoice|inv|bill)\s*(?:no|number|num|#)\.?\s*[:#-]?\s*([A-Z0-9][A-Z0-9\/-]{1,20})/i)?.[1] ?? "").replace(/[-\/]$/, "");
  const eway = (text.match(/e-?\s?way\s*bill\s*(?:no|number|#)?\.?\s*[:#-]?\s*((?:\d[\s-]?){12})/i)?.[1] ?? "").replace(/\D/g, "");
  // Invoice value: the amount on the grand-total style line; otherwise the largest amount on any "total" line.
  const amounts = (l: string) => [...l.matchAll(/(?<![\d.])\d{1,3}(?:,\d{2,3})*(?:\.\d{1,2})?(?![\d.])|\d+\.\d{2}/g)].map((m) => num(m[0]));
  const strong = lines.filter((l) => /\b(grand\s*total|invoice\s*(value|total|amount)|total\s*amount|net\s*(amount|payable)|amount\s*payable|total\s*payable)\b/i.test(l)), loose = lines.filter((l) => /\btotal\b/i.test(l) && !/\b(qty|quantity|weight|boxes|packages|pcs)\b/i.test(l));
  const pickMax = (ls: string[]) => Math.max(0, ...ls.flatMap(amounts)), value = pickMax(strong) || pickMax(loose);
  // Parties: the header (before the "ship to / bill to" block) is the consignor; the block after that marker is the consignee.
  const shipIdx = lines.findIndex((l) => /\b(ship(ped)?\s*to|deliver(y|ed)?\s*(to|address)|consignee)\b/i.test(l)), anyIdx = lines.findIndex((l) => toMarker.test(l)), mark = shipIdx >= 0 ? shipIdx : anyIdx;
  const tableIdx = lines.findIndex((l, i) => i > Math.max(mark, 0) && /\b(description|particulars|item|product)\b/i.test(l) && /\b(qty|quantity|rate|amount|hsn)\b/i.test(l));
  const head = lines.slice(0, mark >= 0 ? mark : Math.min(lines.length, 10)).filter((l) => !/\b(tax\s*invoice|invoice\s*(no|date|number)|inv\.?\s*no|date\s*:|original|duplicate|e-?\s?way|po\s*no|order\s*no|challan|vehicle|lr\s*no)\b/i.test(l)).slice(0, 12);
  const rest = mark >= 0 ? lines.slice(mark, tableIdx > mark ? tableIdx : mark + 9) : [];
  for (let i = rest.length - 1; i > 0; i--) if (/\b(invoice\s*(no|date|number)|e-?\s?way|po\s*no|order\s*no|challan|vehicle|lr\s*no|place\s*of\s*supply)\b/i.test(rest[i])) rest.splice(i, 1);
  if (rest.length) rest[0] = rest[0].replace(toMarker, "").replace(/^[\s:.-]+/, "");
  const party = (ls: string[]): InvParty => { const c = parseCard(ls.join("\n")); return { company: c.company || c.person || ls.find((l) => /[A-Za-z]{3}/.test(l) && !/\d{5}/.test(l)) || "", person: c.person, mobile: c.mobile, email: c.email, gstin: c.gstin, address: c.address, address2: c.address2, pin: c.pin, raw: c.raw }; };
  const consignor = party(head), consignee = party(rest.filter(Boolean));
  // Product lines: "... [HSN] qty [unit] rate amount" where qty × rate matches the amount, so stray number rows are not picked up.
  const items: InvItem[] = [];
  for (const l of lines) {
    const m = l.match(/^(?:\d{1,3}[.)]?\s+)?(.+?)\s+(?:(\d{4,8})\s+)?(\d+(?:\.\d+)?)\s*(?:pcs|nos|no|units?|kgs?|box(?:es)?|pkts?|sets?|pc)?\.?\s+([\d,]+(?:\.\d+)?)\s+(?:[\d.]+%\s+)?([\d,]+(?:\.\d+)?)$/i);
    if (!m) continue; const q = num(m[3]), r = num(m[4]), a = num(m[5]);
    if (q > 0 && r > 0 && a > 0 && /[A-Za-z]{2}/.test(m[1]) && Math.abs(q * r - a) <= Math.max(1, a * 0.2) && !/\btotal\b/i.test(m[1])) items.push({ name: m[1].replace(/^[\s.-]+|[\s.-]+$/g, "").slice(0, 60), qty: String(q), hsn: m[2] ?? "", rate: String(r) });
  }
  const kg = num(text.match(/\b(?:gross|total|net|actual)?\s*(?:weight|wt)\.?\s*[:(-]?\s*(?:in\s*kgs?\)?\s*[:-]?\s*)?([\d,.]+)\s*(?:kgs?|kilograms?)?\b/i)?.[1] ?? "");
  const boxes = num(text.match(/\b(?:no\.?\s*of\s*)?(?:boxes|box|cartons?|packages?|pkgs?|cases|bags)\s*[:#-]?\s*(\d{1,4})\b/i)?.[1] ?? text.match(/\b(\d{1,4})\s*(?:boxes|cartons|packages|pkgs|cases|bags)\b/i)?.[1] ?? "");
  return { no, value: value ? String(Math.round(value)) : "", eway, consignor, consignee, items, kg: kg > 0 && kg < 50000 ? Math.round(kg) : 0, boxes: boxes > 0 ? boxes : 0, raw: text };
}

export async function readInvoice(file: File, base: string, onProgress?: (pct: number) => void): Promise<Invoice> {
  const pdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
  return parseInvoice(pdf ? await pdfText(file, base, onProgress) : await ocrText(file, base, onProgress));
}
