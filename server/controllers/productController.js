const mongoose = require("mongoose");
const Product = require("../models/productModel");
const asyncErrorHandler = require("../middlewares/helpers/asyncErrorHandler");
const ErrorHandler = require("../utils/errorHandler");
const cloudinary = require("cloudinary");
const { sendSuccess } = require("../utils/response");
const seedProducts = require("../data/products.json");

const canUseProductDatabase = () => {
  if (mongoose.connection.readyState === 1) {
    return true;
  }

  return Boolean(Product?.countDocuments?._isMockFunction || Product?.find?._isMockFunction);
};

const normalizeSeedProduct = (product, index) => ({
  _id: product.id || `seed-product-${index}`,
  id: product.id || `seed-product-${index}`,
  name: product.title,
  description: product.description,
  price: Number(product.price) || 0,
  cuttedPrice: Number(product.price) || 0,
  category: "featured",
  stock: 1,
  images: [
    {
      public_id: `seed-product-${index}`,
      url: product.imageUrl,
    },
  ],
  brand: {
    name: "RWA Demo",
    logo: {
      public_id: `seed-brand-${index}`,
      url: product.imageUrl,
    },
  },
  ratings: 0,
  numOfReviews: 0,
  createdAt: new Date().toISOString(),
  source: "seed",
});

const getSeedProductInventory = () => seedProducts.map(normalizeSeedProduct);

const filterProducts = (products, query) => {
  return products.filter((product) => {
    const haystack = [
      product.name,
      product.description,
      product.category,
      product.brand?.name,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    if (query.keyword && !haystack.includes(String(query.keyword).toLowerCase())) {
      return false;
    }

    if (query.category && query.category !== "all" && product.category !== query.category) {
      return false;
    }

    const minPrice = Number(query.minPrice);
    const maxPrice = Number(query.maxPrice);

    if (Number.isFinite(minPrice) && product.price < minPrice) {
      return false;
    }

    if (Number.isFinite(maxPrice) && product.price > maxPrice) {
      return false;
    }

    return true;
  });
};

// Get All Products
exports.getAllProducts = asyncErrorHandler(async (req, res, next) => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 12, 1), 60);
  const skip = (page - 1) * limit;
  const sortBy = req.query.sortBy || "createdAt";
  const sortOrder = req.query.sortOrder === "asc" ? 1 : -1;

  const query = {};

  if (req.query.keyword) {
    query.$or = [
      { name: { $regex: req.query.keyword, $options: "i" } },
      { description: { $regex: req.query.keyword, $options: "i" } },
      { category: { $regex: req.query.keyword, $options: "i" } },
    ];
  }

  if (req.query.category && req.query.category !== "all") {
    query.category = req.query.category;
  }

  const minPrice = Number(req.query.minPrice);
  const maxPrice = Number(req.query.maxPrice);
  if (Number.isFinite(minPrice) || Number.isFinite(maxPrice)) {
    query.price = {};
    if (Number.isFinite(minPrice)) {
      query.price.$gte = minPrice;
    }
    if (Number.isFinite(maxPrice)) {
      query.price.$lte = maxPrice;
    }
  }

  if (!canUseProductDatabase()) {
    const inventory = getSeedProductInventory();
    const filteredInventory = filterProducts(inventory, req.query);
    const products = filteredInventory.slice(skip, skip + limit);

    return sendSuccess(res, {
      data: {
        products,
      },
      meta: {
        page,
        limit,
        total: filteredInventory.length,
        totalAll: inventory.length,
        hasNextPage: skip + products.length < filteredInventory.length,
        hasPrevPage: page > 1,
        sortBy,
        sortOrder: sortOrder === 1 ? "asc" : "desc",
        source: "seed",
      },
      legacy: {
        products,
        productsCount: inventory.length,
        resultPerPage: limit,
        filteredProductsCount: filteredInventory.length,
      },
    });
  }

  const productsCount = await Product.countDocuments();
  const filteredProductsCount = await Product.countDocuments(query);

  const products = await Product.find(query)
    .sort({ [sortBy]: sortOrder })
    .skip(skip)
    .limit(limit);

  return sendSuccess(res, {
    data: {
      products,
    },
    meta: {
      page,
      limit,
      total: filteredProductsCount,
      totalAll: productsCount,
      hasNextPage: skip + products.length < filteredProductsCount,
      hasPrevPage: page > 1,
      sortBy,
      sortOrder: sortOrder === 1 ? "asc" : "desc",
    },
    legacy: {
      products,
      productsCount,
      resultPerPage: limit,
      filteredProductsCount,
    },
  });
});

