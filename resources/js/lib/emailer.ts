// Turns a customer message (the same text that goes on WhatsApp, with *bold* markers) into a JDAC-designed email.
// Table layout and inline styles only, so it keeps its look when pasted into Gmail or sent by a mail server later.
const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const BLUE = "#1f3a8f", ORANGE = "#f26a21", INK = "#1b2440", MUT = "#5b6785", LINE = "#e3e8f4";
const rich = (t: string) => esc(t).replace(/\*([^*]+)\*/g, `<b style="color:${INK}">$1</b>`).replace(/(https?:\/\/[^\s<]+)/g, `<a href="$1" style="color:${BLUE}">$1</a>`).replace(/(^|\s)(www\.[^\s<]+)/g, `$1<a href="https://$2" style="color:${BLUE}">$2</a>`);

export function emailHtml(text: string, logoUrl: string) {
  const lines = text.split("\n"), out: string[] = []; let title = "", facts: string[] = [], bullets: string[] = [];
  const flush = () => {
    if (facts.length) { out.push(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:0 0 14px">${facts.join("")}</table>`); facts = []; }
    if (bullets.length) { out.push(`<ul style="margin:0 0 14px;padding:0 0 0 18px;color:${MUT};font-size:13px;line-height:1.6">${bullets.join("")}</ul>`); bullets = []; }
  };
  lines.forEach((raw, i) => {
    const l = raw.trim(); if (!l) return;
    if (i === 0) return; // brand line, shown in the header band
    if (i === 1 && !title) { title = l.replace(/\*/g, ""); return; }
    const fact = l.match(/^\*([^*]+):\*\s*(.+)$/), opt = l.match(/^(?:(\d+)\.\s*)?\*([^*]+)\*\s*(\(.+\))?$/), pay = l.match(/^(Pay[^:]*):\s*(https?:\/\/\S+)$/);
    if (fact) { if (bullets.length) flush(); facts.push(`<tr><td style="padding:7px 10px;border:1px solid ${LINE};background:#f6f8fd;color:${MUT};font-size:12.5px;width:36%">${esc(fact[1])}</td><td style="padding:7px 10px;border:1px solid ${LINE};color:${INK};font-size:13.5px;font-weight:600">${rich(fact[2])}</td></tr>`); return; }
    if (pay) { flush(); out.push(`<p style="margin:4px 0 16px"><a href="${pay[2]}" style="display:inline-block;background:${ORANGE};color:#fff;text-decoration:none;font-weight:700;font-size:14px;padding:11px 22px;border-radius:8px">Pay now</a></p><p style="margin:0 0 12px;color:${MUT};font-size:12px">Or open: <a href="${pay[2]}" style="color:${BLUE}">${pay[2]}</a></p>`); return; }
    if (l.startsWith("•")) { if (facts.length) flush(); bullets.push(`<li>${rich(l.slice(1).trim())}</li>`); return; }
    if (opt && (opt[1] || opt[3])) { // a transporter option; the next indented lines are its price and service
      flush(); const sub: string[] = []; let j = i + 1; while (j < lines.length && /^\s{2,}\S/.test(lines[j])) { sub.push(lines[j].trim()); lines[j] = ""; j++; }
      const [price, ...rest] = sub.length ? sub[0].split(" · ") : [""];
      out.push(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:separate;margin:0 0 8px;border:1px solid ${LINE};border-left:4px solid ${ORANGE};border-radius:8px"><tr><td style="padding:10px 12px"><div style="font-size:14.5px;font-weight:700;color:${INK}">${opt[1] ? opt[1] + ". " : ""}${esc(opt[2])} <span style="font-weight:500;color:${MUT};font-size:12px">${esc(opt[3] ?? "")}</span></div><div style="font-size:12.5px;color:${MUT};margin-top:3px">${[...rest, ...sub.slice(1)].map(esc).join(" · ")}</div></td><td align="right" style="padding:10px 12px;white-space:nowrap;font-size:17px;font-weight:800;color:${BLUE}">${esc(price.replace(/ incl\. GST/, ""))}<div style="font-size:10.5px;font-weight:500;color:${MUT}">incl. GST</div></td></tr></table>`); return;
    }
    if (/^\*[^*]+\*$/.test(l)) { flush(); out.push(`<h3 style="margin:16px 0 8px;font-size:13px;letter-spacing:.04em;text-transform:uppercase;color:${BLUE}">${esc(l.replace(/\*/g, ""))}</h3>`); return; }
    flush(); out.push(`<p style="margin:0 0 6px;color:${INK};font-size:13.5px;line-height:1.55">${rich(l)}</p>`);
  });
  flush();
  return `<div style="background:#eef2fb;padding:18px 10px;font-family:Arial,Helvetica,sans-serif"><table role="presentation" align="center" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid ${LINE}">
<tr><td style="background:${BLUE};padding:16px 20px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td><img src="${logoUrl}" alt="JDAC Logistics" height="34" style="display:block;height:30px;border:0"></td><td align="right" style="color:#ffffff;font-size:12px;line-height:1.4">The Logistics Aggregator<br><span style="color:#ffd9c2">Anywhere to Everywhere</span></td></tr></table></td></tr>
<tr><td style="background:${ORANGE};height:4px;font-size:0;line-height:0">&nbsp;</td></tr>
<tr><td style="padding:20px"><h2 style="margin:0 0 14px;font-size:19px;color:${INK}">${esc(title)}</h2>${out.join("")}</td></tr>
<tr><td style="background:#f6f8fd;border-top:1px solid ${LINE};padding:12px 20px;color:${MUT};font-size:11.5px;line-height:1.5">JDAC Logistics · Rail · Bus · Cargo · Courier · Air · <a href="https://www.jdac.in" style="color:${BLUE}">www.jdac.in</a></td></tr></table></div>`;
}
