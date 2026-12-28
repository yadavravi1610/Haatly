const User = require("../models/UserModel");

const TRIES = 5;

// Reads the user, applies the change and saves. If another request saved the same user in
// between (two quick clicks, for example), it starts again from the newest data.
const changeUser = async ({ uid, email, name }, change) => {
  for (let attempt = 1; ; attempt++) {
    const user = (await User.findById(uid)) ?? new User({ _id: uid });
    if (email) user.email = email;
    if (name && !user.name) user.name = name.slice(0, 100);
    await change(user);
    try {
      return await user.save();
    } catch (error) {
      const clash = error.name === "VersionError" || error.code === 11000;
      if (!clash || attempt === TRIES) throw error;
    }
  }
};

module.exports = { changeUser };
