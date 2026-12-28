const { changeUser } = require("../services/users");

const saveAccount = async (req, res) => {
  const { name, mobile } = req.body ?? {};
  await changeUser(req.user, (user) => user.set({ name, mobile }));
  res.json({ success: true });
};

module.exports = { saveAccount };
