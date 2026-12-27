"use client";
import { createContext, useContext, useEffect, useState, useRef, ReactNode } from "react";
import { WALLET } from "@/lib/data";

// Wallet rule: cash or UPI taken at the counter is deducted from the franchise's OPERATIONAL wallet (the franchise holds the customer's money,
// JDAC takes the booking amount from the wallet). The EARNINGS wallet is only ever credited. Sample: kept on this device until the wallet API is connected.
export type WalletLine = { at: number; kind: "Booking" | "Recharge" | "Earning"; ref: string; amt: number; bal: number };
type Store = { op: number; earn: number; log: WalletLine[]; toast: string; say: (m: string) => void; sample: (what: string) => void; spend: (amt: number, ref: string) => boolean; topUp: (amt: number, ref?: string) => void; credit: (amt: number, ref: string) => void };
const C = createContext<Store>(null!);
export const useStore = () => useContext(C);
const KEY = "jdac-wallet";

export function StoreProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState(""), [w, setW] = useState({ op: WALLET.operational, earn: WALLET.earnings, log: [] as WalletLine[] });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => { try { const v = JSON.parse(localStorage.getItem(KEY) ?? "null"); if (v && typeof v.op === "number") setW(v); } catch {} }, []);
  const put = (v: typeof w) => { setW(v); try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} };
  const say = (m: string) => { setToast(m); clearTimeout(timer.current); timer.current = setTimeout(() => setToast(""), 3200); };
  const r2 = (n: number) => Math.round(n * 100) / 100, line = (kind: WalletLine["kind"], ref: string, amt: number, bal: number): WalletLine => ({ at: Date.now(), kind, ref, amt, bal });
  const spend = (amt: number, ref: string) => { if (amt > w.op + 0.001) return false; const op = r2(w.op - amt); put({ ...w, op, log: [line("Booking", ref, -amt, op), ...w.log].slice(0, 60) }); return true; };
  const topUp = (amt: number, ref = "Wallet recharge") => { const op = r2(w.op + amt); put({ ...w, op, log: [line("Recharge", ref, amt, op), ...w.log].slice(0, 60) }); };
  const credit = (amt: number, ref: string) => setW((x) => { const v = { ...x, earn: r2(x.earn + amt), log: [line("Earning", ref, amt, r2(x.earn + amt)), ...x.log].slice(0, 60) }; try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} return v; });
  return <C.Provider value={{ op: w.op, earn: w.earn, log: w.log, toast, say, sample: (x) => say(`${x}: sample screen, not connected to the server yet.`), spend, topUp, credit }}>{children}</C.Provider>;
}
