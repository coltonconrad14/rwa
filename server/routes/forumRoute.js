const express = require("express");
const {
	getForumPosts,
	createForumPost,
	createForumReply,
	moderateForumPost,
} = require("../controllers/forumController");
const {
	isAuthenticatedUser,
	authorizeRoles,
} = require("../middlewares/user_actions/auth");

const router = express.Router();

router.route("/").get(getForumPosts).post(isAuthenticatedUser, createForumPost);
router.route("/:id/replies").post(isAuthenticatedUser, createForumReply);
router
	.route("/:id/moderate")
	.patch(isAuthenticatedUser, authorizeRoles("admin", "moderator"), moderateForumPost);

module.exports = router;