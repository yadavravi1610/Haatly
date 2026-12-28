const { randomBytes } = require("crypto");
const { sendOtp, checkOtp, readCode, saveTicket } = require("../services/otp");
const HttpError = require("../utils/HttpError");

// One plain address only, so that a code can never go to a list of people
const EMAIL = /^[^\s@,;:<>()[\]"\\]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/;

// There is no account yet, so the email comes from the form
const readEmail = (req, res, next) => {
  const { email } = req.body ?? {};
  const clean = typeof email === "string" ? email.trim().toLowerCase() : "";
  if (clean.length > 254 || !EMAIL.test(clean)) throw new HttpError(400, "Enter a valid email address");
  req.signup = { uid: `signup:${clean}`, email: clean };
  next();
};

const sendCode = async (req, res) => {
  await sendOtp(req.signup);
  res.json({ success: true });
};

// The right code gives a secret ticket. The account that is made next shows it as proof
// (POST /api/account/confirm), so nobody else can use this confirmation.
const verifyCode = async (req, res) => {
  await checkOtp(req.signup, readCode(req.body.code));
  const ticket = randomBytes(24).toString("hex");
  await saveTicket(req.signup.email, ticket);
  res.json({ success: true, ticket });
};

module.exports = { readEmail, sendCode, verifyCode };