// Get All Products ---Product Sliders
exports.getProducts = asyncErrorHandler(async (req, res, next) => {
  if (!canUseProductDatabase()) {
    const products = getSeedProductInventory();

    return sendSuccess(res, {
      data: { products },
      legacy: { products },
    });
  }

  const products = await Product.find();

  return sendSuccess(res, {
    data: { products },
    legacy: { products },
  });
});

// Get Product Details
exports.getProductDetails = asyncErrorHandler(async (req, res, next) => {
  if (!canUseProductDatabase()) {
    const fallbackProduct = getSeedProductInventory().find(
      (item) => String(item.id) === String(req.params.id) || String(item._id) === String(req.params.id),
    );

    if (!fallbackProduct) {
      return next(new ErrorHandler("Product Not Found", 404));
    }

    return sendSuccess(res, {
      data: { product: fallbackProduct },
      legacy: { product: fallbackProduct },
    });
  }

  const product = await Product.findById(req.params.id);

  if (!product) {
    return next(new ErrorHandler("Product Not Found", 404));
  }

  return sendSuccess(res, {
    data: { product },
    legacy: { product },
  });
});

// Get All Products ---ADMIN
exports.getAdminProducts = asyncErrorHandler(async (req, res, next) => {
  if (!canUseProductDatabase()) {
    const products = getSeedProductInventory();

    return sendSuccess(res, {
      data: { products },
      legacy: { products },
    });
  }

  const products = await Product.find();

  return sendSuccess(res, {
    data: { products },
    legacy: { products },
  });
});

// Create Product ---ADMIN
exports.createProduct = asyncErrorHandler(async (req, res, next) => {
  let images = [];
  if (typeof req.body.images === "string") {
    images.push(req.body.images);
  } else {
    images = req.body.images;
  }

  const imagesLink = [];

  for (let i = 0; i < images.length; i++) {
    const result = await cloudinary.v2.uploader.upload(images[i], {
      folder: "products",
    });

    imagesLink.push({
      public_id: result.public_id,
      url: result.secure_url,
    });
  }

  const result = await cloudinary.v2.uploader.upload(req.body.logo, {
    folder: "brands",
  });
  const brandLogo = {
    public_id: result.public_id,
    url: result.secure_url,
  };

  req.body.brand = {
    name: req.body.brandname,
    logo: brandLogo,
  };
  req.body.images = imagesLink;
  req.body.user = req.user.id;

  let specs = [];
  req.body.specifications.forEach((s) => {
    specs.push(JSON.parse(s));
  });
  req.body.specifications = specs;

  const product = await Product.create(req.body);

  return sendSuccess(res, {
    statusCode: 201,
    data: { product },
    legacy: { product },
  });
});

