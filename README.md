# Atlantist Information Model Workspace

![Atlantist EcOps architecture](./docs/assets/ecops-architecture.svg)

> An independent information-modeling workspace and research platform for adaptive geometry, polywave information modeling, and entity-centered economic operations.

**Visual language:** [Atlantist Visual System](./docs/VISUAL_SYSTEM.md) · **Research:** [EcOps study](./docs/ECOPS_ECONOMIC_OPERATIONS_STUDY.md) · [Economic interoperability](./docs/ECONOMIC_INTEROPERABILITY_FINANCE.md)

An independent, browser-based parametric building workspace for adaptive geometry and concept development. Its shared project model supports editable segments, support nodes, planar and freeform surfaces, TPS-PIM-001 information records, environmental assumptions, local-first design assistance, and model-derived concept sheets.

> **Project Status:** Active development. The hosted version at [atlantist.polsia.app](https://atlantist.polsia.app) includes integrations not yet in this open-source release. PRs welcome — see [CONTRIBUTING.md](./CONTRIBUTING.md).

## Model Workspace

The [GitHub Pages Studio](./studio/) runs without an application server or database. It saves to browser storage and exports editable JSON projects or concept SVG sheets. Local suggestions work offline. Server-backed Wallt is an optional same-origin connection when the existing server and provider are configured; GitHub Pages cannot provide it. The [workspace boundaries and build notes](./docs/BROWSER_ONLY_STUDIO.md) explain which capabilities are implemented and which require connected engineering services.

## Stack

Node.js + Express + PostgreSQL (Neon) + Three.js + WebSocket

## Quick Start

```bash
git clone https://github.com/atlantist-bim/atlantist.git
cd atlantist
npm install

# Set up your database (any PostgreSQL 14+)
cp .env.example .env
# Edit .env — set DATABASE_URL

npm run migrate   # Create all tables
npm start         # Start on port 3000
```

Or with Docker:

```bash
docker run -d --name atlantist-db -e POSTGRES_PASSWORD=localdev postgres:16-alpine
# Set DATABASE_URL=REDACTED/postgres in .env
npm run migrate && npm start
```

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string (any PG 14+ DB) |
| `PORT` | No | Server port (default: 3000) |
| `ADMIN_EMAIL` | No | Promotes that address to admin on first boot |
| `STRIPE_SECRET_KEY` | No | Stripe key for payment features |
| `ANTHROPIC_API_KEY` | No | Anthropic key for Wallt AI voice |

See `.env.example` for the full list.

## Studio capabilities

- **Adaptive geometry** — editable segments, supports, planar surfaces, 4 × 4 control-lattice freeform surfaces, and Atlantist hyperboloid/paraboloid/ruled/NURBS/revolution/sweep/loft surface engines with move, rotate and scale gizmos
- **Polywave information modeling** — TPS-PIM-001 vector records for freeform control lattices and engine-generated surface meshes, with graph-diffusion pyramids and reconstruction-quality measurement
- **Model relations** — live object/control-point graph view with project-level site assumptions
- **Design assistance** — a persistent modeling command line with offline review-before-apply proposals; optional server Wallt advisory when a configured server is reachable
- **Concept documentation** — sheet preview and SVG plan export from the active model
- **Project interchange** — validated versioned JSON import/export, including conversion from the previous Browser Studio schema
- **Local persistence** — autosave in the current browser; no database persistence or cross-device sync

Environmental values are recorded assumptions. The local workspace does not calculate structural stability, code compliance, energy performance, approvals or construction readiness. Polywave information-modeling research is complete; this implementation uses its geometry representation without claiming structural verification.

## Economic Interoperability Research

A separate research architecture explores a consent-based financial coordination layer for households, businesses, nonprofits, and public entities: account aggregation, double-entry reconciliation, debt and liquidity analysis, local/global economic mapping, and explainable opportunity comparisons across banking, insurance, taxation, business, investment, and charity. It is a proposal, not a live banking product; regulated custody, credit, insurance, payment execution, tax practice, and investment services require qualified providers and explicit authorization. See [Economic Interoperability & Adaptive Finance](./docs/ECONOMIC_INTEROPERABILITY_FINANCE.md).

## EcOps — Economic Operations Research

The proposed **EcOps** field studies how entities coordinate resources, money, obligations, production, risk and outcomes. Atlantist's proposed Economic Interoperability Layer (EIL) is its software coordination layer. The architecture separates the bank/provider's authoritative account and regulated services, Stripe's contracted payment/embedded-finance infrastructure, and EIL's entity-level reconciliation, economic mapping, scenario analysis and authorized workflow orchestration. See [EcOps — Economic Operations study](./docs/ECOPS_ECONOMIC_OPERATIONS_STUDY.md) and [Economic Interoperability & Adaptive Finance](./docs/ECONOMIC_INTEROPERABILITY_FINANCE.md).

## Key Directories

| Directory | Purpose |
|---|---|
| `server.js` | Express entry point, route mounts, WebSocket wiring |
| `routes/` | One Express Router per resource |
| `db/` | Named query functions — no inline SQL in routes |
| `services/` | Business logic: DAG solver, WS server, structural engine, energy sim, Wallt |
| `migrations/` | All schema changes (timestamped JS/SQL) |
| `public/` | Static frontend (Three.js BIM app, admin pages) |
| `jobs/` | Standalone scripts: abuse scan, forum agent, cost aggregator |
| `docs/` | User-facing documentation site |

## Database

Schema is built entirely through `migrations/`. Run `npm run migrate` to create all tables.

## License

Apache License 2.0 — see [LICENSE](./LICENSE). Third-party licenses are listed in their respective source headers.

## Contributing

See [CONTRIBUTING.md](./CONTRIBUTING.md). All contributors must agree to the DCO (sign-off on commits).

Want to help shape the platform? Visit [atlantist.cloud/contribute](https://atlantist.cloud/contribute) to join the contributor program.

## Community Ownership

Atlantist is built on a community ownership model. Contributors earn points for every merged PR, closed issue, and commit. Points convert to profit shares — the more you contribute, the larger your stake in the platform's success.

**How it works:**
- Contribute code, fixes, or documentation
- Earn points automatically after each merge
- Points accumulate and convert to profit shares at each distribution cycle
- View your balance and rank on the [contributor leaderboard](https://atlantist.cloud/contribute)

Register at [atlantist.cloud/contribute](https://atlantist.cloud/contribute) to connect your GitHub account, sign the Contributor Agreement, and set up payouts.
