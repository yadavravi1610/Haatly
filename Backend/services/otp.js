const { randomInt } = require("crypto");
const Otp = require("../models/OtpModel");
const HttpError = require("../utils/HttpError");
const { sendMail } = require("./mail");

const MAX_ATTEMPTS = 5;

const emailFor = (code) => ({
  subject: `${code} is your Haatly code`,
  text: `Your Haatly code is ${code}. It works for ${Otp.MINUTES} minutes. If you did not ask for it, ignore this email.`,
  html: `
    <div style="background:#f4f7f4;padding:32px 16px;font-family:Arial,Helvetica,sans-serif;color:#14211b">
      <div style="max-width:480px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;text-align:center">
        <div style="background:#0e5a40;color:#fff;padding:24px;font-size:24px;font-weight:bold">Haatly</div>
        <div style="padding:32px 24px">
          <h1 style="margin:0 0 12px;font-size:22px">Confirm your email</h1>
          <p style="margin:0">Enter this code on the Haatly page to sign in.</p>
          <p style="margin:24px 0;padding:18px;background:#eaf5f0;border-radius:12px;font-size:32px;font-weight:bold;letter-spacing:8px">${code}</p>
          <p style="margin:0;font-size:14px;color:#5b6a62">It works for ${Otp.MINUTES} minutes. Do not share it with anyone.<br>If you did not ask for it, ignore this email.</p>
        </div>
      </div>
    </div>`,
});

const sendOtp = async ({ uid, email }) => {
  const code = String(randomInt(100000, 1000000));
  await Otp.findByIdAndUpdate(uid, { email, code, attempts: 0, createdAt: new Date() }, { upsert: true });
  try {
    await sendMail({ to: email, ...emailFor(code) });
  } catch (error) {
    await Otp.deleteOne({ _id: uid, code }); // nobody received this code
    console.error("The code could not be sent:", error.message);
    throw new HttpError(502, "The code could not be sent. Please try again");
  }
};

// Throws unless the code is right
const checkOtp = async ({ uid, email }, code) => {
  // The try is counted before comparing, so guesses sent at the same time cannot pass the limit
  const saved = await Otp.findOneAndUpdate(
    { _id: uid, email, attempts: { $lt: MAX_ATTEMPTS }, createdAt: { $gt: new Date(Date.now() - Otp.MINUTES * 60 * 1000) } },
    { $inc: { attempts: 1 } }
  );
  if (!saved) throw new HttpError(400, "This code no longer works. Ask for a new one");
  if (saved.code !== code) throw new HttpError(400, "This code is not correct");
  await Otp.deleteOne({ _id: uid });
};

const readCode = (code) => {
  if (typeof code !== "string" || !/^[0-9]{6}$/.test(code)) throw new HttpError(400, "Enter the 6 digits from the email");
  return code;
};

// A ticket proves that the code of this email was entered. It works once, for 15 minutes, like a code.
const ticketOf = (email) => ({ uid: `ticket:${email.toLowerCase()}`, email: email.toLowerCase() });

const saveTicket = (email, ticket) => {
  const { uid } = ticketOf(email);
  return Otp.findByIdAndUpdate(uid, { email: email.toLowerCase(), code: ticket, attempts: 0, createdAt: new Date() }, { upsert: true });
};

const checkTicket = async (email, ticket) => {
  if (!email || typeof ticket !== "string") throw new HttpError(400, "Confirm your email first");
  await checkOtp(ticketOf(email), ticket);
};

module.exports = { sendOtp, checkOtp, readCode, saveTicket, checkTicket };
