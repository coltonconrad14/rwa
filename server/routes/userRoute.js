const express = require("express");
const {
  registerUser,
  loginUser,
  logoutUser,
  getUserDetails,
  forgotPassword,
  resetPassword,
  updatePassword,
  updateProfile,
  getAllUsers,
  getSingleUser,
  updateUserRole,
  deleteUser,
  getSavedSearches,
  createSavedSearch,
  deleteSavedSearch,
} = require("../controllers/userController");
const {
  isAuthenticatedUser,
  authorizeRoles,
} = require("../middlewares/user_actions/auth");
const {
  authLimiter,
  forgotPasswordLimiter,
} = require("../middlewares/common/rateLimiters");

const router = express.Router();

router.route("/register").post(authLimiter, registerUser);
router.route("/login").post(authLimiter, loginUser);
router.route("/logout").get(logoutUser);

router.route("/me").get(isAuthenticatedUser, getUserDetails);
router
  .route("/saved-searches")
  .get(isAuthenticatedUser, getSavedSearches)
  .post(isAuthenticatedUser, createSavedSearch);
router.route("/saved-searches/:id").delete(isAuthenticatedUser, deleteSavedSearch);

router.route("/password/forgot").post(forgotPasswordLimiter, forgotPassword);
router.route("/password/reset/:token").put(forgotPasswordLimiter, resetPassword);

router.route("/password/update").put(isAuthenticatedUser, updatePassword);

router.route("/me/update").put(isAuthenticatedUser, updateProfile);

router
  .route("/admin/users")
  .get(isAuthenticatedUser, authorizeRoles("admin"), getAllUsers);

router
  .route("/admin/user/:id")
  .get(isAuthenticatedUser, authorizeRoles("admin"), getSingleUser)
  .put(isAuthenticatedUser, authorizeRoles("admin"), updateUserRole)
  .delete(isAuthenticatedUser, authorizeRoles("admin"), deleteUser);

module.exports = router;
