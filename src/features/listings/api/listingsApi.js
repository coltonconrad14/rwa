import { getListingById, getListings } from "../../../shared/api";

export const fetchListings = async (params) => getListings(params);

export const fetchListingDetails = async (listingId) => getListingById(listingId);
