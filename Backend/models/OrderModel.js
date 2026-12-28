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
    paymentMethod: { type: String, required: true, enum: ["cod"] }, // Razorpay comes later
    paymentStatus: { type: String, default: "pending", enum: ["pending", "paid"] },
    status: { type: String, default: "placed", enum: ["placed", "cancelled", "returned"] },
  },
  {
    timestamps: true,
    toJSON: {
      versionKey: false,
      transform: (doc, { _id, user, ...order }) => ({ id: _id, ...order }),
    },
  }
);

orderSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model("Order", orderSchema);
