const express = require("express");
const request = require("supertest");
const ErrorHandler = require("../middleware/ErrorHandler");

test("a server error is logged, and its details are not sent to the user", async () => {
  const log = jest.spyOn(console, "error").mockImplementation(() => {});
  const app = express();
  app.get("/", () => {
    throw new Error("secret database detail");
  });
  app.use(ErrorHandler);

  const res = await request(app).get("/");

  expect(res.status).toBe(500);
  expect(res.body).toEqual({ message: "Internal Server Error", success: false });
  expect(log).toHaveBeenCalled();
  log.mockRestore();
});
