const ErrorHandler = require("../../utils/errorHandler");

const isValidEmail = (email) => /.+@.+\..+/.test(email);
const isValidPhone = (phone) => /^[0-9]{7,15}$/.test(String(phone || ""));

const validatePaymentRequest = (req, res, next) => {
  const { amount, email, phoneNo } = req.body;

  const parsedAmount = Number(amount);
  if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
    return next(new ErrorHandler("Amount must be a positive number", 400));
  }

  if (!isValidEmail(email)) {
    return next(new ErrorHandler("A valid email is required", 400));
  }

  if (!isValidPhone(phoneNo)) {
    return next(new ErrorHandler("A valid phone number is required", 400));
  }

  req.body.amount = Number(parsedAmount.toFixed(2));
  next();
};

module.exports = {
  validatePaymentRequest,
};
