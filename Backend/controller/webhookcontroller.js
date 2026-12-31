const Order = require("../models/OrderModel");
const { settleOrder } = require("../services/payments");
const { isWebhookValid } = require("../services/razorpay");
const HttpError = require("../utils/HttpError");

// Razorpay calls this when somebody has paid, even if they closed the page. The message only
// says which order to look at: settleOrder asks Razorpay itself. After an error, Razorpay
// sends the message again.
const razorpayWebhook = async (req, res) => {
  if (!isWebhookValid(req.body, req.get("X-Razorpay-Signature"))) throw new HttpError(400, "Invalid signature");
  const { payload } = JSON.parse(req.body);
  const razorpayOrderId = payload?.payment?.entity?.order_id;
  const order = typeof razorpayOrderId === "string" && await Order.findOne({ razorpayOrderId });
  if (order) await settleOrder(order);
  res.json({ success: true });
};

module.exports = { razorpayWebhook };
