const { verifyToken } = require("../services/firebase");
const HttpError = require("../utils/HttpError");

// Lets only signed-in users pass. The user's id comes from the token that Firebase signed,
// never from the request itself, so nobody can ask for another user's data.
const RequireAuth = async (req, res, next) => {
  res.set("Cache-Control", "no-store");
  const token = /^Bearer (\S+)$/.exec(req.get("Authorization") ?? "")?.[1];
  if (!token) throw new HttpError(401, "Please sign in");
  try {
    const { uid, email, name, email_verified: emailVerified, firebase } = await verifyToken(token);
    req.user = { uid, email, name, emailVerified, provider: firebase?.sign_in_provider };
  } catch (error) {
    console.error("Token refused:", error.code);
    throw new HttpError(401, "Please sign in again");
  }
  next();
};

module.exports = RequireAuth;
