# Billion Towers Starter Architecture

This document defines a practical architecture you can build on immediately using the current codebase and dependencies.

## Goals

1. Ship fast with a modular monolith instead of premature microservices.
2. Keep Web2 and Web3 concerns separated but integrated.
3. Make it easy to test, maintain, and later split into services.

## Current Stack (from repo)

1. Frontend: React (CRA), React Router, React Query, Framer Motion.
2. Backend: Node.js + Express + Mongoose.
3. Data: MongoDB.
4. Web3: Hardhat + Solidity contracts.
5. Media/Comms: Cloudinary, SendGrid.

## Recommended High-Level Architecture

Use a single deployable backend with domain modules (modular monolith):

1. API Gateway Layer (Express routes).
2. Application Layer (use-cases/services).
3. Domain Layer (entities, domain rules).
4. Infrastructure Layer (Mongo repos, cloud providers, email, chain adapters).

Frontend talks to backend API for most operations. Backend talks to chain providers for tokenization flows and contract reads/writes.

## Monorepo Layout (target)

Start with this layout while preserving your current app:

```text
rwa/
	docs/
		STARTER_ARCHITECTURE.md
	src/                        # React app
		app/
			router/
			providers/
		features/
			listings/
			auth/
			portfolio/
			payments/
			content/
		shared/
			api/
			ui/
			hooks/
			utils/
			constants/
	server/
		src/
			modules/
				auth/
					auth.controller.js
					auth.service.js
					auth.repository.js
					auth.schema.js
					auth.routes.js
				listings/
				transactions/
				tokenization/
				content/
				notifications/
			common/
				middleware/
				errors/
				config/
				logger/
				validators/
			integrations/
				cloudinary/
				sendgrid/
				blockchain/
			app.js
			server.js
		tests/
	contracts/
		RWAPropertyToken.sol
		RWAMarketplace.sol
	scripts/
```

Note: You can migrate incrementally from current files in server/controllers, server/routes, and server/models into server/src/modules.

## Domain Modules

Define these as first-class modules now:

1. Auth & Users
2. Listings
3. Orders/Transactions
4. Payments
5. Tokenization (on-chain interactions)
6. CMS/Pages
7. Notifications

### Module Contract (per module)

Each module should expose:

1. Routes: HTTP boundary.
2. Controller: request/response mapping.
3. Service: business rules and orchestration.
4. Repository: DB abstraction.
5. Schema/Model: persistence shape.
6. DTO/Validator: input-output contracts.

## API Design (v1)

Prefix all APIs with /api/v1 and keep resource naming consistent.

Examples:

1. GET /api/v1/listings
2. GET /api/v1/listings/:id
3. POST /api/v1/orders
4. POST /api/v1/payments/intent
5. POST /api/v1/tokenization/mint
6. GET /api/v1/pages/:slug

Response envelope:

```json
{
	"success": true,
	"data": {},
	"meta": {},
	"error": null
}
```

Error envelope:

```json
{
	"success": false,
	"data": null,
	"meta": {},
	"error": {
		"code": "VALIDATION_ERROR",
		"message": "Invalid payload"
	}
}
```

## Data Architecture

Core Mongo collections (initial):

1. users
2. listings
3. listing_media
4. orders
5. payments
6. portfolios
7. pages
8. notifications

Optional chain index collections:

1. chain_events
2. token_ownership_snapshots

Why: this gives fast UI queries without requiring direct chain reads for every page load.

## Web3 Integration Pattern

Use a chain adapter inside backend integrations/blockchain:

1. Write flow: API -> service -> adapter -> contract.
2. Read flow (hot path): API -> Mongo projection.
3. Reconciliation flow: indexer job compares chain events vs Mongo state.

Keep private keys and RPC endpoints in environment config only.

## Frontend Architecture

Feature-sliced React structure:

1. app: router, providers, global bootstrapping.
2. features: business features (listings, portfolio, payments).
3. shared: reusable UI and utilities.

State strategy:

1. Server state: React Query.
2. UI state: component state/context.
3. Auth state: lightweight context + persisted token cookie.

## Security Baseline

1. Validate all inputs at route boundary.
2. Enforce role checks in services (not only middleware).
3. Rate-limit auth and payment endpoints.
4. Store secrets only in env and deployment secret manager.
5. Add request-id tracing and audit logs for transaction endpoints.

## Observability Baseline

1. Structured logs with request id.
2. Health endpoints:
	 1. GET /health/live
	 2. GET /health/ready
3. Basic metrics: request count, latency, error rate.

## Delivery Phases

### Phase 1 (1-2 weeks)

1. Create server/src/modules and common folders.
2. Move one module end-to-end first (pages or listings).
3. Add /api/v1 namespace and response envelope.
4. Add frontend shared/api client and feature folder skeleton.

### Phase 2 (2-4 weeks)

1. Migrate auth, listings, orders, payments modules.
2. Introduce blockchain adapter + tokenization module.
3. Add integration tests for critical flows.

### Phase 3 (later)

1. Add event indexer/reconciliation job.
2. Move to Vite (from CRA) when ready.
3. Optional split of tokenization and payments into separate services.

## Immediate Next Steps for This Repo

1. Add server/src with common + modules skeleton.
2. Move pageRoute + pageController + related model into content module first.
3. Standardize API responses and error codes.
4. Add docs/API_CONTRACT.md for endpoint definitions.
5. Add tests for one happy path and one auth-protected path.

This gives you a clean, stable foundation with minimal disruption to your current code.
