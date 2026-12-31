const request = require("supertest");
const express = require("express");
const app = require("../app");
const { isDbConnected } = require("../db/db");
const { createLimiter } = require("../middleware/RateLimiters");

jest.mock("../db/db", () => ({ isDbConnected: jest.fn() }));

describe("GET /api/health", () => {
  test("answers 200 while the database is connected", async () => {
    isDbConnected.mockReturnValue(true);
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true });
  });

  test("answers 503 while the database is disconnected", async () => {
    isDbConnected.mockReturnValue(false);
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(503);
    expect(res.body).toEqual({ success: false });
  });
});

describe("Errors", () => {
  test("an unknown route gives a JSON 404", async () => {
    const res = await request(app).get("/api/nothing-here");
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "Route not found", success: false });
  });

  test("broken JSON gives 400 without leaking details", async () => {
    const res = await request(app)
      .post("/api/health")
      .set("Content-Type", "application/json")
      .send("{broken");
    expect(res.status).toBe(400);
    expect(res.body).toEqual({ message: "Invalid request", success: false });
  });

  test("a body over the limit gives 413", async () => {
    const res = await request(app).post("/api/health").send({ data: "a".repeat(200 * 1024) });
    expect(res.status).toBe(413);
  });
});

describe("Security", () => {
  test("sends security headers and hides Express", async () => {
    const res = await request(app).get("/api/health");
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-powered-by"]).toBeUndefined();
  });

  test("allows the frontend's origin only", async () => {
    const allowed = await request(app).get("/api/health").set("Origin", "http://localhost:5173");
    expect(allowed.headers["access-control-allow-origin"]).toBe("http://localhost:5173");
    const other = await request(app).get("/api/health").set("Origin", "https://evil.example");
    expect(other.headers["access-control-allow-origin"]).toBeUndefined();
  });

  test("counts each visitor behind NGINX separately", async () => {
    const left = async (visitor) =>
      (await request(app).get("/api/nothing-here").set("X-Forwarded-For", visitor)).headers["ratelimit-remaining"];
    const [first, again, other] = [await left("203.0.113.1"), await left("203.0.113.1"), await left("203.0.113.2")].map(Number);
    expect(again).toBe(first - 1);
    expect(other).toBe(first);
  });

  test("limits requests from one IP address", async () => {
    const limited = express();
    limited.use(createLimiter({ limit: 2 }));
    limited.get("/", (req, res) => res.json({ success: true }));

    const statuses = [];
    for (let i = 0; i < 3; i++) statuses.push((await request(limited).get("/")).status);

    expect(statuses).toEqual([200, 200, 429]);
  });

  test("the API routes have a limit of 300 requests", async () => {
    const res = await request(app).get("/api/anything");
    expect(res.headers["ratelimit-limit"]).toBe("300");
  });
});
