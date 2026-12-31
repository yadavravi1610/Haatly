const mongoose = require("mongoose");
const Order = require("../models/OrderModel");
const { placeOrder, closeOrder } = require("../services/orders");
const { settleOrder } = require("../services/payments");
const { isSignatureValid, toPaise } = require("../services/razorpay");
const HttpError = require("../utils/HttpError");
const { readItems } = require("../utils/readItems");

const getOrders = async (req, res) => {
  const orders = await Order.find({ user: req.user.uid, status: { $ne: "awaiting_payment" } }).sort({ createdAt: -1 });
  res.json({ success: true, orders });
};

const createOrder = async (req, res) => {
  const { addressId, paymentMethod, items, total } = req.body ?? {};
  if (!["cod", "online"].includes(paymentMethod)) throw new HttpError(400, "Choose how to pay");
  const order = await placeOrder({
    uid: req.user.uid,
    addressId,
    paymentMethod,
    items: items === undefined ? undefined : readItems(items),
    total,
  });
  // What the payment window needs. The key is public, the secret stays here.
  const payment = paymentMethod === "online" && {
    key: process.env.RAZORPAY_API_KEY,
    orderId: order.razorpayOrderId,
    amount: toPaise(order.total),
  };
  res.status(201).json({ success: true, order, ...(payment && { payment }) });
};

// The browser says that the user has paid. It is believed only with Razorpay's signature, and
// then Razorpay is asked too.
const confirmPayment = async (req, res) => {
  const { paymentId, signature } = req.body ?? {};
  const order = mongoose.isValidObjectId(req.params.id)
    && await Order.findOne({ _id: req.params.id, user: req.user.uid, razorpayOrderId: { $exists: true } });
  if (!order) throw new HttpError(404, "This order was not found");
  if (!isSignatureValid({ razorpayOrderId: order.razorpayOrderId, paymentId, signature })) {
    throw new HttpError(400, "This payment could not be confirmed");
  }
  res.json({ success: true, order: await settleOrder(order) });
};

const updateOrder = async (req, res) => {
  const { status } = req.body ?? {};
  if (!["cancelled", "returned"].includes(status)) throw new HttpError(400, "This status is not valid");
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(404, "This order cannot be changed");
  const order = await closeOrder({ uid: req.user.uid, orderId: req.params.id, status });
  res.json({ success: true, order });
};

module.exports = { getOrders, createOrder, confirmPayment, updateOrder };
