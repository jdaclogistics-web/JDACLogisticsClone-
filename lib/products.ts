// Products a franchise has shipped, kept under each customer, so the next booking for that customer can pick them again.
// Sample build: kept in this browser. On the live panel the server keeps them per franchise and customer.
export type Saved = { name: string; hsn: string; rate: string; times: number; last: string };
export type Shelf = Record<string, Saved[]>;
// Everyday goods offered when the customer has nothing saved yet. Plain words a counter person would type.
export const COMMON = ["Garments", "Sarees", "Footwear", "Food items (packed)", "Pickles and spices", "Sweets and namkeen", "Grocery", "Books and stationery", "Documents", "Electronics", "Mobile accessories", "Computer parts", "Auto spare parts", "Machine parts", "Hardware and tools", "Electrical goods", "Medicines", "Medical equipment", "Cosmetics", "Handicrafts", "Home decor", "Utensils", "Furniture", "Toys", "Plastic goods", "Packaging material", "Printed material", "Sports goods", "Agri products", "Household goods"];
const seed: Shelf = {
  "Godavari Handlooms Co.": [{ name: "Cotton sarees", hsn: "5208", rate: "850", times: 6, last: "24 Dec 2026" }, { name: "Handloom bedsheets", hsn: "6302", rate: "620", times: 3, last: "18 Dec 2026" }],
  "Peepal Tree Pickles Co.": [{ name: "Mango pickle 500 g", hsn: "2001", rate: "180", times: 9, last: "26 Dec 2026" }, { name: "Mixed pickle 1 kg", hsn: "2001", rate: "320", times: 4, last: "20 Dec 2026" }],
  "Copper & Clay Home": [{ name: "Copper water bottle", hsn: "7418", rate: "540", times: 5, last: "23 Dec 2026" }, { name: "Clay cookware set", hsn: "6912", rate: "1250", times: 2, last: "15 Dec 2026" }],
};
const KEY = "jdac-products";
export function shelf(): Shelf { if (typeof window === "undefined") return seed; try { const v = localStorage.getItem(KEY); return v ? (JSON.parse(v) as Shelf) : seed; } catch { return seed; } }
const put = (s: Shelf) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage off: the list lasts for this visit only */ } };
export function remember(customer: string, items: { name: string; hsn: string; rate: string }[], day: string) {
  const s = shelf(), list = [...(s[customer] ?? [])];
  for (const it of items) { const name = it.name.trim().replace(/\s+/g, " "); if (name.length < 2) continue; const at = list.findIndex((x) => x.name.toLowerCase() === name.toLowerCase()); if (at >= 0) list[at] = { ...list[at], hsn: it.hsn || list[at].hsn, rate: it.rate || list[at].rate, times: list[at].times + 1, last: day }; else list.unshift({ name, hsn: it.hsn, rate: it.rate, times: 1, last: day }); }
  put({ ...s, [customer]: list });
}
export function forget(customer: string, name: string) { const s = shelf(); put({ ...s, [customer]: (s[customer] ?? []).filter((x) => x.name !== name) }); }
