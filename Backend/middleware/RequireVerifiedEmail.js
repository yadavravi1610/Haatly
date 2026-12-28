const User = require("../models/UserModel");
const HttpError = require("../utils/HttpError");

// Google and Facebook have checked the email themselves. Anyone can type any email when
// signing up with a password, so those users first enter the code we send to it.
const TRUSTED_PROVIDERS = ["google.com", "facebook.com"];

const isVerified = async ({ uid, email, emailVerified, provider }) => {
  if (emailVerified || TRUSTED_PROVIDERS.includes(provider)) return true;
  return Boolean(email) && Boolean(await User.exists({ _id: uid, verifiedEmail: email }));
};

// Comes after RequireAuth
const RequireVerifiedEmail = async (req, res, next) => {
  if (!(await isVerified(req.user))) throw new HttpError(403, "Confirm your email first");
  next();
};

module.exports = { RequireVerifiedEmail, isVerified };
