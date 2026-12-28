const { randomInt } = require("crypto");
const mongoose = require("mongoose");
const Order = require("../models/OrderModel");
const Product = require("../models/ProductModel");
const User = require("../models/UserModel");
const HttpError = require("../utils/HttpError");

const FREE_DELIVERY_FROM = 499;
const DELIVERY_CHARGE = 40;

const orderNumber = () => `ORD-${Date.now()}-${randomInt(10000, 100000)}`;

// Places an order for the given items ("Buy now"), or for the whole cart when there are none.
// Everything happens in one transaction: the stock, the order and the cart change together,
// or not at all. The prices come from the database. The total that the user saw is only
// compared, so nobody pays a price they did not see.
const placeOrder = async ({ uid, addressId, paymentMethod, items, total }) => {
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

    for (const { product, quantity } of lines) {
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
      }],
      { session }
    );
    if (!items) {
      user.cart = [];
      await user.save({ session });
    }
  });
  return order;
};

// Cancels or returns an order once, and puts its products back in stock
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
  });
  return order;
};

module.exports = { placeOrder, closeOrder };
