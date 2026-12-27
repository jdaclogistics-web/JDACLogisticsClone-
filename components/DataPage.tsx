"use client";
import { ReactNode, useState } from "react";
import { ArrowUpDown, ChevronDown, FileText, Plus, RefreshCw, Search, Triangle } from "lucide-react";
import { Cell, Filter, pages } from "@/lib/pages";
import { useStore } from "./Store";

export const cellText = (c: Cell): string =>
  typeof c !== "object" ? String(c) : "lines" in c ? c.lines.join(" ") : "badge" in c ? c.badge : "btn" in c ? c.btn : "order" in c ? c.order.join(" ") : c.files.join(" ");

function CellView({ c }: { c: Cell }) {
  const s = useStore();
  if (typeof c !== "object") return <>{c}</>;
  if ("lines" in c) return <div className="lines">{c.lines.map((l, i) => <span key={i}>{l}</span>)}</div>;
  if ("badge" in c) return <span className={"tag " + c.tone}>{c.badge}</span>;
  if ("btn" in c) return <button className={"cellbtn " + c.tone} onClick={() => s.sample(c.btn)}>{c.tone === "green" && <FileText size={13} />}{c.btn}</button>;
  if ("files" in c) return <span className="files">{c.files.map((f) => <button key={f} className={f === "PDF" ? "pdf" : f === "EXCEL" ? "xls" : ""} onClick={() => s.sample(f)}>{f}</button>)}</span>;
  const [no, courier, awb] = c.order;
  return <div className="lines small"><span>Order Prefix/LR No: <a href="#">{no}</a></span><span>Courier: {courier}</span>{awb && <span>AWB Number: <a href="#">{awb}</a></span>}<a href="#" className="vp">View Products</a></div>;
}

export function Field({ f }: { f: Filter }) {
  const [label, kind, value] = f;
  return (
    <label className="fld">{label}
      {kind === "select" ? <span className="sel"><select defaultValue={value} aria-label={label}><option>{value}</option></select><ChevronDown size={15} /></span>
        : <input placeholder={value} defaultValue={/^\d{4}-/.test(value) ? value : undefined} aria-label={label} />}
    </label>
  );
}

// The navy-headed table with "Show entries", search, export buttons and the pager.
export function DataTable({ cols, rows, size = 25, bare, exports = [], empty = "No data available in table", noun = "records", lead }: { cols: string[]; rows: Cell[][]; size?: number; bare?: boolean; exports?: string[]; empty?: string; noun?: string; lead?: ReactNode }) {
  const s = useStore();
  const [text, setText] = useState(""), [per, setPer] = useState(size), [n, setN] = useState(0);
  const shown = rows.filter((r) => r.some((c) => cellText(c).toLowerCase().includes(text.trim().toLowerCase())));
  const last = Math.max(0, Math.ceil(shown.length / per) - 1), at = Math.min(n, last), view = shown.slice(at * per, at * per + per);
  return (
    <>
      {!bare && <div className="entries">
        {lead ?? <span className="show">Show <span className="sel"><select value={per} onChange={(e) => { setPer(+e.target.value); setN(0); }} aria-label="Rows per page">{[10, 25, 50, 100].map((v) => <option key={v}>{v}</option>)}</select><ChevronDown size={15} /></span> entries</span>}
        <span className="grow" />
        <input className="tsearch" placeholder="Search" aria-label="Search" value={text} onChange={(e) => { setText(e.target.value); setN(0); }} />
        {exports.includes("REFRESH") && <button className="btn navy" onClick={() => s.say("List refreshed.")}><RefreshCw size={14} />Refresh</button>}
        {exports.includes("PDF") && <button className="btn red" onClick={() => s.sample("PDF export")}><FileText size={14} />PDF</button>}
        {exports.includes("XLSX") && <button className="btn green" onClick={() => s.sample("XLSX export")}>XLSX</button>}
      </div>}
      <div className="table" tabIndex={0}><table>
        <thead><tr>{cols.map((c, i) => <th key={c} scope="col">{c}{i === 0 && /^SR/.test(c) ? <Triangle size={8} className="tri" /> : <ArrowUpDown size={11} />}</th>)}</tr></thead>
        <tbody>{view.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}><CellView c={c} /></td>)}</tr>)}{!view.length && <tr><td colSpan={cols.length} className="none">{empty}</td></tr>}</tbody>
      </table></div>
      <div className="pager"><span>Showing {shown.length ? at * per + 1 : 0} to {Math.min(shown.length, at * per + per)} of {shown.length} {noun}</span>
        <div><button disabled={!at} onClick={() => setN(at - 1)}>Previous</button>{Array.from({ length: last + 1 }, (_, i) => <button key={i} className={i === at ? "on" : ""} onClick={() => setN(i)}>{i + 1}</button>)}<button disabled={at === last} onClick={() => setN(at + 1)}>Next</button></div></div>
    </>
  );
}

export default function DataPage({ slug }: { slug: string }) {
  const p = pages[slug], s = useStore(), [tab, setTab] = useState(0);
  const top = p.filters || p.stats;
  return (
    <div className="card flush">
      {top && <div className="filters">
        {p.filters?.map((f) => <Field key={f[0]} f={f} />)}
        {p.searchBtn && <button className="btn orange wide" onClick={() => s.say("Filters applied.")}><Search size={15} />Search</button>}
        {p.bulkImport && <button className="btn orange wide" onClick={() => s.sample("Bulk import")}>Bulk Import</button>}
        {p.stats && <div className="stats">{p.stats.map(([l, v, t]) => <span key={l} className={l.endsWith(":") ? "inline" : ""}><small>{l}</small><b className={t}>{v}</b></span>)}</div>}
      </div>}
      {p.add && <div className="addrow"><button className="btn orange" onClick={() => s.sample(p.add!)}><Plus size={16} />{p.add}</button></div>}
      {p.tabs && <div className="addrow left"><div className="pills">{p.tabs.map((t, i) => <button key={t} className={i === tab ? "on" : ""} onClick={() => setTab(i)}>{t}</button>)}</div></div>}
      <DataTable cols={p.cols} rows={p.rows} size={p.size} bare={p.bare} exports={p.exports} empty={p.empty} noun={p.noun} />
    </div>
  );
}
