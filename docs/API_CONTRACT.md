# API Contract (v1)

This document defines the current v1 API contract for the implemented listing, payment, and transaction flows.

## Response Envelope

Successful responses:

```json
{
  "success": true,
  "data": {},
  "meta": {},
  "error": null
}
```

Error responses:

```json
{
  "success": false,
  "message": "Human readable message",
  "data": null,
  "meta": {},
  "error": {
    "code": "INTERNAL_ERROR",
    "message": "Human readable message"
  },
  "requestId": "uuid"
}
```

## Listings

### GET /api/v1/product/products

Query params:
- `page` (number, default `1`)
- `limit` (number, default `12`, max `60`)
- `keyword` (string)
- `category` (string)
- `minPrice` (number)
- `maxPrice` (number)
- `sortBy` (`price`, `ratings`, `numOfReviews`, `createdAt`, etc.)
- `sortOrder` (`asc` or `desc`)

Response:

```json
{
  "success": true,
  "data": {
    "products": []
  },
  "meta": {
    "page": 1,
    "limit": 12,
    "total": 100,
    "totalAll": 120,
    "hasNextPage": true,
    "hasPrevPage": false,
    "sortBy": "price",
    "sortOrder": "asc"
  },
  "error": null
}
```

### GET /api/v1/product/product/:id

Returns a single listing product by id.

## Payments

### POST /api/v1/payment/payment/process

Body:

```json
{
  "amount": 2.5,
  "email": "user@example.com",
  "phoneNo": "1234567890"
}
```

Response contains signed Paytm params under `data.paytmParams`.

### GET /api/v1/payment/payment/status/:id

Returns transaction status for the Paytm order id.

### POST /api/v1/payment/payment/reconcile/:id

Triggers on-demand reconciliation against Paytm for a specific order id.

Response:

```json
{
  "success": true,
  "data": {
    "payment": {},
    "reconciledAt": "2026-06-19T00:00:00.000Z"
  },
  "meta": {},
  "error": null
}
```

## Transactions (Dashboard)

### GET /api/v1/order/transactions/me

Authenticated endpoint for user transaction history.

Query params:
- `page` (number, default `1`)
- `limit` (number, default `10`, max `50`)
- `status` (optional payment status filter)

Response:

```json
{
  "success": true,
  "data": {
    "transactions": [
      {
        "orderId": "...",
        "paymentOrderId": "oid...",
        "paymentTxnId": "...",
        "amount": 1250,
        "paymentStatus": "TXN_SUCCESS",
        "paymentMessage": "Txn Success",
        "orderStatus": "Processing",
        "createdAt": "2026-06-19T00:00:00.000Z",
        "paidAt": "2026-06-19T00:00:00.000Z",
        "itemCount": 2
      }
    ]
  },
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 32,
    "hasNextPage": true,
    "hasPrevPage": false
  },
  "error": null
}
```

## Reconciliation Job

Manual reconciliation can be run with:

```bash
npm run payments:reconcile
```

The job checks recent non-success payment records and refreshes them from Paytm.
