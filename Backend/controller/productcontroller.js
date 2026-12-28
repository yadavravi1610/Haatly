const mongoose = require("mongoose");
const Product = require("../models/ProductModel");

// What a product card, the search and the filters need. The rest comes with one product.
const LIST_FIELDS = "title category brand price discountPercentage rating stock thumbnail";

const getProducts = async (req, res) => {
  const products = await Product.find().select(LIST_FIELDS).sort({ _id: 1 });
  res.set("Cache-Control", "public, max-age=60");
  res.json({ success: true, products });
};

const getProduct = async (req, res) => {
  const { id } = req.params;
  const product = mongoose.isValidObjectId(id) ? await Product.findById(id) : null;
  if (!product) return res.status(404).json({ message: "Product not found", success: false });
  res.json({ success: true, product });
};

module.exports = { getProducts, getProduct };
