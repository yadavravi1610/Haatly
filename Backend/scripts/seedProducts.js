// Fills the database with the DummyJSON sample products: npm run seed
// Safe to run again: it only adds the products that are missing.
require("dotenv").config();
const mongoose = require("mongoose");
const Product = require("../models/ProductModel");
const { DB_NAME } = require("../db/db");

const SOURCE = "https://dummyjson.com/products?limit=0";
const USD_TO_INR = 85; // the sample prices are in US dollars

const toProduct = ({ price, ...product }) =>
  // The model keeps only its own fields, so bar codes, QR codes and e-mail addresses are left out
  new Product({ ...product, price: Math.round(price * USD_TO_INR) });

const seedProducts = async () => {
  const response = await fetch(SOURCE);
  if (!response.ok) throw new Error(`DummyJSON answered ${response.status}`);
  const products = (await response.json()).products.map(toProduct);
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
