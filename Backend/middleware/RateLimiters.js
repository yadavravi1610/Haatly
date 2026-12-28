const { rateLimit } = require("express-rate-limit");

const createLimiter = (options) =>
  rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      message: "Too many requests. Please try again after some time.",
      success: false,
    },
    ...options,
  });

// Stops one IP address from flooding the API
const apiLimiter = createLimiter({ limit: 300 });

// Stops our mail account from being used to flood people with codes
const otpIpLimiter = createLimiter({ limit: 20 });
const otpEmailLimiter = createLimiter({ limit: 5, keyGenerator: (req) => String((req.user ?? req.signup).email).toLowerCase() });

module.exports = { createLimiter, apiLimiter, otpIpLimiter, otpEmailLimiter };
