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

// Text of an image (or a canvas), read in the browser.
export async function ocrText(src: File | HTMLCanvasElement, base: string, onProgress?: (pct: number) => void): Promise<string> {
  const { createWorker } = await import("tesseract.js"), root = window.location.origin + base + "/ocr";
  const worker = await createWorker("eng", 1, { workerPath: root + "/worker.min.js", corePath: root, langPath: root, logger: (m) => { if (m.status === "recognizing text") onProgress?.(Math.round(m.progress * 100)); } });
  try { const { data } = await worker.recognize(src); return data.text; } finally { await worker.terminate(); }
}
export const readCard = async (file: File, base: string, onProgress?: (pct: number) => void): Promise<Card> => parseCard(await ocrText(file, base, onProgress));
