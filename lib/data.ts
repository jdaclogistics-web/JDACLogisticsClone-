// Everything here is made-up sample data. Replace these arrays with your API calls.
export type Mode = "Courier" | "Air" | "Cargo" | "Bus" | "Train";
export const money = (n: number) => "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const WALLET = { operational: 320.6, earnings: 320.6 };

export const cities = [
  { city: "Nashik", state: "Maharashtra", pin: "422001" }, { city: "Pune", state: "Maharashtra", pin: "411001" },
  { city: "Mumbai", state: "Maharashtra", pin: "400001" }, { city: "Surat", state: "Gujarat", pin: "395003" },
  { city: "Ahmedabad", state: "Gujarat", pin: "380001" }, { city: "Indore", state: "Madhya Pradesh", pin: "452001" },
  { city: "Jaipur", state: "Rajasthan", pin: "302001" }, { city: "New Delhi", state: "Delhi", pin: "110001" },
  { city: "Panaji", state: "Goa", pin: "403001" }, { city: "Bengaluru", state: "Karnataka", pin: "560001" },
  { city: "Hyderabad", state: "Telangana", pin: "500001" }, { city: "Kochi", state: "Kerala", pin: "682001" },
];

export const sellers = [
  { id: 1837, company: "Godavari Handlooms Co.", user: "Godavari Handlooms", contact: "Ishita Rane", mobile: "9000000101", wallet: 0, created: "22 Dec 2026", city: "Nashik", state: "Maharashtra", pin: "422001", address: "Shop 4, Old Market Road, Panchavati" },
  { id: 1771, company: "Peepal Tree Pickles Co.", user: "Peepal Tree Pickles", contact: "Kabir Joshi", mobile: "9000000102", wallet: 0, created: "09 Dec 2026", city: "Pune", state: "Maharashtra", pin: "411030", address: "12 Lokmanya Nagar, Sadashiv Peth" },
  { id: 1556, company: "Copper & Clay Home", user: "Copper & Clay Home", contact: "Meher Vakil", mobile: "9000000103", wallet: 0, created: "30 Nov 2026", city: "Mumbai", state: "Maharashtra", pin: "400080", address: "Unit 7, Ground Floor, Station Road, Mulund (W)" },
  { id: 1520, company: "Bright Spanner Tools", user: "Bright Spanner Tools", contact: "Rohan Bhosale", mobile: "9000000104", wallet: 0, created: "27 Nov 2026", city: "Surat", state: "Gujarat", pin: "395003", address: "Plot 21, Ring Road Industrial Estate" },
  { id: 1517, company: "Tara Book Depot Co.", user: "Tara Book Depot", contact: "Tara Kulkarni", mobile: "9000000105", wallet: 0, created: "27 Nov 2026", city: "Indore", state: "Madhya Pradesh", pin: "452001", address: "5 Rajwada Lane, Near Clock Tower" },
  { id: 1516, company: "Sahyadri Organics", user: "Sahyadri Organics", contact: "Neel Pawar", mobile: "9000000106", wallet: 0, created: "27 Nov 2026", city: "Panaji", state: "Goa", pin: "403001", address: "L-46, Phase II, Riverside Industrial Estate" },
  { id: 1503, company: "Little Monsoon Kids", user: "Little Monsoon Kids", contact: "Zoya Irani", mobile: "9000000107", wallet: 0, created: "26 Nov 2026", city: "Jaipur", state: "Rajasthan", pin: "302001", address: "18 Johari Bazaar, First Floor" },
  { id: 1500, company: "Orbit Phone Covers", user: "Orbit Phone Covers", contact: "Dev Solanki", mobile: "9000000108", wallet: 94.16, created: "26 Nov 2026", city: "Ahmedabad", state: "Gujarat", pin: "380001", address: "22 Relief Road, Opp. City Mall" },
  { id: 1490, company: "Marigold Puja Store", user: "Marigold Puja Store", contact: "Anvi Shah", mobile: "9000000109", wallet: 994.4, created: "25 Nov 2026", city: "New Delhi", state: "Delhi", pin: "110001", address: "Ground Floor 13-B, Barakhamba Lane" },
  { id: 1489, company: "Konkan Spice Traders", user: "Konkan Spice Traders", contact: "Omkar Patil", mobile: "9000000110", wallet: 0, created: "25 Nov 2026", city: "Kochi", state: "Kerala", pin: "682001", address: "9 Jew Town Road, Mattancherry" },
  { id: 1356, company: "Deccan Print Works Co.", user: "Deccan Print Works", contact: "Ritika Bose", mobile: "9000000111", wallet: 320.6, created: "18 Nov 2026", city: "Hyderabad", state: "Telangana", pin: "500001", address: "3-4-112, Abids Main Road" },
];
export const emailOf = (s: { mobile: string }) => s.mobile + "@jdac.com";
export const fullAddress = (s: (typeof sellers)[number]) => `${s.address}, ${s.city}, ${s.state} - ${s.pin}, India`;

