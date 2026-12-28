// Runs against a real MongoDB, because orders use transactions: npm run test:db
// It works in its own database, "Haatly_test", which is emptied and removed.
require("dotenv").config({ quiet: true });
process.env.JWT_SECRET = "only-for-tests-".repeat(4);
const mongoose = require("mongoose");
const request = require("supertest");
const app = require("../app");
const Order = require("../models/OrderModel");
const Otp = require("../models/OtpModel");
const Product = require("../models/ProductModel");
const User = require("../models/UserModel");
const { sendMail } = require("../services/mail");
const { createToken } = require("../services/tokens");

const TEST_DB = "Haatly_test";

// Firebase is replaced here: a test writes down what Firebase would say about the person
jest.mock("../services/firebase", () => ({ verifyToken: async (token) => JSON.parse(token) }));
// All requests of the tests come from one address
jest.mock("../middleware/RateLimiters", () => {
  const real = jest.requireActual("../middleware/RateLimiters");
  const open = (req, res, next) => next();
  return { ...real, apiLimiter: open, otpIpLimiter: open, authIpLimiter: open };
});
jest.mock("../services/mail", () => ({ sendMail: jest.fn() }));

const withToken = (token) => {
  const call = (method) => (path, body) => request(app)[method](`/api${path}`).set("Authorization", `Bearer ${token}`).send(body);
  return { get: call("get"), post: call("post"), patch: call("patch"), delete: call("delete") };
};
const auth = (path, body) => request(app).post(`/api/auth/${path}`).send(body);
let asha, ravi;

const home = { name: "Asha", mobile: "9876543210", address: "12", city: "Jaipur", pincode: "302001", state: "Rajasthan" };
const add = (title, price, stock) =>
  Product.create({ title, category: "test", description: "x", price, stock, thumbnail: "t.webp", images: ["1.webp"] });
const stockOf = async ({ id }) => (await Product.findById(id)).stock;
const quantities = (res) => res.body.items.map(({ title, quantity }) => [title, quantity]);

let pen, lamp, rare;

beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_DB_URL, { dbName: TEST_DB });
  await Promise.all([Product.init(), User.init(), Order.init(), Otp.init()]);
});
beforeEach(async () => {
  await Promise.all([Product.deleteMany(), User.deleteMany(), Order.deleteMany(), Otp.deleteMany()]);
  sendMail.mockReset();
  const users = await User.create([{ email: "asha@example.com", name: "Asha" }, { email: "ravi@example.com", name: "Ravi" }]);
  [asha, ravi] = users.map((user) => withToken(createToken(user)));
  [pen, lamp, rare] = await Promise.all([add("Pen", 100, 10), add("Lamp", 600, 5), add("Rare", 300, 1)]);
});
afterAll(async () => {
  if (mongoose.connection.name === TEST_DB) await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

const addressOf = async (user) => (await user.post("/addresses", home)).body.addresses.at(-1).id;

describe("Cart", () => {
  test("adds, joins, changes and removes products", async () => {
    expect((await asha.get("/cart")).body.items).toEqual([]);
    await asha.post("/cart", { items: [{ id: pen.id, quantity: 1 }] });
    const joined = await asha.post("/cart", { items: [{ id: pen.id, quantity: 2 }, { id: lamp.id, quantity: 1 }] });
    expect(quantities(joined)).toEqual([["Pen", 3], ["Lamp", 1]]);
    expect(joined.body.items[0]).toMatchObject({ id: pen.id, price: 100, stock: 10 });
    expect(quantities(await asha.patch(`/cart/${pen.id}`, { quantity: 5 }))).toEqual([["Pen", 5], ["Lamp", 1]]);
    expect(quantities(await asha.delete(`/cart/${pen.id}`))).toEqual([["Lamp", 1]]);
    expect((await asha.delete("/cart")).body.items).toEqual([]);
  });

  test("never holds more than the stock, and refuses what is sold out", async () => {
    expect(quantities(await asha.post("/cart", { items: [{ id: rare.id, quantity: 9 }] }))).toEqual([["Rare", 1]]);
    await Product.updateOne({ _id: pen.id }, { stock: 0 });
    expect((await asha.post("/cart", { items: [{ id: pen.id, quantity: 1 }] })).status).toBe(409);
  });

  test("shows today's price, not the price of the day it was added", async () => {
    await asha.post("/cart", { items: [{ id: pen.id, quantity: 1 }] });
    await Product.updateOne({ _id: pen.id }, { price: 150 });
    expect((await asha.get("/cart")).body.items[0].price).toBe(150);
  });

  test("loses nothing when a new user clicks twice at once", async () => {
    const answers = await Promise.all([pen, lamp, rare].map(({ id }) => asha.post("/cart", { items: [{ id, quantity: 1 }] })));
    expect(answers.map(({ status }) => status)).toEqual([200, 200, 200]);
    expect((await asha.get("/cart")).body.items).toHaveLength(3);
  });

  test("refuses requests that make no sense", async () => {
    const bad = [undefined, [], [{ id: "abc", quantity: 1 }], [{ id: { $ne: null }, quantity: 1 }], [{ id: pen.id, quantity: 0 }], [{ id: pen.id, quantity: 1.5 }], [{ id: pen.id, quantity: "2" }]];
    const answers = await Promise.all(bad.map((items) => asha.post("/cart", { items })));
    expect(answers.map(({ status }) => status)).toEqual(bad.map(() => 400));
    expect((await asha.patch(`/cart/${pen.id}`, { quantity: -1 })).status).toBe(400);
    expect((await asha.patch(`/cart/${pen.id}`, { quantity: 2 })).status).toBe(404);
  });
});

describe("Addresses", () => {
  test("saves and deletes an address, and explains a wrong one", async () => {
    const saved = await asha.post("/addresses", home);
    expect(saved.status).toBe(201);
    expect(saved.body.addresses[0]).toMatchObject({ ...home, country: "India" });
    const bad = await asha.post("/addresses", { ...home, pincode: "12" });
    expect([bad.status, bad.body.message]).toEqual([400, "Enter a 6-digit pincode"]);
    expect((await asha.delete(`/addresses/${saved.body.addresses[0].id}`)).body.addresses).toEqual([]);
  });
});

const PASSWORD = "Secret!1";
const sentCode = () => /[0-9]{6}/.exec(sendMail.mock.lastCall[0].text)[0];
const wrongCode = () => (sentCode() === "111111" ? "222222" : "111111");
const details = (email, code, extra) => ({ name: "Meera", email, password: PASSWORD, code, ...extra });
const register = async (email, extra) => {
  await auth("signup/otp", { email });
  return auth("signup", details(email, sentCode(), extra));
};
const login = (email, password = PASSWORD) => auth("login", { email, password });

describe("Signing up with an email", () => {
  test("the account exists only after the right code, and then opens with the password", async () => {
    const email = "s1@example.com";
    expect((await auth("signup/otp", { email: "S1@Example.com" })).body).toEqual({ success: true }); // the code is not in the answer
    expect(sendMail.mock.lastCall[0].to).toBe(email);
    const code = sentCode();
    expect((await auth("signup", details(email, wrongCode()))).body).toEqual({ message: "This code is not correct", success: false });
    expect(await User.exists({ email })).toBeNull();
    expect((await login(email)).status).toBe(401);

    const made = await auth("signup", details(email, code, { mobile: "9876543210" }));
    expect([made.status, made.body]).toEqual([201, { success: true }]); // not signed in yet
    const user = await User.findOne({ email }).select("+passwordHash");
    expect(user).toMatchObject({ name: "Meera", mobile: "9876543210", emailVerified: true });
    expect([...user.loginWith]).toEqual(["email"]);
    expect(user.passwordHash).toMatch(/^\$2b\$10\$/);

    const session = await login("S1@example.com ");
    expect(session.body.user).toEqual({ id: user.id, name: "Meera", email, image: "" });
    expect(session.headers["cache-control"]).toBe("no-store");
    expect((await withToken(session.body.token).get("/cart")).status).toBe(200);
  });

  test("after 5 wrong tries the right code is refused too", async () => {
    const email = "s2@example.com";
    await auth("signup/otp", { email });
    const tries = await Promise.all(Array.from({ length: 5 }, () => auth("signup", details(email, wrongCode()))));
    expect(tries.map(({ body }) => body.message)).toEqual(Array(5).fill("This code is not correct"));
    expect((await auth("signup", details(email, sentCode()))).body.message).toMatch(/no longer works/);
    expect(await User.exists({ email })).toBeNull();
  });

  test("a code works only for its own email, and not after 15 minutes", async () => {
    await auth("signup/otp", { email: "s3@example.com" });
    const code = sentCode();
    expect((await auth("signup", details("s4@example.com", code))).status).toBe(400);
    expect((await auth("password", { email: "s3@example.com", password: PASSWORD, code })).status).toBe(400);
    await Otp.updateOne({ email: "s3@example.com" }, { createdAt: new Date(Date.now() - 16 * 60 * 1000) });
    expect((await auth("signup", details("s3@example.com", code))).status).toBe(400);
  });

  test("a mistake in the form does not use up the code", async () => {
    const email = "s5@example.com";
    await auth("signup/otp", { email });
    const bad = [{ name: " " }, { name: undefined }, { password: "weak" }, { password: { $ne: "" } }, { password: `A!${"x".repeat(80)}` }, { mobile: "123" }, { code: "12345" }, { code: { $ne: "" } }];
    for (const mistake of bad) expect((await auth("signup", details(email, sentCode(), mistake))).status).toBe(400);
    expect((await auth("signup", details(email, sentCode()))).status).toBe(201);
  });

  test("an email with an account is refused before a code is sent", async () => {
    await register("s6@example.com");
    sendMail.mockClear();
    const res = await auth("signup/otp", { email: "s6@example.com" });
    expect([res.status, res.body.message]).toEqual([409, "This email already has an account. Sign in instead"]);
    expect(sendMail).not.toHaveBeenCalled();
  });

  test("two clicks at once make one account", async () => {
    const email = "s7@example.com";
    await auth("signup/otp", { email });
    const code = sentCode();
    const answers = await Promise.all([auth("signup", details(email, code)), auth("signup", details(email, code))]);
    expect(answers.filter(({ status }) => status === 201)).toHaveLength(1);
    expect(await User.countDocuments({ email })).toBe(1);
  });

  test("says so when the email cannot be sent, and keeps no code", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    sendMail.mockRejectedValue(new Error("no connection"));
    expect((await auth("signup/otp", { email: "s8@example.com" })).status).toBe(502);
    expect(await Otp.countDocuments()).toBe(0);
  });

  test("one email gets at most 5 codes in 15 minutes", async () => {
    const statuses = [];
    for (let i = 0; i < 6; i++) statuses.push((await auth("signup/otp", { email: "s9@example.com" })).status);
    expect(statuses).toEqual([200, 200, 200, 200, 200, 429]);
  });
});

describe("Signing in with a password", () => {
  test("wrong passwords and unknown emails get the same answer, and no code is asked for", async () => {
    await register("p1@example.com");
    sendMail.mockClear();
    const answers = [await login("p1@example.com", "Wrong!1"), await login("nobody@example.com"), await login("asha@example.com")];
    expect(answers.map(({ status, body }) => [status, body.message])).toEqual(Array(3).fill([401, "The email or password is not correct"]));
    expect((await login("p1@example.com", { $ne: "" })).status).toBe(400);
    expect((await login("p1@example.com")).status).toBe(200);
    expect(sendMail).not.toHaveBeenCalled();
  });

  test("after 10 wrong passwords the email has to wait", async () => {
    const statuses = [];
    for (let i = 0; i < 11; i++) statuses.push((await login("p2@example.com", "Wrong!1")).status);
    expect(statuses).toEqual([...Array(10).fill(401), 429]);
  });

  test("a deleted account is signed out at once", async () => {
    expect((await asha.get("/cart")).status).toBe(200);
    await User.deleteOne({ email: "asha@example.com" });
    expect((await asha.get("/cart")).status).toBe(401);
    expect((await asha.post("/addresses", home)).status).toBe(401);
  });
});

describe("Forgotten password", () => {
  test("the code sets a new password and signs out everywhere", async () => {
    const email = "f1@example.com";
    await register(email);
    const old = withToken((await login(email)).body.token);
    await auth("password/otp", { email });
    expect((await auth("password", { email, password: "New!pass", code: wrongCode() })).status).toBe(400);
    expect((await login(email)).status).toBe(200);
    expect((await auth("password", { email, password: "New!pass", code: sentCode() })).status).toBe(200);
    expect((await old.get("/cart")).status).toBe(401);
    expect((await login(email)).status).toBe(401);
    expect((await login(email, "New!pass")).status).toBe(200);
  });

  test("does not tell whether an email has an account", async () => {
    const res = await auth("password/otp", { email: "nobody@example.com" });
    expect([res.status, res.body]).toEqual([200, { success: true }]);
    expect(sendMail).not.toHaveBeenCalled();
  });
});

describe("Google and Facebook", () => {
  const visit = (way, uid, email, extra) =>
    auth("provider", { token: JSON.stringify({ uid, email, name: "Kabir", picture: "https://x.example/k.png", email_verified: way === "google", firebase: { sign_in_provider: `${way}.com` }, ...extra }) });

  test("the first Google visit makes the account and the next one opens the same", async () => {
    const first = await visit("google", "g1", "Kabir@example.com");
    expect(first.body.user).toMatchObject({ name: "Kabir", email: "kabir@example.com", image: "https://x.example/k.png" });
    await withToken(first.body.token).post("/cart", { items: [{ id: pen.id, quantity: 2 }] });
    const second = await visit("google", "g1", "kabir@example.com");
    expect(second.body.user.id).toBe(first.body.user.id);
    expect(quantities(await withToken(second.body.token).get("/cart"))).toEqual([["Pen", 2]]);
    expect([...(await User.findById(first.body.user.id)).loginWith]).toEqual(["google"]);
    expect(sendMail).not.toHaveBeenCalled();
  });

  test("an email account and a Google login with the same email are one account, in both orders", async () => {
    await register("g2@example.com");
    const byEmail = (await login("g2@example.com")).body.user.id;
    expect((await visit("google", "g2", "g2@example.com")).body.user.id).toBe(byEmail);
    expect([...(await User.findById(byEmail)).loginWith]).toEqual(["email", "google"]);

    const byGoogle = (await visit("google", "g3", "g3@example.com")).body.user.id;
    expect((await register("g3@example.com")).status).toBe(201);
    expect((await login("g3@example.com")).body.user.id).toBe(byGoogle);
  });

  test("two first visits at once make one account", async () => {
    const answers = await Promise.all([1, 2, 3].map(() => visit("google", "g4", "g4@example.com")));
    expect(answers.map(({ status }) => status)).toEqual([200, 200, 200]);
    expect(await User.countDocuments({ email: "g4@example.com" })).toBe(1);
  });

  test("Facebook opens its own account, but not another one with the same email", async () => {
    const first = await visit("facebook", "b1", "b1@example.com");
    expect((await visit("facebook", "b1", "b1@example.com")).body.user.id).toBe(first.body.user.id);
    await register("b2@example.com");
    const other = await visit("facebook", "b2", "b2@example.com");
    expect([other.status, other.body.token]).toEqual([409, undefined]);
    expect((await visit("facebook", "b3", undefined)).status).toBe(400);
  });

  test("the owner of an email takes it back from an unchecked Facebook login", async () => {
    const stranger = withToken((await visit("facebook", "b4", "b4@example.com")).body.token);
    expect((await register("b4@example.com")).status).toBe(201);
    expect((await stranger.get("/cart")).status).toBe(401);
    expect((await visit("facebook", "b4", "b4@example.com")).status).toBe(409);
    expect((await login("b4@example.com")).status).toBe(200);
  });

  test("an account made in Firebase with only a password is refused", async () => {
    const res = await visit("password", "x1", "x1@example.com", { firebase: { sign_in_provider: "password" } });
    expect([res.status, res.body.token]).toEqual([403, undefined]);
    expect(await User.exists({ email: "x1@example.com" })).toBeNull();
  });
});

describe("Orders", () => {
  test("orders the cart: takes the stock, empties the cart, keeps the price", async () => {
    const addressId = await addressOf(asha);
    await asha.post("/cart", { items: [{ id: pen.id, quantity: 2 }, { id: rare.id, quantity: 1 }] });
    const res = await asha.post("/orders", { addressId, paymentMethod: "cod", total: 500 });
    expect(res.status).toBe(201);
    expect(res.body.order).toMatchObject({ itemsTotal: 500, delivery: 0, total: 500, status: "placed", paymentStatus: "pending", address: { city: "Jaipur" } });
    expect(res.body.order.number).toMatch(/^ORD-\d+-\d{5}$/);
    expect([await stockOf(pen), await stockOf(rare)]).toEqual([8, 0]);
    expect((await asha.get("/cart")).body.items).toEqual([]);

    await Product.updateOne({ _id: pen.id }, { price: 999 });
    expect((await asha.get("/orders")).body.orders[0].items[0]).toMatchObject({ title: "Pen", price: 100, quantity: 2 });
  });

  test("buys one product now and leaves the cart alone", async () => {
    const addressId = await addressOf(asha);
    await asha.post("/cart", { items: [{ id: lamp.id, quantity: 1 }] });
    const res = await asha.post("/orders", { addressId, paymentMethod: "cod", items: [{ id: pen.id, quantity: 1 }], total: 140 });
    expect(res.body.order).toMatchObject({ itemsTotal: 100, delivery: 40, total: 140 });
    expect((await asha.get("/cart")).body.items).toHaveLength(1);
  });

  test("does not accept a price from the browser", async () => {
    const addressId = await addressOf(asha);
    const res = await asha.post("/orders", { addressId, paymentMethod: "cod", items: [{ id: lamp.id, quantity: 1, price: 1 }], total: 1 });
    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/price has changed/);
    expect(await stockOf(lamp)).toBe(5);
  });

  test("a failed order changes nothing", async () => {
    const addressId = await addressOf(asha);
    await asha.post("/cart", { items: [{ id: pen.id, quantity: 2 }] });
    jest.spyOn(console, "error").mockImplementation(() => {});
    const create = jest.spyOn(Order, "create").mockRejectedValue(new Error("disk full"));
    const res = await asha.post("/orders", { addressId, paymentMethod: "cod", total: 240 });
    create.mockRestore();
    expect(res.status).toBe(500);
    expect(await stockOf(pen)).toBe(10);
    expect((await asha.get("/cart")).body.items).toHaveLength(1);
    expect(await Order.countDocuments()).toBe(0);
  });

  test("two people cannot buy the last piece", async () => {
    const buy = async (user) => {
      const addressId = await addressOf(user);
      return () => user.post("/orders", { addressId, paymentMethod: "cod", items: [{ id: rare.id, quantity: 1 }], total: 340 });
    };
    const [first, second] = [await buy(asha), await buy(ravi)];
    const answers = await Promise.all([first(), second()]);
    expect(answers.map(({ status }) => status).sort()).toEqual([201, 409]);
    expect(await stockOf(rare)).toBe(0);
  });

  test("the same cart cannot be ordered twice at once", async () => {
    const addressId = await addressOf(asha);
    await asha.post("/cart", { items: [{ id: lamp.id, quantity: 1 }] });
    const order = () => asha.post("/orders", { addressId, paymentMethod: "cod", total: 600 });
    const answers = await Promise.all([order(), order()]);
    expect(answers.map(({ status }) => status).sort()).toEqual([201, 400]);
    expect(await stockOf(lamp)).toBe(4);
  });

  test("cancelling puts the stock back, but only once", async () => {
    const addressId = await addressOf(asha);
    const { order } = (await asha.post("/orders", { addressId, paymentMethod: "cod", items: [{ id: lamp.id, quantity: 2 }], total: 1200 })).body;
    expect(await stockOf(lamp)).toBe(3);
    const cancel = () => asha.patch(`/orders/${order.id}`, { status: "cancelled" });
    expect((await cancel()).body.order.status).toBe("cancelled");
    expect((await cancel()).status).toBe(404);
    expect(await stockOf(lamp)).toBe(5);
  });

  test("needs an address, a way to pay and something to order", async () => {
    const addressId = await addressOf(asha);
    const base = { addressId, paymentMethod: "cod", total: 0 };
    expect((await asha.post("/orders", base)).body.message).toBe("There is nothing to order");
    expect((await asha.post("/orders", { ...base, addressId: "x" })).body.message).toBe("Choose a delivery address");
    expect((await asha.post("/orders", { ...base, paymentMethod: "free" })).body.message).toBe("Choose how to pay");
    expect((await asha.patch("/orders/abc", { status: "cancelled" })).status).toBe(404);
    expect((await asha.patch("/orders/abc", { status: "paid" })).status).toBe(400);
  });
});

test("one user cannot see, use or change what belongs to another", async () => {
  const addressId = await addressOf(asha);
  await asha.post("/cart", { items: [{ id: pen.id, quantity: 1 }] });
  const { order } = (await asha.post("/orders", { addressId, paymentMethod: "cod", items: [{ id: lamp.id, quantity: 1 }], total: 600 })).body;

  expect((await ravi.get("/cart")).body.items).toEqual([]);
  expect((await ravi.get("/addresses")).body.addresses).toEqual([]);
  expect((await ravi.get("/orders")).body.orders).toEqual([]);
  expect((await ravi.patch(`/orders/${order.id}`, { status: "cancelled" })).status).toBe(404);
  await ravi.delete(`/addresses/${addressId}`);
  await addressOf(ravi);
  expect((await ravi.post("/orders", { addressId, paymentMethod: "cod", items: [{ id: pen.id, quantity: 1 }], total: 140 })).status).toBe(400);

  expect((await asha.get("/addresses")).body.addresses).toHaveLength(1);
  expect((await asha.get("/orders")).body.orders[0].status).toBe("placed");
});
