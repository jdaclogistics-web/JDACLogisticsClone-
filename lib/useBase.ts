"use client";
import { useEffect, useState } from "react";
// The site's own address, known only in the browser. Empty during the static build, filled right after the page opens,
// so links put into WhatsApp messages (tracking page) are complete.
export function useBase() { const [b, set] = useState(""); useEffect(() => { set(window.location.origin + (process.env.NEXT_PUBLIC_BASE_PATH ?? "")); }, []); return b; }
