const request = require("supertest");
const app = require("../app");
const { v2: cloudinary } = require("cloudinary");
const Order = require("../models/OrderModel");
const Product = require("../models/ProductModel");
const { moveImages } = require("../scripts/moveImages");
const { getCatalogue, forgetCatalogue, KEEP_MS } = require("../services/catalogue");
const { seedProducts } = require("../scripts/seedProducts");

const sample = {
  id: 7,
  title: "Red Lipstick",
  category: "beauty",
  description: "A classic red",
  price: 1104,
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

afterEach(() => {
  jest.restoreAllMocks();
  forgetCatalogue();
});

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

  test("many requests at once ask the database once, and again after some seconds", async () => {
    const find = jest.spyOn(Product, "find").mockImplementation(() => query([product()]));
    const answers = await Promise.all(Array.from({ length: 5 }, () => request(app).get("/api/products")));
    expect(answers.map(({ body }) => body.products.length)).toEqual([1, 1, 1, 1, 1]);
    expect(find).toHaveBeenCalledTimes(1);
    await getCatalogue(Date.now() + KEEP_MS + 1);
    expect(find).toHaveBeenCalledTimes(2);
  });

  test("an error is not kept", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    const find = jest.spyOn(Product, "find").mockImplementationOnce(() => { throw new Error("no answer"); });
    find.mockImplementation(() => query([product()]));
    const statuses = [];
    for (let i = 0; i < 2; i++) statuses.push((await request(app).get("/api/products")).status);
    expect(statuses).toEqual([500, 200]);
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
    jest.spyOn(Product, "init").mockResolvedValue();
    jest.spyOn(Product, "find").mockReturnValue(query(saved));
    jest.spyOn(Product, "countDocuments").mockResolvedValue(2);
    return jest.spyOn(Product, "insertMany").mockResolvedValue();
  };
  const list = [sample, { ...sample, category: "gifts" }];

  test("adds products without the fields we do not use", async () => {
    const insertMany = seed([]);
    expect(await seedProducts(list)).toEqual({ added: 2, total: 2 });
    const added = insertMany.mock.calls[0][0][0].toJSON();
    expect(added.price).toBe(1104);
    expect(JSON.stringify(added)).not.toMatch(/qrCode|reviewerEmail/);
  });

  test("leaves products alone that are already saved", async () => {
    const insertMany = seed([product({ price: 999 })]);
    expect((await seedProducts(list)).added).toBe(1);
    expect(insertMany.mock.calls[0][0][0].category).toBe("gifts");
  });

  test("adds nothing when one product is wrong", async () => {
    const insertMany = seed([]);
    await expect(seedProducts([sample, { ...sample, price: 0 }])).rejects.toThrow("validation failed");
    expect(insertMany).not.toHaveBeenCalled();
  });

  test("the products in our own file are all valid", async () => {
    const insertMany = seed([]);
    await seedProducts();
    expect(insertMany.mock.calls[0][0]).toHaveLength(194);
  });
});

describe("Moving images to Cloudinary", () => {
  const OURS = "https://res.cloudinary.com/demo/image/upload/v1";
  const setUp = (products) => {
    jest.spyOn(Product, "find").mockReturnValue(query(products));
    jest.spyOn(Order, "updateMany").mockResolvedValue();
    jest.spyOn(cloudinary.uploader, "upload").mockImplementation(async (link, { public_id: place }) => ({ secure_url: `${OURS}/${place}.webp` }));
    return jest.spyOn(Product, "updateOne").mockResolvedValue();
  };

  test("copies each image to its own place and saves the new addresses", async () => {
    const lipstick = product({ title: "Red Lipstick & Co." });
    const updateOne = setUp([lipstick]);
    const { products, moved, failed } = await moveImages();
    expect([products, moved.size, failed]).toEqual([1, 2, []]);
    const place = `${OURS}/haatly/products/beauty/red-lipstick-co-${lipstick.id.slice(-6)}`;
    expect(updateOne.mock.calls[0][1]).toEqual({ thumbnail: `${place}/thumbnail.webp`, images: [`${place}/1.webp`] });
    expect(Order.updateMany.mock.calls[0][0]).toEqual({ "items.thumbnail": sample.thumbnail });
  });

  test("titles that differ only in signs do not share a place", async () => {
    const updateOne = setUp([product({ title: "Mug 1.5" }), product({ title: "Mug 1-5" })]);
    await moveImages();
    const [first, second] = updateOne.mock.calls.map(([, { thumbnail }]) => thumbnail);
    expect(first).not.toBe(second);
  });

  test("leaves images alone that are ours already", async () => {
    const updateOne = setUp([product({ thumbnail: `${OURS}/a.webp`, images: [`${OURS}/b.webp`] })]);
    expect((await moveImages()).products).toBe(0);
    expect(cloudinary.uploader.upload).not.toHaveBeenCalled();
    expect(updateOne).not.toHaveBeenCalled();
  });

  test("a product whose image fails keeps its old addresses, and the others go on", async () => {
    const updateOne = setUp([product({ title: "Broken", thumbnail: "https://cdn.example/gone.webp" }), product()]);
    const upload = cloudinary.uploader.upload.getMockImplementation();
    cloudinary.uploader.upload.mockImplementation(async (link, options) => {
      if (link.includes("gone")) throw Object.assign(new Error("Resource not found"));
      return upload(link, options);
    });
    const { products, failed } = await moveImages();
    expect([products, failed]).toEqual([1, ["Broken: Resource not found"]]);
    expect(updateOne).toHaveBeenCalledTimes(1);
  });
});
