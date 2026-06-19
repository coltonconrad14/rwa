import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { MessageSquare, Search, Send, Shield } from "lucide-react";
import toast from "react-hot-toast";
import { createForumPost, createForumReply, getForumPosts, moderateForumPost } from "../../shared/api";
import { useAuth } from "../../features/auth";

const Forum = () => {
  const { isAuthenticated, user } = useAuth();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [meta, setMeta] = useState({ page: 1, total: 0, hasNextPage: false, hasPrevPage: false });
  const [posts, setPosts] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeReplyPostId, setActiveReplyPostId] = useState("");
  const [replyForm, setReplyForm] = useState({ author: "", content: "" });
  const [form, setForm] = useState({ author: "", title: "", category: "General", content: "" });
  const canModerate = user?.role === "admin" || user?.role === "moderator";

  useEffect(() => {
    const handle = window.setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 300);

    return () => window.clearTimeout(handle);
  }, [search]);

  useEffect(() => {
    let isMounted = true;

    const run = async () => {
      try {
        setIsLoading(true);
        const data = await getForumPosts({ page, limit: 8, q: query });
        if (!isMounted) {
          return;
        }
        setPosts(data.posts);
        setMeta(data.meta);
      } catch (error) {
        if (isMounted) {
          toast.error(error.message || "Unable to load forum");
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    run();
    return () => {
      isMounted = false;
    };
  }, [page, query]);

  const canSubmit = useMemo(
    () => Boolean(form.author.trim() && form.title.trim() && form.content.trim()),
    [form],
  );

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!isAuthenticated) {
      toast.error("Please sign in to publish posts");
      return;
    }

    if (!canSubmit || isSubmitting) {
      return;
    }

    try {
      setIsSubmitting(true);
      await createForumPost({
        author: form.author.trim(),
        title: form.title.trim(),
        category: form.category.trim() || "General",
        content: form.content.trim(),
      });

      setForm({ author: "", title: "", category: "General", content: "" });
      setPage(1);
      const data = await getForumPosts({ page: 1, limit: 8, q: query });
      setPosts(data.posts);
      setMeta(data.meta);
      toast.success("Post published");
    } catch (error) {
      toast.error(error.message || "Could not publish post");
    } finally {
      setIsSubmitting(false);
    }
  };

  const refreshPosts = async (nextPage = page) => {
    const data = await getForumPosts({ page: nextPage, limit: 8, q: query });
    setPosts(data.posts);
    setMeta(data.meta);
  };

  const handleReplySubmit = async (postId) => {
    if (!isAuthenticated) {
      toast.error("Please sign in to reply");
      return;
    }

    if (!replyForm.author.trim() || !replyForm.content.trim()) {
      toast.error("Reply author and content are required");
      return;
    }

    try {
      await createForumReply(postId, {
        author: replyForm.author.trim(),
        content: replyForm.content.trim(),
      });
      setReplyForm({ author: "", content: "" });
      setActiveReplyPostId("");
      await refreshPosts();
      toast.success("Reply posted");
    } catch (error) {
      toast.error(error.message || "Could not post reply");
    }
  };

  const handleModeration = async (postId, action) => {
    if (!canModerate) {
      toast.error("You do not have moderation permission");
      return;
    }

    try {
      await moderateForumPost(postId, action);
      await refreshPosts();
      toast.success(`Post ${action}d`);
    } catch (error) {
      toast.error(error.message || "Moderation failed");
    }
  };

  return (
    <div className="min-h-screen px-4 py-24 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <motion.section
          className="rounded-3xl border border-white/[0.08] bg-brand-bg-panel/50 p-6 shadow-glass backdrop-blur-sm"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-semibold text-white">Community Forum</h1>
              <p className="mt-1 text-sm text-brand-ink-secondary">
                Investors and agents discuss listings, market trends, and operational questions.
              </p>
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-brand-cyan/35 bg-brand-cyan/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-brand-cyan">
              <MessageSquare className="h-4 w-4" aria-hidden />
              {meta.total || 0} discussions
            </div>
          </div>

          <div className="mt-5 relative max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-ink-muted" aria-hidden />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search discussions"
              className="w-full rounded-xl border border-white/[0.1] bg-brand-bg-base/45 py-2.5 pl-9 pr-3 text-sm text-white focus:border-brand-cyan focus:outline-none"
            />
          </div>
        </motion.section>

        <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
          <section className="space-y-4">
            {isLoading ? (
              <div className="rounded-2xl border border-white/[0.08] bg-brand-bg-panel/40 p-8 text-center text-brand-ink-secondary">
                Loading forum...
              </div>
            ) : posts.length === 0 ? (
              <div className="rounded-2xl border border-white/[0.08] bg-brand-bg-panel/40 p-8 text-center text-brand-ink-secondary">
                No posts found.
              </div>
            ) : (
              posts.map((post) => (
                <article key={post.id} className="rounded-2xl border border-white/[0.08] bg-brand-bg-panel/45 p-5 shadow-glass">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-lg font-semibold text-white">{post.title}</h2>
                    <div className="flex items-center gap-2">
                      {post.isArchived && (
                        <span className="rounded-full border border-amber-300/20 bg-amber-500/10 px-2.5 py-1 text-xs text-amber-100">
                          Archived
                        </span>
                      )}
                      <span className="rounded-full border border-white/[0.16] px-2.5 py-1 text-xs text-brand-ink-secondary">
                        {post.category}
                      </span>
                    </div>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-brand-ink-secondary">{post.content}</p>
                  <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-brand-ink-muted">
                    <span>By {post.author}</span>
                    <span>{new Date(post.createdAt).toLocaleString()}</span>
                    <span>{post.likes} likes</span>
                    <span>{post.replies} replies</span>
                  </div>

                  {Array.isArray(post.replyList) && post.replyList.length > 0 && (
                    <div className="mt-4 space-y-2 rounded-xl border border-white/[0.08] bg-brand-bg-base/30 p-3">
                      {post.replyList.map((reply) => (
                        <div key={reply.id} className="rounded-lg border border-white/[0.08] bg-brand-bg-panel/35 px-3 py-2">
                          <p className="text-xs text-brand-ink-muted">
                            {reply.author} · {new Date(reply.createdAt).toLocaleString()}
                          </p>
                          <p className="mt-1 text-sm text-brand-ink-secondary">{reply.content}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    {!post.isArchived && (
                      <button
                        type="button"
                        onClick={() => setActiveReplyPostId((prev) => (prev === post.id ? "" : post.id))}
                        className="rounded-lg border border-brand-cyan/35 bg-brand-cyan/10 px-3 py-1.5 text-xs font-medium text-brand-cyan"
                      >
                        Reply
                      </button>
                    )}
                    {canModerate && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleModeration(post.id, post.isArchived ? "restore" : "archive")}
                          className="inline-flex items-center gap-1 rounded-lg border border-white/[0.15] bg-brand-bg-base/40 px-3 py-1.5 text-xs text-white"
                        >
                          <Shield className="h-3.5 w-3.5" aria-hidden />
                          {post.isArchived ? "Restore" : "Archive"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleModeration(post.id, "delete")}
                          className="rounded-lg border border-red-300/25 bg-red-500/10 px-3 py-1.5 text-xs text-red-200"
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </div>

                  {activeReplyPostId === post.id && (
                    <div className="mt-3 grid gap-2 rounded-xl border border-white/[0.08] bg-brand-bg-base/35 p-3">
                      <input
                        value={replyForm.author}
                        onChange={(event) => setReplyForm((prev) => ({ ...prev, author: event.target.value }))}
                        placeholder="Your name"
                        className="w-full rounded-lg border border-white/[0.1] bg-brand-bg-panel/45 px-3 py-2 text-sm text-white focus:border-brand-cyan focus:outline-none"
                      />
                      <textarea
                        value={replyForm.content}
                        onChange={(event) => setReplyForm((prev) => ({ ...prev, content: event.target.value }))}
                        rows={3}
                        placeholder="Write a reply"
                        className="w-full rounded-lg border border-white/[0.1] bg-brand-bg-panel/45 px-3 py-2 text-sm text-white focus:border-brand-cyan focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleReplySubmit(post.id)}
                        className="w-fit rounded-lg border border-brand-cyan/45 bg-brand-cyan/15 px-3 py-1.5 text-xs font-semibold text-brand-cyan"
                      >
                        Post Reply
                      </button>
                    </div>
                  )}
                </article>
              ))
            )}

            <div className="flex items-center justify-between">
              <button
                type="button"
                disabled={!meta.hasPrevPage || isLoading}
                onClick={() => setPage((current) => Math.max(current - 1, 1))}
                className="rounded-lg border border-white/[0.12] bg-brand-bg-base/40 px-4 py-2 text-sm text-white disabled:opacity-40"
              >
                Previous
              </button>
              <p className="text-sm text-brand-ink-secondary">Page {meta.page || page}</p>
              <button
                type="button"
                disabled={!meta.hasNextPage || isLoading}
                onClick={() => setPage((current) => current + 1)}
                className="rounded-lg border border-white/[0.12] bg-brand-bg-base/40 px-4 py-2 text-sm text-white disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </section>

          <aside className="rounded-2xl border border-white/[0.08] bg-brand-bg-panel/45 p-5 shadow-glass">
            <h3 className="text-lg font-semibold text-white">Start a discussion</h3>
            <p className="mt-1 text-sm text-brand-ink-secondary">Post an update, ask a question, or share insight.</p>
            {!isAuthenticated && (
              <p className="mt-2 rounded-lg border border-amber-300/20 bg-amber-500/10 px-3 py-2 text-xs text-amber-100">
                Sign in or use preview dashboard mode to publish and reply.
              </p>
            )}

            <form className="mt-4 space-y-3" onSubmit={handleSubmit}>
              <input
                value={form.author}
                onChange={(event) => setForm((prev) => ({ ...prev, author: event.target.value }))}
                placeholder="Your name"
                className="w-full rounded-lg border border-white/[0.1] bg-brand-bg-base/45 px-3 py-2.5 text-sm text-white focus:border-brand-cyan focus:outline-none"
              />
              <input
                value={form.title}
                onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
                placeholder="Post title"
                className="w-full rounded-lg border border-white/[0.1] bg-brand-bg-base/45 px-3 py-2.5 text-sm text-white focus:border-brand-cyan focus:outline-none"
              />
              <input
                value={form.category}
                onChange={(event) => setForm((prev) => ({ ...prev, category: event.target.value }))}
                placeholder="Category"
                className="w-full rounded-lg border border-white/[0.1] bg-brand-bg-base/45 px-3 py-2.5 text-sm text-white focus:border-brand-cyan focus:outline-none"
              />
              <textarea
                value={form.content}
                onChange={(event) => setForm((prev) => ({ ...prev, content: event.target.value }))}
                rows={5}
                placeholder="Write your discussion prompt"
                className="w-full rounded-lg border border-white/[0.1] bg-brand-bg-base/45 px-3 py-2.5 text-sm text-white focus:border-brand-cyan focus:outline-none"
              />
              <button
                type="submit"
                disabled={!canSubmit || isSubmitting}
                className="inline-flex items-center gap-2 rounded-lg border border-brand-cyan/45 bg-brand-cyan/15 px-4 py-2 text-sm font-medium text-brand-cyan disabled:opacity-40"
              >
                <Send className="h-4 w-4" aria-hidden />
                {isSubmitting ? "Publishing..." : "Publish Post"}
              </button>
            </form>
          </aside>
        </div>
      </div>
    </div>
  );
};

export default Forum;