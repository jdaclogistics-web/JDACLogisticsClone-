// Made-up history so the booking panel can be judged with a realistic amount of data:
// many saved addresses and many old shipments per customer. Replace pastOf / bookOf with API calls.
import { cities, people, sellers, warehouses } from "./data";

export type BookAddr = { label: string; name: string; phone: string; address: string; address2?: string; email?: string; gstin?: string; pin: string; city: string; owner: string; kind: "pickup" | "delivery" | "store"; uses: number; last: string };
export type Past = {
  no: string; awb: string; date: string; ts: number; cust: string; mobile: string; from: BookAddr; to: BookAddr; kg: number; boxes: number;
  carrier: string; mode: string; amount: number; pay: string; status: "Booked" | "In transit" | "Delivered" | "Returned"; days: number; rating: number; invNo: string; value: number; items?: { name: string; qty: string; hsn: string; rate: string }[];
};

const firms = ["Shree Ganesh Traders", "Mehta Hardware", "Lotus Kitchen Mart", "Sunrise Stationers", "Narmada Agro Store", "Blue Kettle Cafe", "Patel Electricals", "Rangoli Sarees", "Green Leaf Organics", "City Pharma Point", "Royal Furniture House", "Kaveri Book Stall",
  "Silver Line Autoparts", "Annapurna Provision", "Pearl Gift Gallery", "Sagar Sports", "Malabar Spice Corner", "New Era Opticals", "Himalaya Home Decor", "Tulsi Ayurveda", "Star Mobile World", "Bharat Paints", "Laxmi Dairy Needs", "Urban Nest Interiors",
  "Classic Footwear", "Jai Hind Tools", "Nilgiri Tea Depot", "Sapphire Boutique", "Metro Print Hub", "Orchid Florist", "Yash Enterprises", "Krishna Textiles", "Coral Pet Supplies", "Apex Lab Supplies", "Vandana Toys", "Zenith Packaging"];
