"use client";
import { createContext, useContext, useState, useRef, ReactNode } from "react";
import { WALLET } from "@/lib/data";

type Store = { op: number; earn: number; toast: string; say: (m: string) => void; sample: (what: string) => void };
const C = createContext<Store>(null!);
export const useStore = () => useContext(C);

// Holds the wallet figures and the small message at the bottom. Connect your API here.
export function StoreProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const say = (m: string) => { setToast(m); clearTimeout(timer.current); timer.current = setTimeout(() => setToast(""), 3200); };
  return <C.Provider value={{ op: WALLET.operational, earn: WALLET.earnings, toast, say, sample: (w) => say(`${w}: sample screen, not connected to the server yet.`) }}>{children}</C.Provider>;
}
