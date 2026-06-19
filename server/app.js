const express = require("express");
const path = require("path");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const helmet = require("helmet");
const mongoose = require("mongoose");
const crypto = require("crypto");
const ErrorHandler = require("./utils/errorHandler");
const orderRouter = require("./routes/orderRoute");
const paymentRouter = require("./routes/paymentRoute");
const productRouter = require("./routes/productRoute");
const userRouter = require("./routes/userRoute");
const pageRouter = require("./routes/pageRoute");
const forumRouter = require("./routes/forumRoute");
const ethPriceRouter = require("./routes/ethPriceRoute");

const app = express();

const isProduction = process.env.NODE_ENV === "production";
const frontendOrigins = (process.env.FRONTEND_URL || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const corsOptions = {
  credentials: true,
  origin(origin, callback) {
    if (!origin) {
      return callback(null, true);
    }

    if (!isProduction) {
      return callback(null, true);
    }

    if (frontendOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new ErrorHandler("CORS origin not allowed", 403));
  },
};

if (isProduction && frontendOrigins.length === 0) {
  throw new Error("FRONTEND_URL is required in production.");
}

app.set("trust proxy", 1);

app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(cors(corsOptions));
app.options("*", cors(corsOptions));

app.use((req, res, next) => {
  const incomingRequestId = req.get("x-request-id");
  req.requestId = incomingRequestId || crypto.randomUUID();
  res.setHeader("X-Request-Id", req.requestId);

  const startedAt = Date.now();
  res.on("finish", () => {
    if (!req.originalUrl.startsWith("/api")) {
      return;
    }

    const durationMs = Date.now() - startedAt;
    console.info(
      JSON.stringify({
        requestId: req.requestId,
        method: req.method,
        path: req.originalUrl,
        statusCode: res.statusCode,
        durationMs,
      }),
    );
  });

  next();
});

app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

app.get("/api/health/live", (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      status: "live",
      uptime: process.uptime(),
    },
  });
});

app.get("/api/health/ready", (req, res) => {
  const dbReady = mongoose.connection.readyState === 1;

  if (!dbReady) {
    return res.status(503).json({
      success: false,
      code: "SERVICE_UNAVAILABLE",
      message: "Service is not ready",
      data: {
        dbReady,
      },
    });
  }

  return res.status(200).json({
    success: true,
    data: {
      status: "ready",
      dbReady,
    },
  });
});

app.use("/api/order", orderRouter);
app.use("/api/payment", paymentRouter);
app.use("/api/product", productRouter);
app.use("/api/user", userRouter);
app.use("/api/pages", pageRouter);
app.use("/api/forum", forumRouter);
app.use("/api/eth-price", ethPriceRouter);

app.use("/api/v1/order", orderRouter);
app.use("/api/v1/payment", paymentRouter);
app.use("/api/v1/product", productRouter);
app.use("/api/v1/user", userRouter);
app.use("/api/v1/pages", pageRouter);
app.use("/api/v1/forum", forumRouter);
app.use("/api/v1/eth-price", ethPriceRouter);

app.get("/api/placeholder/:width/:height", (req, res) => {
  const { width, height } = req.params;
  res.redirect(
    `https://via.placeholder.com/${width}x${height}?text=Property+Image&bg=efefef&fg=555555`,
  );
});

// deployment
const rootDir = path.resolve(__dirname, "..");
if (process.env.NODE_ENV === "production") {
  app.use(express.static(path.join(rootDir, "build")));

  app.get("*", (req, res, next) => {
    if (req.originalUrl.startsWith("/api")) {
      return next(new ErrorHandler("API route not found", 404));
    }
    res.sendFile(path.resolve(rootDir, "build", "index.html"));
  });
} else {
  app.get("/", (req, res) => {
    res.send("Server is Running! 🚀");
  });
}

app.use((req, res, next) => {
  if (req.originalUrl.startsWith("/api")) {
    return next(new ErrorHandler("API route not found", 404));
  }
  next();
});

app.use((err, req, res, next) => {
  err.statusCode = err.statusCode || 500;
  err.message = err.message || "Internal Server Error";
  const requestId = req.requestId || null;

  if (err.statusCode >= 500) {
    console.error(
      JSON.stringify({
        requestId,
        message: err.message,
        stack: err.stack,
      }),
    );
  }

  res.status(err.statusCode).json({
    success: false,
    message: err.message,
    data: null,
    meta: {},
    error: {
      code: err.code || "INTERNAL_ERROR",
      message: err.message,
    },
    requestId,
  });
});

module.exports = app;
