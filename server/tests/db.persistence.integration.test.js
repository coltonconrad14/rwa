const request = require("supertest");
const { MongoMemoryServer } = require("mongodb-memory-server");

jest.mock("../middlewares/user_actions/auth", () => ({
  isAuthenticatedUser: (req, res, next) => {
    req.user = {
      id: req.headers["x-test-user-id"] || "user-1",
      _id: req.headers["x-test-user-id"] || "user-1",
      role: req.headers["x-test-role"] || "admin",
    };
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

let mongod;
let app;
let mongoose;
let User;
let ForumPost;
let connectDatabase;

beforeAll(async () => {
  process.env.JWT_SECRET = process.env.JWT_SECRET || "test-jwt-secret";
  process.env.NODE_ENV = "test";

  mongod = await MongoMemoryServer.create();
  process.env.MONGO_URI = mongod.getUri();

  // Load modules only after env vars are set.
  connectDatabase = require("../config/database");
  await connectDatabase();

  mongoose = require("mongoose");
  app = require("../app");
  User = require("../models/userModel");
  ForumPost = require("../models/forumPostModel");
});

afterAll(async () => {
  if (mongoose && mongoose.connection.readyState !== 0) {
    await mongoose.connection.dropDatabase();
    await mongoose.connection.close();
  }

  if (mongod) {
    await mongod.stop();
  }
});

afterEach(async () => {
  if (mongoose && mongoose.connection.readyState === 1) {
    const collections = Object.values(mongoose.connection.collections);
    for (const collection of collections) {
      await collection.deleteMany({});
    }
  }
});

describe("DB-backed persistence behavior", () => {
  test("forum create/reply persists into MongoDB", async () => {
    const userId = new mongoose.Types.ObjectId().toString();

    const createPostResponse = await request(app)
      .post("/api/v1/forum")
      .set("x-test-user-id", userId)
      .set("x-test-role", "user")
      .send({
        author: "Persistent User",
        title: "Persistent forum post",
        content: "This should be persisted in mongo",
        category: "general",
      })
      .expect(201);

    const createdPost = createPostResponse.body?.data?.post;

    expect(createdPost).toBeDefined();
    expect(createdPost.id).toBeDefined();

    const storedPost = await ForumPost.findById(createdPost.id).lean();
    expect(storedPost).toBeTruthy();
    expect(storedPost.title).toBe("Persistent forum post");
    expect(storedPost.content).toBe("This should be persisted in mongo");

    const replyResponse = await request(app)
      .post(`/api/v1/forum/${createdPost.id}/replies`)
      .set("x-test-user-id", userId)
      .set("x-test-role", "user")
      .send({ author: "Reply User", content: "Persist this reply too" })
      .expect(201);

    expect(replyResponse.body?.data?.reply?.content).toBe("Persist this reply too");

    const storedWithReply = await ForumPost.findById(createdPost.id).lean();
    expect(storedWithReply.replyList).toHaveLength(1);
    expect(storedWithReply.replyList[0].content).toBe("Persist this reply too");
  });

  test("saved searches create/delete persists per user in MongoDB", async () => {
    const userId = new mongoose.Types.ObjectId();

    await User.create({
      _id: userId,
      name: "Saved Search User",
      email: "saved-search-user@example.com",
      gender: "Other",
      password: "password123",
    });

    const createSavedSearchResponse = await request(app)
      .post("/api/user/saved-searches")
      .set("x-test-user-id", String(userId))
      .set("x-test-role", "user")
      .send({
        label: "Downtown under 500k",
        params: {
          keyword: "downtown",
          maxPrice: "500000",
          minPrice: "100000",
          category: "all",
          sortBy: "price",
          sortOrder: "asc",
        },
      })
      .expect(201);

    const createdSearch = createSavedSearchResponse.body?.data?.savedSearch;
    expect(createdSearch).toBeTruthy();
    expect(createdSearch.label).toBe("Downtown under 500k");

    const userAfterCreate = await User.findById(userId).lean();
    expect(userAfterCreate.savedSearches).toHaveLength(1);
    expect(userAfterCreate.savedSearches[0].label).toBe("Downtown under 500k");

    await request(app)
      .delete(`/api/user/saved-searches/${createdSearch.id}`)
      .set("x-test-user-id", String(userId))
      .set("x-test-role", "user")
      .expect(200);

    const userAfterDelete = await User.findById(userId).lean();
    expect(userAfterDelete.savedSearches).toHaveLength(0);
  });

  test("forum moderation stays role-gated while using DB", async () => {
    const adminUserId = new mongoose.Types.ObjectId().toString();
    const memberUserId = new mongoose.Types.ObjectId().toString();

    const createPostResponse = await request(app)
      .post("/api/v1/forum")
      .set("x-test-user-id", memberUserId)
      .set("x-test-role", "user")
      .send({
        author: "Policy User",
        title: "Moderation policy",
        content: "Only admins/moderators can archive",
        category: "policy",
      })
      .expect(201);

    const postId = createPostResponse.body?.data?.post?.id;

    await request(app)
      .patch(`/api/v1/forum/${postId}/moderate`)
      .set("x-test-user-id", memberUserId)
      .set("x-test-role", "user")
      .send({ action: "archive" })
      .expect(403);

    await request(app)
      .patch(`/api/v1/forum/${postId}/moderate`)
      .set("x-test-user-id", adminUserId)
      .set("x-test-role", "admin")
      .send({ action: "archive" })
      .expect(200);

    const moderatedPost = await ForumPost.findById(postId).lean();
    expect(moderatedPost.isArchived).toBe(true);
  });
});
