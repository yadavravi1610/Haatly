const request = require("supertest");
const app = require("../app");
const Product = require("../models/ProductModel");
const { seedProducts } = require("../scripts/seedProducts");

const sample = {
  id: 7,
  title: "Red Lipstick",
  category: "beauty",
  description: "A classic red",
  price: 12.99,
  discountPercentage: 10,
  rating: 4.4,
  stock: 9,
  thumbnail: "https://cdn.example/small.webp",
  images: ["https://cdn.example/1.webp"],
  reviews: [{ rating: 5, comment: "Nice", reviewerName: "Asha", reviewerEmail: "asha@example.com", date: "2025-04-30T09:41:02.053Z" }],
  meta: { qrCode: "https://cdn.example/qr.png" },
};
const product = (extra) => new Product({ ...sample, price: 1104, ...extra });

// Stands in for a Mongoose query: it can be chained, and gives the result when awaited
const query = (result) => {
  const chain = { select: jest.fn(() => chain), sort: jest.fn(() => chain), then: (...args) => Promise.resolve(result).then(...args) };
  return chain;
};

afterEach(() => jest.restoreAllMocks());

describe("GET /api/products", () => {
  test("sends all products with only the fields a card needs", async () => {
    const find = query([product()]);
    jest.spyOn(Product, "find").mockReturnValue(find);
    const res = await request(app).get("/api/products");
    expect(res.status).toBe(200);
    expect(res.body.products).toHaveLength(1);
    expect(res.body.products[0]).toMatchObject({ title: "Red Lipstick", price: 1104 });
    expect(res.headers["cache-control"]).toBe("public, max-age=60");
    const fields = find.select.mock.calls[0][0].split(" ");
    expect(fields).toEqual(expect.arrayContaining(["title", "category", "price", "stock", "thumbnail"]));
    expect(fields).not.toContain("reviews");
  });

  test("answers 500 without details when the database fails", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    jest.spyOn(Product, "find").mockImplementation(() => { throw new Error("secret host name"); });
    const res = await request(app).get("/api/products");
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ message: "Internal Server Error", success: false });
  });
});

describe("GET /api/products/:id", () => {
  test("sends one product with its images and reviews", async () => {
    const saved = product();
    jest.spyOn(Product, "findById").mockResolvedValue(saved);
    const res = await request(app).get(`/api/products/${saved.id}`);
    expect(res.status).toBe(200);
    expect(res.body.product).toMatchObject({ id: saved.id, images: sample.images, reviews: [{ comment: "Nice" }] });
    expect(res.body.product._id).toBeUndefined();
  });

  test("answers 404 for an id that does not exist", async () => {
    jest.spyOn(Product, "findById").mockResolvedValue(null);
    const res = await request(app).get("/api/products/64b000000000000000000000");
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: "Product not found", success: false });
  });

  test("answers 404 for an id that is not valid, without asking the database", async () => {
    const findById = jest.spyOn(Product, "findById");
    const res = await request(app).get("/api/products/abc");
    expect(res.status).toBe(404);
    expect(findById).not.toHaveBeenCalled();
  });
});

describe("Product model", () => {
  test("accepts a normal product, and one without a brand", async () => {
    await expect(product().validate()).resolves.toBeUndefined();
    expect(product().brand).toBe("");
  });

  test.each([
    ["no title", { title: "" }],
    ["a price in paise", { price: 10.5 }],
    ["a free product", { price: 0 }],
    ["a negative stock", { stock: -1 }],
    ["no images", { images: [] }],
    ["a rating over 5", { rating: 6 }],
  ])("refuses %s", async (name, extra) => {
    await expect(product(extra).validate()).rejects.toThrow("validation failed");
  });
});

describe("Seeding", () => {
  const seed = (saved) => {
    jest.spyOn(global, "fetch").mockResolvedValue({ ok: true, json: async () => ({ products: [sample, { ...sample, category: "gifts" }] }) });
    jest.spyOn(Product, "init").mockResolvedValue();
    jest.spyOn(Product, "find").mockReturnValue(query(saved));
    jest.spyOn(Product, "countDocuments").mockResolvedValue(2);
    return jest.spyOn(Product, "insertMany").mockResolvedValue();
  };

  test("adds products in rupees, without the fields we do not use", async () => {
    const insertMany = seed([]);
    expect(await seedProducts()).toEqual({ added: 2, total: 2 });
    const added = insertMany.mock.calls[0][0][0].toJSON();
    expect(added.price).toBe(1104);
    expect(JSON.stringify(added)).not.toMatch(/qrCode|reviewerEmail/);
  });

  test("leaves products alone that are already saved", async () => {
    const insertMany = seed([product({ price: 999 })]);
    expect((await seedProducts()).added).toBe(1);
    expect(insertMany.mock.calls[0][0][0].category).toBe("gifts");
  });

  test("adds nothing when the source does not answer", async () => {
    const insertMany = seed([]);
    global.fetch.mockResolvedValue({ ok: false, status: 503 });
    await expect(seedProducts()).rejects.toThrow("503");
    expect(insertMany).not.toHaveBeenCalled();
  });
});
