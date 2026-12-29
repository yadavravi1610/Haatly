const fs = require("fs");
const path = require("path");

const FILE = path.join(__dirname, "..", "data", "products.json");

const readProducts = () => JSON.parse(fs.readFileSync(FILE, "utf8"));

// One product on each line, so that Git shows which ones changed
const writeProducts = (products) =>
  fs.writeFileSync(FILE, `[\n${products.map((product) => JSON.stringify(product)).join(",\n")}\n]\n`);

module.exports = { readProducts, writeProducts };
