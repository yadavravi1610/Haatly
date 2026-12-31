const Product = require("../models/ProductModel");

const KEEP_MS = 10 * 1000;

let kept; // { text, until }

const load = async () => {
  const products = await Product.find().select(Product.LIST_FIELDS).sort({ _id: 1 });
  return JSON.stringify({ success: true, products });
};

// The answer with all products. Every visitor needs the same one, so it is kept for a few
// seconds instead of asking the database each time. Many requests at once share one question.
// Orders do not use it: they always read the price and the stock from the database.
const getCatalogue = (now = Date.now()) => {
  if (!kept || kept.until <= now) {
    const fresh = { text: load(), until: now + KEEP_MS };
    fresh.text.catch(() => { if (kept === fresh) kept = undefined; }); // ask again after an error
    kept = fresh;
  }
  return kept.text;
};

const forgetCatalogue = () => { kept = undefined; };

module.exports = { getCatalogue, forgetCatalogue, KEEP_MS };
