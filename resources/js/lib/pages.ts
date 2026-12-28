// Filters, columns and sample rows for every plain table screen.
import { emailOf, fullAddress, sellers, warehouses } from "./data";
import { partner } from "./brand";

export type Cell = string | number
  | { lines: string[] } | { badge: string; tone: "ok" | "wait" | "bad" | "info" } | { btn: string; tone: "blue" | "green" }
  | { order: [no: string, courier: string, awb?: string] } | { files: string[] };
export type Filter = [label: string, kind: "select" | "date" | "text", value: string];
export type Page = {
  filters?: Filter[]; searchBtn?: boolean; bulkImport?: boolean; stats?: [label: string, value: string, tone?: string][];
  add?: string; tabs?: string[]; exports?: ("PDF" | "XLSX" | "REFRESH")[]; size?: number; bare?: boolean;
  cols: string[]; rows: Cell[][]; empty?: string; noun?: string;
};

const S = sellers;
const sellerCell = (i: number): Cell => ({ lines: [`${S[i].user} (${S[i].company})`, emailOf(S[i]), S[i].mobile] });
const clientCols = ["SR.NO", "SELLER ID", "COMPANY NAME", "USER NAME", "MOBILE", "EMAIL", "WALLET AMOUNT", "KYC STATUS", "STATUS", "CREATED BY", "CREATED AT", "ACTION"];
const inr = (n: number) => "₹" + n.toFixed(2);
const charges: [seller: number, ordered: string, delivered: string, no: string, courier: string, awb: string, amount: string][] = [
  [0, "2026-12-22", "2026-12-22", "#00647", "Ghat Roadways B2B LTL II", "#9000051597", "762.96"],
  [1, "2026-12-09", "2026-12-12", "#00530-1", "Skyparcel 1KG+", "#7700684275", "147.03"],
  [2, "2026-11-30", "2026-12-05", "#00442", "Trunkway B2B LTL", "#3800233778", "564.10"],
  [10, "2026-11-28", "2026-11-28", "#00424", "Hopline 1 Surface - Cargo", "#HOP2212611281040", "1,585.05"],
  [3, "2026-11-27", "2026-12-02", "#00420", "Ghat Roadways B2B LTL", "#2540016024281", "532.93"],
  [5, "2026-11-27", "2026-12-01", "#00414", "Dakiya Fast 1Kg", "#DF60014428", "118.40"],
  [4, "2026-11-26", "2026-11-30", "#00409", "RailBox Parcel", "#RB7781204", "1,240.00"],
  [7, "2026-11-25", "2026-11-29", "#00398", "NightBus Cargo", "#NB5520318", "410.67"],
];

