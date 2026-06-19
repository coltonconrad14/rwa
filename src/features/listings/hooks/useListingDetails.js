import { useQuery } from "react-query";
import { fetchListingDetails } from "../api/listingsApi";

export const useListingDetails = (listingId) =>
  useQuery(["listing", listingId], () => fetchListingDetails(listingId), {
    enabled: Boolean(listingId),
    staleTime: 60 * 1000,
  });
