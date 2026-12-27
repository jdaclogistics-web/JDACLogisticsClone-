"use client";
import { ReactNode, useEffect } from "react";
import { X } from "lucide-react";

// Pop-up with the navy header used by the panel's forms. Closes on Esc, the X, or a click outside.
export default function Modal({ title, sub, icon, caps, onClose, children }: { title: string; sub?: string; icon?: ReactNode; caps?: boolean; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [onClose]);
  return (
    <div className="modal-bg" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <header>{icon && <span className="ico">{icon}</span>}<div><b className={caps ? "caps" : ""}>{title}</b>{sub && <small>{sub}</small>}</div><button type="button" aria-label="Close" onClick={onClose}><X size={20} /></button></header>
        {children}
      </div>
    </div>
  );
}
