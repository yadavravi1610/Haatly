const bcrypt = require("bcrypt");
const HttpError = require("../utils/HttpError");

const ROUNDS = 10;
const MAX_BYTES = 72; // bcrypt ignores everything after this
const RULE = /^(?=.*[A-Z])(?=.*[^A-Za-z0-9]).{6,}$/s;

// Compared when there is no account or it has no password, so every answer takes the same time
const UNUSED_HASH = bcrypt.hashSync("no-such-user", ROUNDS);

const readPassword = (password) => {
  if (typeof password !== "string" || !RULE.test(password)) {
    throw new HttpError(400, "Use at least 6 characters with a capital letter and a symbol");
  }
  if (Buffer.byteLength(password) > MAX_BYTES) throw new HttpError(400, "This password is too long");
  return password;
};

const hashPassword = (password) => bcrypt.hash(password, ROUNDS);

const isRightPassword = async (password, hash) => {
  const same = await bcrypt.compare(password, hash ?? UNUSED_HASH);
  return same && Boolean(hash);
};

module.exports = { readPassword, hashPassword, isRightPassword };
