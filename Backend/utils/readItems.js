const mongoose = require("mongoose");
const HttpError = require("./HttpError");

const isQuantity = (value) => Number.isInteger(value) && value > 0 && value <= 1000;

// Checks [{ id, quantity }] from a request, and joins lines of the same product
const readItems = (items) => {
  const valid =
    Array.isArray(items) && items.length > 0 && items.length <= 50 &&
    items.every((item) => typeof item?.id === "string" && mongoose.isValidObjectId(item.id) && isQuantity(item.quantity));
  if (!valid) throw new HttpError(400, "These products are not valid");

  const quantities = new Map();
  items.forEach(({ id, quantity }) => quantities.set(id, (quantities.get(id) ?? 0) + quantity));
  return [...quantities].map(([id, quantity]) => ({ id, quantity }));
};

module.exports = { readItems, isQuantity };
