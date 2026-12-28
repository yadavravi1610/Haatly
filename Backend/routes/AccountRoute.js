const express = require("express");
const { getAccount, sendCode, verifyCode, confirmAccount, saveAccount } = require("../controller/accountcontroller");
const { otpIpLimiter, otpEmailLimiter } = require("../middleware/RateLimiters");
const { RequireVerifiedEmail } = require("../middleware/RequireVerifiedEmail");

const router = express.Router();

router.get("/", getAccount);
router.post("/otp", otpIpLimiter, otpEmailLimiter, sendCode);
router.post("/verify", verifyCode);
router.post("/confirm", confirmAccount);
router.put("/", RequireVerifiedEmail, saveAccount);

module.exports = router;
