const sendSuccess = (res, {
  statusCode = 200,
  data = {},
  meta = {},
  message,
  legacy = {},
} = {}) => {
  const payload = {
    success: true,
    data,
    meta,
    error: null,
    ...legacy,
  };

  if (message) {
    payload.message = message;
  }

  return res.status(statusCode).json(payload);
};

module.exports = {
  sendSuccess,
};
