// Runs against a real MongoDB, because orders use transactions: npm run test:db
// It works in its own database, "Haatly_test", which is emptied and removed.
require("dotenv").config({ quiet: true });
const mongoose = require("mongoose");
const request = require("supertest");
const app = require("../app");
const Order = require("../models/OrderModel");
const Otp = require("../models/OtpModel");
const Product = require("../models/ProductModel");
const User = require("../models/UserModel");
const { sendMail } = require("../services/mail");

const TEST_DB = "Haatly_test";

// Firebase is replaced here: the token "asha" belongs to the user "asha", who came with Google.
// A token that starts with "new" belongs to someone who signed up with an email and a password.
jest.mock("../services/firebase", () => ({
  verifyToken: async (token) => ({
    uid: token,
    email: `${token}@example.com`,
    email_verified: false,
    firebase: { sign_in_provider: token.startsWith("new") ? "password" : "google.com" },
  }),
}));
jest.mock("../services/mail", () => ({ sendMail: jest.fn() }));

const as = (user) => {
  const call = (method) => (path, body) => request(app)[method](`/api${path}`).set("Authorization", `Bearer ${user}`).send(body);
  return { get: call("get"), post: call("post"), put: call("put"), patch: call("patch"), delete: call("delete") };
};
const asha = as("asha");
const ravi = as("ravi");

const home = { name: "Asha", mobile: "9876543210", address: "12", city: "Jaipur", pincode: "302001", state: "Rajasthan" };
const add = (title, price, stock) =>
  Product.create({ title, category: "test", description: "x", price, stock, thumbnail: "t.webp", images: ["1.webp"] });
const stockOf = async ({ id }) => (await Product.findById(id)).stock;
const quantities = (res) => res.body.items.map(({ title, quantity }) => [title, quantity]);

let pen, lamp, rare;

beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_DB_URL, { dbName: TEST_DB });
  await Promise.all([Product.init(), User.init(), Order.init()]);
});
beforeEach(async () => {
  await Promise.all([Product.deleteMany(), User.deleteMany(), Order.deleteMany(), Otp.deleteMany()]);
  sendMail.mockReset();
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

describe("Account and addresses", () => {
  test("saves the name and mobile number", async () => {
    expect((await asha.put("/account", { name: "Asha", mobile: "9876543210" })).status).toBe(200);
    expect(await User.findById("asha")).toMatchObject({ name: "Asha", mobile: "9876543210", email: "asha@example.com" });
    const bad = await asha.put("/account", { mobile: "123" });
    expect([bad.status, bad.body.message]).toEqual([400, "Enter a 10-digit mobile number"]);
  });

  test("saves and deletes an address, and explains a wrong one", async () => {
    const saved = await asha.post("/addresses", home);
    expect(saved.status).toBe(201);
    expect(saved.body.addresses[0]).toMatchObject({ ...home, country: "India" });
    const bad = await asha.post("/addresses", { ...home, pincode: "12" });
    expect([bad.status, bad.body.message]).toEqual([400, "Enter a 6-digit pincode"]);
    expect((await asha.delete(`/addresses/${saved.body.addresses[0].id}`)).body.addresses).toEqual([]);
  });
});

describe("Email code", () => {
  const sentCode = () => /[0-9]{6}/.exec(sendMail.mock.lastCall[0].text)[0];
  const wrongCode = () => (sentCode() === "111111" ? "222222" : "111111");
  const verify = (user, code) => user.post("/account/verify", { code });

  test("a made-up email gets nothing until its code is entered", async () => {
    const user = as("new1");
    expect((await user.get("/account")).body.verified).toBe(false);
    const closed = await Promise.all([
      user.get("/cart"), user.post("/cart", { items: [{ id: pen.id, quantity: 1 }] }), user.get("/addresses"),
      user.get("/orders"), user.post("/orders", {}), user.put("/account", { name: "Fake" }),
    ]);
    expect(closed.map(({ status }) => status)).toEqual(closed.map(() => 403));
    expect(await User.countDocuments()).toBe(0);

    expect((await user.post("/account/otp")).body).toEqual({ success: true }); // the code is not in the answer
    expect(sendMail.mock.lastCall[0].to).toBe("new1@example.com");
    expect((await verify(user, sentCode())).status).toBe(200);
    expect((await user.get("/account")).body.verified).toBe(true);
    expect((await user.get("/cart")).status).toBe(200);
  });

  test("a wrong code is refused, and after 5 tries the right one is too", async () => {
    const user = as("new2");
    await user.post("/account/otp");
    const tries = await Promise.all(Array.from({ length: 5 }, () => verify(user, wrongCode())));
    expect(tries.map(({ body }) => body.message)).toEqual(Array(5).fill("This code is not correct"));
    expect((await verify(user, sentCode())).body.message).toMatch(/no longer works/);
    await user.post("/account/otp");
    expect((await verify(user, sentCode())).status).toBe(200);
  });

  test("a code works once, for its own account, and not after 15 minutes", async () => {
    const user = as("new3");
    await user.post("/account/otp");
    const code = sentCode();
    expect((await verify(as("new4"), code)).status).toBe(400);
    await Otp.updateOne({ _id: "new3" }, { createdAt: new Date(Date.now() - 16 * 60 * 1000) });
    expect((await verify(user, code)).status).toBe(400);
    await user.post("/account/otp");
    const fresh = sentCode();
    expect((await verify(user, fresh)).status).toBe(200);
    expect((await verify(user, fresh)).status).toBe(400);
  });

  test("refuses anything that is not 6 digits", async () => {
    const user = as("new5");
    const answers = await Promise.all([undefined, "", "12345", 123456, { $ne: "" }].map((code) => verify(user, code)));
    expect(answers.map(({ status }) => status)).toEqual([400, 400, 400, 400, 400]);
  });

  test("says so when the email cannot be sent, and keeps no code", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    sendMail.mockRejectedValue(new Error("no connection"));
    expect((await as("new6").post("/account/otp")).status).toBe(502);
    expect(await Otp.countDocuments()).toBe(0);
  });

  test("one email gets at most 5 codes in 15 minutes", async () => {
    const statuses = [];
    for (let i = 0; i < 6; i++) statuses.push((await as("new7").post("/account/otp")).status);
    expect(statuses).toEqual([200, 200, 200, 200, 200, 429]);
  });

  test("Google users need no code", async () => {
    expect((await asha.get("/account")).body.verified).toBe(true);
  });
});

describe("Sign-up code, before the account exists", () => {
  const post = (path, body) => request(app).post(`/api/signup/${path}`).send(body);
  const sentCode = () => /[0-9]{6}/.exec(sendMail.mock.lastCall[0].text)[0];
  const ticketFor = async (email) => {
    await post("otp", { email });
    return (await post("verify", { email, code: sentCode() })).body.ticket;
  };

  test("the code gives a ticket, and the ticket opens the new account once", async () => {
    const ticket = await ticketFor("New11@Example.com"); // capital letters make no difference
    expect(sendMail.mock.lastCall[0].to).toBe("new11@example.com");
    expect(await User.countDocuments()).toBe(0);
    const user = as("new11");
    expect((await user.get("/cart")).status).toBe(403);
    expect((await user.post("/account/confirm", { ticket })).status).toBe(200);
    expect((await user.get("/cart")).status).toBe(200);
    expect((await user.post("/account/confirm", { ticket })).status).toBe(400);
  });

  test("a ticket does not work for another email, and a wrong or missing one is refused", async () => {
    const ticket = await ticketFor("new12@example.com");
    expect((await as("new13").post("/account/confirm", { ticket })).status).toBe(400);
    for (const wrong of [undefined, "", "abc", { $ne: "" }]) {
      expect((await as("new12").post("/account/confirm", { ticket: wrong })).status).toBe(400);
    }
    expect((await as("new12").get("/account")).body.verified).toBe(false);
  });

  test("a wrong code gives no ticket", async () => {
    await post("otp", { email: "new14@example.com" });
    const answer = await post("verify", { email: "new14@example.com", code: sentCode() === "111111" ? "222222" : "111111" });
    expect(answer.status).toBe(400);
    expect(answer.body.ticket).toBeUndefined();
  });

  test("sends only to one plain address, and at most 5 times", async () => {
    for (const email of [undefined, "", "asha", "a@b", "a@x.com,b@y.com", "a,b@x.com", "<a@x.com>", "a@x.com\nBcc: b@y.com", { $ne: "" }]) {
      expect((await post("otp", { email })).status).toBe(400);
    }
    expect(sendMail).not.toHaveBeenCalled();
    const statuses = [];
    for (let i = 0; i < 6; i++) statuses.push((await post("otp", { email: "new15@example.com" })).status);
    expect(statuses).toEqual([200, 200, 200, 200, 200, 429]);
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
