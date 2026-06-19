const asyncErrorHandler = require("../middlewares/helpers/asyncErrorHandler");
const Order = require("../models/orderModel");
const Product = require("../models/productModel");
const Payment = require("../models/paymentModel");
const ErrorHandler = require("../utils/errorHandler");
const sendEmail = require("../utils/sendEmail");
const { sendSuccess } = require("../utils/response");

// Create New Order
exports.newOrder = asyncErrorHandler(async (req, res, next) => {
  const { shippingInfo, orderItems, paymentInfo, totalPrice } = req.body;

  const orderExist = await Order.findOne({ paymentInfo });

  if (orderExist) {
    return next(new ErrorHandler("Order Already Placed", 400));
  }

  const order = await Order.create({
    shippingInfo,
    orderItems,
    paymentInfo,
    totalPrice,
    paidAt: Date.now(),
    user: req.user._id,
  });

  await sendEmail({
    email: req.user.email,
    templateId: process.env.SENDGRID_ORDER_TEMPLATEID,
    data: {
      name: req.user.name,
      shippingInfo,
      orderItems,
      totalPrice,
      oid: order._id,
    },
  });

  return sendSuccess(res, {
    statusCode: 201,
    data: { order },
    legacy: { order },
  });
});

// Get Single Order Details
exports.getSingleOrderDetails = asyncErrorHandler(async (req, res, next) => {
  const order = await Order.findById(req.params.id).populate(
    "user",
    "name email"
  );

  if (!order) {
    return next(new ErrorHandler("Order Not Found", 404));
  }

  return sendSuccess(res, {
    data: { order },
    legacy: { order },
  });
});

// Get Logged In User Orders
exports.myOrders = asyncErrorHandler(async (req, res, next) => {
  const orders = await Order.find({ user: req.user._id });

  if (!orders) {
    return next(new ErrorHandler("Order Not Found", 404));
  }

  return sendSuccess(res, {
    data: { orders },
    meta: {
      total: orders.length,
    },
    legacy: { orders },
  });
});

// Get All Orders ---ADMIN
exports.getAllOrders = asyncErrorHandler(async (req, res, next) => {
  const orders = await Order.find();

  if (!orders) {
    return next(new ErrorHandler("Order Not Found", 404));
  }

  let totalAmount = 0;
  orders.forEach((order) => {
    totalAmount += order.totalPrice;
  });

  return sendSuccess(res, {
    data: { orders, totalAmount },
    meta: {
      total: orders.length,
    },
    legacy: { orders, totalAmount },
  });
});

// Update Order Status ---ADMIN
exports.updateOrder = asyncErrorHandler(async (req, res, next) => {
  const session = await Order.startSession();

  try {
    session.startTransaction();

    const order = await Order.findById(req.params.id).session(session);

    if (!order) {
      await session.abortTransaction();
      return next(new ErrorHandler("Order Not Found", 404));
    }

    if (order.orderStatus === "Delivered") {
      await session.abortTransaction();
      return next(new ErrorHandler("Already Delivered", 400));
    }

    if (req.body.status === "Shipped") {
      order.shippedAt = Date.now();
      await Promise.all(
        order.orderItems.map((item) => updateStock(item.product, item.quantity, session)),
      );
    }

    order.orderStatus = req.body.status;
    if (req.body.status === "Delivered") {
      order.deliveredAt = Date.now();
    }

    await order.save({ validateBeforeSave: false, session });
    await session.commitTransaction();

    return sendSuccess(res, {
      data: {
        id: order._id,
        orderStatus: order.orderStatus,
      },
    });
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
});

async function updateStock(id, quantity, session) {
  const product = await Product.findById(id).session(session);

  if (!product) {
    throw new ErrorHandler("Product Not Found", 404);
  }

  product.stock -= quantity;
  await product.save({ validateBeforeSave: false, session });
}

// Delete Order ---ADMIN
exports.deleteOrder = asyncErrorHandler(async (req, res, next) => {
  const order = await Order.findById(req.params.id);

  if (!order) {
    return next(new ErrorHandler("Order Not Found", 404));
  }

  await order.remove();

  return sendSuccess(res, {
    data: {
      deleted: true,
      id: order._id,
    },
  });
});

exports.getMyTransactionHistory = asyncErrorHandler(async (req, res, next) => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);
  const skip = (page - 1) * limit;
  const statusFilter = req.query.status;

  const query = { user: req.user._id };

  if (statusFilter) {
    query["paymentInfo.status"] = statusFilter;
  }

  const total = await Order.countDocuments(query);
  const orders = await Order.find(query)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();

  const paymentLookupKeys = orders
    .map((order) => order.paymentInfo?.id)
    .filter(Boolean);

  const payments = await Payment.find({
    $or: [
      { orderId: { $in: paymentLookupKeys } },
      { txnId: { $in: paymentLookupKeys } },
    ],
  }).lean();

  const paymentByOrderId = new Map();
  payments.forEach((payment) => {
    if (payment.orderId) {
      paymentByOrderId.set(payment.orderId, payment);
    }
    if (payment.txnId) {
      paymentByOrderId.set(payment.txnId, payment);
    }
  });

  const transactions = orders.map((order) => {
    const paymentKey = order.paymentInfo?.id;
    const payment = paymentByOrderId.get(paymentKey);

    return {
      orderId: order._id,
      paymentOrderId: payment?.orderId || paymentKey || null,
      paymentTxnId: payment?.txnId || paymentKey || null,
      amount: order.totalPrice,
      paymentStatus:
        payment?.resultInfo?.resultStatus || order.paymentInfo?.status || "PENDING",
      paymentMessage: payment?.resultInfo?.resultMsg || null,
      orderStatus: order.orderStatus,
      createdAt: order.createdAt,
      paidAt: order.paidAt,
      itemCount: order.orderItems?.length || 0,
    };
  });

  return sendSuccess(res, {
    data: { transactions },
    meta: {
      page,
      limit,
      total,
      hasNextPage: skip + transactions.length < total,
      hasPrevPage: page > 1,
    },
  });
});
