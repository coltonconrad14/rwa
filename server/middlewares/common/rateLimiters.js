const rateLimit = require("express-rate-limit");

const defaultMessage = "Too many requests, please try again later.";

const createLimiter = ({ windowMs, max, message = defaultMessage }) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      code: "RATE_LIMITED",
      message,
    },
  });

const authLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: "Too many authentication attempts. Try again in 15 minutes.",
});

const forgotPasswordLimiter = createLimiter({
  windowMs: 60 * 60 * 1000,
  max: 5,
  message: "Too many password reset attempts. Try again in one hour.",
});

const paymentProcessLimiter = createLimiter({
  windowMs: 10 * 60 * 1000,
  max: 15,
  message: "Too many payment attempts. Please wait a few minutes.",
});

module.exports = {
  authLimiter,
  forgotPasswordLimiter,
  paymentProcessLimiter,
};
