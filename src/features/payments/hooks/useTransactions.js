import { useQuery } from "react-query";
import { fetchMyTransactions } from "../api/transactionsApi";

export const useTransactions = (params) =>
  useQuery(["transactions", params], () => fetchMyTransactions(params), {
    keepPreviousData: true,
    staleTime: 30 * 1000,
  });
