const mongoose = require("mongoose");
const addressSchema = require("./AddressSchema");

const MAX_ADDRESSES = 20;
const MAX_CART_ITEMS = 50;

const cartItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    quantity: { type: Number, required: true, min: 1, validate: Number.isInteger },
  },
  { _id: false }
);

// The account itself (password, Google, Facebook) is in Firebase. This holds the rest.
const userSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true }, // the user's id in Firebase
    email: { type: String, default: "" },
    verifiedEmail: { type: String, default: "" }, // the email whose code was entered
    name: { type: String, default: "", trim: true, maxlength: [100, "Name is too long"] },
    mobile: { type: String, default: "", match: [/^([6-9][0-9]{9})?$/, "Enter a 10-digit mobile number"] },
    cart: { type: [cartItemSchema], validate: [(cart) => cart.length <= MAX_CART_ITEMS, `The cart can hold ${MAX_CART_ITEMS} products`] },
    addresses: { type: [addressSchema], validate: [(list) => list.length <= MAX_ADDRESSES, `You can save ${MAX_ADDRESSES} addresses`] },
  },
  // Two changes at the same moment: the second is refused instead of undoing the first
  { timestamps: true, optimisticConcurrency: true }
);

module.exports = mongoose.model("User", userSchema);
