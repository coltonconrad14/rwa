## Billion Towers - Project Proposal

**1. Introduction**

Billion Towers is a proposed responsive real estate platform built with ReactJS, aiming to revolutionize the property market by leveraging emerging technologies like AR/VR and Web3.  This document outlines the project's core features, technical approach, and future roadmap.

**2. Key Features**

* **Property Listing:** Detailed listings with high-quality images and 3D models (AR/VR integration).
   - ✅ API-backed pagination, filtering (category, price), and sorting.
   - ✅ Listing detail page with property financials, key metrics, and live listing adaptation.
   - ✅ Non-production fallback inventory keeps the marketplace usable when MongoDB is offline.
   - ⏳ High-quality video and immersive media URLs (pending real data source).

* **AR/VR Property Tours:** Users can virtually explore properties using their devices, creating an immersive experience.
  - ✅ 360-degree walkthrough support with hotspot navigation.
  - ✅ Headset-ready VR mode for floor-plan inspection and room dimensions.
  - ✅ AR model viewer for furniture and tenant flow simulation.
  - ⏳ Real media URLs and third-party provider integration (pending Matterport, Kuula, etc.).

* **Advanced Search Filters:** Customizable filters based on location, price range, size, amenities, and more.
  - ✅ Multi-parameter filtering: keyword, category, price range, sort order.
  - ✅ Saved filter sets with one-click quick-apply on dashboard and profile.
  - ⏳ Multi-step filters (amenities, unit mix, tenant profile) for commercial properties.

* **Secure Transactions:** Blockchain integration for secure and transparent transactions, minimizing fraud and delays.
  - ✅ Paytm payment gateway integration with order status tracking.
   - ✅ Payment service discovery endpoint, validation, and reconciliation workflow.
  - ✅ Transaction reconciliation job for payment state validation.
  - ⏳ On-chain transaction logging and smart-contract settlement (Hardhat skeleton ready).

* **User Profiles:** Secure user accounts with personalized dashboards, saved searches, and transaction history.
  - ✅ Auth provider with JWT session tokens and preview mode for development.
  - ✅ Protected dashboard with overview, profile, and transaction pages.
  - ✅ Saved searches list with quick-apply chips on all dashboard views.
   - ✅ Marketplace quick-save / quick-apply flow with local fallback support.
  - ⏳ Advanced role hierarchy: investor, agent, property manager, admin.

* **Real Estate Agent Portal:** Dedicated portal for agents to manage listings, communications, and client interactions.
  - ✅ Agent portal skeleton with KPI dashboard and priority task queue.
  - ⏳ Listing management: upload, refresh legal docs, media management.
  - ⏳ Client CRM integration: lead pipeline, conversation history, and deal tracking.
  - ⏳ Automated document request reminders and virtual tour scheduling workflows.

* **Payment Gateway Integration:** Secure and reliable payment processing through established gateways.
  - ✅ Paytm integration with HMAC signature validation.
  - ✅ Rate limiting and input validation on payment endpoints.
  - ✅ Payment status query and admin-triggered reconciliation.
  - ⏳ Multi-gateway support (Stripe, PayPal) and subscription billing.

* **Community Forum:** A platform for users and agents to connect, share information, and engage in discussions.
  - ✅ Forum post creation, threaded replies, and search.
  - ✅ Role-gated moderation (admin / moderator can archive, restore, delete).
  - ✅ MongoDB persistence with non-production fallback.
   - ✅ Auth-gated write flows verified in the hardened API test suite.
  - ⏳ Likes, pins, reputation scoring, and user badges.
  - ⏳ Auto-moderation for spam detection and keyword filters.

* **NFT Integration (Optional):** Potentially allowing users to own and trade digital representations of properties as NFTs.
  - ⏳ Smart contract scaffolding for RWA tokenization (RWAPropertyToken.sol).
  - ⏳ Minting and ownership tracking on-chain.
  - ⏳ Marketplace for fractional share trading and secondary market.

