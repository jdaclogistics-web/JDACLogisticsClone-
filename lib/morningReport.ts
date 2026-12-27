// Morning pickup report for a franchise. One pure function builds the email (HTML + plain text) from numbers,
// so the server can call it every morning for each franchise ID. The dashboard uses the same function for its preview.
export type Bucket = { label: string; from: number; to: number; tone: string };
export const buckets: Bucket[] = [
  { label: "Today", from: 0, to: 0, tone: "#0b7a55" }, { label: "1 to 3 days", from: 1, to: 3, tone: "#b26a00" },
  { label: "4 to 7 days", from: 4, to: 7, tone: "#c2410c" }, { label: "Over 7 days", from: 8, to: 9999, tone: "#c81e1e" },
];
export const bucketOf = (age: number) => buckets.findIndex((b) => age >= b.from && age <= b.to);
export const ageText = (age: number) => (age === 0 ? "Booked today" : age === 1 ? "1 day old" : age + " days old");

export type ReportPickup = { no: string; customer: string; route: string; load: string; age: number; eway: boolean };
export type ReportData = {
  franchise: string; franchiseId: string; date: string; bookedYesterday: number; pickedYesterday: number;
  waiting: ReportPickup[]; unpaidLinks: number; openQuotes: number; codDue?: number; panelUrl: string; logoUrl: string;
};

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function morningReport(d: ReportData) {
  const counts = buckets.map((_, i) => d.waiting.filter((p) => bucketOf(p.age) === i).length);
  const oldest = [...d.waiting].sort((a, b) => b.age - a.age).slice(0, 5);
  const noEway = d.waiting.filter((p) => !p.eway).length;
  const subject = `${d.waiting.length} pickups waiting · JDAC morning report, ${d.date}`;
  const F = "font-family:Arial,Helvetica,sans-serif;";
  const th = `style="${F}background:#23408e;color:#ffffff;font-size:12px;font-weight:bold;padding:10px 6px;border:1px solid #ffffff;text-align:center"`;
  const td = (c: string, bold = true) => `style="${F}font-size:${bold ? 22 : 13}px;font-weight:${bold ? "bold" : "normal"};color:${c};padding:${bold ? 12 : 8}px 6px;border:1px solid #dfe5f1;text-align:center"`;
  const stat = (n: number, label: string, c: string) => `<td width="33%" style="${F}padding:12px 6px;border:1px solid #dfe5f1;text-align:center"><div style="font-size:24px;font-weight:bold;color:${c}">${n}</div><div style="font-size:12px;color:#5b6785">${label}</div></td>`;
  const also = [noEway && `${noEway} waiting ${noEway === 1 ? "pickup has" : "pickups have"} no e-way bill yet`, d.unpaidLinks && `${d.unpaidLinks} payment ${d.unpaidLinks === 1 ? "link is" : "links are"} not paid`, d.codDue && `${d.codDue} COD ${d.codDue === 1 ? "remittance is" : "remittances are"} due to customers`, d.openQuotes && `${d.openQuotes} ${d.openQuotes === 1 ? "quotation is" : "quotations are"} waiting for a reply`].filter(Boolean) as string[];

  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#eef1f7">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef1f7"><tr><td align="center" style="padding:16px 8px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;border:1px solid #dfe5f1">
<tr><td style="background:#0c1d48;padding:18px 24px;border-bottom:4px solid #f05a25"><img src="${esc(d.logoUrl)}" width="170" alt="JDAC Logistics" style="display:block;border:0;height:auto;${F}color:#ffffff;font-size:20px;font-weight:bold"></td></tr>
<tr><td style="background:#23408e;padding:20px 24px"><div style="${F}font-size:12px;font-weight:bold;letter-spacing:1px;color:#ffc9b3">MORNING REPORT · ${esc(d.date.toUpperCase())}</div><div style="${F}font-size:24px;font-weight:bold;color:#ffffff;padding-top:6px">${d.waiting.length} pickups waiting</div></td></tr>
<tr><td style="padding:22px 24px 6px;${F}font-size:15px;line-height:1.55;color:#1e293b"><b style="font-size:17px;color:#0f1f4d">Namaskar ${esc(d.franchise)},</b><br>Here is where your pickups stand this morning (Franchise ID: <b>${esc(d.franchiseId)}</b>).</td></tr>
<tr><td style="padding:10px 24px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse"><tr>${stat(d.bookedYesterday, "Booked yesterday", "#23408e")}${stat(d.pickedYesterday, "Picked up yesterday", "#0b7a55")}${stat(d.waiting.length, "Waiting now", "#c2410c")}</tr></table></td></tr>
<tr><td style="padding:12px 24px 4px;${F}font-size:15px;font-weight:bold;color:#23408e">Waiting pickups by age</td></tr>
<tr><td style="padding:4px 24px 10px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse"><tr>${buckets.map((b) => `<th ${th}>${b.label}</th>`).join("")}</tr><tr>${buckets.map((b, i) => `<td ${td(counts[i] ? b.tone : "#9aa5c0")}>${counts[i]}</td>`).join("")}</tr></table></td></tr>
${oldest.length ? `<tr><td style="padding:12px 24px 4px;${F}font-size:15px;font-weight:bold;color:#23408e">Oldest first</td></tr>
<tr><td style="padding:4px 24px 10px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse">${oldest.map((p) => `<tr><td style="${F}font-size:13px;color:#1e293b;padding:8px 6px;border-bottom:1px solid #dfe5f1"><b>${esc(p.no)} · ${esc(p.customer)}</b><br><span style="color:#5b6785">${esc(p.route)} · ${esc(p.load)}</span></td><td align="right" style="${F}font-size:13px;font-weight:bold;white-space:nowrap;color:${buckets[bucketOf(p.age)].tone};padding:8px 6px;border-bottom:1px solid #dfe5f1">${ageText(p.age)}</td></tr>`).join("")}</table></td></tr>` : ""}
${also.length ? `<tr><td style="padding:8px 24px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="background:#fff7ed;border-left:4px solid #f05a25;padding:10px 14px;${F}font-size:13px;line-height:1.6;color:#1e293b"><b>Also needs you today</b><br>${also.map(esc).join("<br>")}</td></tr></table></td></tr>` : ""}
<tr><td align="center" style="padding:16px 24px 22px"><a href="${esc(d.panelUrl)}" style="${F}display:inline-block;background:#f05a25;color:#ffffff;font-size:15px;font-weight:bold;text-decoration:none;padding:12px 28px;border-radius:8px">Open my pickups</a></td></tr>
<tr><td style="background:#f4f6fb;padding:14px 24px;${F}font-size:12px;line-height:1.5;color:#5b6785">This report is sent every morning to the email on your franchise ID. To change the time or stop it, open Morning report on your dashboard.<br>JDAC Logistics · Anywhere to Everywhere</td></tr>
</table></td></tr></table></body></html>`;

  const text = [`Namaskar ${d.franchise},`, "", `JDAC morning report, ${d.date} (Franchise ID: ${d.franchiseId})`, "",
    `Booked yesterday: ${d.bookedYesterday}`, `Picked up yesterday: ${d.pickedYesterday}`, `Waiting now: ${d.waiting.length}`, "",
    "Waiting pickups by age", ...buckets.map((b, i) => `  ${b.label}: ${counts[i]}`), "",
    ...(oldest.length ? ["Oldest first", ...oldest.map((p) => `  ${p.no} · ${p.customer} · ${p.route} · ${ageText(p.age)}`), ""] : []),
    ...(also.length ? ["Also needs you today", ...also.map((a) => "  " + a), ""] : []), `Open my pickups: ${d.panelUrl}`].join("\n");
  return { subject, html, text, counts };
}
