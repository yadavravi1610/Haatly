const mongoose = require("mongoose");

const OTP_MINUTES = 15;

// One code per account: a new code replaces the old one. MongoDB deletes it after 15 minutes.
const otpSchema = new mongoose.Schema({
  _id: { type: String, required: true }, // the user's id in Firebase
  email: { type: String, required: true },
  code: { type: String, required: true },
  attempts: { type: Number, default: 0 },
  createdAt: { type: Date, required: true, expires: OTP_MINUTES * 60 },
});
otpSchema.statics.MINUTES = OTP_MINUTES;

module.exports = mongoose.model("Otp", otpSchema);