export const pages: Record<string, Page> = {
  "weight-discrepancies": {
    filters: [["Date", "text", "Date"], ["Search", "text", "Search AWB or Order ID"], ["Weight Status", "select", "All Statuses"], ["User", "select", "All Users"]],
    searchBtn: true, bulkImport: true, bare: true, empty: "No orders found",
    cols: ["STATUS UPDATED ON", "USER NAME", "SHIPPING DETAILS", "APPLIED WEIGHT", "CHARGED WEIGHT", "EXCESS WEIGHT & CHARGES", "COURIER IMAGES", "STATUS", "ACTIONS"], rows: [],
  },
  "cod-remittance": {
    filters: [["User", "select", "Select User"], ["Shipping Company", "select", "All Shipping Company"], ["From Date", "date", "From Date"], ["To Date", "date", "To Date"]], searchBtn: true,
    cols: ["SR.NO", "ORDER ID", "SELLER DETAILS", "DELIVERY DATE", "AMOUNT", "SHIPPING DETAILS", "STATUS"], rows: [],
  },
  "cod-payout": {
    filters: [["From Date", "date", "From Date"], ["To Date", "date", "To Date"], ["Generate", "select", "Generate On"], ["Status", "select", "Select Status"]], searchBtn: true, exports: ["REFRESH", "XLSX"],
    cols: ["SR.NO", "GENERATE ON", "REMITTANCE ID", "RECEIVE AMOUNT", "COD CHARGES", "GST AMOUNT", "NET AMOUNT", "ACTION"],
    rows: ([["2026-12-20", "REM-6B26DB3C2BA66", 2506, 7.52, 1.35, 2497.13], ["2026-12-17", "REM-6B22E6BB49469", 1300, 3.9, 0.7, 1295.4], ["2026-12-12", "REM-6B1C4F3C523E4", 1550, 4.65, 0.84, 1544.51],
      ["2026-12-11", "REM-6B1AFDBC55786", 950, 2.85, 0.51, 946.64], ["2026-12-10", "REM-6B19AC3BBD5DB", 1050, 3.15, 0.57, 1046.28], ["2026-12-10", "REM-6B19AC3BB00F0", 1900, 5.7, 1.03, 1893.27],
      ["2026-12-09", "REM-6B185ABB892D7", 1300, 3.9, 0.7, 1295.4], ["2026-12-09", "REM-6B185ABB7E39E", 950, 2.85, 0.51, 946.64], ["2026-12-05", "REM-6B1314BBD0973", 2463, 7.39, 1.33, 2454.28],
      ["2026-12-05", "REM-6B1314BBB8F5D", 950, 2.85, 0.51, 946.64], ["2026-12-02", "REM-6B0F2A1BC4410", 1750, 5.25, 0.95, 1743.8], ["2026-11-29", "REM-6B0B77AC9D2E1", 620, 1.86, 0.33, 617.81]] as [string, string, number, number, number, number][])
      .map((r, i): Cell[] => [i + 1, r[0], r[1], r[2], r[3].toFixed(2), r[4].toFixed(2), r[5].toFixed(2), { btn: "Download", tone: "blue" }]),
  },
  "customer-list": {
    add: "Create Client", cols: ["SR.NO", "CLIENT NAME", "MOBILE", "EMAIL", "ADDRESS"],
    rows: S.map((s, i): Cell[] => [i + 1, i % 2 ? s.contact : s.user, s.mobile, "sales@example.com", fullAddress(s)]),
  },
  warehouse: {
    add: "Create Warehouse", cols: ["SR.NO", "WAREHOUSE", "COMPANY NAME", "CONTACT PERSON", "MOBILE", "ADDRESS"],
    rows: [
      ...S.slice(0, 7).flatMap((s): Cell[][] => [[0, s.company.replace(/ Co\.$/, ""), partner.name, s.contact, s.mobile, `${s.address}, ${s.city}`], [0, `${s.user} Warehouse`, s.company, s.contact, s.mobile, `${s.city} Main Warehouse`]]),
      ...warehouses.slice(0, 2).map((w): Cell[] => [0, w.name, "JDAC Logistics", partner.name, w.phone, w.city]),
    ].map((r, i) => [i + 1, ...r.slice(1)]),
  },
  "pending-customer": {
    add: "Create Client", cols: clientCols,
    rows: S.map((s, i): Cell[] => [i + 1, s.id, s.company, s.user, s.mobile, emailOf(s), inr(s.wallet), { badge: "Pending", tone: "wait" }, { badge: "Active", tone: "ok" }, partner.name, s.created, { files: ["View"] }]),
  },
  "approved-customer": { add: "Create Client", cols: clientCols, rows: [] },
  "kyc-request": {
    filters: [["KYC Status", "select", "All Status"]], searchBtn: true,
    cols: ["SR. NO", "USER NAME", "USER EMAIL", "PAN NUMBER", "PANCARD IMAGE", "AADHAR NUMBER", "AADHAR FRONT IMAGE", "AADHAR BACK IMAGE", "UDYAM NUMBER", "UDYAM IMAGE", "GSTIN NUMBER", "GSTIN IMAGE", "KYC STATUS"],
    rows: S.map((s, i): Cell[] => [i + 1, s.user, emailOf(s), "-", "-", "-", "-", "-", "-", "-", "-", "-", { badge: "Pending", tone: "wait" }]),
  },
  role: { add: "Create New Role", size: 10, cols: ["SR.NO", "NAME", "STATUS", "CREATED", "ACTION"], rows: [] },
  staff: { add: "Create Staff", size: 10, cols: ["SR.NO", "COMPANY NAME", "USER NAME", "MOBILE", "EMAIL", "ROLE", "STATUS", "CREATED AT", "ACTION"], rows: [] },
  "order-report": {
    filters: [["User", "select", "All Users"], ["Courier Name", "select", "Select Courier Name"], ["From Date", "date", "2026-12-01"], ["To Date", "date", "2026-12-31"]], searchBtn: true, exports: ["XLSX"],
    cols: ["SR.NO", "SELLER DETAILS", "ORDER DETAILS", "CUSTOMER DETAILS", "ADDRESS", "CITY", "STATE", "COUNTRY", "PINCODE", "PAYMENT", "STATUS"],
    rows: charges.map((c, i): Cell[] => { const to = S[(c[0] + 2) % S.length]; return [i + 1, sellerCell(c[0]), { order: i === 1 ? [c[3], "N/A"] : [c[3], c[4], c[5]] }, { lines: [to.user, "sales@example.com", to.mobile] }, to.address, to.city, to.state, "India", to.pin, i % 3 ? "Prepaid" : "COD", { badge: i === 1 ? "New" : "Delivered", tone: i === 1 ? "info" : "ok" }]; }),
  },
  "user-wise-report": {
    filters: [["User", "select", "All Users"], ["Courier Company", "select", "All Courier"], ["Status", "select", "All Status"], ["From Date", "date", "2026-12-01"], ["To Date", "date", "2026-12-31"]], searchBtn: true, exports: ["PDF", "XLSX"],
    cols: ["SR.NO", "USER", "COMPANY", "EMAIL", "MOBILE", "TOTAL ORDERS", "WALLET CUT", "AGGREGATOR CHARGE", "PROFIT"], rows: [],
  },
  "ndr-report": {
    filters: [["NDR Type", "select", "All (NDR + RTO)"], ["Carrier", "select", "All Carriers"], ["Filter Type", "select", "Order Date"], ["From Date", "date", "From Date"], ["To Date", "date", "To Date"]], searchBtn: true,
    stats: [["NDR Cases", "1", "warn"], ["RTO Pending", "0", "bad"], ["COD Blocked", "₹0.00"]], exports: ["PDF", "XLSX"],
    cols: ["SR.NO", "ORDER DATE", "NDR DATE", "SELLER DETAILS", "ORDER DETAILS", "CUSTOMER DETAILS", "CARRIER", "NDR STATUS"],
    rows: [[1, "2026-11-28", "02 Dec 2026", sellerCell(10), { order: ["#00424", "Hopline 1 Surface - Cargo", "#HOP2212611281040"] }, { lines: ["Leela Thomas", "9000000203", "New Delhi, 110001"] }, "HOPLINE 1 SURFACE", { badge: "NDR", tone: "wait" }]],
  },
  passbook: {
    filters: [["User", "select", "Select User"]], stats: [["Total Wallet Amount:", "₹1,409.16", "ok"]], exports: ["PDF", "XLSX"],
    cols: ["SR.NO", "USER NAME", "USER EMAIL", "WALLET BALANCE", "ACTION"],
    rows: S.map((s, i): Cell[] => [i + 1, s.user, emailOf(s), s.wallet.toFixed(2), { btn: "Passbook", tone: "green" }]),
  },
  "recharge-history": {
    filters: [["User", "select", "All Users"], ["Status", "select", "All Status"], ["Payment Mode", "select", "All Payment Modes"], ["From Date", "date", "From Date"], ["To Date", "date", "To Date"]], searchBtn: true, exports: ["PDF", "XLSX"],
    cols: ["SR.NO", "USER NAME", "DATE", "TRANSACTION TYPE", "AMOUNT", "ORDER ID", "TXN NO.", "UTR NO", "PAYMENT MODE", "PG NAME", "PAYMENT STATUS", "ACTION"], rows: [],
  },
  "shipping-charge-report": {
    filters: [["Filter Type", "select", "Order Date"], ["From Date", "date", "From Date"], ["To Date", "date", "To Date"]], searchBtn: true,
    stats: [["Total Shipping", "₹8361.14", "ok"], ["Total Profit", "₹2236.46", "ok"]], exports: ["PDF", "XLSX"],
    cols: ["SR.NO", "ORDER DATE", "DELIVERY DATE", "SELLER DETAILS", "ORDER DETAILS", "SHIPPING DETAILS", "AGGREGATOR CHARGE"],
    rows: charges.map((c, i): Cell[] => [i + 1, c[1], c[2], sellerCell(c[0]), { order: [c[3], c[4], c[5]] }, c[4], c[6]]),
  },
  "billing-invoice-report": {
    filters: [["User", "select", "All Users"], ["Year", "select", "2026"], ["Month", "select", "December"]], searchBtn: true,
    cols: ["INVOICE NUMBER", "INVOICE STATE", "INVOICE DATE", "INVOICE PERIOD", "INVOICE AMOUNT", "ACTION"],
    rows: [["2026-27/0014", "", "2026-12-01", "Dec 2026", "396.48", { files: ["PDF", "EXCEL"] }], ["2026-27/0034", "", "2026-12-01", "Dec 2026", "1,327.14", { files: ["PDF", "EXCEL"] }]],
  },
  "support-tickets": { tabs: ["All Tickets", "Sellers", "My Franchise"], cols: ["SR.NO", "TICKET NO", "TICKET TYPE", "AWB NUMBER", "NAME", "MOBILE", "STATUS", "CREATED AT", "ACTION"], rows: [] },
};