export const people = ["Reyansh Gupta", "Diya Menon", "Arjun Sethi", "Pari Naik", "Vihaan Rao", "Saanvi Jain", "Farhan Ali", "Leela Thomas", "Omkar Patil", "Ritika Bose", "Kiran Dsouza", "Mitali Ghosh"];

export const warehouses = [
  { name: "JDAC Logistics Hub", owner: "JDAC Logistics", line: "Pune, Maharashtra, Pune, Maharashtra", city: "Pune", pin: "", phone: "9000000001" },
  { name: "Pune City Warehouse", owner: "Mr. Darshan Soni", line: "Lokmanya Nagar, Pune City, Maharashtra - 411030, Pune, Maharashtra", city: "Pune", pin: "411030", phone: "9000000002" },
  { name: "Nashik Road Warehouse", owner: "Mr. Darshan Soni", line: "Plot 14, MIDC Ambad, Near Garware Point, Nashik, Maharashtra", city: "Nashik", pin: "422010", phone: "9000000003" },
  { name: "Surat Ring Road Warehouse", owner: "Mr. Darshan Soni", line: "Plot 21, Ring Road Industrial Estate, Surat, Gujarat", city: "Surat", pin: "395003", phone: "9000000004" },
  { name: "Panaji Warehouse", owner: "Mr. Darshan Soni", line: "L-46, Phase II, Riverside Industrial Estate, Panaji, Goa", city: "Panaji", pin: "403001", phone: "9000000005" },
];

