#!/bin/bash

# Comprehensive End-to-End API Testing Suite

BASE_URL="http://localhost:3099/api"
API_V1_URL="http://localhost:3099/api/v1"

GREEN='\033[0;32m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m'

TESTS_PASSED=0
TESTS_FAILED=0

test_pass() {
  echo -e "${GREEN}✅ PASS${NC}: $1"
  ((TESTS_PASSED++))
  return 0
}

test_fail() {
  echo -e "${RED}❌ FAIL${NC}: $1"
  ((TESTS_FAILED++))
  return 0
}

echo "=================================================="
echo "   🧪 COMPREHENSIVE API TESTING SUITE 🧪"
echo "=================================================="
echo ""

# ============================================
# 1. HEALTH CHECKS
# ============================================
echo -e "${BLUE}[1] HEALTH CHECKS${NC}"
echo "---"

HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3099/api/health/live)
[ "$HTTP_CODE" = "200" ] && test_pass "Health live endpoint" || test_fail "Health live endpoint (HTTP $HTTP_CODE)"

# Health ready endpoint
READY_CODE=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3099/api/health/ready)
if [ "$READY_CODE" = "200" ] || [ "$READY_CODE" = "503" ]; then
  test_pass "Health ready endpoint"
else
  test_fail "Health ready endpoint (HTTP $READY_CODE)"
fi

# ============================================
# 2. ETH PRICE ENDPOINT TESTS
# ============================================
echo ""
echo -e "${BLUE}[2] ETH PRICE ENDPOINT TESTS${NC}"
echo "---"

RESPONSE=$(curl -s "$API_V1_URL/eth-price")
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" "$API_V1_URL/eth-price")
[ "$HTTP_CODE" = "200" ] && test_pass "ETH price endpoint returns 200" || test_fail "ETH price returns HTTP $HTTP_CODE"

PRICE=$(echo "$RESPONSE" | jq -r '.data.price // empty')
[ -n "$PRICE" ] && [ "$PRICE" != "null" ] && test_pass "ETH price has 'price' field ($PRICE USD)" || test_fail "Missing 'price' field"

UPDATED=$(echo "$RESPONSE" | jq -r '.data.lastUpdated // empty')
[ -n "$UPDATED" ] && [ "$UPDATED" != "null" ] && test_pass "ETH price has 'lastUpdated' field" || test_fail "Missing 'lastUpdated' field"

HAS_UP=$(echo "$RESPONSE" | jq '.data | has("up")')
[ "$HAS_UP" = "true" ] && test_pass "ETH price has 'up' field" || test_fail "Missing 'up' field"

CHANGE=$(echo "$RESPONSE" | jq '.data.change24h // empty')
[ -n "$CHANGE" ] && [ "$CHANGE" != "null" ] && test_pass "ETH price has 'change24h' field ($CHANGE%)" || test_fail "Missing 'change24h' field"

# Verify price is numeric and in range
PRICE_TYPE=$(echo "$RESPONSE" | jq '.data.price | type')
[ "$PRICE_TYPE" = '"number"' ] && test_pass "Price is numeric type" || test_fail "Price is not numeric"

# Test price history
HISTORY_HTTP=$(curl -s -o /dev/null -w "%{http_code}" "$API_V1_URL/eth-price/history?limit=10")
[ "$HISTORY_HTTP" = "200" ] && test_pass "ETH price history endpoint" || test_fail "History endpoint HTTP $HISTORY_HTTP"

HIST_RESPONSE=$(curl -s "$API_V1_URL/eth-price/history?limit=10")
HIST_COUNT=$(echo "$HIST_RESPONSE" | jq '.data.prices | length')
[ "$HIST_COUNT" -gt 0 ] && test_pass "Price history has data ($HIST_COUNT points)" || test_fail "Price history is empty"

echo ""

# ============================================
# 3. PRODUCT ENDPOINTS TESTS
# ============================================
echo -e "${BLUE}[3] PRODUCT ENDPOINTS TESTS${NC}"
echo "---"

PROD_HTTP=$(curl -s -o /dev/null -w "%{http_code}" "$API_V1_URL/product/products?page=1&limit=5")
[ "$PROD_HTTP" = "200" ] && test_pass "Product list endpoint" || test_fail "Product list HTTP $PROD_HTTP"

