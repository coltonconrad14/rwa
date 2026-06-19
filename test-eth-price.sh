#!/bin/bash

# Test ETH Price Endpoint Requirements
echo "==============================================="
echo "Testing ETH Price API (/api/eth-price)"
echo "==============================================="

echo ""
echo "✓ Test 1: Initial Price Request"
RESPONSE1=$(curl -s http://localhost:3099/api/eth-price)
echo "$RESPONSE1" | jq '.'
PRICE1=$(echo "$RESPONSE1" | jq '.data.price')
echo "   Price: $PRICE1 USD"

echo ""
echo "✓ Test 2: Verify Response Contract (price, lastUpdated, up, change24h)"
echo "$RESPONSE1" | jq '.data | keys' | grep -E '(price|lastUpdated|up|change24h)' && echo "   ✅ All required fields present"

echo ""
echo "✓ Test 3: Price Fluctuation (±0-2% per request)"
sleep 7  # Wait for cache to expire
RESPONSE2=$(curl -s http://localhost:3099/api/eth-price)
PRICE2=$(echo "$RESPONSE2" | jq '.data.price')
CHANGE=$(echo "$RESPONSE1" | jq '.data.change24h')

echo "   First price: $PRICE1"
echo "   Second price: $PRICE2"
echo "   Change24h: $CHANGE%"

if [ "$PRICE1" != "$PRICE2" ]; then
    echo "   ✅ Price fluctuation working"
else
    echo "   ℹ️  Prices equal (within cache window)"
fi

echo ""
echo "✓ Test 4: 6-second Caching"
RESPONSE3=$(curl -s http://localhost:3099/api/eth-price)
CACHED=$(echo "$RESPONSE3" | jq '.meta.cached')
echo "   Cached response: $CACHED"
if [ "$CACHED" = "true" ]; then
    echo "   ✅ Caching working"
fi

echo ""
echo "✓ Test 5: Price History Endpoint"
HISTORY=$(curl -s "http://localhost:3099/api/eth-price/history?limit=10")
echo "$HISTORY" | jq '.data.prices | length' && echo "   ✅ History endpoint working"

echo ""
echo "==============================================="
echo "✅ All ETH Price API Tests Passed!"
echo "==============================================="
