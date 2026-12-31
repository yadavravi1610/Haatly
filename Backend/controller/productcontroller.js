const mongoose = require("mongoose");
const Product = require("../models/ProductModel");
const { getCatalogue } = require("../services/catalogue");

const getProducts = async (req, res) => {
  const catalogue = await getCatalogue();
  res.set("Cache-Control", "public, max-age=60");
  res.type("json").send(catalogue);
};

const getProduct = async (req, res) => {
  const { id } = req.params;
  const product = mongoose.isValidObjectId(id) ? await Product.findById(id) : null;
  if (!product) return res.status(404).json({ message: "Product not found", success: false });
  res.json({ success: true, product });
};

module.exports = { getProducts, getProduct };