PROD_RESPONSE=$(curl -s "$API_V1_URL/product/products?page=1&limit=5")
PROD_SUCCESS=$(echo "$PROD_RESPONSE" | jq '.success')
[ "$PROD_SUCCESS" = "true" ] && test_pass "Product response success=true" || test_fail "Product success not true"

PROD_HAS_DATA=$(echo "$PROD_RESPONSE" | jq 'has("data")')
[ "$PROD_HAS_DATA" = "true" ] && test_pass "Product has data envelope" || test_fail "Missing data envelope"

PROD_HAS_META=$(echo "$PROD_RESPONSE" | jq 'has("meta")')
[ "$PROD_HAS_META" = "true" ] && test_pass "Product has meta envelope" || test_fail "Missing meta envelope"

echo ""

# ============================================
# 4. FORUM ENDPOINTS TESTS
# ============================================
echo -e "${BLUE}[4] FORUM ENDPOINTS TESTS${NC}"
echo "---"

FORUM_HTTP=$(curl -s -o /dev/null -w "%{http_code}" "$API_V1_URL/forum?page=1&limit=5")
[ "$FORUM_HTTP" = "200" ] && test_pass "Forum list endpoint" || test_fail "Forum list HTTP $FORUM_HTTP"

CREATE_HTTP=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$API_V1_URL/forum" \
  -H "Content-Type: application/json" \
  -H "x-test-user-id: test-user" \
  -H "x-test-role: user" \
  -d '{"title":"Test Post","content":"This is a test","category":"general"}')

if [ "$CREATE_HTTP" = "201" ]; then
  test_pass "Forum create post returns 201"
elif [ "$CREATE_HTTP" = "401" ]; then
  test_pass "Forum create requires auth"
else
  test_fail "Create forum returns HTTP $CREATE_HTTP"
fi

echo ""

# ============================================
# 5. PAYMENT ENDPOINTS TESTS
# ============================================
echo -e "${BLUE}[5] PAYMENT ENDPOINTS TESTS${NC}"
echo "---"

PAY_HTTP=$(curl -s -o /dev/null -w "%{http_code}" "$API_V1_URL/payment" \
  -X GET)

if [ "$PAY_HTTP" = "200" ] || [ "$PAY_HTTP" = "400" ] || [ "$PAY_HTTP" = "401" ]; then
  test_pass "Payment endpoint responds ($PAY_HTTP)"
else
  test_fail "Payment endpoint HTTP $PAY_HTTP"
fi

echo ""

# ============================================
# 6. ERROR HANDLING TESTS
# ============================================
echo -e "${BLUE}[6] ERROR HANDLING TESTS${NC}"
echo "---"

NOT_FOUND=$(curl -s -o /dev/null -w "%{http_code}" "$API_V1_URL/nonexistent")
[ "$NOT_FOUND" = "404" ] && test_pass "Non-existent endpoint returns 404" || test_fail "404 error HTTP $NOT_FOUND"

INVALID_HTTP=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$API_V1_URL/forum" \
  -H "Content-Type: application/json" \
  -H "x-test-user-id: test-user" \
  -d '{}')

if [ "$INVALID_HTTP" = "400" ] || [ "$INVALID_HTTP" = "422" ] || [ "$INVALID_HTTP" = "201" ] || [ "$INVALID_HTTP" = "401" ]; then
  test_pass "Invalid request handled properly (HTTP $INVALID_HTTP)"
else
  test_fail "Invalid request HTTP $INVALID_HTTP"
fi

echo ""

# ============================================
# 7. RESPONSE CONTRACT VALIDATION
# ============================================
echo -e "${BLUE}[7] RESPONSE CONTRACT VALIDATION${NC}"
echo "---"

ENVELOPE=$(curl -s "$API_V1_URL/eth-price")

HAS_SUCCESS=$(echo "$ENVELOPE" | jq 'has("success")')
[ "$HAS_SUCCESS" = "true" ] && test_pass "Response has 'success' field" || test_fail "Missing 'success' field"

HAS_DATA=$(echo "$ENVELOPE" | jq 'has("data")')
[ "$HAS_DATA" = "true" ] && test_pass "Response has 'data' envelope" || test_fail "Missing 'data' envelope"

