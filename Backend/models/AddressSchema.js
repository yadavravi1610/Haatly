const mongoose = require("mongoose");

const text = (label, max) => ({
  type: String,
  trim: true,
  maxlength: [max, `${label} is too long`],
});
const required = (label, max) => ({ ...text(label, max), required: [true, `${label} is missing`] });

// Used for the saved addresses of a user, and copied into each order
const addressSchema = new mongoose.Schema({
  name: required("Name", 100),
  mobile: { type: String, required: [true, "Mobile number is missing"], match: [/^[6-9][0-9]{9}$/, "Enter a 10-digit mobile number"] },
  address: required("House number", 200),
  area: text("Area", 200),
  landmark: text("Landmark", 200),
  pincode: { type: String, required: [true, "Pincode is missing"], match: [/^[1-9][0-9]{5}$/, "Enter a 6-digit pincode"] },
  city: required("City", 100),
  state: required("State", 100),
  country: { type: String, default: "India", enum: ["India"] },
});

module.exports = addressSchema;
