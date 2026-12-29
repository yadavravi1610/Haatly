// Copies product images that are on other sites to our Cloudinary account, and saves their new
// addresses in the database and in data/products.json: npm run images
// Safe to run again: it goes on with the images that are still missing.
require("dotenv").config();
require("../utils/trustSystem");
const mongoose = require("mongoose");
const Order = require("../models/OrderModel");
const Product = require("../models/ProductModel");
const { DB_NAME } = require("../db/db");
const { copyImage, isOurs } = require("../services/images");
const { readProducts, writeProducts } = require("../utils/productsFile");

const AT_ONCE = 5; // products

const moveProduct = async (product) => {
  const old = [product.thumbnail, ...product.images];
  const names = ["thumbnail", ...product.images.map((link, index) => index + 1)];
  const [thumbnail, ...images] = await Promise.all(old.map((link, index) => copyImage(link, product, names[index])));

  await Product.updateOne({ _id: product._id }, { thumbnail, images });
  // Orders keep their own copy of the small image
  await Order.updateMany(
    { "items.thumbnail": old[0] },
    { "items.$[item].thumbnail": thumbnail },
    { arrayFilters: [{ "item.thumbnail": old[0] }] }
  );
  return old.map((link, index) => [link, [thumbnail, ...images][index]]);
};

const moveImages = async (report = () => {}) => {
  const products = await Product.find().select("category title thumbnail images");
  const waiting = products.filter(({ thumbnail, images }) => ![thumbnail, ...images].every(isOurs));
  const count = waiting.length;
  const moved = new Map(); // old address → new address
  const failed = [];

  const work = async () => {
    for (let product = waiting.shift(); product; product = waiting.shift()) {
      try {
        (await moveProduct(product)).forEach(([from, to]) => moved.set(from, to));
      } catch (error) {
        failed.push(`${product.title}: ${error.message ?? error.error?.message ?? error.code}`);
      }
      report(count - waiting.length, count);
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, work));
  return { products: count - failed.length, moved, failed };
};

// The file gets the addresses from the database, so it is right after a second run too
const updateFile = async () => {
  const saved = await Product.find().select("category title thumbnail images");
  const byKey = new Map(saved.map(({ category, title, thumbnail, images }) => [`${category}/${title}`, { thumbnail, images }]));
  writeProducts(readProducts().map((product) => ({ ...product, ...byKey.get(`${product.category}/${product.title}`) })));
};

const run = async () => {
  // The dashboard hides the secret behind stars, and those are easily copied instead of it
  if (!/^cloudinary:\/\/\d+:[\w-]+@[\w-]+$/.test(process.env.CLOUDINARY_URL ?? "")) {
    console.error("CLOUDINARY_URL in Backend/.env is missing or not complete. Show the API secret in the Cloudinary dashboard first, then copy it.");
    process.exitCode = 1;
    return;
  }
  try {
    await mongoose.connect(process.env.MONGO_DB_URL, { dbName: DB_NAME });
    const { products, moved, failed } = await moveImages((done, all) => {
      if (done % 10 === 0 || done === all) console.log(`${done} of ${all} products`);
    });
    await updateFile();
    console.log(`Moved ${moved.size} images of ${products} products.`);
    if (failed.length > 0) {
      console.error(`Not moved, run it again:\n${failed.join("\n")}`);
      process.exitCode = 1;
    }
  } catch (error) {
    console.error("The images were not moved:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

if (require.main === module) run();

module.exports = { moveImages };
