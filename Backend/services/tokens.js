const jwt = require("jsonwebtoken");

const LIFETIME = "7d";
const ALGORITHM = "HS256";

// The version makes all earlier tokens of a user useless once the password is reset
const createToken = (user) =>
  jwt.sign({ version: user.tokenVersion }, process.env.JWT_SECRET, { subject: user.id, expiresIn: LIFETIME, algorithm: ALGORITHM });

// Throws when the token is false or too old
const readToken = (token) => {
  const { sub, version } = jwt.verify(token, process.env.JWT_SECRET, { algorithms: [ALGORITHM] });
  return { uid: sub, version };
};

module.exports = { createToken, readToken };