export type Order = {
  no: string; date: string; time: string; mode: string; type: "B2C" | "B2B";
  from: { name: string; phone: string; lines: string[]; city: string }; to: { name: string; phone: string; lines: string[]; city: string };
  qty: string; dead: string; dims?: string; vol: string; amount: number; pay: "Prepaid" | "COD"; status: string;
};
const S = sellers;
export const orders: Order[] = [
  { no: "#00646", date: "22 DEC 2026", time: "11:24 AM", mode: "SURFACE", type: "B2B", from: { name: "Godavari Handlooms", phone: S[0].mobile, lines: ["Shop 4, Old Market Road,", "Panchavati, Unnamed Road,…"], city: "NASHIK, 422001" }, to: { name: "Copper & Clay Home", phone: S[2].mobile, lines: ["Unit 7 | Ground Floor | Station", "Road | Mulund (W) | Opp.…"], city: "MUMBAI, 400080" }, qty: "2 Boxe(s)", dead: "50.00 Kg", vol: "0.44 Kg", amount: 0, pay: "Prepaid", status: "NEW" },
  { no: "#00203", date: "13 NOV 2026", time: "12:45 PM", mode: "SURFACE", type: "B2C", from: { name: "Vihaan Rao", phone: "9000000201", lines: ["Netaji Para, Lake View Road,", "Opposite Nursing College…"], city: "JAIPUR, 302001" }, to: { name: "Bright Spanner Tools", phone: S[3].mobile, lines: ["Plot 21, Ring Road Industrial", "Estate, Gate No. 1,…"], city: "SURAT, 395003" }, qty: "1 Qty", dead: "10.00 Kg", dims: "10x10x5 cm", vol: "0.11 Kg", amount: 0, pay: "Prepaid", status: "NEW" },
  { no: "#00182", date: "12 NOV 2026", time: "01:25 PM", mode: "SURFACE", type: "B2C", from: { name: "Vihaan Rao", phone: "9000000201", lines: ["Netaji Para, Lake View Road,", "Opposite Nursing College…"], city: "JAIPUR, 302001" }, to: { name: "Bright Spanner Tools", phone: S[3].mobile, lines: ["Plot 21, Ring Road Industrial", "Estate, Gate No. 1,…"], city: "SURAT, 395003" }, qty: "1 Qty", dead: "15.00 Kg", dims: "50x25x40 cm", vol: "11.11 Kg", amount: 1235, pay: "COD", status: "NEW" },
  { no: "#00080", date: "31 OCT 2026", time: "04:11 PM", mode: "SURFACE", type: "B2C", from: { name: "Saanvi Jain", phone: "9000000202", lines: ["6E9, R C Colony, Station Road", "Indore, Madhya Pradesh"], city: "INDORE, 452001" }, to: { name: "Leela Thomas", phone: "9000000203", lines: ["1306 G5 Tower, Garden Estate", "Gate No 2, Extension Pin-…"], city: "NEW DELHI, 110001" }, qty: "1 Qty", dead: "15.00 Kg", dims: "65x40x55 cm", vol: "31.78 Kg", amount: 5000, pay: "Prepaid", status: "NEW" },
  { no: "#00079", date: "31 OCT 2026", time: "03:22 PM", mode: "SURFACE", type: "B2C", from: { name: "Saanvi Jain", phone: "9000000202", lines: ["6E9, R C Colony, Station Road", "Indore, Madhya Pradesh"], city: "INDORE, 452001" }, to: { name: "Leela Thomas", phone: "9000000203", lines: ["1306 G5 Tower, Garden Estate", "Gate No 2, Extension Pin-…"], city: "NEW DELHI, 110001" }, qty: "1 Qty", dead: "15.00 Kg", dims: "65x40x55 cm", vol: "31.78 Kg", amount: 2400, pay: "Prepaid", status: "NEW" },
  { no: "#00071", date: "28 OCT 2026", time: "10:02 AM", mode: "AIR", type: "B2C", from: { name: "Peepal Tree Pickles", phone: S[1].mobile, lines: ["12 Lokmanya Nagar,", "Sadashiv Peth"], city: "PUNE, 411030" }, to: { name: "Farhan Ali", phone: "9000000204", lines: ["3-4-112, Abids Main Road,", "Near GPO"], city: "HYDERABAD, 500001" }, qty: "1 Qty", dead: "2.00 Kg", dims: "20x15x10 cm", vol: "0.67 Kg", amount: 899, pay: "COD", status: "NEW" },
  { no: "#00064", date: "24 OCT 2026", time: "05:40 PM", mode: "TRAIN", type: "B2B", from: { name: "Sahyadri Organics", phone: S[5].mobile, lines: ["L-46, Phase II, Riverside", "Industrial Estate"], city: "PANAJI, 403001" }, to: { name: "Marigold Puja Store", phone: S[8].mobile, lines: ["Ground Floor 13-B,", "Barakhamba Lane"], city: "NEW DELHI, 110001" }, qty: "6 Boxe(s)", dead: "120.00 Kg", vol: "86.40 Kg", amount: 0, pay: "Prepaid", status: "NEW" },
  { no: "#00058", date: "21 OCT 2026", time: "09:15 AM", mode: "BUS", type: "B2C", from: { name: "Tara Book Depot", phone: S[4].mobile, lines: ["5 Rajwada Lane,", "Near Clock Tower"], city: "INDORE, 452001" }, to: { name: "Diya Menon", phone: "9000000205", lines: ["9 Jew Town Road,", "Mattancherry"], city: "KOCHI, 682001" }, qty: "1 Qty", dead: "8.00 Kg", dims: "40x30x20 cm", vol: "5.33 Kg", amount: 1450, pay: "Prepaid", status: "NEW" },
];