* **Property Management Tools (Optional):** Integration with property management systems for streamlined management.
  - ⏳ Tenant lease tracking and document management.
  - ⏳ Maintenance request workflow and vendor assignment.
  - ⏳ Rent collection and financial reporting dashboards.

**3. Conclusion**

Billion Towers has the potential to redefine the real estate market by offering a seamless, secure, and technologically advanced platform.  By focusing on user experience, security, and innovation, Billion Towers aims to become the leading digital real estate marketplace in the future.  Further detailed planning, including a more specific technical architecture, budgeting, and team structure, is necessary for project commencement.

## How to build on your side?


### Install dependencies ( v18.x / v20.x )

```
   npm install
```

### Run on localhost

```
   npm start
```

## Starter Architecture

A practical starting architecture has been added here:

- [docs/STARTER_ARCHITECTURE.md](docs/STARTER_ARCHITECTURE.md)

This architecture keeps the current stack (React + Express + MongoDB + Hardhat) and defines a clear modular monolith structure you can ship quickly, then evolve into microservices later if needed.

## MVP Implementation Status (June 2026)

The following capabilities have been implemented in the current MVP build.

### Implemented Features

1. Listings and Marketplace
   - API-backed property listing browse flow with pagination, filtering, sorting, and fallback behavior.
   - Listing detail page includes AR/VR experience section with listing-level tour URL support (`tour360Url`, `vrSceneUrl`, `arModelUrl`).

2. Auth and Dashboard
   - Auth provider and protected dashboard routes.
   - Profile and Transactions dashboard pages with role-aware behaviors.
   - Dev preview mode for protected UI visualization in non-production environments.

3. Transactions and Payments
   - User transaction history endpoint and dashboard integration.
   - Payment reconciliation endpoint and background reconciliation job script.
   - Input validation and rate limiting for sensitive endpoints.

4. Community Forum
   - Forum post listing, creation, threaded replies, and moderation actions.
   - Moderation actions are role-gated (`admin` / `moderator`).
   - Persistence is MongoDB-backed when database connection is available, with non-production fallback behavior for local development.

5. Saved Searches
   - Saved search creation, retrieval, and deletion APIs tied to user accounts.
   - Marketplace save/apply/remove UX with chips mirrored on dashboard and profile.
   - Client-side local fallback when authenticated API persistence is unavailable.

### Architecture and API Improvements

1. Standardized response envelope for core API flows.
2. `/api/v1` namespace support across core domain routes.
3. Health endpoints (`/api/health/live`, `/api/health/ready`) and request-id logging middleware.
4. API contract documentation available at [docs/API_CONTRACT.md](docs/API_CONTRACT.md).

### Current Known Gaps

1. Forum and saved-search persistence require MongoDB for full multi-session durability; fallback modes are intended for local non-production use only.
2. AR/VR section is integration-ready but still depends on real tour/media URLs in listing data.

### Final Hardening Status

The current backend has been hardened and verified with end-to-end testing.

- Product listings now fall back to seeded inventory when MongoDB is unavailable.
- Payment service discovery now responds on `/api/v1/payment` instead of returning 404.
- Forum write permissions remain auth-gated as intended.
- Comprehensive API hardening suite passes `30/30` checks.

### Validation and Test Commands

Use these scripts to verify architecture behavior and quality gates:

1. `npm run lint`
   - Enforces zero-warning frontend lint quality gate.
2. `npm run test:api`
   - Runs all backend API integration tests.
3. `npm run test:api:db`
   - Runs MongoDB-backed persistence tests for forum and saved searches.
4. `npm run test:health`
   - Runs startup readiness checks for fallback mode (no DB) and connected mode (DB available).
5. `./comprehensive-api-test.sh`
   - Runs the full end-to-end hardening check across health, ETH pricing, product listings, forum, payments, error handling, and compatibility.

## MVP QA Checklist

- [docs/FRONTEND_SMOKE_TESTS.md](docs/FRONTEND_SMOKE_TESTS.md)