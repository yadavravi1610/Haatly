const User = require("../models/UserModel");
const HttpError = require("../utils/HttpError");

const TRIES = 5;

// Loads the user, applies the change and saves. If another request saved the same user in
// between (two quick clicks, for example), it starts again from the newest data.
const saveUser = async (load, change) => {
  for (let attempt = 1; ; attempt++) {
    const user = await load();
    await change(user);
    try {
      return await user.save();
    } catch (error) {
      const clash = error.name === "VersionError" || error.code === 11000;
      if (!clash || attempt === TRIES) throw error;
    }
  }
};

const changeUser = ({ uid }, change) =>
  saveUser(async () => {
    const user = await User.findById(uid);
    if (!user) throw new HttpError(401, "Please sign in again");
    return user;
  }, change);

const findByEmail = (email) => User.findOne({ email }).select("+passwordHash");

const addLogin = (user, way) => {
  if (!user.loginWith.includes(way)) user.loginWith.push(way);
};

// The person has just proved that the email is theirs. If the account was opened by a Facebook
// login whose email nobody had checked, that login may belong to someone else: it is removed.
const confirmEmail = (user) => {
  if (!user.emailVerified && user.firebaseUid) {
    user.firebaseUid = undefined;
    user.loginWith = user.loginWith.filter((way) => way !== "facebook");
    user.tokenVersion += 1;
  }
  user.emailVerified = true;
};

// Makes the account, or adds a password to the one this email already has from Google
const createWithPassword = ({ email, name, mobile, passwordHash }) =>
  saveUser(
    async () => (await findByEmail(email)) ?? new User({ email }),
    (user) => {
      if (user.passwordHash) throw new HttpError(409, "This email already has an account. Sign in instead");
      confirmEmail(user);
      user.set({ name, passwordHash });
      if (mobile) user.mobile = mobile;
      addLogin(user, "email");
    }
  );

const resetPassword = ({ email, passwordHash }) =>
  saveUser(
    async () => {
      const user = await findByEmail(email);
      if (!user) throw new HttpError(400, "This code no longer works. Ask for a new one");
      return user;
    },
    (user) => {
      confirmEmail(user);
      user.passwordHash = passwordHash;
      user.tokenVersion += 1; // signs the account out everywhere
      addLogin(user, "email");
    }
  );

// The same steps for the first visit and for every later one. A login that is already known opens
// its account, even if the email was changed since. Otherwise the account is found by the email,
// but only when it is checked: Google does that, Facebook does not say so.
const openWithProvider = ({ uid, email, emailVerified, name, image, way }) =>
  saveUser(
    async () => {
      const known = await User.findOne({ firebaseUid: uid });
      if (known) return known;
      const owner = await findByEmail(email);
      if (owner && !emailVerified) throw new HttpError(409, "This email already has an account. Sign in the way you did before");
      return owner ?? new User({ email });
    },
    (user) => {
      if (emailVerified && user.email === email) confirmEmail(user);
      user.firebaseUid = uid;
      if (!user.name) user.name = name;
      if (!user.image) user.image = image;
      addLogin(user, way);
    }
  );

module.exports = { changeUser, findByEmail, createWithPassword, resetPassword, openWithProvider };
