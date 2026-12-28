process.env.JWT_SECRET = "only-for-tests-".repeat(4);
const jwt = require("jsonwebtoken");
const request = require("supertest");
const app = require("../app");

beforeEach(() => jest.spyOn(console, "error").mockImplementation(() => {}));
afterEach(() => jest.restoreAllMocks());

const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
const claims = { sub: "u1", version: 0, exp: Math.floor(Date.now() / 1000) + 3600 };
const signed = (secret, options) => jwt.sign({ version: 0 }, secret, { subject: "u1", ...options });

describe("Private routes", () => {
  test.each([
    ["get", "/api/cart"], ["post", "/api/cart"], ["delete", "/api/cart"], ["patch", "/api/cart/1"], ["delete", "/api/cart/1"],
    ["get", "/api/addresses"], ["post", "/api/addresses"], ["delete", "/api/addresses/1"], ["get", "/api/orders"], ["post", "/api/orders"], ["patch", "/api/orders/1"],
  ])("%s %s needs a sign-in", async (method, path) => {
    const res = await request(app)[method](path);
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ message: "Please sign in", success: false });
  });

  test.each([
    ["nonsense", "abc"],
    ["an unsigned token", `${encode({ alg: "none", typ: "JWT" })}.${encode(claims)}.`],
    ["a token signed with another secret", signed("another-secret-".repeat(4), { expiresIn: "1h" })],
    ["a token that is too old", signed(process.env.JWT_SECRET, { expiresIn: "-1s" })],
    ["a token signed in another way", signed(process.env.JWT_SECRET, { expiresIn: "1h", algorithm: "HS512" })],
  ])("refuse %s", async (name, token) => {
    const res = await request(app).get("/api/orders").set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Please sign in again");
    expect(res.headers["cache-control"]).toBe("no-store");
  });
});

describe("Google and Facebook", () => {
  // This runs against the real Firebase check, not a stand-in
  test("a token that Firebase did not sign is refused", async () => {
    const now = Math.floor(Date.now() / 1000);
    const person = { iss: "https://securetoken.google.com/fir-d5c36", aud: "fir-d5c36", sub: "u1", iat: now, exp: now + 3600, auth_time: now, email: "a@example.com", email_verified: true, firebase: { sign_in_provider: "google.com" } };
    const forged = [`${encode({ alg: "none", typ: "JWT" })}.${encode(person)}.`, jwt.sign(person, "x".repeat(32)), "abc", ""];
    for (const token of forged) {
      const res = await request(app).post("/api/auth/provider").send({ token });
      expect(res.status).toBe(401);
      expect(res.body.token).toBeUndefined();
    }
  });
});

describe("Wrong requests", () => {
  test.each([undefined, "", "asha", "a@b", "a@x.com,b@y.com", "a,b@x.com", "<a@x.com>", "a@x.com\nBcc: b@y.com", { $ne: "" }])("refuses the email %j", async (email) => {
    const res = await request(app).post("/api/auth/login").send({ email, password: "Secret!1" });
    expect([res.status, res.body.message]).toEqual([400, "Enter a valid email address"]);
  });
});
