const express = require("express");
const { sendSignupCode, signup, login, loginWithProvider, sendResetCode, reset } = require("../controller/authcontroller");
const { otpIpLimiter, otpEmailLimiter, authIpLimiter, loginEmailLimiter } = require("../middleware/RateLimiters");
const ReadEmail = require("../middleware/ReadEmail");

const router = express.Router();

// Answers here hold tokens
router.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

router.post("/signup/otp", ReadEmail, otpIpLimiter, otpEmailLimiter, sendSignupCode);
router.post("/signup", authIpLimiter, ReadEmail, signup);
router.post("/login", authIpLimiter, ReadEmail, loginEmailLimiter, login);
router.post("/provider", authIpLimiter, loginWithProvider);
router.post("/password/otp", ReadEmail, otpIpLimiter, otpEmailLimiter, sendResetCode);
router.post("/password", authIpLimiter, ReadEmail, reset);

module.exports = router;
