/**
 * ETH Price API Client
 * Fetches current ETH/USD price data and historical data
 */

import { apiRequest } from "./client";

/**
 * Get current ETH price
 * @returns {Promise<{price: number, lastUpdated: string, up: boolean, change24h: number}>}
 */
export async function getEthPrice() {
  try {
    const response = await apiRequest("/eth-price", {
      method: "GET",
    });
    return response.data;
  } catch (error) {
    console.error("Failed to fetch ETH price:", error);
    // Return fallback data if API fails
    return {
      price: 2865.00,
      lastUpdated: new Date().toISOString(),
      up: false,
      change24h: 0,
    };
  }
}

/**
 * Get ETH price history
 * @param {number} limit - Number of historical data points (default 60, max 240)
 * @returns {Promise<{prices: number[], count: number, oldest: number, latest: number}>}
 */
export async function getEthPriceHistory(limit = 60) {
  try {
    const response = await apiRequest(`/eth-price/history?limit=${limit}`, {
      method: "GET",
    });
    return response.data;
  } catch (error) {
    console.error("Failed to fetch ETH price history:", error);
    return {
      prices: [],
      count: 0,
      oldest: 0,
      latest: 0,
    };
  }
}
