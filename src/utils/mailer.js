const nodemailer = require("nodemailer");
const HttpError = require("./httpError");

// Email is sent through any SMTP account, configured in .env:
//   SMTP_HOST=smtp.gmail.com  SMTP_PORT=465  SMTP_USER=you@gmail.com
//   SMTP_PASS=<app password>  MAIL_FROM="Asha & Ravi <you@gmail.com>"
// (Gmail needs 2-step verification and an "app password", not your normal password.)

let transporter = null;

exports.isConfigured = () =>
  Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

// Throws a clear 503 when the SMTP settings are missing.
exports.assertConfigured = () => {
  if (exports.isConfigured()) return;
  const error = new HttpError(
    503,
    "Email sending is not set up yet. Add the SMTP settings to the backend .env file (see README)."
  );
  error.expose = true;
  throw error;
};

const getTransporter = () => {
  exports.assertConfigured();
  if (!transporter) {
    const port = Number(process.env.SMTP_PORT) || 587;
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  }
  return transporter;
};

// mail: { to, subject, html, text, replyTo }
exports.sendMail = (mail) =>
  getTransporter().sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
    ...mail,
  });
