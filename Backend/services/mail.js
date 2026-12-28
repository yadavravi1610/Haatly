const tls = require("tls");
const nodemailer = require("nodemailer");

let transporter;

// An antivirus such as Norton checks mail by putting its own certificate on the connection.
// Windows trusts that certificate but Node does not, so the ones Windows trusts are added.
// The certificate is still checked.
const trustedCertificates = () => [...tls.getCACertificates("default"), ...tls.getCACertificates("system")];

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
    tls: { ca: trustedCertificates() },
    auth: { user: SMTP_USER, pass: SMTP_PASS },
    // The user is waiting for the answer: do not hang for minutes
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
  await transporter.sendMail({ from: `"Haatly" <${SMTP_USER}>`, ...mail });
};

module.exports = { sendMail };
