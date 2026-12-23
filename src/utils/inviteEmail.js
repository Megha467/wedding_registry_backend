const { getTemplate } = require("./cardTemplates");

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

// Dates are stored as midnight UTC, so format them in UTC (same as the frontend).
const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString("en-US", {
        timeZone: "UTC",
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "";

const formatTime = (value) => {
  const match = /^(\d{2}):(\d{2})$/.exec(value || "");
  if (!match) return "";
  return new Date(Date.UTC(1970, 0, 1, Number(match[1]), Number(match[2]))).toLocaleTimeString(
    "en-US",
    { timeZone: "UTC", hour: "numeric", minute: "2-digit" }
  );
};

exports.formatDate = formatDate;

// Builds the invite email ({ subject, html, text }) in the wedding's card design.
exports.buildInviteEmail = ({ invite, wedding, coupleName, link }) => {
  const t = getTemplate(wedding.cardTemplate);
  const names = coupleName || wedding.title || "Our wedding";
  const date = formatDate(wedding.date);
  const time = formatTime(wedding.time);
  const when = date && time ? `${date} at ${time}` : date;
  const deadline = formatDate(wedding.rsvpDeadline);

  const subject = `You're invited: ${wedding.title || names}`;

  const line = (text, style = "") =>
    text ? `<p style="margin:0 0 10px;color:${t.muted};font-size:15px;${style}">${escapeHtml(text)}</p>` : "";

  const html = `<!doctype html>
<html>
<body style="margin:0;padding:0;background:${t.background};">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${t.background};padding:32px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
        style="max-width:520px;background:${t.card};border:1px solid ${t.accent};border-radius:14px;font-family:${t.font};text-align:center;">
        <tr><td style="padding:40px 32px 36px;">
          <p style="margin:0 0 18px;color:${t.accent};font-size:18px;letter-spacing:4px;">${escapeHtml(t.ornament)}</p>
          <p style="margin:0 0 6px;color:${t.muted};font-size:13px;letter-spacing:3px;text-transform:uppercase;">
            Dear ${escapeHtml(invite.name)}, you're invited to the wedding of
          </p>
          <h1 style="margin:10px 0 8px;color:${t.ink};font-size:32px;font-weight:normal;">${escapeHtml(names)}</h1>
          ${wedding.title && coupleName ? line(wedding.title, "font-style:italic;") : ""}
          <div style="width:60px;height:1px;background:${t.accent};margin:20px auto;"></div>
          ${when ? `<p style="margin:0 0 8px;color:${t.ink};font-size:17px;">${escapeHtml(when)}</p>` : ""}
          ${line(wedding.venue)}
          ${wedding.description ? line(wedding.description, "margin-top:16px;line-height:1.5;") : ""}
          ${invite.guestMessage
            ? `<div style="margin:22px 0 0;padding:14px 18px;border-top:1px solid ${t.accent};border-bottom:1px solid ${t.accent};">
            <p style="margin:0 0 6px;color:${t.accent};font-size:12px;letter-spacing:2px;text-transform:uppercase;font-family:Arial,sans-serif;">A note for you</p>
            <p style="margin:0;color:${t.ink};font-size:15px;font-style:italic;line-height:1.5;white-space:pre-line;">${escapeHtml(invite.guestMessage)}</p>
          </div>`
            : ""}
          <p style="margin:28px 0 8px;">
            <a href="${escapeHtml(link)}"
              style="display:inline-block;background:${t.accent};color:${t.card};text-decoration:none;padding:13px 30px;border-radius:999px;font-size:15px;font-family:Arial,sans-serif;font-weight:bold;">
              View invitation &amp; RSVP
            </a>
          </p>
          ${deadline ? line(`Kindly reply by ${deadline}`, "font-size:13px;") : ""}
          <p style="margin:24px 0 0;color:${t.muted};font-size:12px;font-family:Arial,sans-serif;">
            Button not working? Open this link:<br>
            <a href="${escapeHtml(link)}" style="color:${t.accent};word-break:break-all;">${escapeHtml(link)}</a>
          </p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  const text = [
    `Dear ${invite.name},`,
    "",
    `You're invited to the wedding of ${names}!`,
    wedding.title && coupleName ? wedding.title : "",
    when,
    wedding.venue,
    "",
    invite.guestMessage ? `A note for you: ${invite.guestMessage}` : "",
    "",
    `View your invitation and RSVP: ${link}`,
    deadline ? `Kindly reply by ${deadline}.` : "",
    "",
    `— ${names}`,
  ]
    .map((l) => l || "")
    .filter((l, i, all) => l !== "" || all[i - 1] !== "")
    .join("\n");

  return { subject, html, text };
};
