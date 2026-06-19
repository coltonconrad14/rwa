const request = require("supertest");
const { MongoMemoryServer } = require("mongodb-memory-server");

const app = require("../app");
const mongoose = require("mongoose");

describe("startup health readiness behavior", () => {
  afterEach(async () => {
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.dropDatabase();
      await mongoose.connection.close();
    }

    delete process.env.MONGO_URI;
  });

  test("ready endpoint reports fallback when Mongo is not configured", async () => {
    delete process.env.MONGO_URI;

    const response = await request(app).get("/api/health/ready").expect(503);

    expect(response.body?.success).toBe(false);
    expect(response.body?.data?.dbReady).toBe(false);
  });

  test("ready endpoint reports connected after DB startup", async () => {
    process.env.JWT_SECRET = process.env.JWT_SECRET || "test-jwt-secret";

    const mongod = await MongoMemoryServer.create();
    const mongoUri = mongod.getUri();

    try {
      await mongoose.connect(mongoUri);

      const response = await request(app).get("/api/health/ready").expect(200);

      expect(response.body?.success).toBe(true);
      expect(response.body?.data?.dbReady).toBe(true);
      expect(response.body?.data?.status).toBe("ready");
    } finally {
      if (mongoose.connection.readyState === 1) {
        await mongoose.connection.dropDatabase();
        await mongoose.connection.close();
      }
      await mongod.stop();
    }
  });
});
