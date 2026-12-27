"use client";
import TrackSearch from "./TrackSearch";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ReactNode, useEffect, useState } from "react";
import { ReceiptText, BarChart3, Bell, ChevronDown, ChevronRight, ChevronsLeft, ChevronsRight, Gauge, IdCard, Banknote, LogOut, Menu, Package, PiggyBank, Store as StoreIcon, Users, Wallet } from "lucide-react";
import { brand, partner } from "@/lib/brand";
import { nav, parents, titles } from "@/lib/nav";
import { money } from "@/lib/data";
import { useStore } from "./Store";

const icons: Record<string, typeof Package> = { bill: ReceiptText, box: Package, store: StoreIcon, cash: Banknote, users: Users, badge: IdCard, chart: BarChart3 };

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
  const [menu, setMenu] = useState(false);
  // Desktop only: collapse the side menu to an icon rail so the page gets the full width. Remembered per browser.
  const [mini, setMini] = useState(false);
  useEffect(() => { try { setMini(localStorage.getItem("jdac-menu") === "mini"); } catch {} }, []);
  const rail = (v: boolean) => { setMini(v); try { localStorage.setItem("jdac-menu", v ? "mini" : "full"); } catch {} };
  // On every page except the dashboard the menu folds to the icon rail by itself, so the page gets the full width.
  useEffect(() => { setOpen(current); setMenu(false); if (path !== "/") setMini(true); else { try { setMini(localStorage.getItem("jdac-menu") === "mini"); } catch {} } }, [path, current]);
  // The public tracking page is shown without the panel menu or header.
  if (path === "/track") return <>{children}</>;
  return (
    <div className={mini ? "shell railed" : "shell"}>
      {menu && <div className="scrim" onClick={() => setMenu(false)} />}
      <aside className={menu ? "side open" : "side"}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <Link href="/" className="brand"><img src={(process.env.NEXT_PUBLIC_BASE_PATH ?? "") + "/logo.png"} alt={brand.full} width={204} height={39} /><img className="mark" src={(process.env.NEXT_PUBLIC_BASE_PATH ?? "") + "/mark.png"} alt={brand.full} width={40} height={24} /></Link>
        <nav aria-label="Main">
          <Link href="/" title="Dashboard" className={path === "/" ? "top on" : "top"}><Gauge size={19} />Dashboard</Link>
          {nav.map((g) => { const I = icons[g.icon], o = open === g.title; return (
            <div key={g.title}>
              <p className="sec">{g.title}</p>
              <button className={o || current === g.title ? "top on" : "top"} aria-expanded={o} title={g.title} onClick={() => { if (mini) { rail(false); setOpen(g.title); } else setOpen(o ? undefined : g.title); }}><I size={19} />{g.title}{o ? <ChevronDown size={16} className="chev" /> : <ChevronRight size={16} className="chev" />}</button>
              {o && <ul>{g.items.map(([k, l]) => <li key={k}><Link href={"/" + k} aria-current={at === k ? "page" : undefined}>{l}</Link></li>)}</ul>}
            </div>); })}
        </nav>
        <div className="me"><span className="avatar">{partner.initials}</span><div><b>{partner.name}</b><small>{partner.role} - {partner.city}</small></div><button aria-label="Log out" onClick={() => s.sample("Log out")}><LogOut size={17} /></button></div>
      </aside>
      <div className="main">
        <header className="bar">
          <button className="burger" aria-label="Menu" onClick={() => setMenu(true)}><Menu size={20} /></button>
          <button className="railbtn" aria-label={mini ? "Expand menu" : "Collapse menu"} title={mini ? "Expand menu" : "Collapse menu"} aria-pressed={mini} onClick={() => rail(!mini)}>{mini ? <ChevronsRight size={20} /> : <ChevronsLeft size={20} />}</button>
          <b className="bar-title">{titles[slug] ?? ""}</b>
          <TrackSearch />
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
