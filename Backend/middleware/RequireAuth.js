const User = require("../models/UserModel");
const { readToken } = require("../services/tokens");
const HttpError = require("../utils/HttpError");

// Lets only signed-in users pass. The user's id comes from the token that this server signed,
// never from the request itself, so nobody can ask for another user's data. The user is looked
// up too, so a deleted account or an old password is signed out at once.
const RequireAuth = async (req, res, next) => {
  res.set("Cache-Control", "no-store");
  const token = /^Bearer (\S+)$/.exec(req.get("Authorization") ?? "")?.[1];
  if (!token) throw new HttpError(401, "Please sign in");

  let session;
  try {
    session = readToken(token);
  } catch {
    throw new HttpError(401, "Please sign in again");
  }
  if (!(await User.exists({ _id: session.uid, tokenVersion: session.version }))) throw new HttpError(401, "Please sign in again");
  req.user = { uid: session.uid };
  next();
};

module.exports = RequireAuth;
