import { BASE } from "@/lib/base";
import TrackSearch from "./TrackSearch";
import Link from "@/components/Link";
import { usePage } from "@inertiajs/react";
import { ReactNode, useEffect, useState } from "react";
import { Settings as SettingsIcon, ReceiptText, BarChart3, Bell, ChevronDown, ChevronRight, ChevronsLeft, ChevronsRight, Gauge, IdCard, Banknote, LogOut, Menu, Package, PiggyBank, Store as StoreIcon, Users, Wallet } from "lucide-react";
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
  const url = usePage().url.split(/[?#]/)[0], raw = (BASE && url.startsWith(BASE) ? url.slice(BASE.length) : url) || "/", path = raw.length > 1 ? raw.replace(/\/$/, "") : raw, slug = path.slice(1), at = parents[slug] ?? slug, s = useStore();
  const current = nav.find((g) => g.items.some((i) => i[0] === at))?.title;
  const [open, setOpen] = useState<string | undefined>(current);
  const [menu, setMenu] = useState(false), [acct, setAcct] = useState(false);
  // Desktop only: collapse the side menu to an icon rail so the page gets the full width. Remembered per browser.
  const [mini, setMini] = useState(false);
  useEffect(() => { try { setMini(localStorage.getItem("jdac-menu") === "mini"); } catch {} }, []);
  const rail = (v: boolean) => { setMini(v); try { localStorage.setItem("jdac-menu", v ? "mini" : "full"); } catch {} };
  // On every page except the dashboard the menu folds to the icon rail by itself, so the page gets the full width.
  useEffect(() => { setOpen(current); setMenu(false); setAcct(false); if (path !== "/") setMini(true); else { try { setMini(localStorage.getItem("jdac-menu") === "mini"); } catch {} } }, [path, current]);
  // The public tracking page is shown without the panel menu or header.
  if (path === "/track" || path === "/kyc") return <>{children}</>;
  return (
    <div className={mini ? "shell railed" : "shell"}>
      {menu && <div className="scrim" onClick={() => setMenu(false)} />}
      <aside className={menu ? "side open" : "side"}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <Link href="/" className="brand"><img src={BASE + "/logo.png"} alt={brand.full} width={204} height={39} /><img className="mark" src={BASE + "/mark.png"} alt={brand.full} width={40} height={24} /></Link>
        <nav aria-label="Main">
          <Link href="/" title="Dashboard" className={path === "/" ? "top on" : "top"}><Gauge size={19} />Dashboard</Link>
          {nav.map((g) => { const I = icons[g.icon], o = open === g.title; return (
            <div key={g.title}>
              <button className={o || current === g.title ? "top on" : "top"} aria-expanded={o} title={g.title} onClick={() => { if (mini) { rail(false); setOpen(g.title); } else setOpen(o ? undefined : g.title); }}><I size={19} />{g.title}{o ? <ChevronDown size={16} className="chev" /> : <ChevronRight size={16} className="chev" />}</button>
              {o && <ul>{g.items.map(([k, l]) => <li key={k}><Link href={"/" + k} aria-current={at === k ? "page" : undefined}>{l}</Link></li>)}</ul>}
            </div>); })}
        </nav>
        <div className="me"><button type="button" className="avatar" aria-label="Account" title="Account and log out" onClick={() => setAcct(true)}>{partner.initials}</button><div><b>{partner.name}</b><small>{partner.role} - {partner.city}</small></div><button aria-label="Log out" onClick={() => s.sample("Log out")}><LogOut size={17} /></button></div>
      </aside>
      <div className="main">
        <header className="bar">
          <button className="burger" aria-label="Menu" onClick={() => setMenu(true)}><Menu size={20} /></button>
          <button className="railbtn" aria-label={mini ? "Expand menu" : "Collapse menu"} title={mini ? "Expand menu" : "Collapse menu"} aria-pressed={mini} onClick={() => rail(!mini)}>{mini ? <ChevronsRight size={20} /> : <ChevronsLeft size={20} />}</button>
          <b className="bar-title">{titles[slug] ?? ""}</b>
          <TrackSearch />
          <Purse />
          <button className="bell" aria-label="Notifications" onClick={() => s.say("No new notifications.")}><Bell size={21} /><i>0</i></button>
          <div className="acct">
            <button type="button" className="acct-btn" aria-haspopup="menu" aria-expanded={acct} onClick={() => setAcct(!acct)}><span className="avatar">{partner.initials}</span><span className="nm">{partner.name}</span><ChevronDown size={15} /></button>
            {acct && <><div className="acct-scrim" onClick={() => setAcct(false)} /><div className="acct-menu" role="menu">
              <div className="hd"><span className="avatar">{partner.initials}</span><div><b>{partner.name}</b><small>{partner.role} · {partner.city}</small><small>ID {partner.id}</small></div></div>
              <Link href="/passbook" role="menuitem"><Wallet size={16} />Operational wallet<b>{money(s.op)}</b></Link>
              <Link href="/withdrawals" role="menuitem"><PiggyBank size={16} />Earnings<b>{money(s.earn)}</b></Link>
              <Link href="/onboarding-settings" role="menuitem"><Banknote size={16} />Bank details</Link>
              <Link href="/staff" role="menuitem"><Users size={16} />Staff and roles</Link>
              <Link href="/settings" role="menuitem"><SettingsIcon size={16} />Settings</Link>
              <Link href="/support-tickets" role="menuitem"><IdCard size={16} />Support</Link>
              <button type="button" role="menuitem" className="out" onClick={() => { setAcct(false); s.sample("Log out"); }}><LogOut size={16} />Log out</button>
            </div></>}
          </div>
        </header>
        <main>{children}</main>
        <footer>2026 © Powered By <a href="#">{brand.studio}</a>. All Rights Reserved.</footer>
      </div>
      <div className="toast" role="status" aria-live="polite" data-on={!!s.toast}>{s.toast}</div>
    </div>
  );
}
