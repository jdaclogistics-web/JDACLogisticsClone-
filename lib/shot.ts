// Reading a screenshot (for example a WhatsApp chat) for an address or for box dimensions.
// The picture is read in the browser; nothing is uploaded.
import { ocrText } from "@/lib/card";

/** Image file on the clipboard, if the user pasted a screenshot. */
export const pastedImage = (d: DataTransfer | null): File | null => { for (const f of Array.from(d?.files ?? [])) if (f.type.startsWith("image/")) return f; for (const it of Array.from(d?.items ?? [])) if (it.kind === "file" && it.type.startsWith("image/")) { const f = it.getAsFile(); if (f) return f; } return null; };

// Chat screenshots are small and often white-on-dark: enlarge them, and turn dark pictures to dark-on-light, which reads far better.
async function prepare(file: File): Promise<HTMLCanvasElement> {
  const img = await createImageBitmap(file), scale = Math.min(3, Math.max(1, 1800 / img.width)), c = document.createElement("canvas");
  c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale); const g = c.getContext("2d")!; g.imageSmoothingQuality = "high"; g.drawImage(img, 0, 0, c.width, c.height);
  // A full chat screenshot has a title bar on top (the chat's name) and a typing bar at the bottom. Both are solid bands in another colour than the chat itself:
  // paint them over, so the chat's name is not taken for the person in the address.
  { const col = g.getImageData(3, 0, 1, c.height).data, at = (y: number) => [col[y * 4], col[y * 4 + 1], col[y * 4 + 2]], far = (a: number[], b: number[]) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) > 60;
    const mid = at(Math.round(c.height / 2)), top = at(2), bot = at(c.height - 3), fill = `rgb(${mid[0]},${mid[1]},${mid[2]})`; g.fillStyle = fill;
    if (far(top, mid)) { let y = 0; while (y < c.height * 0.3 && !far(at(y), top)) y++; if (y > c.height * 0.03 && y < c.height * 0.3) g.fillRect(0, 0, c.width, y); }
    if (far(bot, mid)) { let y = c.height - 1; while (y > c.height * 0.7 && !far(at(y), bot)) y--; if (c.height - y > c.height * 0.03 && y > c.height * 0.7) g.fillRect(0, y, c.width, c.height - y); } }
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data; let sum = 0; for (let i = 0; i < p.length; i += 16) sum += p[i] * 0.299 + p[i + 1] * 0.587 + p[i + 2] * 0.114;
  const dark = sum / (p.length / 16) < 110;
  for (let i = 0; i < p.length; i += 4) { let v = p[i] * 0.299 + p[i + 1] * 0.587 + p[i + 2] * 0.114; if (dark) v = 255 - v; p[i] = p[i + 1] = p[i + 2] = v; }
  g.putImageData(d, 0, 0); return c;
}
// What a chat adds around the message: times, ticks, "Forwarded", date chips, typing bar.
const chatNoise = (t: string) => t.split(/\n/).map((l) => l.replace(/\b\d{1,2}[:.]\d{2}\s*(am|pm)?\b\s*[v✓W/]*\s*$/i, "").replace(/^\s*(forwarded( many times)?|today|yesterday|type a message|message|online|last seen.*|tap for more info|\d{1,2} (jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]* \d{4})\s*$/i, "").trim()).filter((l) => l.length > 1).join("\n");
export const shotText = async (file: File, base: string, onProgress?: (pct: number) => void) => chatNoise(await ocrText(await prepare(file), base, onProgress));

export type DimRow = { l: string; b: string; h: string; q: number };
export type Dims = { unit: "CM" | "IN" | "FT" | null; rows: DimRow[]; kg: number };
const num = "(\\d{1,4}(?:[.,]\\d{1,2})?)", by = "\\s*(?:x|×|\\*|by|X)\\s*";
/** Box sizes out of free text: "24x18x12 cm - 2 boxes", "2 box 60*40*30", "L 24 W 18 H 12 inch qty 3", "Total weight 45 kg". */
export function parseDims(text: string): Dims {
  const t = text.replace(/[×✕]/g, "x").replace(/(\d)\s*[”"″]/g, "$1 inch").replace(/(\d)\s*[’'′](?!\w)/g, "$1 ft"), rows: DimRow[] = []; let unit: Dims["unit"] = null;
  const unitOf = (s: string): Dims["unit"] => (/\b(inch|inches|in)\b/i.test(s) ? "IN" : /\b(ft|feet|foot)\b/i.test(s) ? "FT" : /\b(cm|cms|centimet)/i.test(s) ? "CM" : null);
  const qtyOf = (s: string) => { const m = s.match(/(?:qty|quantity|nos?|pcs?|pieces?|box(?:es)?|cartons?|ctns?|bags?|pkts?|packets?)\s*[:=x-]?\s*(\d{1,4})\b/i) ?? s.match(/\b(\d{1,4})\s*(?:nos?|pcs?|pieces?|box(?:es)?|cartons?|ctns?|bags?|pkts?|packets?)\b/i) ?? s.match(/[-=]\s*(\d{1,3})\s*$/); return m ? Math.max(1, +m[1]) : 1; };
  const fix = (v: string) => String(+v.replace(",", "."));
  for (const line of t.split(/\n/)) {
    const tri = new RegExp(num + "\\s*(?:cm|cms|inch|inches|in|ft|feet|mm)?" + by + num + "\\s*(?:cm|cms|inch|inches|in|ft|feet|mm)?" + by + num, "i"), m = line.match(tri);
    const lwh = !m && line.match(new RegExp("\\bl(?:ength)?\\s*[:=-]?\\s*" + num + ".{0,14}?\\b(?:w|b)(?:idth|readth)?\\s*[:=-]?\\s*" + num + ".{0,14}?\\bh(?:eight|t)?\\s*[:=-]?\\s*" + num, "i"));
    const hit = m ?? lwh; if (!hit) continue;
    const rest = line.replace(hit[0], " "), mm = /\bmm\b/i.test(line), u = unitOf(line); if (u && !unit) unit = u; if (mm && !unit) unit = "CM";
    const v = [hit[1], hit[2], hit[3]].map((x) => (mm ? String(+x.replace(",", ".") / 10) : fix(x)));
    rows.push({ l: v[0], b: v[1], h: v[2], q: qtyOf(rest) });
  }
  const w = [...t.matchAll(/(\d{1,5}(?:[.,]\d{1,2})?)\s*(?:kgs?|kilos?|kilograms?)\b/gi)].map((x) => +x[1].replace(",", ".")), tot = t.match(/(?:total|gross)\s*(?:wt|weight)?\s*[:=-]?\s*(\d{1,5}(?:[.,]\d{1,2})?)\s*(?:kgs?|kilos?)/i);
  return { unit: unit ?? unitOf(t), rows: rows.slice(0, 12), kg: tot ? +tot[1].replace(",", ".") : w.length === 1 ? w[0] : 0 };
}
