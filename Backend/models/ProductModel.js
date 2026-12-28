const mongoose = require("mongoose");

const reviewSchema = new mongoose.Schema(
  {
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true, trim: true },
    reviewerName: { type: String, required: true, trim: true },
    date: { type: Date, required: true },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true, lowercase: true },
    brand: { type: String, default: "", trim: true },
    description: { type: String, required: true, trim: true },
    // Whole rupees, after the discount
    price: { type: Number, required: true, min: 1, validate: Number.isInteger },
    discountPercentage: { type: Number, default: 0, min: 0, max: 99 },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    stock: { type: Number, required: true, min: 0, validate: Number.isInteger },
    // Addresses of the images. The image files themselves are not kept in the database.
    thumbnail: { type: String, required: true },
    images: { type: [String], validate: (images) => images.length > 0 },
    reviews: [reviewSchema],
    shippingInformation: { type: String, default: "" },
    returnPolicy: { type: String, default: "" },
    warrantyInformation: { type: String, default: "" },
  },
  {
    timestamps: true,
    toJSON: {
      versionKey: false,
      transform: (doc, { _id, ...product }) => ({ id: _id, ...product }),
    },
  }
);

// The page of a product is found by its category and title, so the two together are unique
productSchema.index({ category: 1, title: 1 }, { unique: true });

// What a product card, the search, the filters and the cart need. The rest comes with one product.
productSchema.statics.LIST_FIELDS = "title category brand price discountPercentage rating stock thumbnail";

module.exports = mongoose.model("Product", productSchema);
