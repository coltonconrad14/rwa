const express = require('express');
const { getEthPrice, getPriceHistory } = require('../controllers/ethPriceController');

const router = express.Router();

/**
 * GET /api/eth-price
 * Returns current ETH/USD price with 24h change and up/down indicator
 * Response: { price: number, lastUpdated: string, up: boolean, change24h: number }
 */
router.get('/', getEthPrice);

/**
 * GET /api/eth-price/history
 * Returns historical price data for the last N minutes
 * Query params: limit (default 60, max 240)
 */
router.get('/history', getPriceHistory);

module.exports = router;
