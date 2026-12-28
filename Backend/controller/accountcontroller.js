const { isVerified } = require("../middleware/RequireVerifiedEmail");
const { sendOtp, checkOtp, readCode, checkTicket } = require("../services/otp");
const { changeUser } = require("../services/users");
const HttpError = require("../utils/HttpError");

const markVerified = (account) => changeUser(account, (user) => { user.verifiedEmail = account.email; });

const getAccount = async (req, res) => {
  res.json({ success: true, verified: await isVerified(req.user) });
};

const sendCode = async (req, res) => {
  if (!req.user.email) throw new HttpError(400, "This account has no email");
  await sendOtp(req.user);
  res.json({ success: true });
};

const verifyCode = async (req, res) => {
  await checkOtp(req.user, readCode(req.body?.code));
  await markVerified(req.user);
  res.json({ success: true });
};

// For a new account, whose code was entered before the account was made
const confirmAccount = async (req, res) => {
  await checkTicket(req.user.email, req.body?.ticket);
  await markVerified(req.user);
  res.json({ success: true });
};

const saveAccount = async (req, res) => {
  const { name, mobile } = req.body ?? {};
  await changeUser(req.user, (user) => user.set({ name, mobile }));
  res.json({ success: true });
};

module.exports = { getAccount, sendCode, verifyCode, confirmAccount, saveAccount };
