// Reads a visiting card photo in the browser (no upload to any server) and picks out the customer's details.
// The text reader and its English data are served from /ocr. It reads printed English cards; the agent checks the boxes before adding.
export type Card = { company: string; person: string; mobile: string; email: string; gstin: string; address: string; address2: string; pin: string; raw: string };
const firmWords = /\b(pvt|private|ltd|limited|llp|traders?|trading|enterprises?|industries|industry|co\.?|company|corporation|corp|agenc(y|ies)|stores?|mart|works|solutions|services|logistics|textiles?|exports?|imports?|associates|brothers|bros|sons|foods?|pharma|chemicals?|electricals?|hardware|studio|fabrics|organics|handlooms|pickles|tools)\b|&/i;
const placeWords = /\b(road|rd|street|st|nagar|floor|plot|shop|near|opp|opposite|lane|marg|chowk|colony|estate|phase|sector|block|building|bldg|tower|complex|market|bazaar|peth|society|soc|apartment|apt|house|no\.?|gali|cross|main|circle|midc|industrial|area|dist|taluka|village|post)\b/i;
const titles = /\b(director|manager|proprietor|prop|owner|founder|ceo|partner|executive|sales|marketing|engineer|consultant|head|officer|md|chairman|president)\b/i;

export function parseCard(text: string): Card {
  const lines = text.split(/\n+/).map((l) => l.replace(/[|_~`]+/g, " ").replace(/\s+/g, " ").trim()).filter((l) => l.length > 1);
  const all = lines.join("\n");
  const email = (all.match(/[A-Za-z0-9._%+-]+\s?@\s?[A-Za-z0-9.-]+\.[A-Za-z]{2,}/)?.[0] ?? "").replace(/\s/g, "").toLowerCase();
  const gstin = all.toUpperCase().match(/\b\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]\b/)?.[0] ?? "";
  let mobile = "";
  for (const m of all.matchAll(/(?:\+?\s?91[\s-]*)?([6-9]\d(?:[\s-]?\d){8})(?!\d)/g)) { const d = m[1].replace(/\D/g, ""); if (d.length === 10) { mobile = d; break; } }
  const noPhones = all.replace(/(?:\+?\s?91[\s-]*)?[6-9]\d(?:[\s-]?\d){8}(?!\d)/g, " "), pin = (noPhones.match(/(?<!\d)[1-9]\d{2}\s?\d{3}(?!\d)/)?.[0] ?? "").replace(/\s/g, "");
  const isContact = (l: string) => /@|www\.|https?:|\.com\b|\.in\b|gstin|gst\s?no/i.test(l) || (l.replace(/\D/g, "").length >= 10 && !placeWords.test(l));
  const wordy = lines.filter((l) => !isContact(l) && !/\d/.test(l) && /[A-Za-z]{3}/.test(l) && !placeWords.test(l));
  const company = wordy.find((l) => firmWords.test(l)) ?? "", person = wordy.find((l) => l !== company && !titles.test(l) && l.split(" ").length >= 2 && l.split(" ").length <= 4 && !firmWords.test(l)) ?? "";
  const place = lines.filter((l) => !isContact(l) && l !== company && l !== person && (placeWords.test(l) || (pin && l.replace(/\s/g, "").includes(pin)) || /\d/.test(l)) && !titles.test(l));
  const parts = place.join(", ").replace(/(?<!\d)[1-9]\d{2}\s?\d{3}(?!\d)/, "").replace(/\b(address|addr|office|regd)\b\s*[:.-]?/gi, "").split(/\s*,\s*/).map((x) => x.replace(/^[\s:.-]+|[\s:.-]+$/g, "")).filter(Boolean);
  let one = "", i = 0; for (; i < parts.length; i++) { const next = one ? one + ", " + parts[i] : parts[i]; if (next.length > 50 && one) break; one = next.slice(0, 50); }
  return { company, person, mobile, email, gstin, address: one, address2: parts.slice(i).join(", ").slice(0, 50), pin, raw: all };
}

// Text of an image (or a canvas), read in the browser. Small pictures are enlarged and turned to grey first, which the reader needs for small print.
// modes: page-layout modes to read with, one text per mode. 3 = find blocks (cards, letterheads); 6 = read straight across each row (tables).
async function prep(src: File | HTMLCanvasElement): Promise<HTMLCanvasElement> {
  let w: number, h: number, draw: (g: CanvasRenderingContext2D, W: number, H: number) => void;
  if (src instanceof HTMLCanvasElement) { w = src.width; h = src.height; draw = (g, W, H) => g.drawImage(src, 0, 0, W, H); }
  else { const bmp = await createImageBitmap(src); w = bmp.width; h = bmp.height; draw = (g, W, H) => g.drawImage(bmp, 0, 0, W, H); }
  const k = Math.min(3, Math.max(0.5, 2200 / Math.max(w, 1))), W = Math.round(w * (w < 2200 || w > 3200 ? k : 1)), H = Math.round(h * (W / w)), c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d")!; g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.imageSmoothingQuality = "high"; draw(g, W, H);
  const img = g.getImageData(0, 0, W, H), d = img.data; for (let i = 0; i < d.length; i += 4) { const y = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2], v = Math.max(0, Math.min(255, (y - 128) * 1.25 + 128)); d[i] = d[i + 1] = d[i + 2] = v; }
  g.putImageData(img, 0, 0); return c;
}
// Rebuilds each printed line from its words and puts a tab where a wide empty gap crosses the middle of the page,
// so "Bill to | Ship to" columns and "seller | invoice number" boxes can be told apart later.
type Box = { x0: number; x1: number };
function columns(data: { blocks?: { paragraphs: { lines: { words: { text: string; bbox: Box }[]; bbox: Box }[] }[]; bbox: Box }[] | null }): string {
  const lines = (data.blocks ?? []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines)); if (!lines.length) return "";
  const W = Math.max(...lines.map((l) => l.bbox.x1)), out: string[] = [];
  for (const l of lines) {
    const ws = l.words.filter((w) => w.text.trim()).sort((a, b) => a.bbox.x0 - b.bbox.x0); if (!ws.length) continue;
    let cut = -1, best = W * 0.045;
    for (let i = 1; i < ws.length; i++) { const g0 = ws[i - 1].bbox.x1, g1 = ws[i].bbox.x0; if (g1 - g0 > best && g0 < W * 0.64 && g1 > W * 0.36) { best = g1 - g0; cut = i; } }
    const txt = (a: typeof ws) => a.map((w) => w.text).join(" ");
    out.push(cut > 0 ? txt(ws.slice(0, cut)) + "\t" + txt(ws.slice(cut)) : ws[0].bbox.x0 > W * 0.5 ? "\t" + txt(ws) : txt(ws));
  }
  return out.join("\n");
}
export async function ocrTexts(src: File | HTMLCanvasElement, base: string, modes: number[], onProgress?: (pct: number) => void): Promise<string[]> {
  const { createWorker } = await import("tesseract.js"), root = window.location.origin + base + "/ocr"; let pass = 0;
  const worker = await createWorker("eng", 1, { workerPath: root + "/worker.min.js", corePath: root, langPath: root, logger: (m) => { if (m.status === "recognizing text") onProgress?.(Math.round(((pass + m.progress) / modes.length) * 100)); } });
  try {
    let pic: File | HTMLCanvasElement = src; try { pic = await prep(src); } catch {}
    const out: string[] = [];
    for (const mode of modes) { await worker.setParameters({ tessedit_pageseg_mode: String(mode) as never, preserve_interword_spaces: "1" }); const { data } = await worker.recognize(pic, {}, { text: true, blocks: true }); out.push(columns(data) || data.text); pass++; }
    return out;
  } finally { await worker.terminate(); }
}
export const ocrText = async (src: File | HTMLCanvasElement, base: string, onProgress?: (pct: number) => void): Promise<string> => (await ocrTexts(src, base, [3], onProgress))[0];
export const readCard = async (file: File, base: string, onProgress?: (pct: number) => void): Promise<Card> => parseCard(await ocrText(file, base, onProgress));
