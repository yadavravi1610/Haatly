const User = require("../models/UserModel");
const { changeUser } = require("../services/users");

const toJSON = ({ _id, name, mobile, address, area, landmark, pincode, city, state, country }) =>
  ({ id: _id, name, mobile, address, area, landmark, pincode, city, state, country });

const send = (res, status, addresses = []) => res.status(status).json({ success: true, addresses: addresses.map(toJSON) });

const getAddresses = async (req, res) => {
  const user = await User.findById(req.user.uid).select("addresses");
  send(res, 200, user?.addresses);
};

// The new address is the last one in the answer
const addAddress = async (req, res) => {
  const { name, mobile, address, area, landmark, pincode, city, state } = req.body ?? {};
  const user = await changeUser(req.user, (user) => {
    user.addresses.push({ name, mobile, address, area, landmark, pincode, city, state });
  });
  send(res, 201, user.addresses);
};

const deleteAddress = async (req, res) => {
  const user = await changeUser(req.user, (user) => {
    user.addresses = user.addresses.filter(({ id }) => id !== req.params.id);
  });
  send(res, 200, user.addresses);
};

module.exports = { getAddresses, addAddress, deleteAddress };
