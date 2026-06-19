const fs = require("fs");
const path = require("path");
const paytm = require("paytmchecksum");
const https = require("https");
const Payment = require("../models/paymentModel");
const connectDatabase = require("../config/database");

const envPath = fs.existsSync(path.join(__dirname, "..", "config", "config.env"))
  ? path.join(__dirname, "..", "config", "config.env")
  : path.join(__dirname, "..", "..", ".env");
require("dotenv").config({ path: envPath });

const resolveGatewayHostname = () =>
  process.env.NODE_ENV === "production" ? "securegw.paytm.in" : "securegw-stage.paytm.in";

const fetchOrderStatusFromPaytm = (paytmParams, hostname) =>
  new Promise((resolve, reject) => {
    const postData = JSON.stringify(paytmParams);

    const requestOptions = {
      hostname,
      port: 443,
      path: "/v3/order/status",
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Content-Length": Buffer.byteLength(postData),
      },
    };

    const request = https.request(requestOptions, (gatewayResponse) => {
      let responseData = "";

      gatewayResponse.on("data", (chunk) => {
        responseData += chunk;
      });

      gatewayResponse.on("end", () => {
        try {
          const parsed = JSON.parse(responseData);
          resolve(parsed.body);
        } catch (error) {
          reject(new Error("Invalid payment response"));
        }
      });
    });

    request.on("error", () => {
      reject(new Error("Payment gateway request failed"));
    });

    request.write(postData);
    request.end();
  });

const reconcileOrderId = async (orderId) => {
  const paytmParams = {
    body: {
      mid: process.env.PAYTM_MID,
      orderId,
    },
  };

  const checksum = await paytm.generateSignature(
    JSON.stringify(paytmParams.body),
    process.env.PAYTM_MERCHANT_KEY,
  );

  paytmParams.head = {
    signature: checksum,
  };

  const gatewayPayment = await fetchOrderStatusFromPaytm(
    paytmParams,
    resolveGatewayHostname(),
  );

  await Payment.findOneAndUpdate({ orderId: gatewayPayment.orderId }, gatewayPayment, {
    upsert: true,
    new: true,
    setDefaultsOnInsert: true,
  });

  return gatewayPayment.resultInfo?.resultStatus || "UNKNOWN";
};

const run = async () => {
  await connectDatabase();

  const candidatePayments = await Payment.find({
    "resultInfo.resultStatus": { $ne: "TXN_SUCCESS" },
  })
    .sort({ createdAt: -1 })
    .limit(200)
    .lean();

  const uniqueOrderIds = [...new Set(candidatePayments.map((payment) => payment.orderId).filter(Boolean))];

  if (uniqueOrderIds.length === 0) {
    console.log("No pending payments found for reconciliation.");
    process.exit(0);
  }

  console.log(`Reconciling ${uniqueOrderIds.length} order(s)...`);

  for (const orderId of uniqueOrderIds) {
    try {
      const status = await reconcileOrderId(orderId);
      console.log(`Reconciled ${orderId}: ${status}`);
    } catch (error) {
      console.error(`Failed to reconcile ${orderId}: ${error.message}`);
    }
  }

  process.exit(0);
};

run().catch((error) => {
  console.error(`Reconciliation job failed: ${error.message}`);
  process.exit(1);
});
