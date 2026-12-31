const { randomInt } = require("crypto");
const mongoose = require("mongoose");
const Order = require("../models/OrderModel");
const Product = require("../models/ProductModel");
const User = require("../models/UserModel");
const HttpError = require("../utils/HttpError");
const { refundIfDue } = require("./payments");
const { createPayment } = require("./razorpay");

const FREE_DELIVERY_FROM = 499;
const DELIVERY_CHARGE = 40;

const orderNumber = () => `ORD-${Date.now()}-${randomInt(10000, 100000)}`;

// Places an order for the given items ("Buy now"), or for the whole cart when there are none.
// Everything happens in one transaction: the stock, the order and the cart change together,
// or not at all. The prices come from the database. The total that the user saw is only
// compared, so nobody pays a price they did not see.
// An online order only waits here: services/payments.js takes the stock once it is paid.
const placeOrder = async ({ uid, addressId, paymentMethod, items, total }) => {
  const online = paymentMethod === "online";
  let order;
  await mongoose.connection.transaction(async (session) => {
    const user = await User.findById(uid).session(session);
    const address = user?.addresses.find(({ id }) => id === addressId);
    if (!address) throw new HttpError(400, "Choose a delivery address");

    const wanted = items ?? user.cart.map(({ product, quantity }) => ({ id: String(product), quantity }));
    const products = await Product.find({ _id: { $in: wanted.map(({ id }) => id) } }).session(session);
    const lines = wanted
      .map(({ id, quantity }) => ({ product: products.find((product) => product.id === id.toLowerCase()), quantity }))
      .filter(({ product }) => product); // the cart does not show products that are no longer sold
    if (lines.length === 0) throw new HttpError(400, "There is nothing to order");

    const short = lines.find(({ product, quantity }) => product.stock < quantity);
    if (short) {
      const { title, stock } = short.product;
      throw new HttpError(409, stock === 0 ? `${title} is out of stock` : `Only ${stock} left of ${title}`);
    }

    const itemsTotal = lines.reduce((sum, { product, quantity }) => sum + product.price * quantity, 0);
    const delivery = itemsTotal < FREE_DELIVERY_FROM ? DELIVERY_CHARGE : 0;
    if (total !== itemsTotal + delivery) throw new HttpError(409, "A price has changed. Check the new total and order again");

    for (const { product, quantity } of online ? [] : lines) {
      await Product.updateOne({ _id: product._id }, { $inc: { stock: -quantity } }, { session });
    }
    [order] = await Order.create(
      [{
        number: orderNumber(),
        user: uid,
        items: lines.map(({ product: { _id, title, category, thumbnail, price }, quantity }) =>
          ({ product: _id, title, category, thumbnail, price, quantity })),
        address: address.toObject(),
        itemsTotal,
        delivery,
        total,
        paymentMethod,
        ...(online && { status: "awaiting_payment", fromCart: !items }),
      }],
      { session }
    );
    if (!items && !online) {
      user.cart = [];
      await user.save({ session });
    }
  });
  if (!online) return order;
  try {
    order.razorpayOrderId = (await createPayment(order)).id;
    return await order.save();
  } catch (error) {
    await Order.deleteOne({ _id: order._id });
    throw error;
  }
};

// Cancels or returns an order once, puts its products back in stock and refunds what was paid
const closeOrder = async ({ uid, orderId, status }) => {
  let order;
  await mongoose.connection.transaction(async (session) => {
    order = await Order.findOneAndUpdate(
      { _id: orderId, user: uid, status: "placed" },
      { status },
      { session, returnDocument: "after" }
    );
    if (!order) throw new HttpError(404, "This order cannot be changed");
    for (const { product, quantity } of order.items) {
      await Product.updateOne({ _id: product }, { $inc: { stock: quantity } }, { session });
    }
    if (order.paymentStatus === "paid") {
      order.paymentStatus = "refund_due";
      await order.save({ session });
    }
  });
  return refundIfDue(order);
};

module.exports = { placeOrder, closeOrder };
