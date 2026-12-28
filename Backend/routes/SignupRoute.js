const express = require("express");
const { readEmail, sendCode, verifyCode } = require("../controller/signupcontroller");
const { otpIpLimiter, otpEmailLimiter } = require("../middleware/RateLimiters");

const router = express.Router();

router.post("/otp", readEmail, otpIpLimiter, otpEmailLimiter, sendCode);
router.post("/verify", readEmail, verifyCode);

module.exports = router;
