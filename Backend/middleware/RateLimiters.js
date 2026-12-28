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

module.exports = { createLimiter, apiLimiter };
