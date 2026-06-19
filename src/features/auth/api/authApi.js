import { apiRequest } from "../../../shared/api";

export const fetchCurrentUser = async () => {
  const response = await apiRequest("/user/me");
  return response?.data?.user || response?.user || null;
};

export const logoutUser = async () => apiRequest("/user/logout", { method: "GET" });
