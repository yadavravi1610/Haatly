const mongoose = require("mongoose");
const Order = require("../models/OrderModel");
const { placeOrder, closeOrder } = require("../services/orders");
const HttpError = require("../utils/HttpError");
const { readItems } = require("../utils/readItems");

const getOrders = async (req, res) => {
  const orders = await Order.find({ user: req.user.uid }).sort({ createdAt: -1 });
  res.json({ success: true, orders });
};

const createOrder = async (req, res) => {
  const { addressId, paymentMethod, items, total } = req.body ?? {};
  if (paymentMethod !== "cod") throw new HttpError(400, "Choose how to pay");
  const order = await placeOrder({
    uid: req.user.uid,
    addressId,
    paymentMethod,
    items: items === undefined ? undefined : readItems(items),
    total,
  });
  res.status(201).json({ success: true, order });
};

const updateOrder = async (req, res) => {
  const { status } = req.body ?? {};
  if (!["cancelled", "returned"].includes(status)) throw new HttpError(400, "This status is not valid");
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(404, "This order cannot be changed");
  const order = await closeOrder({ uid: req.user.uid, orderId: req.params.id, status });
  res.json({ success: true, order });
};

module.exports = { getOrders, createOrder, updateOrder };
