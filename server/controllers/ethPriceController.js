/**
 * ETH Price Controller
 * Provides ETH/USD price data with simulated fluctuations
 * Cache: 6 seconds to avoid excessive API calls
 */

const { sendSuccess } = require("../utils/response");

// In-memory cache for ETH price data
let priceCache = null;
let cacheTimestamp = 0;
const CACHE_DURATION = 6000; // 6 seconds

// Price history for 24h change calculation
let priceHistory = [];
const MAX_HISTORY_POINTS = 240; // Store last 24 hours (144 with 6s intervals = 14.4min, scaled to 24h)

/**
 * Initialize price from free API (simulated with mock data)
 * In production, integrate with Kraken, CoinGecko, or similar
 */
async function initializePrice() {
  try {
    // Mock initialization with realistic ETH price
    // In production, fetch from: https://api.kraken.com/0/public/Ticker?pair=ETHUSD
    const basePrice = 2865.00; // Realistic ETH/USD price
    
    return {
      price: basePrice,
      lastUpdated: new Date().toISOString(),
      up: false,
      change24h: 0,
    };
  } catch (error) {
    console.error("Error initializing ETH price:", error);
    return {
      price: 2865.00,
      lastUpdated: new Date().toISOString(),
      up: false,
      change24h: 0,
    };
  }
}

/**
 * Simulate price change: ±0-2% per request
 * Used to create realistic price movements
 */
function simulatePriceChange(currentPrice) {
  // Random change between -2% and +2%
  const changePercent = (Math.random() - 0.5) * 0.04; // -0.02 to +0.02
  const priceChange = currentPrice * changePercent;
  const newPrice = currentPrice + priceChange;
  
  // Round to 2 decimal places
  return Math.max(newPrice, 100); // Ensure price stays positive
}

/**
 * Calculate 24h change based on price history
 */
function calculate24hChange() {
  if (priceHistory.length < 2) return 0;
  
  const oldestPrice = priceHistory[0];
  const latestPrice = priceHistory[priceHistory.length - 1];
  
  const changePercent = ((latestPrice - oldestPrice) / oldestPrice) * 100;
  return parseFloat(changePercent.toFixed(2));
}

/**
 * GET /api/eth-price
 * Returns current ETH price with market data
 */
exports.getEthPrice = async (req, res, next) => {
  try {
    const now = Date.now();
    
    // Check cache validity
    if (priceCache && (now - cacheTimestamp) < CACHE_DURATION) {
      return sendSuccess(res, {
        data: priceCache,
        meta: { cached: true },
      });
    }

    // Initialize or update price
    if (!priceCache) {
      priceCache = await initializePrice();
    } else {
      // Simulate price change
      const newPrice = simulatePriceChange(priceCache.price);
      priceCache.price = parseFloat(newPrice.toFixed(2));
    }

    // Track price history
    priceHistory.push(priceCache.price);
    if (priceHistory.length > MAX_HISTORY_POINTS) {
      priceHistory.shift();
    }

    // Update cache metadata
    priceCache.lastUpdated = new Date().toISOString();
    priceCache.change24h = calculate24hChange();
    priceCache.up = priceCache.change24h > 0;
    cacheTimestamp = now;

    sendSuccess(res, {
      data: priceCache,
      meta: { cached: false },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/eth-price/history
 * Returns price history for charting/analytics
 */
exports.getPriceHistory = async (req, res, next) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 60, 240);
    const history = priceHistory.slice(-limit);

    sendSuccess(res, {
      data: {
        prices: history,
        count: history.length,
        oldest: history[0],
        latest: history[history.length - 1],
      },
      meta: { dataPoints: history.length },
    });
  } catch (error) {
    next(error);
  }
};
