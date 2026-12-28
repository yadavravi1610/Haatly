const request = require("supertest");
const app = require("../app");

beforeEach(() => jest.spyOn(console, "error").mockImplementation(() => {}));
afterEach(() => jest.restoreAllMocks());

const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
const now = Math.floor(Date.now() / 1000);
const claims = { iss: "https://securetoken.google.com/fir-d5c36", aud: "fir-d5c36", sub: "u1", user_id: "u1", iat: now, exp: now + 3600, auth_time: now };

// These run against the real Firebase check, not a stand-in
describe("Private routes", () => {
  test.each([
    ["get", "/api/account"], ["put", "/api/account"], ["post", "/api/account/otp"], ["post", "/api/account/verify"], ["post", "/api/account/confirm"], ["get", "/api/cart"], ["post", "/api/cart"], ["delete", "/api/cart"], ["patch", "/api/cart/1"], ["delete", "/api/cart/1"],
    ["get", "/api/addresses"], ["post", "/api/addresses"], ["delete", "/api/addresses/1"], ["get", "/api/orders"], ["post", "/api/orders"], ["patch", "/api/orders/1"],
  ])("%s %s needs a sign-in", async (method, path) => {
    const res = await request(app)[method](path);
    expect(res.status).toBe(401);
    expect(res.body).toEqual({ message: "Please sign in", success: false });
  });

  test.each([
    ["nonsense", "abc"],
    ["an unsigned token", `${encode({ alg: "none", typ: "JWT" })}.${encode(claims)}.`],
    ["a token signed by someone else", `${encode({ alg: "HS256", typ: "JWT" })}.${encode(claims)}.c2lnbmF0dXJl`],
  ])("refuse %s", async (name, token) => {
    const res = await request(app).get("/api/orders").set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Please sign in again");
    expect(res.headers["cache-control"]).toBe("no-store");
  });
});
