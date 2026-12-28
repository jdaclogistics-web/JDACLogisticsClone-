// Shipping label, LR copy and manifest built from one booking. The same markup is used to view / print and to make
// the picture that is shared on WhatsApp. Sample layout: replace with the transporter's own label once its API is connected.
export type DocParty = { label?: string; name: string; phone: string; address: string; address2?: string; city: string; pin: string };
export type DocBooking = { awb: string; no: string; date: string; carrier: string; mode: string; cust: string; from: DocParty; to: DocParty; kg: number; boxes: number; invNo: string; value: number; eway: string; goods: string; total: number; pay: string; cod: number; franchise: string };
export const DOCS = { label: { name: "Label", full: "Shipping label", w: 400, h: 590 }, lr: { name: "LR copy", full: "LR copy", w: 760, h: 560 }, manifest: { name: "Manifest", full: "Manifest", w: 760, h: 400 } } as const;
export type DocKind = keyof typeof DOCS;

const e = (v: string | number) => String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const inr = (n: number) => "Rs. " + Math.round(n).toLocaleString("en-IN");
const who = (p: DocParty) => `<b>${e(p.label || p.name)}</b><br/>${p.label ? e(p.name) + " · " : ""}${e(p.phone)}<br/>${e([p.address, p.address2].filter(Boolean).join(", "))}<br/><b>${e(p.city)} - ${e(p.pin)}</b>`;
// Stripes drawn from the AWB digits so every label looks different. Placeholder only: it does not scan.
const bars = (awb: string) => `<div style="display:flex;height:54px;align-items:stretch;justify-content:center">${awb.replace(/\D/g, "").padEnd(14, "7").split("").map((d, i) => `<div style="width:${1 + (+d % 4)}px;margin-right:${1 + ((+d + i) % 3)}px;background:#000"></div><div style="width:${1 + ((+d + 2) % 3)}px;margin-right:2px;background:#000"></div>`).join("")}</div>`;
const box = "border:1px solid #000;padding:7px 9px;font-size:12px;line-height:1.4", cap = "font-size:9px;letter-spacing:1px;color:#444;text-transform:uppercase;font-weight:bold";
const head = (title: string, b: DocBooking) => `<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #f05a25;padding-bottom:6px;margin-bottom:8px"><div><div style="font-size:19px;font-weight:bold;color:#23408e">JDAC LOGISTICS</div><div style="font-size:10px;color:#444">${e(b.franchise)}</div></div><div style="text-align:right"><div style="font-size:15px;font-weight:bold">${title}</div><div style="font-size:11px">${e(b.date)}</div></div></div>`;

