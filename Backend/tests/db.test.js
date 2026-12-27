const mongoose = require("mongoose");
const { dbToConnect, isDbConnected } = require("../db/db");

beforeEach(() => {
  jest.spyOn(console, "log").mockImplementation(() => {});
  jest.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

test("is not connected before connecting", () => {
  expect(isDbConnected()).toBe(false);
});

test("tries again after 5 seconds when the connection fails", async () => {
  jest.useFakeTimers();
  const connect = jest
    .spyOn(mongoose, "connect")
    .mockRejectedValueOnce(new Error("no network"))
    .mockResolvedValueOnce();

  const done = dbToConnect();
  await jest.advanceTimersByTimeAsync(4999);
  expect(connect).toHaveBeenCalledTimes(1);
  await jest.advanceTimersByTimeAsync(1);
  await done;
  expect(connect).toHaveBeenCalledTimes(2);
});
