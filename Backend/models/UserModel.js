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

// Every user is here, whichever way they sign in
const userSchema = new mongoose.Schema(
  {
    _id: { type: String, default: () => new mongoose.Types.ObjectId().toString() },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    emailVerified: { type: Boolean, default: false }, // by our code or by Google
    loginWith: { type: [{ type: String, enum: ["email", "google", "facebook"] }] },
    passwordHash: { type: String, select: false }, // only for "email", and never read by accident
    firebaseUid: { type: String, index: true }, // only for "google" and "facebook"
    tokenVersion: { type: Number, default: 0 }, // a higher number signs the user out everywhere
    image: { type: String, default: "" },
    name: { type: String, default: "", trim: true, maxlength: [100, "Name is too long"] },
    mobile: { type: String, default: "", match: [/^([6-9][0-9]{9})?$/, "Enter a 10-digit mobile number"] },
    cart: { type: [cartItemSchema], validate: [(cart) => cart.length <= MAX_CART_ITEMS, `The cart can hold ${MAX_CART_ITEMS} products`] },
    addresses: { type: [addressSchema], validate: [(list) => list.length <= MAX_ADDRESSES, `You can save ${MAX_ADDRESSES} addresses`] },
  },
  // Two changes at the same moment: the second is refused instead of undoing the first
  { timestamps: true, optimisticConcurrency: true }
);

module.exports = mongoose.model("User", userSchema);
