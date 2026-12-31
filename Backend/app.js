const express = require("express");
const compression = require("compression");
const cors = require("cors");
const helmet = require("helmet");
const AddressRoute = require("./routes/AddressRoute");
const AuthRoute = require("./routes/AuthRoute");
const CartRoute = require("./routes/CartRoute");
const HealthRoute = require("./routes/HealthRoute");
const OrderRoute = require("./routes/OrderRoute");
const ProductRoute = require("./routes/ProductRoute");
const { razorpayWebhook } = require("./controller/webhookcontroller");
const { apiLimiter } = require("./middleware/RateLimiters");
const RequireAuth = require("./middleware/RequireAuth");
const NotFound = require("./middleware/NotFound");
const ErrorHandler = require("./middleware/ErrorHandler");

// Kept apart from index.js so that tests can use the app without a port or a database
const app = express();

// Sites that may call this API (several: separate them with commas)
const allowedOrigins = (process.env.CORS_ORIGINS || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim());

// NGINX runs on the same server and passes on the address of the visitor. Without this, the
// limits would count all visitors as one. Nobody else is believed.
app.set("trust proxy", "loopback");

app.use(helmet());
app.use(compression());
app.use(cors({ origin: allowedOrigins }));
// Before express.json, because the signature is made over the exact text that was sent
app.post("/api/webhooks/razorpay", express.raw({ type: "application/json", limit: "1mb" }), razorpayWebhook);

app.use(express.json({ limit: "100kb" }));

app.use("/api/health", HealthRoute);
app.use("/api", apiLimiter);
app.use("/api/products", ProductRoute);
app.use("/api/auth", AuthRoute);

// Everything here belongs to one user, so it needs a valid sign-in
app.use("/api/addresses", RequireAuth, AddressRoute);
app.use("/api/cart", RequireAuth, CartRoute);
app.use("/api/orders", RequireAuth, OrderRoute);

// These must stay after all the routes
app.use(NotFound);
app.use(ErrorHandler);

module.exports = app;
