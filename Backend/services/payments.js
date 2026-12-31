const mongoose = require("mongoose");
const Order = require("../models/OrderModel");
const Product = require("../models/ProductModel");
const User = require("../models/UserModel");
const razorpay = require("./razorpay");

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

// Turns a paid order into a real one, once: takes the stock and removes the products from the
// cart. When something was sold out in the meantime, the order is cancelled and refunded.
const finishOrder = async (orderId, paymentId) => {
  await mongoose.connection.transaction(async (session) => {
    const order = await Order.findOne({ _id: orderId, status: "awaiting_payment" }).session(session);
    if (!order) return; // done already
    const ids = order.items.map(({ product }) => product);
    const products = await Product.find({ _id: { $in: ids } }).session(session);
    const inStock = order.items.every(({ product, quantity }) => products.find(({ _id }) => _id.equals(product))?.stock >= quantity);

    order.set({ paymentId, status: inStock ? "placed" : "cancelled", paymentStatus: inStock ? "paid" : "refund_due" });
    await order.save({ session });
    if (!inStock) return;
    for (const { product, quantity } of order.items) {
      await Product.updateOne({ _id: product }, { $inc: { stock: -quantity } }, { session });
    }
    if (order.fromCart) {
      await User.updateOne({ _id: order.user }, { $pull: { cart: { product: { $in: ids } } }, $inc: { __v: 1 } }, { session });
    }
  });
};

// Gives the money back when an order needs it. If it fails, settleOpenPayments tries again.
const refundIfDue = async (order) => {
  if (order.paymentStatus !== "refund_due") return order;
  try {
    await razorpay.refundPayment(order.paymentId);
    return await Order.findByIdAndUpdate(order._id, { paymentStatus: "refunded" }, { returnDocument: "after" });
  } catch (error) {
    console.error(`Order ${order.number} is not refunded yet:`, error.message);
    return order;
  }
};

// Asks Razorpay itself whether the order is paid, and finishes it if so
const settleOrder = async (order) => {
  if (order.status === "awaiting_payment") {
    const payment = await razorpay.findPayment(order);
    if (payment) await finishOrder(order._id, payment.id);
  }
  return refundIfDue(await Order.findById(order._id));
};

// For people who paid and closed the page too early, and for refunds that failed
const settleOpenPayments = async (now = Date.now()) => {
  const orders = await Order.find({
    $or: [
      { status: "awaiting_payment", createdAt: { $gt: new Date(now - 3 * DAY), $lt: new Date(now - 2 * MINUTE) } },
      { paymentStatus: "refund_due" },
    ],
  }).sort({ createdAt: -1 }).limit(100);
  for (const order of orders) {
    await settleOrder(order).catch((error) => console.error(`Order ${order.number} is not checked:`, error.message));
  }
};

const watchPayments = () => {
  if (!razorpay.isReady()) return;
  const check = () => settleOpenPayments().catch((error) => console.error("Payments are not checked:", error.message));
  check();
  setInterval(check, 5 * MINUTE);
};

module.exports = { settleOrder, refundIfDue, settleOpenPayments, watchPayments };
