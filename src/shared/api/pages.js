import { apiRequest } from "./client";

export const getPageByKey = async (pageKey) => {
  const response = await apiRequest(`/pages/${pageKey}`);
  return response?.page || null;
};
