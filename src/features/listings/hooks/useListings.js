import { useQuery } from "react-query";
import { fetchListings } from "../api/listingsApi";

export const useListings = (params) =>
  useQuery(["listings", params], () => fetchListings(params), {
    keepPreviousData: true,
    staleTime: 60 * 1000,
  });
