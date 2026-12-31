// Online payment against a real MongoDB and a pretend Razorpay: npm run test:db
// It works in its own database, "Haatly_test_pay", which is emptied and removed.
require("dotenv").config({ quiet: true });
process.env.JWT_SECRET = "only-for-tests-".repeat(4);
process.env.RAZORPAY_API_KEY = "rzp_test_key";
process.env.RAZORPAY_KEY_SECRET = "pretend-secret";
process.env.RAZORPAY_WEBHOOK_SECRET = "webhook-secret";
const { createHmac } = require("crypto");
const mongoose = require("mongoose");
const request = require("supertest");
const app = require("../app");
const Order = require("../models/OrderModel");
const Product = require("../models/ProductModel");
const User = require("../models/UserModel");
const { settleOpenPayments } = require("../services/payments");
const { createToken } = require("../services/tokens");

const TEST_DB = "Haatly_test_pay";
const HOUR = 60 * 60 * 1000;

// Razorpay, as far as our server uses it. Set "down" to make a kind of request fail.
let bank;
const answer = (status, data) => ({ ok: status < 400, status, json: async () => data });
const pretendRazorpay = async (url, { method, body }) => {
  const [, kind, id, action] = new URL(url).pathname.replace("/v1", "").split("/");
  const data = body && JSON.parse(body);
  if (bank.down && url.includes(bank.down)) return answer(500, { error: { description: "down" } });
  if (method === "POST" && kind === "orders") {
    const order = { id: `order_${bank.orders.length + 1}`, ...data };
    bank.orders.push(order);
    return answer(200, order);
  }
  if (kind === "orders") return answer(200, { items: bank.payments.filter(({ order_id: order }) => order === id) });
  const payment = bank.payments.find((entry) => entry.id === id);
  if (action === "capture") payment.status = "captured";
  if (action === "refund") {
    if (payment.status === "refunded") return answer(400, { error: { description: "refunded already" } });
    payment.status = "refunded";
    bank.refunds += 1;
  }
  return answer(200, payment);
};

const pay = ({ orderId, amount }, extra) => {
  const payment = { id: `pay_${bank.payments.length + 1}`, order_id: orderId, amount, currency: "INR", status: "captured", ...extra };
  bank.payments.push(payment);
  const signature = createHmac("sha256", "pretend-secret").update(`${orderId}|${payment.id}`).digest("hex");
  return { paymentId: payment.id, signature };
};

const withToken = (token) => {
  const call = (method) => (path, body) => request(app)[method](`/api${path}`).set("Authorization", `Bearer ${token}`).send(body);
  return { get: call("get"), post: call("post"), patch: call("patch") };
};
const home = { name: "Asha", mobile: "9876543210", address: "12", city: "Jaipur", pincode: "302001", state: "Rajasthan" };
const stockOf = async ({ id }) => (await Product.findById(id)).stock;
const orders = async (user) => (await user.get("/orders")).body.orders;

let asha, ravi, lamp, rare;

beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_DB_URL, { dbName: TEST_DB });
  await Promise.all([Product.init(), User.init(), Order.init()]);
});
beforeEach(async () => {
  bank = { orders: [], payments: [], refunds: 0, down: "" };
  jest.spyOn(global, "fetch").mockImplementation(pretendRazorpay);
  jest.spyOn(console, "error").mockImplementation(() => {});
  await Promise.all([Product.deleteMany(), User.deleteMany(), Order.deleteMany()]);
  const users = await User.create([{ email: "asha@example.com" }, { email: "ravi@example.com" }]);
  [asha, ravi] = users.map((user) => withToken(createToken(user)));
  const add = (title, price, stock) =>
    Product.create({ title, category: "test", description: "x", price, stock, thumbnail: "t.webp", images: ["1.webp"] });
  [lamp, rare] = await Promise.all([add("Lamp", 600, 5), add("Rare", 700, 1)]);
});
afterEach(() => jest.restoreAllMocks());
afterAll(async () => {
  if (mongoose.connection.name === TEST_DB) await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

const start = async (user, product, extra) => {
  const addressId = (await user.post("/addresses", home)).body.addresses.at(-1).id;
  const res = await user.post("/orders", {
    addressId, paymentMethod: "online", items: [{ id: product.id, quantity: 1 }], total: product.price, ...extra,
  });
  return { status: res.status, ...res.body };
};

test("an order counts only after it is paid", async () => {
  await asha.post("/cart", { items: [{ id: lamp.id, quantity: 2 }] });
  const { order, payment } = await start(asha, lamp, { items: undefined, total: 1200 });
  expect(payment).toEqual({ key: "rzp_test_key", orderId: "order_1", amount: 120000 });
  expect(bank.orders[0]).toMatchObject({ amount: 120000, currency: "INR", receipt: order.number });
  expect(await orders(asha)).toEqual([]);
  expect(await stockOf(lamp)).toBe(5);

  await asha.post("/cart", { items: [{ id: rare.id, quantity: 1 }] }); // added in another tab
  const res = await asha.post(`/orders/${order.id}/payment`, pay(payment));
  expect(res.body.order).toMatchObject({ status: "placed", paymentStatus: "paid", total: 1200 });
  expect(JSON.stringify(res.body)).not.toMatch(/pay_1|order_1|secret/);
  expect(await stockOf(lamp)).toBe(3);
  expect((await asha.get("/cart")).body.items.map(({ title }) => title)).toEqual(["Rare"]);
  expect(await orders(asha)).toHaveLength(1);
});

test("a made-up or borrowed signature changes nothing", async () => {
  const { order, payment } = await start(asha, lamp);
  const other = await start(asha, rare);
  const real = pay(other.payment);
  for (const body of [undefined, {}, { ...real, signature: "00" }, { ...real, signature: "f".repeat(64) }, real]) {
    expect((await asha.post(`/orders/${order.id}/payment`, body)).status).toBe(400);
  }
  expect((await ravi.post(`/orders/${order.id}/payment`, pay(payment))).status).toBe(404);
  expect((await asha.post("/orders/abc/payment", real)).status).toBe(404);
  expect(await orders(asha)).toEqual([]);
  expect(await stockOf(lamp)).toBe(5);
});

test("the signature is not enough when Razorpay knows no such payment", async () => {
  const { order, payment } = await start(asha, lamp);
  const failed = await asha.post(`/orders/${order.id}/payment`, pay(payment, { status: "failed" }));
  const tooLittle = await asha.post(`/orders/${order.id}/payment`, pay(payment, { amount: 100 }));
  expect([failed.body.order.status, tooLittle.body.order.status]).toEqual(["awaiting_payment", "awaiting_payment"]);
  expect(await stockOf(lamp)).toBe(5);
});

test("a payment that is only approved is collected", async () => {
  const { order, payment } = await start(asha, lamp);
  const res = await asha.post(`/orders/${order.id}/payment`, pay(payment, { status: "authorized" }));
  expect(res.body.order.paymentStatus).toBe("paid");
  expect(bank.payments[0].status).toBe("captured");
});

test("confirming the same payment many times counts once", async () => {
  const { order, payment } = await start(asha, lamp);
  const proof = pay(payment);
  const answers = await Promise.all([1, 2, 3].map(() => asha.post(`/orders/${order.id}/payment`, proof)));
  expect(answers.map(({ body }) => body.order.status)).toEqual(["placed", "placed", "placed"]);
  expect(await stockOf(lamp)).toBe(4);
});

test("when two people pay for the last piece, one gets the money back", async () => {
  const [first, second] = [await start(asha, rare), await start(ravi, rare)];
  const answers = await Promise.all([
    asha.post(`/orders/${first.order.id}/payment`, pay(first.payment)),
    ravi.post(`/orders/${second.order.id}/payment`, pay(second.payment)),
  ]);
  const results = answers.map(({ body: { order } }) => `${order.status} ${order.paymentStatus}`).sort();
  expect(results).toEqual(["cancelled refunded", "placed paid"]);
  expect([await stockOf(rare), bank.refunds]).toEqual([0, 1]);
});

test("cancelling a paid order refunds it once and puts the stock back", async () => {
  const { order, payment } = await start(asha, lamp);
  await asha.post(`/orders/${order.id}/payment`, pay(payment));
  const cancel = () => asha.patch(`/orders/${order.id}`, { status: "cancelled" });
  const answers = await Promise.all([cancel(), cancel()]);
  expect(answers.map(({ status }) => status).sort()).toEqual([200, 404]);
  expect((await orders(asha))[0]).toMatchObject({ status: "cancelled", paymentStatus: "refunded" });
  expect([await stockOf(lamp), bank.refunds]).toEqual([5, 1]);
});

test("a refund that fails is tried again later, and never paid twice", async () => {
  const { order, payment } = await start(asha, lamp);
  await asha.post(`/orders/${order.id}/payment`, pay(payment));
  bank.down = "/payments/";
  const res = await asha.patch(`/orders/${order.id}`, { status: "returned" });
  expect(res.body.order).toMatchObject({ status: "returned", paymentStatus: "refund_due" });
  bank.down = "";
  await settleOpenPayments();
  expect((await orders(asha))[0].paymentStatus).toBe("refunded");
  await Order.updateOne({ _id: order.id }, { paymentStatus: "refund_due" }); // our server stopped before saving it
  await settleOpenPayments();
  expect((await orders(asha))[0].paymentStatus).toBe("refunded");
  expect(bank.refunds).toBe(1);
});

test("someone who paid and closed the page still gets the order", async () => {
  const { payment } = await start(asha, lamp);
  await start(ravi, lamp); // never paid
  pay(payment);
  await settleOpenPayments(Date.now() + HOUR);
  expect((await orders(asha))[0]).toMatchObject({ status: "placed", paymentStatus: "paid" });
  expect(await orders(ravi)).toEqual([]);
  expect(await stockOf(lamp)).toBe(4);
});

test("no order is kept when Razorpay does not answer", async () => {
  bank.down = "/orders";
  expect((await start(asha, lamp)).status).toBe(500);
  expect(await Order.countDocuments()).toBe(0);
});

describe("The webhook", () => {
  const send = (data, secret = "webhook-secret") => {
    const text = JSON.stringify(data);
    return request(app).post("/api/webhooks/razorpay").set("Content-Type", "application/json")
      .set("X-Razorpay-Signature", createHmac("sha256", secret).update(text).digest("hex")).send(text);
  };
  const paid = (orderId) => ({ event: "payment.captured", payload: { payment: { entity: { order_id: orderId } } } });

  test("finishes the order of someone who closed the page, once", async () => {
    const { payment } = await start(asha, lamp);
    pay(payment);
    const answers = await Promise.all([send(paid(payment.orderId)), send(paid(payment.orderId))]);
    expect(answers.map(({ status }) => status)).toEqual([200, 200]);
    expect((await orders(asha))[0].paymentStatus).toBe("paid");
    expect(await stockOf(lamp)).toBe(4);
  });

  test("believes only Razorpay, and accepts messages about other things", async () => {
    const { payment } = await start(asha, lamp);
    pay(payment);
    expect((await send(paid(payment.orderId), "guess")).status).toBe(400);
    expect((await request(app).post("/api/webhooks/razorpay").send(paid(payment.orderId))).status).toBe(400);
    expect(await orders(asha)).toEqual([]);
    expect((await send({ event: "refund.processed", payload: {} })).status).toBe(200);
    expect((await send(paid("order_unknown"))).status).toBe(200);
  });
});
