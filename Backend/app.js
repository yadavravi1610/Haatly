const express = require("express");
const compression = require("compression");
const cors = require("cors");
const helmet = require("helmet");
const AccountRoute = require("./routes/AccountRoute");
const AddressRoute = require("./routes/AddressRoute");
const CartRoute = require("./routes/CartRoute");
const HealthRoute = require("./routes/HealthRoute");
const OrderRoute = require("./routes/OrderRoute");
const ProductRoute = require("./routes/ProductRoute");
const SignupRoute = require("./routes/SignupRoute");
const { apiLimiter } = require("./middleware/RateLimiters");
const RequireAuth = require("./middleware/RequireAuth");
const { RequireVerifiedEmail } = require("./middleware/RequireVerifiedEmail");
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
app.use("/api/signup", SignupRoute);

// Everything here belongs to one user, so it needs a valid sign-in and a real email
app.use("/api/account", RequireAuth, AccountRoute);
app.use("/api/addresses", RequireAuth, RequireVerifiedEmail, AddressRoute);
app.use("/api/cart", RequireAuth, RequireVerifiedEmail, CartRoute);
app.use("/api/orders", RequireAuth, RequireVerifiedEmail, OrderRoute);

// These must stay after all the routes
app.use(NotFound);
app.use(ErrorHandler);

module.exports = app;
