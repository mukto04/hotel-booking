import nodemailer from "nodemailer";
import { getSettings } from "./settings";

export async function sendMail(to: string, subject: string, html: string) {
  const s = await getSettings();
  if (!s.smtpHost) return false;

  // Option 1 (Default): Reachead API (https://reachead.com)
  if (s.smtpHost === "reachead") {
    if (!s.smtpPass) return false;
    try {
      const endpoint = s.smtpUser || "https://api.reachead.com/v1/emails";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${s.smtpPass}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: s.smtpFrom || `${s.hotelName} <no-reply@vellora-hotel.com>`,
          to,
          subject,
          html,
        }),
      });
      return res.ok;
    } catch (e) {
      console.error("Reachead mail error", e);
      return false;
    }
  }

  // Option 2: Standard SMTP (Nodemailer)
  if (!s.smtpUser) return false;
  try {
    const t = nodemailer.createTransport({
      host: s.smtpHost,
      port: s.smtpPort || 587,
      secure: s.smtpPort === 465,
      auth: { user: s.smtpUser, pass: s.smtpPass || "" },
    });
    await t.sendMail({ from: s.smtpFrom || `${s.hotelName} <${s.smtpUser}>`, to, subject, html });
    return true;
  } catch (e) {
    console.error("Mail error", e);
    return false;
  }
}

/** Responsive, mobile-friendly HTML email wrapper using hotel brand colors. */
export function mailLayout(
  title: string,
  body: string,
  hotel: string,
  opts: { primary?: string; accent?: string; footer?: string } = {},
) {
  const primary = opts.primary || "#1d3a2f";
  const accent = opts.accent || "#b8863f";
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${title}</title>
</head>
<body style="margin:0;padding:0;background:#f5efe4;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#13201b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f5efe4;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e6dfd1;">
          <tr>
            <td style="background:${primary};padding:28px 32px;text-align:left;">
              <div style="font-family:Georgia,serif;font-size:26px;color:#ffffff;letter-spacing:-0.01em;">${hotel}</div>
              <div style="margin-top:4px;font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:${accent};font-weight:700;">${title}</div>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;font-size:15px;line-height:1.65;color:#13201b;">
              ${body}
            </td>
          </tr>
          <tr>
            <td style="background:#ebe2d0;padding:18px 32px;font-size:12px;color:#6b7068;text-align:center;">
              ${opts.footer || `© ${new Date().getFullYear()} ${hotel}. All rights reserved.`}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}