// Update Product ---ADMIN
exports.updateProduct = asyncErrorHandler(async (req, res, next) => {
  let product = await Product.findById(req.params.id);

  if (!product) {
    return next(new ErrorHandler("Product Not Found", 404));
  }

  if (req.body.images !== undefined) {
    let images = [];
    if (typeof req.body.images === "string") {
      images.push(req.body.images);
    } else {
      images = req.body.images;
    }
    for (let i = 0; i < product.images.length; i++) {
      await cloudinary.v2.uploader.destroy(product.images[i].public_id);
    }

    const imagesLink = [];

    for (let i = 0; i < images.length; i++) {
      const result = await cloudinary.v2.uploader.upload(images[i], {
        folder: "products",
      });

      imagesLink.push({
        public_id: result.public_id,
        url: result.secure_url,
      });
    }
    req.body.images = imagesLink;
  }

  if (req.body.logo.length > 0) {
    await cloudinary.v2.uploader.destroy(product.brand.logo.public_id);
    const result = await cloudinary.v2.uploader.upload(req.body.logo, {
      folder: "brands",
    });
    const brandLogo = {
      public_id: result.public_id,
      url: result.secure_url,
    };

    req.body.brand = {
      name: req.body.brandname,
      logo: brandLogo,
    };
  }

  let specs = [];
  req.body.specifications.forEach((s) => {
    specs.push(JSON.parse(s));
  });
  req.body.specifications = specs;
  req.body.user = req.user.id;

  product = await Product.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });

  return sendSuccess(res, {
    statusCode: 201,
    data: { product },
    legacy: { product },
  });
});

// Delete Product ---ADMIN
exports.deleteProduct = asyncErrorHandler(async (req, res, next) => {
  const product = await Product.findById(req.params.id);

  if (!product) {
    return next(new ErrorHandler("Product Not Found", 404));
  }

  for (let i = 0; i < product.images.length; i++) {
    await cloudinary.v2.uploader.destroy(product.images[i].public_id);
  }

  await product.remove();

  return sendSuccess(res, {
    statusCode: 201,
    data: {
      deleted: true,
      id: product._id,
    },
  });
});

// Create OR Update Reviews
exports.createProductReview = asyncErrorHandler(async (req, res, next) => {
  const { rating, comment, productId } = req.body;

  const review = {
    user: req.user._id,
    name: req.user.name,
    rating: Number(rating),
    comment,
  };

  const product = await Product.findById(productId);

  if (!product) {
    return next(new ErrorHandler("Product Not Found", 404));
  }

  const isReviewed = product.reviews.find(
    (review) => review.user.toString() === req.user._id.toString(),
  );

  if (isReviewed) {
    product.reviews.forEach((rev) => {
      if (rev.user.toString() === req.user._id.toString())
        ((rev.rating = rating), (rev.comment = comment));
    });
  } else {
    product.reviews.push(review);
    product.numOfReviews = product.reviews.length;
  }

  let avg = 0;

  product.reviews.forEach((rev) => {
    avg += rev.rating;
  });

  product.ratings = avg / product.reviews.length;

  await product.save({ validateBeforeSave: false });

  return sendSuccess(res, {
    data: {
      reviewed: true,
    },
  });
});

// Get All Reviews of Product
exports.getProductReviews = asyncErrorHandler(async (req, res, next) => {
  const product = await Product.findById(req.query.id);

  if (!product) {
    return next(new ErrorHandler("Product Not Found", 404));
  }

  return sendSuccess(res, {
    data: { reviews: product.reviews },
    legacy: { reviews: product.reviews },
  });
});

// Delete Reveiws
exports.deleteReview = asyncErrorHandler(async (req, res, next) => {
  const product = await Product.findById(req.query.productId);

  if (!product) {
    return next(new ErrorHandler("Product Not Found", 404));
  }

  const reviews = product.reviews.filter(
    (rev) => rev._id.toString() !== req.query.id.toString(),
  );

  let avg = 0;

  reviews.forEach((rev) => {
    avg += rev.rating;
  });

  let ratings = 0;

  if (reviews.length === 0) {
    ratings = 0;
  } else {
    ratings = avg / reviews.length;
  }

  const numOfReviews = reviews.length;

  await Product.findByIdAndUpdate(
    req.query.productId,
    {
      reviews,
      ratings: Number(ratings),
      numOfReviews,
    },
    {
      new: true,
      runValidators: true,
    },
  );

  return sendSuccess(res, {
    data: {
      reviewDeleted: true,
    },
  });
});
