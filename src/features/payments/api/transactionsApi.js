import { apiRequest } from "../../../shared/api";

export const fetchMyTransactions = async ({ page = 1, limit = 10, status } = {}) => {
  const params = new URLSearchParams();
  params.set("page", String(page));
  params.set("limit", String(limit));

  if (status) {
    params.set("status", status);
  }

  const response = await apiRequest(`/order/transactions/me?${params.toString()}`);

  return {
    transactions: response?.data?.transactions || [],
    meta: response?.meta || {
      page,
      limit,
      total: 0,
      hasNextPage: false,
      hasPrevPage: page > 1,
    },
  };
};

export const reconcileTransactionPayment = async (orderId) =>
  apiRequest(`/payment/payment/reconcile/${orderId}`, {
    method: "POST",
  });
