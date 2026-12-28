// Transporter IDs the customer needs for the e-way bill (Part B). Copied as given by JDAC; keep this list in sync with the main panel.
export const transporters: [string, string][] = [["Delhivery", "06AAPCS9575E1ZR"], ["XB", "27AAGCB3904P2ZC"], ["DTDC", "88AAACD8017H1ZX"], ["Bluedart", "27AAACB044L1ZS"], ["DP World", "88AADCD1983D1ZS"], ["Movin", "88AAFCI7460Q1ZW"], ["ECOM", "03AADCE1344F1ZA"], ["Ekart LTL", "07AADCI8374D2ZH"], ["TCI Express", "06AADCT0663J4Z9"], ["Gati", "88AACCA2894D1ZS"]];
// Exact carrier-name match only, so an ID is never shown against the wrong transporter.
export const transporterId = (carrier: string) => transporters.find(([c]) => c.toLowerCase() === carrier.toLowerCase())?.[1] ?? "";

// Full company names for the short panel names, used whenever an ID is copied or sent to a customer.
const FULL: Record<string, string> = { XB: "Xpressbees", ECOM: "Ecom Express", Bluedart: "Blue Dart", DTDC: "DTDC Express", "Ekart LTL": "Ekart Logistics (LTL)", Movin: "Movin Express" };
export const fullName = (carrier: string) => FULL[carrier] ?? carrier;
export const idLine = (carrier: string, id: string) => `Transporter: ${fullName(carrier)}\nTransporter ID: ${id}`;
