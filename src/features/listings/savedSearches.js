import { apiRequest } from "../../shared/api";

const storageKey = "rwa-marketplace-saved-searches";
const maxSavedSearches = 8;

const isBrowser = typeof window !== "undefined";

const safeParse = (value, fallback) => {
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

const getLocalSavedSearches = () => {
  if (!isBrowser) {
    return [];
  }

  const raw = window.localStorage.getItem(storageKey);
  if (!raw) {
    return [];
  }

  const parsed = safeParse(raw, []);
  if (!Array.isArray(parsed)) {
    return [];
  }

  return parsed;
};

const setLocalSavedSearches = (savedSearches) => {
  if (!isBrowser) {
    return;
  }

  window.localStorage.setItem(storageKey, JSON.stringify(savedSearches));
};

export const getSavedSearches = async () => {
  try {
    const response = await apiRequest("/user/saved-searches");
    const savedSearches = response?.data?.savedSearches || response?.savedSearches || [];
    setLocalSavedSearches(savedSearches);
    return savedSearches;
  } catch {
    return getLocalSavedSearches();
  }
};

export const saveMarketplaceSearch = async ({ label, params }) => {
  const normalizedLabel = String(label || "Saved search").trim() || "Saved search";

  try {
    await apiRequest("/user/saved-searches", {
      method: "POST",
      body: JSON.stringify({ label: normalizedLabel, params }),
    });

    return await getSavedSearches();
  } catch {
    const current = getLocalSavedSearches();
    const nextSearch = {
      id: `s-${Date.now()}`,
      label: normalizedLabel,
      params,
      createdAt: new Date().toISOString(),
    };

    const deduped = current.filter(
      (item) => JSON.stringify(item.params || {}) !== JSON.stringify(params || {}),
    );
    const next = [nextSearch, ...deduped].slice(0, maxSavedSearches);
    setLocalSavedSearches(next);
    return next;
  }
};

export const removeMarketplaceSearch = async (id) => {
  try {
    await apiRequest(`/user/saved-searches/${id}`, {
      method: "DELETE",
    });
    return await getSavedSearches();
  } catch {
    const next = getLocalSavedSearches().filter((item) => item.id !== id);
    setLocalSavedSearches(next);
    return next;
  }
};

export const buildMarketplaceSearchPath = (params = {}) => {
  const query = new URLSearchParams();

  if (params.keyword) {
    query.set("q", params.keyword);
  }
  if (params.category && params.category !== "all") {
    query.set("category", params.category);
  }
  if (Number.isFinite(params.minPrice)) {
    query.set("minPrice", String(params.minPrice));
  }
  if (Number.isFinite(params.maxPrice)) {
    query.set("maxPrice", String(params.maxPrice));
  }
  if (params.sortBy) {
    query.set("sortBy", params.sortBy);
  }
  if (params.sortOrder) {
    query.set("sortOrder", params.sortOrder);
  }

  const suffix = query.toString();
  return suffix ? `/marketplace?${suffix}` : "/marketplace";
};