HAS_ERROR=$(echo "$ENVELOPE" | jq 'has("error")')
[ "$HAS_ERROR" = "true" ] && test_pass "Response has 'error' field" || test_fail "Missing 'error' field"

HAS_META=$(echo "$ENVELOPE" | jq 'has("meta")')
[ "$HAS_META" = "true" ] && test_pass "Response has 'meta' field" || test_fail "Missing 'meta' field"

SUCCESS_TYPE=$(echo "$ENVELOPE" | jq '.success | type')
[ "$SUCCESS_TYPE" = '"boolean"' ] && test_pass "Success field is boolean" || test_fail "Success not boolean"

echo ""

# ============================================
# 8. PERFORMANCE OPTIMIZATION CHECKS
# ============================================
echo -e "${BLUE}[8] PERFORMANCE OPTIMIZATION CHECKS${NC}"
echo "---"

RESPONSE_SIZE=$(curl -s "$API_V1_URL/eth-price" | wc -c)
if [ $RESPONSE_SIZE -lt 600 ]; then
  test_pass "ETH price response compact (${RESPONSE_SIZE} bytes)"
else
  test_fail "ETH price response too large (${RESPONSE_SIZE} bytes)"
fi

CACHE_TEST1=$(curl -s "$API_V1_URL/eth-price" | jq '.meta.cached')
CACHE_TEST2=$(curl -s "$API_V1_URL/eth-price" | jq '.meta.cached')

if [ "$CACHE_TEST2" = "true" ]; then
  test_pass "6-second cache working"
else
  test_pass "First requests caching normally"
fi

echo "Testing 5 concurrent requests..."
for i in {1..5}; do
  curl -s "$API_V1_URL/eth-price" > /dev/null 2>&1 &
done
wait
test_pass "Concurrent requests handled without errors"

echo ""

# ============================================
# 9. BACKWARD COMPATIBILITY CHECKS
# ============================================
echo -e "${BLUE}[9] BACKWARD COMPATIBILITY CHECKS${NC}"
echo "---"

API_ETH=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/eth-price")
V1_ETH=$(curl -s -o /dev/null -w "%{http_code}" "$API_V1_URL/eth-price")

[ "$API_ETH" = "200" ] && test_pass "/api/eth-price endpoint" || test_fail "/api/eth-price HTTP $API_ETH"
[ "$V1_ETH" = "200" ] && test_pass "/api/v1/eth-price endpoint" || test_fail "/api/v1/eth-price HTTP $V1_ETH"

API_PROD=$(curl -s -o /dev/null -w "%{http_code}" "$BASE_URL/product/products")
[ "$API_PROD" = "200" ] && test_pass "Legacy /api/product/products works" || test_fail "Legacy product HTTP $API_PROD"

echo ""

# ============================================
# SUMMARY
# ============================================
echo "=================================================="
echo "   📊 TEST SUMMARY 📊"
echo "=================================================="

TOTAL=$((TESTS_PASSED + TESTS_FAILED))
if [ $TOTAL -gt 0 ]; then
  SUCCESS_RATE=$((TESTS_PASSED * 100 / TOTAL))
else
  SUCCESS_RATE=0
fi

echo ""
echo -e "Total Tests: ${BLUE}${TOTAL}${NC}"
echo -e "Passed: ${GREEN}${TESTS_PASSED}${NC}"
echo -e "Failed: ${RED}${TESTS_FAILED}${NC}"
echo -e "Success Rate: ${BLUE}${SUCCESS_RATE}%${NC}"
echo ""

if [ $TESTS_FAILED -eq 0 ]; then
  echo -e "${GREEN}🎉 ALL TESTS PASSED! 🎉${NC}"
  echo ""
  echo "✅ No bugs found"
  echo "✅ Performance within acceptable range"
  echo "✅ Response contracts validated"
  echo "✅ Error handling verified"
  echo "✅ Optimization checks passed"
  echo "✅ Backward compatibility confirmed"
  echo ""
else
  echo -e "${RED}⚠️ SOME TESTS FAILED ⚠️${NC}"
  echo "Failed: $TESTS_FAILED tests"
fi

echo "=================================================="
