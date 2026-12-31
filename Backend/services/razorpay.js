const { createHmac, timingSafeEqual } = require("crypto");

const API = "https://api.razorpay.com/v1";

const isReady = () => Boolean(process.env.RAZORPAY_API_KEY && process.env.RAZORPAY_KEY_SECRET);

const call = async (method, path, body) => {
  if (!isReady()) throw new Error("Add RAZORPAY_API_KEY and RAZORPAY_KEY_SECRET to Backend/.env");
  const login = Buffer.from(`${process.env.RAZORPAY_API_KEY}:${process.env.RAZORPAY_KEY_SECRET}`).toString("base64");
  const response = await fetch(`${API}${path}`, {
    method,
    headers: { Authorization: `Basic ${login}`, "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`Razorpay: ${data.error?.description ?? response.status}`);
  return data;
};

// Razorpay counts in paise, we count in whole rupees
const toPaise = (rupees) => rupees * 100;

const createPayment = ({ total, number }) =>
  call("POST", "/orders", { amount: toPaise(total), currency: "INR", receipt: number });

// The payment that covers the order, or undefined while nobody has paid. A payment that the
// bank has only approved is collected here.
const findPayment = async ({ razorpayOrderId, total }) => {
  const { items } = await call("GET", `/orders/${razorpayOrderId}/payments`);
  const right = items.filter(({ amount, currency }) => amount === toPaise(total) && currency === "INR");
  const captured = right.find(({ status }) => status === "captured");
  if (captured) return captured;
  const approved = right.find(({ status }) => status === "authorized");
  return approved && call("POST", `/payments/${approved.id}/capture`, { amount: toPaise(total), currency: "INR" });
};

// Gives all the money back. Fine to call again: Razorpay never refunds more than was paid.
const refundPayment = async (paymentId) => {
  try {
    await call("POST", `/payments/${paymentId}/refund`, {});
  } catch (error) {
    const { status } = await call("GET", `/payments/${paymentId}`);
    if (status !== "refunded") throw error;
  }
};

// Only Razorpay and this server know the secrets, so nobody else can make these signatures
const isSigned = (text, signature, secret) => {
  const right = createHmac("sha256", secret).update(text).digest();
  const given = Buffer.from(String(signature), "hex");
  return given.length === right.length && timingSafeEqual(given, right);
};
const isSignatureValid = ({ razorpayOrderId, paymentId, signature }) =>
  isSigned(`${razorpayOrderId}|${paymentId}`, signature, process.env.RAZORPAY_KEY_SECRET);
const isWebhookValid = (body, signature) => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  return Boolean(secret) && Buffer.isBuffer(body) && isSigned(body, signature, secret);
};

module.exports = { isReady, toPaise, createPayment, findPayment, refundPayment, isSignatureValid, isWebhookValid };
