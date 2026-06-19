# Billion Towers

Billion Towers is a real-estate trading UI and API built around a modular React + Express stack. The current implementation focuses on marketplace browsing, ETH pricing, forum interactions, saved searches, dashboard pages, and payment/status flows.

## What Is Implemented

- Marketplace browsing with pagination, filtering, sorting, and a fallback inventory when MongoDB is offline.
- Property detail pages with financial metrics and AR/VR placeholders.
- ETH price API with caching, simulated price movement, and a history endpoint.
- Landing page ETH liquidity spotlight that prominently surfaces live ETH conversion and 24h movement.
- Auth-gated dashboard, profile, and transaction pages.
- Community forum with threaded replies and role-gated moderation.
- Saved searches with server persistence when available and local fallback when it is not.
- Payment reconciliation and a payment service discovery endpoint.

## Implementation Approach

I built the app as a modular monolith instead of splitting services too early. The frontend uses React with feature-oriented folders, React Query for server state, and a shared API client. The backend uses Express with a consistent response envelope, route-level validation, and a clear split between controllers, routes, models, and utilities.

The main goal was to keep the UI functional in both connected and disconnected environments. Where the app needed to work without MongoDB, I added fallback data paths rather than blocking the experience.

## Key Architectural Decisions

### 1. Modular monolith backend
The backend stays in one deployable service, but the code is organized by domain: listings, forum, payments, auth, and content. That keeps the codebase easy to navigate without forcing a service split before the boundaries are proven.

### 2. Standard API envelope
Successful responses use a consistent shape:

```json
{
  "success": true,
  "data": {},
  "meta": {},
  "error": null
}
```

That made the frontend simpler and reduced per-endpoint branching.

### 3. Graceful fallback modes
Listings and forum flows can continue in non-production when MongoDB is unavailable. This keeps the UI usable for local development and demo sessions, while still supporting persistence when the database is connected.

### 4. Minimal, explicit routes
The public routes were trimmed down to the core navigation paths, and dashboard subpages now use simple breadcrumb-style paths rather than repeating tab bars everywhere.

### 5. Narrow auth surface
Write operations remain auth-gated. Preview mode exists for UI review, but protected actions still require proper authentication behavior.

## Trade-Offs

- I chose fallback data over hard failures for listings and forum reads. That improves developer experience, but it means local data can diverge from live persistence.
- I kept the backend monolithic. That is faster to ship and easier to test, but it is less independently scalable than split services.
- I used simulated ETH pricing instead of an external market feed. That makes the app deterministic for demos and testing, but it is not a real market source.
- I preserved some route aliases for compatibility. That slightly increases surface area, but it avoids breaking existing paths while the app stabilizes.

## Hardening and Validation

The current codebase has been validated with linting and end-to-end API tests.

- `npm run lint` passes with zero warnings.
- `npm run test:api` passes.
- `npm run test:health` passes.
- `./comprehensive-api-test.sh` passes `30/30` checks.

### Final Turn-In Pass (2026-06-19)

Verified in one final readiness sweep:

- `npm run lint`
- `npm run test:api`
- `npm run test:health`
- `./comprehensive-api-test.sh`

Outcome: all checks passed, including response contract validation, auth/error handling, cache behavior, and backward compatibility endpoints.

The hardening pass confirmed:

- Product listings fall back to seeded inventory when MongoDB is unavailable.
- Payment service discovery responds on `/api/v1/payment`.
- Forum write permissions remain auth-gated as intended.
- ETH pricing, caching, response contracts, and backward compatibility all behave as expected.

## What I Would Improve With More Time

1. Replace the simulated ETH feed with a real market price integration.
2. Move fallback listing data into a more explicit seed/store layer.
3. Expand forum capabilities with likes, pins, and moderation tooling.
4. Add stronger dashboard analytics and notification flows.
5. Harden payment flows with broader gateway support and deeper reconciliation reporting.
6. Expand the automated test suite with visual smoke tests and load tests.
7. Migrate the frontend from CRA to a modern build tool when the app structure settles.

## Run It Locally

```bash
npm install
npm run backend
npm run frontend
```

Useful checks:

```bash
npm run lint
npm run test:api
npm run test:api:db
npm run test:health
./comprehensive-api-test.sh
```

## Related Docs

- [docs/STARTER_ARCHITECTURE.md](docs/STARTER_ARCHITECTURE.md)
- [docs/API_CONTRACT.md](docs/API_CONTRACT.md)
- [docs/FRONTEND_SMOKE_TESTS.md](docs/FRONTEND_SMOKE_TESTS.md)
