// Fills the database with the products in data/products.json: npm run seed
// Safe to run again: it only adds the products that are missing.
require("dotenv").config();
const mongoose = require("mongoose");
const Product = require("../models/ProductModel");
const { DB_NAME } = require("../db/db");
const { readProducts } = require("../utils/productsFile");

const seedProducts = async (list = readProducts()) => {
  const products = list.map((product) => new Product(product));
  await Promise.all(products.map((product) => product.validate()));

  await Product.init(); // the unique index must exist before products are added
  const saved = await Product.find().select("category title");
  const key = ({ category, title }) => `${category}/${title}`;
  const known = new Set(saved.map(key));
  const missing = products.filter((product) => !known.has(key(product)));
  await Product.insertMany(missing);
  return { added: missing.length, total: await Product.countDocuments() };
};

const run = async () => {
  try {
    await mongoose.connect(process.env.MONGO_DB_URL, { dbName: DB_NAME });
    const { added, total } = await seedProducts();
    console.log(`Added ${added} products. The database now has ${total}.`);
  } catch (error) {
    console.error("Products were not added:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

if (require.main === module) run();

module.exports = { seedProducts };
