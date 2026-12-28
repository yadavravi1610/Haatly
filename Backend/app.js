const express = require("express");
const compression = require("compression");
const cors = require("cors");
const helmet = require("helmet");
const HealthRoute = require("./routes/HealthRoute");
const ProductRoute = require("./routes/ProductRoute");
const { apiLimiter } = require("./middleware/RateLimiters");
const NotFound = require("./middleware/NotFound");
const ErrorHandler = require("./middleware/ErrorHandler");

// Kept apart from index.js so that tests can use the app without a port or a database
const app = express();

// Sites that may call this API (several: separate them with commas)
const allowedOrigins = (process.env.CORS_ORIGINS || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim());

app.use(helmet());
app.use(compression());
app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: "100kb" }));

app.use("/api/health", HealthRoute);
app.use("/api", apiLimiter);
app.use("/api/products", ProductRoute);

// These must stay after all the routes
app.use(NotFound);
app.use(ErrorHandler);

module.exports = app;
