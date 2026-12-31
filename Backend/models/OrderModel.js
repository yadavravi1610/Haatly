const mongoose = require("mongoose");
const addressSchema = require("./AddressSchema");

const amount = { type: Number, required: true, min: 0, validate: Number.isInteger };

// A copy of the product as it was sold, so a later price change does not alter old orders
const itemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    title: { type: String, required: true },
    category: { type: String, required: true },
    thumbnail: { type: String, required: true },
    price: amount,
    quantity: { type: Number, required: true, min: 1, validate: Number.isInteger },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    number: { type: String, required: true, unique: true },
    user: { type: String, ref: "User", required: true },
    items: { type: [itemSchema], validate: (items) => items.length > 0 },
    address: { type: addressSchema, required: true },
    // Whole rupees
    itemsTotal: amount,
    delivery: amount,
    total: amount,
    paymentMethod: { type: String, required: true, enum: ["cod", "online"] },
    paymentStatus: { type: String, default: "pending", enum: ["pending", "paid", "refund_due", "refunded"] },
    // An order that waits for its payment has not taken any stock and is not shown to the user
    status: { type: String, default: "placed", enum: ["awaiting_payment", "placed", "cancelled", "returned"] },
    // Only for online payment
    razorpayOrderId: String,
    paymentId: String,
    fromCart: Boolean,
  },
  {
    timestamps: true,
    toJSON: {
      versionKey: false,
      transform: (doc, { _id, user, razorpayOrderId, paymentId, fromCart, ...order }) => ({ id: _id, ...order }),
    },
  }
);

orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ paymentStatus: 1 });
orderSchema.index({ razorpayOrderId: 1 }, { sparse: true });

module.exports = mongoose.model("Order", orderSchema);