const streets = ["Market Road", "Station Road", "MG Road", "Ring Road", "Industrial Estate", "Gandhi Chowk", "Link Road", "Temple Street", "College Road", "Bus Stand Road", "Old Town", "Main Bazaar"];
const kinds = ["Godown", "Branch office", "Factory"];
const carriers: [string, string, number][] = [["Ekart LTL", "Surface", 14.6], ["DP World", "Surface", 14.9], ["Delhivery", "Surface", 15.4], ["Gati", "Surface", 15.71], ["XB", "Surface", 16.1], ["TCI Express", "Surface", 16.6], ["Movin", "Surface", 17.4], ["Bluedart", "Air", 85]];
// What each sample customer usually ships, so a repeated order carries its products.
const GOODS: [string, string][][] = [[["Cotton bedsheets", "6304"], ["Handloom towels", "6302"]], [["Mango pickle jars", "2001"], ["Lemon pickle jars", "2001"]], [["Copper bottles", "7418"], ["Clay cookware", "6912"]], [["Spanner sets", "8204"]], [["School books", "4901"], ["Notebooks", "4820"]], [["Organic jaggery", "1701"], ["Cold-pressed oil", "1515"]], [["Kids wear", "6209"]], [["Phone covers", "3926"]], [["Puja items", "7419"], ["Incense sticks", "3307"]], [["Whole spices", "0910"], ["Spice powders", "0910"]], [["Printed brochures", "4911"]]];
const weights = [18, 25, 40, 50, 60, 75, 100, 120, 150, 240, 410];
// How many old shipments each sample customer has, in the order of the sellers list. Kept uneven on purpose: 0, 1, a few, and a lot.
const COUNTS = [38, 26, 3, 0, 22, 7, 1, 0, 9, 5, 12];
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], BASE = Date.UTC(2026, 11, 27);
export const dayText = (ts: number) => { const d = new Date(ts); return `${d.getUTCDate()} ${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
const rnd = (seed: number) => () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;

function build(s: (typeof sellers)[number], i: number) {
  const r = rnd(s.id * 7919), n = COUNTS[i] ?? 0, pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const mk = (label: string, name: string, phone: string, address: string, city: (typeof cities)[number], kind: BookAddr["kind"]): BookAddr => ({ label, name, phone, address, pin: city.pin, city: city.city, owner: s.company, kind, uses: 0, last: "" });
  const home = cities.find((c) => c.city === s.city) ?? cities[0];
  const pickups = [{ ...mk(s.company, s.contact, s.mobile, s.address, home, "pickup"), pin: s.pin }];
  for (let j = 0; j < (n > 20 ? 3 : n > 5 ? 1 : 0); j++) { const c = cities[(i + 3 + j * 4) % cities.length]; pickups.push(mk(`${s.user} · ${kinds[j]}`, pick(people), "90000" + String(10000 + s.id * 7 + j).slice(-5), `${Math.floor(r() * 90) + 4}, ${pick(streets)}`, c, "pickup")); }
  const fav = [pick(cities), pick(cities), pick(cities)], receivers: BookAddr[] = [];
  for (let j = 0; j < (n ? Math.min(34, 3 + Math.round(n * 0.8)) : 0); j++) { const c = r() < 0.6 ? pick(fav) : pick(cities); receivers.push(mk(firms[(i * 7 + j) % firms.length], pick(people), "90001" + String(10000 + s.id * 13 + j).slice(-5), `${Math.floor(r() * 180) + 1}, ${pick(streets)}`, c, "delivery")); }
  const past: Past[] = []; let off = Math.floor(r() * 3);
  for (let k = 0; k < n; k++) {
    const from = r() < 0.75 ? pickups[0] : pick(pickups), to = receivers[Math.floor(r() * r() * receivers.length)], [carrier, mode, rate] = pick(carriers), kg = pick(weights), ts = BASE - off * 864e5;
    const zone = from.city === to.city ? 0.7 : 1, status = off < 2 ? "Booked" : off < 5 ? "In transit" : r() < 0.05 ? "Returned" : "Delivered";
    past.push({ no: "#" + String(Math.max(1, 652 - off * 4 - i)).padStart(5, "0"), awb: "JD" + (7000000000 + s.id * 1000 + k), date: dayText(ts), ts, cust: s.company, mobile: s.mobile, from, to, kg, boxes: Math.max(1, Math.round(kg / 22)),
      carrier, mode, amount: Math.round(kg * rate * zone), pay: r() < 0.2 ? "To pay" : r() < 0.5 ? "Prepaid" : "Pay after pickup", status, days: 2 + Math.floor(r() * 5), rating: status === "Delivered" && r() < 0.8 ? 3 + Math.floor(r() * 3) : 0, invNo: "INV-" + (1000 + Math.floor(r() * 900)), value: kg * 400,
      items: (GOODS[i] ?? [["Goods", ""]]).slice(0, kg > 60 ? 2 : 1).map(([name, hsn], j, a) => { const q = Math.max(1, Math.round(kg / (a.length * 2))); return { name, hsn, qty: String(q), rate: String(Math.round((kg * 400) / a.length / q)) }; }) });
    for (const a of [from, to]) { a.uses++; if (!a.last) a.last = dayText(ts); }
    off += 1 + Math.floor(r() * 6);
  }
  return { past, book: [...pickups, ...receivers] };
}
const built = sellers.map(build);
export const stores: BookAddr[] = warehouses.filter((w) => w.pin).map((w) => ({ label: w.name, name: w.owner, phone: w.phone, address: w.line.split(",").slice(0, 2).join(","), pin: w.pin, city: w.city, owner: "Franchise store", kind: "store", uses: 0, last: "" }));
const idx = (company: string) => sellers.findIndex((x) => x.company === company);
export const pastOf = (company: string): Past[] => built[idx(company)]?.past ?? [];
export const bookOf = (company: string): BookAddr[] => built[idx(company)]?.book ?? [];
export const allPast: Past[] = built.flatMap((b) => b.past).sort((a, b) => b.ts - a.ts);
export const allBook: BookAddr[] = built.flatMap((b) => b.book);
