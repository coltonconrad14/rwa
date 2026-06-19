const asyncErrorHandler = require("../middlewares/helpers/asyncErrorHandler");
const ErrorHandler = require("../utils/errorHandler");
const { sendSuccess } = require("../utils/response");
const seedPosts = require("../data/forumPosts.json");
const mongoose = require("mongoose");
const ForumPost = require("../models/forumPostModel");

let forumPosts = [...seedPosts].sort(
  (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
);

const canUseDatabase = () => mongoose.connection.readyState === 1;

const toPublicPost = (post) => {
  if (!post) {
    return null;
  }

  const id = post._id ? String(post._id) : String(post.id);
  const replies = Array.isArray(post.replyList) ? post.replyList : [];

  return {
    id,
    author: post.author,
    title: post.title,
    category: post.category,
    content: post.content,
    createdAt: post.createdAt,
    likes: post.likes || 0,
    replies: replies.length,
    isArchived: Boolean(post.isArchived),
    replyList: replies.map((reply) => ({
      id: reply._id ? String(reply._id) : String(reply.id),
      author: reply.author,
      content: reply.content,
      createdAt: reply.createdAt,
    })),
  };
};

exports.getForumPosts = asyncErrorHandler(async (req, res, next) => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);
  const skip = (page - 1) * limit;
  const query = String(req.query.q || "").trim().toLowerCase();

  let posts = [];
  let total = 0;

  if (canUseDatabase()) {
    const dbQuery = query
      ? {
          $or: [
            { title: { $regex: query, $options: "i" } },
            { content: { $regex: query, $options: "i" } },
            { category: { $regex: query, $options: "i" } },
          ],
        }
      : {};

    total = await ForumPost.countDocuments(dbQuery);
    const result = await ForumPost.find(dbQuery)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    posts = result.map(toPublicPost);
  } else {
    const filtered = query
      ? forumPosts.filter((post) => {
          const haystack = `${post.title} ${post.content} ${post.category}`.toLowerCase();
          return haystack.includes(query);
        })
      : forumPosts;

    total = filtered.length;
    posts = filtered.slice(skip, skip + limit).map(toPublicPost);
  }

  return sendSuccess(res, {
    data: { posts },
    meta: {
      page,
      limit,
      total,
      hasNextPage: skip + posts.length < total,
      hasPrevPage: page > 1,
    },
  });
});

exports.createForumPost = asyncErrorHandler(async (req, res, next) => {
  const author = String(req.body.author || "").trim();
  const title = String(req.body.title || "").trim();
  const category = String(req.body.category || "General").trim();
  const content = String(req.body.content || "").trim();

  if (!author || !title || !content) {
    return next(new ErrorHandler("Author, title, and content are required", 400));
  }

  const post = {
    author,
    title,
    category,
    content,
    createdAt: new Date().toISOString(),
    likes: 0,
    replyList: [],
    isArchived: false,
  };

  if (canUseDatabase()) {
    const created = await ForumPost.create(post);
    return sendSuccess(res, {
      statusCode: 201,
      data: { post: toPublicPost(created.toObject()) },
    });
  }

  const memoryPost = {
    ...post,
    id: `f-${Date.now()}`,
    replies: 0,
  };
  forumPosts = [memoryPost, ...forumPosts];

  return sendSuccess(res, {
    statusCode: 201,
    data: { post: toPublicPost(memoryPost) },
  });
});

exports.createForumReply = asyncErrorHandler(async (req, res, next) => {
  const postId = String(req.params.id || "");
  const author = String(req.body.author || "").trim();
  const content = String(req.body.content || "").trim();

  if (!author || !content) {
    return next(new ErrorHandler("Author and content are required", 400));
  }

  let post;
  if (canUseDatabase()) {
    post = await ForumPost.findById(postId);
    if (!post) {
      return next(new ErrorHandler("Forum post not found", 404));
    }

    if (post.isArchived) {
      return next(new ErrorHandler("Cannot reply to archived post", 400));
    }

    post.replyList.push({
      author,
      content,
      createdAt: new Date(),
    });
    await post.save();
  } else {
    const postIndex = forumPosts.findIndex((item) => item.id === postId);
    if (postIndex === -1) {
      return next(new ErrorHandler("Forum post not found", 404));
    }

    post = forumPosts[postIndex];
    if (post.isArchived) {
      return next(new ErrorHandler("Cannot reply to archived post", 400));
    }

    post.replyList = Array.isArray(post.replyList)
      ? [...post.replyList, { id: `r-${Date.now()}`, author, content, createdAt: new Date().toISOString() }]
      : [{ id: `r-${Date.now()}`, author, content, createdAt: new Date().toISOString() }];
    post.replies = post.replyList.length;
    forumPosts[postIndex] = post;
  }

  const replyItem = post.replyList[post.replyList.length - 1];

  return sendSuccess(res, {
    statusCode: 201,
    data: { reply: toPublicPost({ replyList: [replyItem] }).replyList[0], post: toPublicPost(post) },
  });
});

exports.moderateForumPost = asyncErrorHandler(async (req, res, next) => {
  const postId = String(req.params.id || "");
  const action = String(req.body.action || "").trim().toLowerCase();

  let post;
  if (canUseDatabase()) {
    post = await ForumPost.findById(postId);
  } else {
    const postIndex = forumPosts.findIndex((item) => item.id === postId);
    post = postIndex === -1 ? null : forumPosts[postIndex];
  }

  if (!post) {
    return next(new ErrorHandler("Forum post not found", 404));
  }

  if (action === "archive") {
    post.isArchived = true;
  } else if (action === "restore") {
    post.isArchived = false;
  } else if (action === "delete") {
    if (canUseDatabase()) {
      await ForumPost.deleteOne({ _id: postId });
    } else {
      forumPosts = forumPosts.filter((item) => item.id !== postId);
    }
    return sendSuccess(res, {
      data: {
        deleted: true,
        id: postId,
      },
    });
  } else {
    return next(new ErrorHandler("Invalid moderation action", 400));
  }

  if (canUseDatabase()) {
    await post.save();
  } else {
    const postIndex = forumPosts.findIndex((item) => item.id === postId);
    if (postIndex !== -1) {
      forumPosts[postIndex] = post;
    }
  }

  return sendSuccess(res, {
    data: { post: toPublicPost(post) },
  });
});