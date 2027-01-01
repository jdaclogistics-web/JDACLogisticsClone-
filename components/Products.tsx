"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Package, Search, Trash2 } from "lucide-react";
import { sellers } from "@/lib/data";
import { forget, shelf, type Shelf } from "@/lib/products";

// Products = what this franchise has shipped for each of its own customers. Saved at booking, offered again in the product box.
export default function Products() {
  const [all, setAll] = useState<Shelf>({}), [q, setQ] = useState(""), [who, setWho] = useState("");
  useEffect(() => { const t = setTimeout(() => setAll(shelf()), 0); return () => clearTimeout(t); }, []);
  const term = q.trim().toLowerCase(), names = Object.keys(all).filter((k) => all[k].length).sort((a, b) => a.localeCompare(b));
  const count = names.reduce((n, k) => n + all[k].length, 0), top = names.flatMap((k) => all[k]).sort((a, b) => b.times - a.times)[0];
  const shown = names.filter((k) => !who || k === who).map((k) => [k, all[k].filter((p) => !term || [p.name, p.hsn, k].join(" ").toLowerCase().includes(term))] as const).filter(([, l]) => l.length);
  return (
    <div className="cu wh pr">
      <div className="cu-head"><div><h1>Products</h1><p>What you have shipped for each customer. Saved when you book, and offered again in the product box.</p></div><Link className="cu-add" href="/create-order/"><Package size={16} />New booking</Link></div>
      <div className="cu-tiles">
        <div><small>Saved products</small><b>{count}</b><i>across {names.length} customers</i></div>
        <div><small>Shipped most</small><b className="sm">{top?.name ?? "—"}</b><i>{top ? `${top.times} times` : "Book an order to start the list"}</i></div>
      </div>
      <div className="cu-bar">
        <div className="cu-search"><Search size={16} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search product, HSN or customer" aria-label="Search products" /></div>
        <select className="pr-who" value={who} onChange={(e) => setWho(e.target.value)} aria-label="Customer"><option value="">All customers</option>{names.map((k) => <option key={k}>{k}</option>)}</select>
      </div>
      {shown.map(([k, list]) => <section className="wh-group" key={k}>
        <h2>{k}<small>{list.length} {list.length === 1 ? "product" : "products"}</small>{sellers.find((x) => x.company === k) && <Link href={`/create-order/?cust=${sellers.find((x) => x.company === k)!.mobile}`}>Book for this customer</Link>}</h2>
        <ul>{list.map((p) => <li key={p.name}>
          <span className="ic"><Package size={16} /></span>
          <div className="pr-name"><b>{p.name}</b><small>{[p.hsn && `HSN ${p.hsn}`, p.rate && `₹${p.rate} each`].filter(Boolean).join(" · ") || "No HSN or rate saved"}</small></div>
          <div className="pr-n"><b>{p.times} {p.times === 1 ? "time" : "times"}</b><small>{p.last ? `Last ${p.last}` : ""}</small></div>
          <button type="button" className="pr-del" title={`Remove ${p.name}`} aria-label={`Remove ${p.name} from ${k}`} onClick={() => { forget(k, p.name); setAll(shelf()); }}><Trash2 size={15} /></button>
        </li>)}</ul>
      </section>)}
      {!shown.length && <p className="pr-none">{count ? "No product matches this search." : "No products saved yet. They appear here after your first booking."}</p>}
    </div>
  );
}
