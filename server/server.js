const fs = require("fs");
const path = require("path");
const envPath = fs.existsSync(path.join(__dirname, "config", "config.env"))
  ? path.join(__dirname, "config", "config.env")
  : path.join(__dirname, "..", ".env");
require("dotenv").config({ path: envPath });
const connectDatabase = require("./config/database");
const validateEnv = require("./config/validateEnv");
const cloudinary = require("cloudinary");
const PORT = process.env.PORT || 3099;

// UncaughtException Error
process.on("uncaughtException", (err) => {
  console.error(`Error: ${err.message}`);
  process.exit(1);
});

validateEnv();

const app = require("./app");

connectDatabase().catch((err) => {
  console.error(`Database startup failed: ${err.message}`);
  process.exit(1);
});

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const server = app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

// Unhandled Promise Rejection
process.on("unhandledRejection", (err) => {
  console.error(`Error: ${err.message}`);
  server.close(() => process.exit(1));
});
