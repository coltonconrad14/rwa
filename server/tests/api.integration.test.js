const request = require("supertest");

jest.mock("../middlewares/user_actions/auth", () => ({
  isAuthenticatedUser: (req, res, next) => {
    req.user = { _id: "user-1", role: req.headers["x-test-role"] || "admin" };
    next();
  },
  authorizeRoles:
    (...roles) =>
    (req, res, next) => {
      if (!roles.includes(req.user.role)) {
        return res.status(403).json({ success: false });
      }

      return next();
    },
}));

jest.mock("../models/productModel", () => ({
  countDocuments: jest.fn(),
  find: jest.fn(),
}));

jest.mock("../models/orderModel", () => ({
  countDocuments: jest.fn(),
  find: jest.fn(),
}));

jest.mock("../models/paymentModel", () => ({
  find: jest.fn(),
  findOneAndUpdate: jest.fn(),
}));

const Product = require("../models/productModel");
const Order = require("../models/orderModel");
const Payment = require("../models/paymentModel");
const app = require("../app");

describe("API integration - listings and transactions", () => {
  test("GET /api/v1/product/products returns paginated listings envelope", async () => {
    const products = [
      { _id: "p1", name: "Alpha Tower", category: "residential", price: 2.1 },
      { _id: "p2", name: "Beacon Plaza", category: "residential", price: 2.3 },
    ];

    Product.countDocuments.mockResolvedValueOnce(20).mockResolvedValueOnce(6);

    const limit = jest.fn().mockResolvedValue(products);
    const skip = jest.fn(() => ({ limit }));
    const sort = jest.fn(() => ({ skip }));
    Product.find.mockReturnValue({ sort });

    const response = await request(app).get(
      "/api/v1/product/products?page=2&limit=2&keyword=tower&category=residential&minPrice=1&maxPrice=3&sortBy=price&sortOrder=asc",
    );

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.products).toHaveLength(2);
    expect(response.body.meta.page).toBe(2);
    expect(response.body.meta.limit).toBe(2);
    expect(response.body.meta.total).toBe(6);
    expect(response.body.meta.sortBy).toBe("price");
    expect(response.body.meta.sortOrder).toBe("asc");
    expect(response.body.error).toBeNull();

    expect(Product.find).toHaveBeenCalledWith(
      expect.objectContaining({
        category: "residential",
        price: { $gte: 1, $lte: 3 },
      }),
    );
  });

  test("GET /api/v1/order/transactions/me returns transaction history envelope", async () => {
    const orders = [
      {
        _id: "order-1",
        paymentInfo: { id: "oid-1", status: "PENDING" },
        totalPrice: 1250,
        orderStatus: "Processing",
        createdAt: "2026-01-01T10:00:00.000Z",
        paidAt: "2026-01-01T10:02:00.000Z",
        orderItems: [{}, {}],
      },
      {
        _id: "order-2",
        paymentInfo: { id: "oid-2", status: "PENDING" },
        totalPrice: 980,
        orderStatus: "Shipped",
        createdAt: "2026-01-02T10:00:00.000Z",
        paidAt: "2026-01-02T10:02:00.000Z",
        orderItems: [{}],
      },
    ];

    const payments = [
      {
        orderId: "oid-1",
        txnId: "txn-1",
        resultInfo: { resultStatus: "TXN_SUCCESS", resultMsg: "Txn Success" },
      },
    ];

    Order.countDocuments.mockResolvedValueOnce(2);

    const orderLean = jest.fn().mockResolvedValue(orders);
    const orderLimit = jest.fn(() => ({ lean: orderLean }));
    const orderSkip = jest.fn(() => ({ limit: orderLimit }));
    const orderSort = jest.fn(() => ({ skip: orderSkip }));
    Order.find.mockReturnValue({ sort: orderSort });

    const paymentLean = jest.fn().mockResolvedValue(payments);
    Payment.find.mockReturnValue({ lean: paymentLean });

    const response = await request(app).get("/api/v1/order/transactions/me?page=1&limit=2");

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.transactions).toHaveLength(2);
    expect(response.body.data.transactions[0].paymentStatus).toBe("TXN_SUCCESS");
    expect(response.body.meta.total).toBe(2);
    expect(response.body.meta.page).toBe(1);
    expect(response.body.meta.hasNextPage).toBe(false);
    expect(response.body.error).toBeNull();
  });

  test("forum supports post, reply, and role-gated moderation", async () => {
    const createResponse = await request(app)
      .post("/api/v1/forum")
      .set("x-test-role", "user")
      .send({
        author: "Test User",
        title: "Forum post test",
        category: "Testing",
        content: "Testing forum post creation",
      });

    expect(createResponse.status).toBe(201);
    expect(createResponse.body.success).toBe(true);
    const postId = createResponse.body.data.post.id;

    const replyResponse = await request(app)
      .post(`/api/v1/forum/${postId}/replies`)
      .set("x-test-role", "user")
      .send({
        author: "Responder",
        content: "Reply body",
      });

    expect(replyResponse.status).toBe(201);
    expect(replyResponse.body.success).toBe(true);
    expect(replyResponse.body.data.post.replies).toBeGreaterThanOrEqual(1);

    const forbiddenModeration = await request(app)
      .patch(`/api/v1/forum/${postId}/moderate`)
      .set("x-test-role", "user")
      .send({ action: "archive" });

    expect(forbiddenModeration.status).toBe(403);

    const adminModeration = await request(app)
      .patch(`/api/v1/forum/${postId}/moderate`)
      .set("x-test-role", "admin")
      .send({ action: "archive" });

    expect(adminModeration.status).toBe(200);
    expect(adminModeration.body.success).toBe(true);
    expect(adminModeration.body.data.post.isArchived).toBe(true);
  });
});
