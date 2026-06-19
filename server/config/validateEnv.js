const requiredInAllEnvs = ["JWT_SECRET", "PORT"];

const requiredInProduction = [
  "FRONTEND_URL",
  "MONGO_URI",
  "PAYTM_MID",
  "PAYTM_MERCHANT_KEY",
  "PAYTM_WEBSITE",
  "PAYTM_CHANNEL_ID",
  "PAYTM_INDUSTRY_TYPE",
  "PAYTM_CUST_ID",
  "CLOUDINARY_NAME",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET",
];

const collectMissing = (keys) =>
  keys.filter((key) => {
    const value = process.env[key];
    return value === undefined || value === null || String(value).trim() === "";
  });

const validateEnv = () => {
  const isProduction = process.env.NODE_ENV === "production";
  const requiredKeys = isProduction
    ? [...requiredInAllEnvs, ...requiredInProduction]
    : requiredInAllEnvs;

  const missing = collectMissing(requiredKeys);
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }
};

module.exports = validateEnv;
