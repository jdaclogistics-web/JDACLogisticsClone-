// Pincode → city and state for ANY Indian pincode.
// 1) the sample cities, 2) what this browser looked up earlier, 3) India Post's public pincode list (needs internet),
// 4) if that cannot be reached, the state from the pincode's first digits and the city as written on the document.
import { cities } from "./data";
export type Town = { city: string; state: string; pin: string };

const BY3: Record<string, string> = { "160": "Chandigarh", "403": "Goa", "605": "Puducherry", "737": "Sikkim", "744": "Andaman and Nicobar", "682": "Kerala", "396": "Gujarat", "246": "Uttarakhand", "247": "Uttarakhand", "248": "Uttarakhand", "249": "Uttarakhand", "262": "Uttarakhand", "263": "Uttarakhand", "790": "Arunachal Pradesh", "791": "Arunachal Pradesh", "792": "Arunachal Pradesh", "793": "Meghalaya", "794": "Meghalaya", "795": "Manipur", "796": "Mizoram", "797": "Nagaland", "798": "Nagaland", "799": "Tripura" };
const BY2: [number, number, string][] = [[11, 11, "Delhi"], [12, 13, "Haryana"], [14, 16, "Punjab"], [17, 17, "Himachal Pradesh"], [18, 19, "Jammu and Kashmir"], [20, 28, "Uttar Pradesh"], [30, 34, "Rajasthan"], [36, 39, "Gujarat"], [40, 44, "Maharashtra"], [45, 48, "Madhya Pradesh"], [49, 49, "Chhattisgarh"],
  [50, 50, "Telangana"], [51, 53, "Andhra Pradesh"], [56, 59, "Karnataka"], [60, 66, "Tamil Nadu"], [67, 69, "Kerala"], [70, 74, "West Bengal"], [75, 77, "Odisha"], [78, 78, "Assam"], [80, 85, "Bihar"]];
const JH = /^(81[4-6]|82[2-9]|83[0-5])/;
export const stateOfPin = (pin: string) => BY3[pin.slice(0, 3)] ?? (JH.test(pin) ? "Jharkhand" : BY2.find(([a, b]) => +pin.slice(0, 2) >= a && +pin.slice(0, 2) <= b)?.[2] ?? "");
// First two characters of a GSTIN are the state code.
const GST: Record<string, string> = { "01": "Jammu and Kashmir", "02": "Himachal Pradesh", "03": "Punjab", "04": "Chandigarh", "05": "Uttarakhand", "06": "Haryana", "07": "Delhi", "08": "Rajasthan", "09": "Uttar Pradesh", "10": "Bihar", "11": "Sikkim", "12": "Arunachal Pradesh", "13": "Nagaland", "14": "Manipur", "15": "Mizoram", "16": "Tripura", "17": "Meghalaya", "18": "Assam", "19": "West Bengal", "20": "Jharkhand", "21": "Odisha", "22": "Chhattisgarh", "23": "Madhya Pradesh", "24": "Gujarat", "27": "Maharashtra", "29": "Karnataka", "30": "Goa", "32": "Kerala", "33": "Tamil Nadu", "34": "Puducherry", "36": "Telangana", "37": "Andhra Pradesh" };
export const stateOfGstin = (g: string) => GST[g.slice(0, 2)] ?? "";
export const STATES = [...new Set([...Object.values(GST), "Delhi"])];

const KEY = "jdac-pins";
const cache = (): Record<string, Town> => { try { return JSON.parse(localStorage.getItem(KEY) ?? "{}"); } catch { return {}; } };
const title = (s: string) => s.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());

export async function lookupPin(pin: string, hint = "", hintState = ""): Promise<Town | null> {
  if (!/^[1-9]\d{5}$/.test(pin)) return null;
  const known = cities.find((c) => c.pin === pin); if (known) return known;
  const saved = cache()[pin]; if (saved) return saved;
  try {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 4000);
    const res = await fetch("https://api.postalpincode.in/pincode/" + pin, { signal: ctl.signal }); clearTimeout(t);
    const po = (await res.json())?.[0]?.PostOffice?.[0];
    if (po?.District && po?.State) { const town = { city: title(String(po.District)), state: title(String(po.State)), pin }; try { localStorage.setItem(KEY, JSON.stringify({ ...cache(), [pin]: town })); } catch {} return town; }
  } catch {}
  const state = hintState || stateOfPin(pin);
  return { city: hint ? title(hint) : "PIN " + pin, state, pin };
}
