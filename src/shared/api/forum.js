import { apiRequest } from "./client";

export const getForumPosts = async ({ page = 1, limit = 10, q = "" } = {}) => {
  const params = new URLSearchParams();
  params.set("page", String(page));
  params.set("limit", String(limit));
  if (q) {
    params.set("q", q);
  }

  const response = await apiRequest(`/forum?${params.toString()}`);

  return {
    posts: response?.data?.posts || [],
    meta: response?.meta || {
      page,
      limit,
      total: 0,
      hasNextPage: false,
      hasPrevPage: page > 1,
    },
  };
};

export const createForumPost = async (payload) => {
  const response = await apiRequest("/forum", {
    method: "POST",
    body: JSON.stringify(payload),
  });

  return response?.data?.post || null;
};

export const createForumReply = async (postId, payload) => {
  const response = await apiRequest(`/forum/${postId}/replies`, {
    method: "POST",
    body: JSON.stringify(payload),
  });

  return response?.data?.post || null;
};

export const moderateForumPost = async (postId, action) => {
  const response = await apiRequest(`/forum/${postId}/moderate`, {
    method: "PATCH",
    body: JSON.stringify({ action }),
  });

  return response?.data || null;
};