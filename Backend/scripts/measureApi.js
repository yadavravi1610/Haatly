// Measures how fast the running server answers with the product list: npm run measure
// Run it on the server itself, so that no home network is part of the numbers. Every request
// comes from another pretend visitor, because the server limits how much one visitor may ask.
const http = require("http");
const { randomInt } = require("crypto");

const PORT = process.env.PORT || 5000;
const SECONDS = 10;
const agent = new http.Agent({ keepAlive: true, maxSockets: 100 });

const visitor = () => `10.${randomInt(256)}.${randomInt(256)}.${randomInt(256)}`;

const ask = () =>
  new Promise((resolve, reject) => {
    const start = performance.now();
    const headers = { "Accept-Encoding": "gzip", "X-Forwarded-For": visitor() };
    http.get({ host: "127.0.0.1", port: PORT, path: "/api/products", agent, headers }, (res) => {
      res.resume();
      res.on("end", () => resolve({ ms: performance.now() - start, ok: res.statusCode === 200 }));
      res.on("error", reject);
    }).on("error", reject);
  });

const measure = async (users) => {
  const times = [];
  let failed = 0;
  const end = performance.now() + SECONDS * 1000;
  const user = async () => {
    while (performance.now() < end) {
      const { ms, ok } = await ask().catch(() => ({ ok: false }));
      if (ok) times.push(ms);
      else failed += 1;
    }
  };
  await Promise.all(Array.from({ length: users }, user));
  times.sort((a, b) => a - b);
  const at = (part) => times[Math.floor((times.length - 1) * part)]?.toFixed(1);
  console.log(`${users} users: median ${at(0.5)} ms, p95 ${at(0.95)} ms, ${Math.round(times.length / SECONDS)} requests/s, ${failed} failed`);
};

const run = async () => {
  await Promise.all(Array.from({ length: 5 }, ask)); // warm up
  for (const users of [1, 20, 50]) await measure(users);
  agent.destroy();
};

run().catch((error) => {
  console.error("Not measured:", error.message);
  process.exitCode = 1;
});
