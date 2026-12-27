"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ReactNode, useEffect, useState } from "react";
import { BarChart3, Bell, Bike, ChevronDown, ChevronRight, Gauge, IdCard, Banknote, LogOut, Menu, PanelLeftClose, PanelLeftOpen, Search, Package, PiggyBank, Store as StoreIcon, Users, Wallet } from "lucide-react";
import { brand, partner } from "@/lib/brand";
import { nav, parents, titles } from "@/lib/nav";
import { money } from "@/lib/data";
import { useStore } from "./Store";

const icons: Record<string, typeof Package> = { box: Package, store: StoreIcon, cash: Banknote, users: Users, badge: IdCard, chart: BarChart3, bike: Bike };

export function Purse({ big }: { big?: boolean }) {
  const s = useStore();
  return (
    <div className={big ? "purse big" : "purse"}>
      <Link href="/passbook" className="op"><Wallet size={big ? 22 : 17} /><span><small>Operational</small><b>{money(s.op)}</b></span></Link>
      <Link href="/withdrawals" className="earn"><PiggyBank size={big ? 22 : 17} /><span><small>Earnings</small><b>{money(s.earn)}</b></span></Link>
    </div>
  );
}

export default function Shell({ children }: { children: ReactNode }) {
  const raw = usePathname(), path = raw.length > 1 ? raw.replace(/\/$/, "") : raw, slug = path.slice(1), at = parents[slug] ?? slug, s = useStore();
  const current = nav.find((g) => g.items.some((i) => i[0] === at))?.title;
  const [open, setOpen] = useState<string | undefined>(current);
  const [menu, setMenu] = useState(false), [mini, setMini] = useState(false), [find, setFind] = useState("");
  useEffect(() => { setOpen(current); setMenu(false); setFind(""); }, [path, current]);
  // Remember whether the sidebar was collapsed.
  useEffect(() => { try { setMini(localStorage.getItem("jdac-mini") === "1"); } catch { /* storage unavailable */ } }, []);
  const rail = (v: boolean) => { setMini(v); try { localStorage.setItem("jdac-mini", v ? "1" : "0"); } catch { /* storage unavailable */ } };
  const hits = find.trim() ? nav.flatMap((g) => g.items.filter(([, l]) => (l + " " + g.title).toLowerCase().includes(find.trim().toLowerCase())).map(([k, l]) => ({ k, l, g: g.title }))) : [];
  return (
    <div className={mini ? "shell collapsed" : "shell"}>
      {menu && <div className="scrim" onClick={() => setMenu(false)} />}
      <aside className={menu ? "side open" : "side"}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <Link href="/" className="brand"><img src={(process.env.NEXT_PUBLIC_BASE_PATH ?? "") + "/logo.png"} alt={brand.full} width={204} height={39} /><svg className="mark" viewBox="0 0 32 32" aria-hidden="true"><path d="M6 25 15.5 7h3.2L26 25h-4.2l-4.6-12.2L10.2 25z" fill="#fff" /><path d="M6 25 19.5 15.4 17.6 11.6 25 14.6 21.2 18.2 20 22.4 18.4 19.6z" fill="#f15a24" /></svg></Link>
        <label className="navfind"><Search size={14} /><input placeholder="Search menu…" aria-label="Search menu" value={find} onChange={(e) => setFind(e.target.value)} /></label>
        <nav aria-label="Main">
          {find.trim() ? <ul className="hits">{hits.map((h) => <li key={h.k}><Link href={"/" + h.k} aria-current={at === h.k ? "page" : undefined}>{h.l}<small>{h.g}</small></Link></li>)}{!hits.length && <li className="nohit">No screen matches.</li>}</ul> : <>
          <Link href="/" className={path === "/" ? "top on" : "top"} title="Dashboard"><Gauge size={18} /><span>Dashboard</span></Link>
          {nav.map((g) => { const I = icons[g.icon], o = open === g.title; return (
            <div key={g.title}>
              <p className="sec">{g.title}</p>
              <button className={o || current === g.title ? "top on" : "top"} aria-expanded={o} title={g.title} onClick={() => { if (mini) { rail(false); setOpen(g.title); } else setOpen(o ? undefined : g.title); }}><I size={18} /><span>{g.title}</span>{o ? <ChevronDown size={16} className="chev" /> : <ChevronRight size={16} className="chev" />}</button>
              {o && <ul>{g.items.map(([k, l]) => <li key={k}><Link href={"/" + k} aria-current={at === k ? "page" : undefined}>{l}</Link></li>)}</ul>}
            </div>); })}</>}
        </nav>
        <div className="me"><span className="avatar">{partner.initials}</span><div><b>{partner.name}</b><small>{partner.role} - {partner.city}</small></div><button aria-label="Log out" onClick={() => s.sample("Log out")}><LogOut size={17} /></button></div>
      </aside>
      <div className="main">
        <header className="bar">
          <button className="burger" aria-label="Menu" onClick={() => setMenu(true)}><Menu size={20} /></button>
          <button className="railbtn" aria-label={mini ? "Expand sidebar" : "Collapse sidebar"} title={mini ? "Expand sidebar" : "Collapse sidebar"} aria-pressed={mini} onClick={() => rail(!mini)}>{mini ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}</button>
          <b className="bar-title">{titles[slug] ?? ""}</b>
          <Purse />
          <button className="bell" aria-label="Notifications" onClick={() => s.say("No new notifications.")}><Bell size={21} /><i>0</i></button>
          <span className="who">{partner.name}</span>
        </header>
        <main>{children}</main>
        <footer>2026 © Powered By <a href="#">{brand.studio}</a>. All Rights Reserved.</footer>
      </div>
      <div className="toast" role="status" aria-live="polite" data-on={!!s.toast}>{s.toast}</div>
    </div>
  );
}
