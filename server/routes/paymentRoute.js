const express = require("express");
const {
  processPayment,
  paytmResponse,
  getPaymentStatus,
  reconcilePayment,
} = require("../controllers/paymentController");
const {
  isAuthenticatedUser,
  authorizeRoles,
} = require("../middlewares/user_actions/auth");
const { paymentProcessLimiter } = require("../middlewares/common/rateLimiters");
const { validatePaymentRequest } = require("../middlewares/common/paymentValidation");
const { sendSuccess } = require("../utils/response");

const router = express.Router();

router.get("/", (req, res) => {
  return sendSuccess(res, {
    data: {
      service: "payment",
      routes: ["/payment/process", "/payment/callback", "/payment/status/:id", "/payment/reconcile/:id"],
      ready: Boolean(process.env.PAYTM_MID && process.env.PAYTM_MERCHANT_KEY),
    },
  });
});

router
  .route("/payment/process")
  .post(paymentProcessLimiter, validatePaymentRequest, processPayment);
// router.route('/stripeapikey').get(isAuthenticatedUser, sendStripeApiKey);

router.route("/callback").post(paytmResponse);

router.route("/payment/status/:id").get(isAuthenticatedUser, getPaymentStatus);
router
  .route("/payment/reconcile/:id")
  .post(isAuthenticatedUser, authorizeRoles("admin"), reconcilePayment);

module.exports = router;
