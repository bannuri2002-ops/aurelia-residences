export interface Booking {
  name: string;
  email: string;
  phone: string;
  preferredDate: string;
  message?: string;
  tower?: string;
  level?: number;
  unit?: string;
  unitType?: string;
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export const formatDate = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });

export const interestLine = (b: Booking) => {
  if (!b.unit) return "General enquiry";
  return `Tower ${b.tower ?? "?"} · Level ${b.level ?? "?"} · Apartment ${b.unit}${b.unitType ? ` (${b.unitType})` : ""}`;
};

const shell = (title: string, body: string) => `<!doctype html>
<html><body style="margin:0;background:#f4f1ea;font-family:Georgia,'Times New Roman',serif;color:#1c1b19">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 12px">
<tr><td align="center">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border:1px solid #e6dfcf">
<tr><td style="background:#14161a;padding:28px 32px;color:#d8b46a;letter-spacing:4px;font-size:13px;text-transform:uppercase">Aurelia Residences</td></tr>
<tr><td style="padding:32px">
<h1 style="margin:0 0 16px;font-weight:normal;font-size:24px">${title}</h1>
${body}
</td></tr>
<tr><td style="padding:18px 32px;border-top:1px solid #eee;font-family:Arial,sans-serif;font-size:11px;color:#8a8478">
Aurelia Residences is a fictional project created for a software engineering assignment.
</td></tr>
</table></td></tr></table></body></html>`;

const row = (k: string, v: string) =>
  `<tr><td style="padding:8px 0;color:#8a8478;font-family:Arial,sans-serif;font-size:13px;width:150px;vertical-align:top">${k}</td><td style="padding:8px 0;font-family:Arial,sans-serif;font-size:14px">${v}</td></tr>`;

export function teamEmail(b: Booking) {
  const html = shell(
    "New viewing request",
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
${row("Name", esc(b.name))}
${row("Email", `<a href="mailto:${esc(b.email)}">${esc(b.email)}</a>`)}
${row("Phone", esc(b.phone))}
${row("Preferred date", esc(formatDate(b.preferredDate)))}
${row("Interested in", esc(interestLine(b)))}
${row("Message", b.message ? esc(b.message).replace(/\n/g, "<br>") : "<em>—</em>")}
</table>`,
  );
  const text = [
    "New viewing request",
    `Name: ${b.name}`,
    `Email: ${b.email}`,
    `Phone: ${b.phone}`,
    `Preferred date: ${formatDate(b.preferredDate)}`,
    `Interested in: ${interestLine(b)}`,
    `Message: ${b.message || "-"}`,
  ].join("\n");
  return { subject: `Viewing request: ${b.name} · ${formatDate(b.preferredDate)}`, html, text };
}

export function visitorEmail(b: Booking) {
  const first = esc(b.name.split(" ")[0] ?? b.name);
  const html = shell(
    `Thank you, ${first}.`,
    `<p style="font-size:16px;line-height:1.6">We've received your request to view <strong>${esc(interestLine(b))}</strong>
on <strong>${esc(formatDate(b.preferredDate))}</strong>.</p>
<p style="font-size:16px;line-height:1.6">A member of our sales team will call you on ${esc(b.phone)} within one working day to confirm the time.</p>
<p style="font-size:16px;line-height:1.6;margin-top:28px">Warm regards,<br>The Aurelia Residences team</p>`,
  );
  const text = `Thank you, ${b.name}.\n\nWe've received your request to view ${interestLine(b)} on ${formatDate(b.preferredDate)}.\nA member of our sales team will call you on ${b.phone} within one working day to confirm the time.\n\nThe Aurelia Residences team`;
  return { subject: "Your Aurelia Residences viewing request", html, text };
}
