const asyncErrorHandler = require("../middlewares/helpers/asyncErrorHandler");
const ErrorHandler = require("../utils/errorHandler");
const pages = require("../data/pages.json");
const { sendSuccess } = require("../utils/response");

exports.getPage = asyncErrorHandler(async (req, res, next) => {
  const pageKey = req.params.key;
  const page = pages[pageKey];

  if (!page) {
    return next(new ErrorHandler("Page Not Found", 404));
  }

  return sendSuccess(res, {
    data: { page },
    legacy: { page },
  });
});

exports.getPages = asyncErrorHandler(async (req, res, next) => {
  return sendSuccess(res, {
    data: { pages },
    legacy: { pages },
  });
});
