import { apiRequest } from "./client";

const toNumber = (value, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const hashString = (value = "") =>
  value
    .split("")
    .reduce((acc, char) => (acc * 31 + char.charCodeAt(0)) % 100000, 7);

export const adaptProductToProperty = (product) => {
  const id = product._id || product.id;
  const totalShares = Math.max(toNumber(product.totalShares, 1000), 1);
  const availableShares = Math.min(
    Math.max(toNumber(product.availableShares, Math.floor(totalShares * 0.25)), 0),
    totalShares,
  );

  const price = toNumber(product.price, 0);
  const returns = toNumber(product.ratings, 0);
  const seed = hashString(String(id));

  return {
    id,
    createdAt: product.createdAt,
    name: product.name,
    description: product.description,
    price,
    profit: returns,
    returns,
    images: (product.images || []).map((image) => image.url || image).filter(Boolean),
    location: {
      city: product.city || "Global",
      state: product.state || "Region",
      country: product.country || "N/A",
    },
    investors: Math.max(toNumber(product.numOfReviews, 0), 0),
    totalShares,
    availableShares,
    status: product.stock > 0 ? "active" : "sold-out",
    category: product.category || "all",
    features: product.highlights || [],
    isFeatured: Boolean(product.isFeatured),
    yearBuilt: product.yearBuilt || null,
    squareFootage: toNumber(product.squareFootage, 0) || null,
    bedrooms: toNumber(product.bedrooms, 0) || null,
    bathrooms: toNumber(product.bathrooms, 0) || null,
    financials: {
      monthlyRent: toNumber(product.monthlyRent, Math.round(price * 0.01)),
      annualYield: returns,
      expenses: toNumber(product.expenses, 0),
      netIncome: toNumber(product.netIncome, 0),
    },
    virtualTour: {
      tour360Url: product.tour360Url || "",
      vrSceneUrl: product.vrSceneUrl || "",
      arModelUrl: product.arModelUrl || "",
    },
    occupancyPercent: Math.min(99, 70 + (seed % 25)),
    projectedRoi: returns,
    verified: Boolean(product.verified),
  };
};

export const getListings = async ({
  page = 1,
  limit = 12,
  keyword = "",
  category = "all",
  minPrice,
  maxPrice,
  sortBy = "createdAt",
  sortOrder = "desc",
} = {}) => {
  const query = new URLSearchParams();
  query.set("page", String(page));
  query.set("limit", String(limit));
  query.set("sortBy", sortBy);
  query.set("sortOrder", sortOrder);

  if (keyword) {
    query.set("keyword", keyword);
  }

  if (category && category !== "all") {
    query.set("category", category);
  }

  if (Number.isFinite(minPrice)) {
    query.set("minPrice", String(minPrice));
  }

  if (Number.isFinite(maxPrice)) {
    query.set("maxPrice", String(maxPrice));
  }

  const response = await apiRequest(`/product/products?${query.toString()}`);
  const products = response?.data?.products || response?.products || [];

  return {
    listings: products.map(adaptProductToProperty),
    meta: response?.meta || {
      page,
      limit,
      total: products.length,
      hasNextPage: false,
      hasPrevPage: page > 1,
    },
  };
};

export const getListingById = async (id) => {
  const response = await apiRequest(`/product/product/${id}`);
  const product = response?.data?.product || response?.product || null;
  return product ? adaptProductToProperty(product) : null;
};
