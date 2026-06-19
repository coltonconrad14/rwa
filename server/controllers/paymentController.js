const asyncErrorHandler = require("../middlewares/helpers/asyncErrorHandler");
const paytm = require("paytmchecksum");
const https = require("https");
const Payment = require("../models/paymentModel");
const ErrorHandler = require("../utils/errorHandler");
const { v4: uuidv4 } = require("uuid");
const { sendSuccess } = require("../utils/response");

// Process Payment
exports.processPayment = asyncErrorHandler(async (req, res, next) => {
  const { amount, email, phoneNo } = req.body;

  const params = {};
  const protocol = req.get("x-forwarded-proto") || req.protocol;
  const host = req.get("host");

  /* initialize an array */
  params["MID"] = process.env.PAYTM_MID;
  params["WEBSITE"] = process.env.PAYTM_WEBSITE;
  params["CHANNEL_ID"] = process.env.PAYTM_CHANNEL_ID;
  params["INDUSTRY_TYPE_ID"] = process.env.PAYTM_INDUSTRY_TYPE;
  params["ORDER_ID"] = "oid" + uuidv4();
  params["CUST_ID"] = process.env.PAYTM_CUST_ID;
  params["TXN_AMOUNT"] = JSON.stringify(amount);
  params["CALLBACK_URL"] = `${protocol}://${host}/api/v1/payment/callback`;
  params["EMAIL"] = email;
  params["MOBILE_NO"] = phoneNo;

  try {
    const checksum = await paytm.generateSignature(
      params,
      process.env.PAYTM_MERCHANT_KEY,
    );

    const paytmParams = {
      ...params,
      CHECKSUMHASH: checksum,
    };

    return sendSuccess(res, {
      data: { paytmParams },
      legacy: { paytmParams },
    });
  } catch (error) {
    return next(new ErrorHandler("Could not initialize payment", 500));
  }
});

// Paytm Callback
exports.paytmResponse = asyncErrorHandler(async (req, res, next) => {
  const paytmChecksum = req.body.CHECKSUMHASH;
  delete req.body.CHECKSUMHASH;

  const isVerifySignature = paytm.verifySignature(
    req.body,
    process.env.PAYTM_MERCHANT_KEY,
    paytmChecksum,
  );

  if (!isVerifySignature) {
    return next(new ErrorHandler("Checksum mismatched", 400));
  }

  const paytmParams = {
    body: {
      mid: req.body.MID,
      orderId: req.body.ORDERID,
    },
  };

  const checksum = await paytm.generateSignature(
    JSON.stringify(paytmParams.body),
    process.env.PAYTM_MERCHANT_KEY,
  );

  paytmParams.head = {
    signature: checksum,
  };

  const hostname =
    process.env.NODE_ENV === "production"
      ? "securegw.paytm.in"
      : "securegw-stage.paytm.in";

  const body = await fetchOrderStatusFromPaytm(paytmParams, hostname);
  await addPayment(body);

  const protocol = req.get("x-forwarded-proto") || req.protocol;
  const host = req.get("host");
  return res.redirect(`${protocol}://${host}/order/${body.orderId}`);
});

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
          reject(new ErrorHandler("Invalid payment response", 502));
        }
      });
    });

    request.on("error", () => {
      reject(new ErrorHandler("Payment gateway request failed", 502));
    });

    request.write(postData);
    request.end();
  });

const addPayment = async (data) => {
  return Payment.findOneAndUpdate({ orderId: data.orderId }, data, {
    upsert: true,
    new: true,
    setDefaultsOnInsert: true,
  });
};

exports.getPaymentStatus = asyncErrorHandler(async (req, res, next) => {
  const payment = await Payment.findOne({ orderId: req.params.id });

  if (!payment) {
    return next(new ErrorHandler("Payment Details Not Found", 404));
  }

  const txn = {
    id: payment.txnId,
    status: payment.resultInfo.resultStatus,
  };

  return sendSuccess(res, {
    data: { txn },
    legacy: { txn },
  });
});

exports.reconcilePayment = asyncErrorHandler(async (req, res, next) => {
  const orderId = req.params.id;

  if (!orderId) {
    return next(new ErrorHandler("Order ID is required", 400));
  }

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

  const hostname =
    process.env.NODE_ENV === "production"
      ? "securegw.paytm.in"
      : "securegw-stage.paytm.in";

  const gatewayPayment = await fetchOrderStatusFromPaytm(paytmParams, hostname);
  const payment = await addPayment(gatewayPayment);

  return sendSuccess(res, {
    data: {
      payment,
      reconciledAt: new Date().toISOString(),
    },
  });
});
