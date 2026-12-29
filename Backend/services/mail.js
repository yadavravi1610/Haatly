const nodemailer = require("nodemailer");

let transporter;

// Throws when the email cannot be sent
const sendMail = async (mail) => {
  const { SMTP_HOST, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    throw new Error("Add SMTP_HOST, SMTP_USER and SMTP_PASS to Backend/.env");
  }
  transporter ??= nodemailer.createTransport({
    host: SMTP_HOST,
    port: 587,
    secure: false, // the connection is encrypted with STARTTLS right after it opens
    requireTLS: true,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
    // The user is waiting for the answer: do not hang for minutes
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
  await transporter.sendMail({ from: `"Haatly" <${SMTP_USER}>`, ...mail });
};

module.exports = { sendMail };
