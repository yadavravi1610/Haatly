const User = require("../models/UserModel");
const { verifyToken } = require("../services/firebase");
const { sendOtp, checkOtp, readCode } = require("../services/otp");
const { readPassword, hashPassword, isRightPassword } = require("../services/passwords");
const { createToken } = require("../services/tokens");
const { findByEmail, createWithPassword, resetPassword, openWithProvider } = require("../services/users");
const HttpError = require("../utils/HttpError");

const WAYS = { "google.com": "google", "facebook.com": "facebook" };

const sendSession = (res, user) => {
  const { id, name, email, image } = user;
  res.json({ success: true, token: createToken(user), user: { id, name, email, image } });
};

const refuseTaken = async (email) => {
  const user = await findByEmail(email);
  if (user?.passwordHash) throw new HttpError(409, "This email already has an account. Sign in instead");
};

const sendSignupCode = async (req, res) => {
  await refuseTaken(req.email);
  await sendOtp("signup", req.email);
  res.json({ success: true });
};

// Nothing is saved before the code is right. The code is checked last, so that a mistake in
// the other fields does not use it up.
const signup = async (req, res) => {
  const { name, mobile = "", password, code } = req.body;
  const { email } = req;
  if (typeof name !== "string" || !name.trim()) throw new HttpError(400, "Enter your name");
  readPassword(password);
  readCode(code);
  await new User({ email, name, mobile }).validate();
  await refuseTaken(email);

  await checkOtp("signup", email, code);
  await createWithPassword({ email, name, mobile, passwordHash: await hashPassword(password) });
  res.status(201).json({ success: true });
};

const login = async (req, res) => {
  const { password } = req.body;
  if (typeof password !== "string") throw new HttpError(400, "Enter your password");
  const user = await findByEmail(req.email);
  if (!(await isRightPassword(password, user?.passwordHash))) throw new HttpError(401, "The email or password is not correct");
  sendSession(res, user);
};

// Google and Facebook: Firebase says who it is, and the account is ours
const loginWithProvider = async (req, res) => {
  const { token } = req.body ?? {};
  if (typeof token !== "string") throw new HttpError(400, "Invalid request");
  let person;
  try {
    person = await verifyToken(token);
  } catch (error) {
    console.error("Firebase token refused:", error.code);
    throw new HttpError(401, "You could not be signed in. Please try again");
  }
  // Firebase would also make accounts with a password and a made-up email. Those are refused.
  const way = WAYS[person.firebase?.sign_in_provider];
  if (!way) throw new HttpError(403, "Sign in with Google or Facebook");
  if (!person.email) throw new HttpError(400, "This account has no email. Sign in another way");

  const user = await openWithProvider({
    uid: person.uid,
    email: person.email.toLowerCase(),
    emailVerified: person.email_verified === true,
    name: (person.name ?? "").slice(0, 100),
    image: person.picture ?? "",
    way,
  });
  sendSession(res, user);
};

// The same answer with and without an account
const sendResetCode = async (req, res) => {
  if (await User.exists({ email: req.email })) await sendOtp("reset", req.email);
  res.json({ success: true });
};

const reset = async (req, res) => {
  const { password, code } = req.body;
  readPassword(password);
  await checkOtp("reset", req.email, readCode(code));
  await resetPassword({ email: req.email, passwordHash: await hashPassword(password) });
  res.json({ success: true });
};

module.exports = { sendSignupCode, signup, login, loginWithProvider, sendResetCode, reset };
