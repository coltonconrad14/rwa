const mongoose = require("mongoose");
const MONGO_URI = process.env.MONGO_URI;

const connectDatabase = async () => {
  const isProduction = process.env.NODE_ENV === "production";

  if (!MONGO_URI) {
    if (isProduction) {
      throw new Error("MONGO_URI is required in production.");
    }

    console.warn("MONGO_URI is not set. Skipping MongoDB connection.");
    return;
  }

  try {
    await mongoose.connect(MONGO_URI, {
      maxPoolSize: 20,
      minPoolSize: 5,
      maxIdleTimeMS: 45000,
      serverSelectionTimeoutMS: 5000,
    });

    console.log("Mongoose Connected");
  } catch (err) {
    if (isProduction) {
      throw err;
    }

    console.error("Mongoose connection failed:", err.message);
    console.warn("Continuing without MongoDB connection in non-production mode.");
  }
};

module.exports = connectDatabase;