export function docBody(kind: DocKind, b: DocBooking) {
  const D = DOCS[kind], wrap = (inner: string) => `<div xmlns="http://www.w3.org/1999/xhtml" style="box-sizing:border-box;width:${D.w}px;height:${D.h}px;padding:14px;background:#fff;color:#000;font-family:Arial,Helvetica,sans-serif">${inner}</div>`;
  const money = b.pay === "To pay" ? `TO PAY ${inr(b.total)}` : b.cod ? `COD ${inr(b.cod)}` : b.pay === "Prepaid" ? "PAID" : b.pay.toUpperCase();
  if (kind === "label") return wrap(`${head("SHIPPING LABEL", b)}
    <div style="display:flex;justify-content:space-between;font-size:13px;font-weight:bold;margin-bottom:6px"><span>${e(b.carrier)} · ${e(b.mode)}</span><span>${money}</span></div>
    ${bars(b.awb)}<div style="text-align:center;font-size:17px;font-weight:bold;letter-spacing:2px;margin:3px 0 8px">${e(b.awb)}</div>
    <div style="${box};font-size:15px;min-height:104px"><div style="${cap}">Deliver to</div>${who(b.to)}</div>
    <div style="${box};border-top:0;min-height:84px"><div style="${cap}">From</div>${who(b.from)}</div>
    <div style="display:flex;border:1px solid #000;border-top:0;font-size:12px"><div style="flex:1;padding:6px 9px;border-right:1px solid #000"><div style="${cap}">Weight</div><b>${b.kg} kg</b></div><div style="flex:1;padding:6px 9px;border-right:1px solid #000"><div style="${cap}">Boxes</div><b>${b.boxes}</b></div><div style="flex:1.4;padding:6px 9px"><div style="${cap}">Order</div><b>${e(b.no)}</b></div></div>
    <div style="${box};border-top:0"><div style="${cap}">Goods · Invoice ${e(b.invNo || "-")}</div>${e(b.goods)}</div>
    <div style="font-size:9px;color:#444;margin-top:6px;text-align:center">Sample label · barcode is a placeholder until the transporter label is connected</div>`);
  if (kind === "lr") return wrap(`${head("LR COPY · CONSIGNMENT NOTE", b)}
    <div style="display:flex;gap:8px;font-size:12px;margin-bottom:8px"><div style="flex:1"><span style="${cap}">LR / AWB no.</span><br/><b style="font-size:15px">${e(b.awb)}</b></div><div style="flex:1"><span style="${cap}">Order no.</span><br/><b>${e(b.no)}</b></div><div style="flex:1"><span style="${cap}">Transporter</span><br/><b>${e(b.carrier)} · ${e(b.mode)}</b></div><div style="flex:1"><span style="${cap}">Route</span><br/><b>${e(b.from.city)} to ${e(b.to.city)}</b></div></div>
    <div style="display:flex"><div style="${box};flex:1;min-height:92px"><div style="${cap}">Consignor</div>${who(b.from)}</div><div style="${box};flex:1;border-left:0;min-height:92px"><div style="${cap}">Consignee</div>${who(b.to)}</div></div>
    <table style="width:100%;border-collapse:collapse;font-size:12px;margin-top:8px"><tr>${["Description of goods", "Boxes", "Actual weight", "Invoice no.", "Invoice value", "E-way bill"].map((h) => `<th style="border:1px solid #000;padding:5px 6px;background:#eef1f7;text-align:left;font-size:10px">${h}</th>`).join("")}</tr>
    <tr>${[e(b.goods), b.boxes, b.kg + " kg", e(b.invNo || "-"), b.value ? inr(b.value) : "-", e(b.eway || "At pickup")].map((v) => `<td style="border:1px solid #000;padding:7px 6px;vertical-align:top">${v}</td>`).join("")}</tr></table>
    <div style="display:flex;margin-top:8px"><div style="${box};flex:1"><div style="${cap}">Freight mode</div><b>${e(b.pay)}</b></div><div style="${box};flex:1;border-left:0"><div style="${cap}">Total freight incl. GST</div><b style="font-size:15px">${inr(b.total)}</b></div><div style="${box};flex:1;border-left:0"><div style="${cap}">To collect at delivery</div><b>${b.pay === "To pay" ? inr(b.total) : b.cod ? inr(b.cod) : "Nil"}</b></div></div>
    <div style="display:flex;gap:30px;margin-top:46px;font-size:11px"><div style="flex:1;border-top:1px solid #000;padding-top:4px">Consignor signature</div><div style="flex:1;border-top:1px solid #000;padding-top:4px">Booked by · ${e(b.franchise)}</div><div style="flex:1;border-top:1px solid #000;padding-top:4px">Receiver signature and stamp</div></div>
    <div style="font-size:9px;color:#444;margin-top:10px">Goods are carried at owner's risk unless insurance is taken. Sample LR copy.</div>`);
  return wrap(`${head("PICKUP MANIFEST", b)}
    <div style="display:flex;gap:8px;font-size:12px;margin-bottom:8px"><div style="flex:1"><span style="${cap}">Manifest no.</span><br/><b>MF-${e(b.awb.slice(-6))}</b></div><div style="flex:1"><span style="${cap}">Transporter</span><br/><b>${e(b.carrier)} · ${e(b.mode)}</b></div><div style="flex:1.4"><span style="${cap}">Pickup from</span><br/><b>${e(b.from.label || b.from.name)}, ${e(b.from.city)}</b></div></div>
    <table style="width:100%;border-collapse:collapse;font-size:12px"><tr>${["#", "AWB", "Consignee", "Destination", "Boxes", "Weight", "Payment"].map((h) => `<th style="border:1px solid #000;padding:5px 6px;background:#eef1f7;text-align:left;font-size:10px">${h}</th>`).join("")}</tr>
    <tr>${[1, e(b.awb), e(b.to.label || b.to.name), `${e(b.to.city)} - ${e(b.to.pin)}`, b.boxes, b.kg + " kg", money].map((v) => `<td style="border:1px solid #000;padding:7px 6px">${v}</td>`).join("")}</tr>
    <tr><td colspan="4" style="border:1px solid #000;padding:6px;text-align:right;font-weight:bold">Total</td><td style="border:1px solid #000;padding:6px;font-weight:bold">${b.boxes}</td><td style="border:1px solid #000;padding:6px;font-weight:bold">${b.kg} kg</td><td style="border:1px solid #000;padding:6px"></td></tr></table>
    <div style="display:flex;gap:30px;margin-top:22px;font-size:12px"><div style="flex:1">Vehicle no.: ____________</div><div style="flex:1">Driver name: ____________</div><div style="flex:1">Driver mobile: ____________</div></div>
    <div style="display:flex;gap:30px;margin-top:52px;font-size:11px"><div style="flex:1;border-top:1px solid #000;padding-top:4px">Handed over by · ${e(b.franchise)}</div><div style="flex:1;border-top:1px solid #000;padding-top:4px">Received by (transporter) · date and time</div></div>
    <div style="font-size:9px;color:#444;margin-top:10px">Sample manifest.</div>`);
}

export const docPage = (kind: DocKind, b: DocBooking) => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${DOCS[kind].full} ${e(b.awb)}</title><style>body{margin:0;background:#e9edf5;display:grid;justify-items:center;gap:12px;padding:16px}button{font:bold 14px Arial;padding:10px 22px;border:0;border-radius:8px;background:#f05a25;color:#fff;cursor:pointer}.sheet{box-shadow:0 4px 18px #0003;max-width:100%;overflow:auto}@media print{body{background:#fff;padding:0}button{display:none}.sheet{box-shadow:none}}</style></head><body><button onclick="print()">Print</button><div class="sheet">${docBody(kind, b)}</div></body></html>`;

// Picture of the document, for sharing as a file. Returns null where the browser cannot make it.
export async function docImage(kind: DocKind, b: DocBooking): Promise<File | null> {
  try {
    const D = DOCS[kind], svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${D.w}" height="${D.h}"><foreignObject width="100%" height="100%">${docBody(kind, b)}</foreignObject></svg>`;
    const img = new Image(); img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg); await img.decode();
    const c = document.createElement("canvas"); c.width = D.w * 2; c.height = D.h * 2; const g = c.getContext("2d")!; g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/png"));
    return blob ? new File([blob], `JDAC-${DOCS[kind].name.replace(/\s/g, "-")}-${b.awb}.png`, { type: "image/png" }) : null;
  } catch { return null; }
}
