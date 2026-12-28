const Product = require("../models/ProductModel");
const User = require("../models/UserModel");
const { changeUser } = require("../services/users");
const HttpError = require("../utils/HttpError");
const { readItems, isQuantity } = require("../utils/readItems");

// The cart keeps only ids and quantities. Prices and stock are always today's.
const sendCart = async (res, cart = []) => {
  const products = await Product.find({ _id: { $in: cart.map(({ product }) => product) } }).select(Product.LIST_FIELDS);
  const byId = new Map(products.map((product) => [product.id, product]));
  const items = cart
    .filter(({ product }) => byId.has(String(product)))
    .map(({ product, quantity }) => ({ ...byId.get(String(product)).toJSON(), quantity }));
  res.json({ success: true, items });
};

const findItem = (user, id) => user.cart.find(({ product }) => String(product) === id);

const getCart = async (req, res) => {
  const user = await User.findById(req.user.uid).select("cart");
  await sendCart(res, user?.cart);
};

// Adds one product, or everything a visitor had in the cart before signing in
const addToCart = async (req, res) => {
  const wanted = readItems(req.body?.items);
  const products = await Product.find({ _id: { $in: wanted.map(({ id }) => id) }, stock: { $gt: 0 } }).select("stock");
  if (products.length === 0) throw new HttpError(409, "This product is out of stock");

  const { cart } = await changeUser(req.user, (user) => {
    products.forEach(({ id, stock }) => {
      const { quantity } = wanted.find((item) => item.id.toLowerCase() === id);
      const saved = findItem(user, id);
      if (saved) saved.quantity = Math.min(saved.quantity + quantity, stock);
      else user.cart.push({ product: id, quantity: Math.min(quantity, stock) });
    });
  });
  await sendCart(res, cart);
};

const setQuantity = async (req, res) => {
  const { quantity } = req.body ?? {};
  if (!isQuantity(quantity)) throw new HttpError(400, "This quantity is not valid");
  const { cart } = await changeUser(req.user, (user) => {
    const item = findItem(user, req.params.id);
    if (!item) throw new HttpError(404, "This product is not in your cart");
    item.quantity = quantity;
  });
  await sendCart(res, cart);
};

const removeFromCart = async (req, res) => {
  const { cart } = await changeUser(req.user, (user) => {
    user.cart = user.cart.filter(({ product }) => String(product) !== req.params.id);
  });
  await sendCart(res, cart);
};

const clearCart = async (req, res) => {
  await changeUser(req.user, (user) => { user.cart = []; });
  res.json({ success: true, items: [] });
};

module.exports = { getCart, addToCart, setQuantity, removeFromCart, clearCart };
