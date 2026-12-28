const HttpError = require("../utils/HttpError");

// One plain address only, so that a code can never go to a list of people
const EMAIL = /^[^\s@,;:<>()[\]"\\]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/;

// Emails are saved and looked up in one form
const ReadEmail = (req, res, next) => {
  const { email } = req.body ?? {};
  const clean = typeof email === "string" ? email.trim().toLowerCase() : "";
  if (clean.length > 254 || !EMAIL.test(clean)) throw new HttpError(400, "Enter a valid email address");
  req.email = clean;
  next();
};

module.exports = ReadEmail;
