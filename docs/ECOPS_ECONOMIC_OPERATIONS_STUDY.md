# EcOps — Economic Operations

![Atlantist EcOps architecture](./assets/ecops-architecture.svg)

**Working field proposal:** Economic Operations (EcOps)  
**Status:** Exploratory research framework; terminology and boundaries require validation  
**Repository:** Atlantist · **Related:** [Economic Interoperability & Adaptive Finance](./ECONOMIC_INTEROPERABILITY_FINANCE.md)

![EcOps operating cycle](./assets/ecops-operating-cycle.svg)

## 1. Executive definition

**EcOps (Economic Operations)** is a proposed applied field concerned with the design, coordination, optimization, and accountable execution of economic activity at the level of an entity and across networks of entities.

It studies how an entity's resources, money, obligations, capabilities, risks, and objectives are translated into coordinated economic actions—and how the resulting flows and outcomes are measured and reconciled.

EcOps is not presented as an already established academic discipline with a settled definition. It is a proposed synthesis and research program drawing on:
- operations research and management science;
- financial economics and corporate finance;
- accounting, treasury and working-capital management;
- industrial organization and supply-chain operations;
- payment systems and financial-market infrastructure;
- risk management, insurance and actuarial science;
- public economics, taxation and nonprofit governance;
- information systems, graph theory, optimization and AI governance.

There is established work at the interface of financial modeling and operations research; EcOps would organize a broader entity-centered operational practice around that intersection rather than claim to replace those fields.

## 2. Working definition and unit of analysis

### 2.1 The economic entity as an operating system

The primary unit is an **economic entity**: a household, individual, business, nonprofit, cooperative, public agency, or other legally or operationally defined actor.

An entity has:
- **resources:** cash, deposits, assets, labor, skills, inventory, infrastructure, data and access rights;
- **claims:** receivables, securities, contractual rights and expected inflows;
- **obligations:** debt, payables, payroll, taxes, premiums, grants restrictions and service commitments;
- **capabilities:** production, service delivery, purchasing, financing, risk-bearing and coordination capacity;
- **objectives:** solvency, liquidity, growth, resilience, productivity, welfare, public benefit or a user-defined combination;
- **constraints:** law, contracts, timing, geography, risk tolerance, liquidity, eligibility, governance and consent.

EcOps asks: given the entity's verified state and constraints, what actions are feasible, what outcomes may follow, how should actions be sequenced, and how will actual results be reconciled?

### 2.2 Entity, transaction, operation, outcome

Keep these concepts distinct:

- **Transaction:** an exchange or transfer event.
- **Operation:** a coordinated set of activities that changes an entity's economic state or delivers an outcome.
- **Process:** a repeatable sequence of operations.
- **Portfolio:** a set of resources, obligations, projects and risks managed together.
- **Network:** interacting entities connected by flows, contracts, supply relationships and financial claims.
- **Outcome:** a measured change in financial position, productive capacity, service, resilience or social/environmental result.

One payment is not necessarily one operation. A single operation may contain many payments, non-cash activities and contingent obligations.

## 3. EcOps system model

Represent an entity at time (t) with a state vector:

[
x_e(t) = [A,L,C,K,R,O,G]
]

where:
- (A): assets and resources;
- (L): liabilities and contractual obligations;
- (C): cash and liquidity by currency and maturity;
- (K): productive capabilities and capacity;
- (R): risk exposures and protections;
- (O): objectives and outcome measures;
- (G): governance, authority, restrictions and consent.

An operation (a) transforms the state:

[
x_e(t+1) = f(x_e(t),a,omega_t)
]

where (omega_t) represents uncertain external conditions such as prices, demand, rates, delivery, default, weather, regulation or market access.

The engine should not optimize a single number. It should solve a constrained, multi-objective decision problem:

[
max_{a in mathcal{F}(x_e)}
left[
w_L L(a)+w_S S(a)+w_P P(a)+w_R R(a)+w_D D(a)
-w_C C(a)-w_U U(a)
ight]
]

where:
- (L): liquidity fit;
- (S): solvency / resilience contribution;
- (P): productive output or capacity contribution;
- (R): risk reduction / protection;
- (D): debt-cost and obligation improvement;
- (C): total explicit and implicit cost;
- (U): uncertainty and downside exposure;
- (mathcal{F}): feasible actions after hard legal, contractual, liquidity, eligibility, risk and authorization constraints.

Weights must be visible and user-configurable. Some constraints are non-negotiable and cannot be traded away by a high score. A system may return multiple Pareto-efficient options rather than pretend that every entity has one universal optimum.

## 4. Five operational domains

### 4.1 Resource operations
How cash, labor, inventory, equipment, intellectual property, energy, time and infrastructure are acquired, allocated, maintained and released.

Questions:
- What resources are genuinely available, after restrictions and commitments?
- Which capacity is idle, bottlenecked or underutilized?
- What is the opportunity cost of retaining or deploying a resource?

### 4.2 Financial operations
How the entity receives, holds, transfers, finances, protects, reconciles and reports money and financial claims.

Questions:
- What is the cash runway and maturity profile?
- What does each payment cost end-to-end?
- Which debts are expensive or fragile?
- Which claims are gross, net, contingent, secured, disputed or legally offsettable?

### 4.3 Production and exchange operations
How resources become goods, services, income, supplier payments, customer value and productive capacity.

Questions:
- Which operation produces measurable output?
- What is the cash conversion cycle?
- Where do delays, inventory, rework, capacity constraints or supplier concentration reduce performance?
- Does an apparently profitable operation consume too much working capital?

### 4.4 Risk and protection operations
How the entity identifies, transfers, reduces, accepts and finances risk through insurance, diversification, reserves, contracts, security and continuity planning.

Questions:
- Which loss scenarios threaten continuity?
- Is the risk insurable, preventable, retainable or transferable?
- Does the policy actually match the exposure and jurisdiction?

### 4.5 Public and social-purpose operations
How public agencies, nonprofits, households and businesses coordinate tax obligations, grants, donations, procurement, community investment and measurable public benefit.

Questions:
- Are funds restricted or fiduciary?
- Are outputs and outcomes independently evidenced?
- Who benefits, who bears risk, and who is accountable?

## 5. The EcOps operating cycle

1. **Observe:** import verified data and record source, timestamp, scope and uncertainty.
2. **Reconcile:** align accounts, ledger entries, contracts, obligations and real-world operations.
3. **Model:** calculate entity state, cash-flow timing, risks, capacity and external dependencies.
4. **Generate:** identify feasible options across work, debt, reserve, savings, investment, insurance, tax, procurement and social-purpose activity.
5. **Compare:** disclose cost, expected benefit, uncertainty, downside, liquidity, eligibility and conflicts.
6. **Authorize:** obtain an explicit mandate from a person or entity with appropriate authority.
7. **Execute:** hand off to the responsible bank, payment provider, lender, insurer, broker, tax professional or charity.
8. **Confirm:** wait for provider-confirmed acceptance, settlement or other authoritative status.
9. **Measure:** compare expected with realized outcomes.
10. **Learn:** update forecasts and policies using consented, appropriately minimized data.

The cycle is closed-loop, but not self-authorizing. An AI system can monitor and propose; execution authority is scoped, revocable and independently enforced.

## 6. EIL as EcOps software infrastructure

**Economic Interoperability Layer (EIL)** is the proposed software layer that makes EcOps operational.

EIL should be a modular plugin or service layer attached to an entity's existing operating environment, not a replacement for the entity's bank, accounting system, ERP, insurer or legal identity.

### 6.1 Reference architecture

```text
Entity / user / organization
    |
Atlantist EcOps workspace (goals, policies, approvals)
    |
EIL — Economic Interoperability Layer
    |-- Entity and authority registry
    |-- Account / obligation / contract graph
    |-- Canonical event ledger and reconciliation
    |-- Economic map (local / sector / global)
    |-- Opportunity and scenario engine
    |-- Behavioral templates and workflow orchestration
    |-- Outcome measurement and audit
    |
Provider adapters
    |-- Bank / deposit core (authoritative account and deposit records)
    |-- Stripe (payments, Connect, payouts; Treasury for Platforms if approved)
    |-- Other account aggregation / payment rails
    |-- Lenders and credit bureaus
    |-- Insurers and licensed producers
    |-- Tax systems / qualified professionals
    |-- Brokers / investment custodians
    |-- Charities / grant systems
    |
External markets, public datasets and counterparties
```

### 6.2 Proposed role separation: bank, Stripe, EIL

The user's shorthand—"Stripe as engine, bank as core, EIL as plugin"—is a useful initial product mental model, with these precise boundaries:

**Bank = regulated deposit / account foundation.**
The bank or other legally authorized deposit-taking institution maintains the authoritative deposit obligation and records, controls the relevant account relationship, and performs the banking functions specified in its charter and agreements. If credit is offered, the actual lender and its underwriting authority must be identified. A bank is not a generic interchangeable database.

**Stripe = payment and embedded-finance infrastructure, where contracted and eligible.**
Stripe Connect supports platform onboarding, payment flows, connected accounts, fees and payouts. Stripe Treasury for Platforms can provide embedded financial accounts through bank partnerships, subject to product eligibility, agreements, geographic limitations and additional approval. Stripe is a financial technology provider, not itself the bank holding insured deposits. Its role is not a universal substitute for a bank's core ledger or for all market, insurance, tax and investment providers.

**EIL = entity-level coordination and intelligence.**
EIL normalizes information from the bank, Stripe and other providers; reconciles events; models the entity's economic position; compares actions; applies the entity's policies; and coordinates authorized workflows. EIL should not custody funds or represent its mirror ledger as the bank's authoritative ledger.

This is a logical architecture, not a claim that a particular Stripe product, bank, account type, geography or API capability has been approved for Atlantist.

### 6.3 Why provider neutrality matters

Stripe can be the first payment integration because Atlantist already uses Stripe for marketplace and contributor payment workflows. It should be an adapter, not a hard dependency of the EcOps domain model.

The bank adapter and Stripe adapter should implement common capability interfaces. The same EIL entity and transaction model should remain valid if the provider changes, a second bank is added, or a country uses a different payment rail.

## 7. Behavioral templates as entity operating policies

Templates define conditional workflows. They must be inspectable, versioned and approved by the entity.

Examples:
- `liquidity_guard`: protect a minimum reserve before any optional allocation.
- `obligation_waterfall`: prioritize payroll, taxes, secured debt, essential suppliers and other obligations according to law and entity policy.
- `debt_cost_review`: compare repayment, refinancing and liquidity retention.
- `productive_capacity_review`: compare hiring, training, equipment, inventory and outsourced capacity.
- `cash_sweep_candidate`: identify cash above reserve and compare eligible deposit options.
- `payment_route_review`: compare provider fees, settlement time, FX, failure rates and reversibility.
- `insurance_gap_review`: detect exposures not clearly matched by existing policy.
- `tax_reserve_review`: estimate and earmark cash for expected obligations using source-backed assumptions.
- `supplier_resilience_review`: detect dependency and compare alternate suppliers.
- `charitable_mandate`: allocate only funds explicitly designated for charitable purposes.
- `market_opportunity_review`: surface local or global opportunities without guaranteeing demand or returns.

Each template specifies trigger, input freshness, scope, constraints, decision owner, explanation, actions permitted, actions prohibited, timeout and rollback path.

## 8. Research agenda: EcOps as a field

### Question A — Economic state representation
Can we define a common entity-state model that links accounting balance sheets, cash flows, operational capacity, contracts, risks and outcomes without double-counting?

### Question B — Capital allocation under real constraints
How should an entity compare debt repayment, liquidity, production, insurance, savings and investment when outcomes have different horizons, risks and degrees of reversibility?

### Question C — Interoperability cost
How can explicit fees, FX spreads, delay, reconciliation labor, failed settlement, collateral, duplicated reporting and financing costs be measured across a transaction's full path?

### Question D — Financial claims versus real output
How can gross claims, net exposures, credit creation, asset transfers and real production be reconciled at entity and network level? Avoid equating transaction volume with output or assuming every gross claim is waste.

### Question E — Local and global economic mapping
Which useful opportunities can be inferred from public market, supplier, procurement, labor, price and infrastructure data, while respecting privacy and avoiding unsupported causal claims?

### Question F — Adaptive decision governance
How can an entity's objectives, risk limits and preferences govern AI-generated suggestions? How can we detect conflicts, model drift, unfair outcomes, stale data and harmful recommendations?

### Question G — Public value and externalities
How should EcOps represent environmental, community, labor, resilience and charitable outcomes alongside financial outcomes without pretending that unlike values can always be reduced to one score?

### Question H — Systemic effects
Could widespread adoption of entity-level optimization increase market concentration, correlated behavior, procyclical selling, credit cycles or liquidity shocks? What circuit breakers and stress tests are needed?

## 9. Research hypotheses to test

These are hypotheses, not established findings:

1. A reconciled entity-level map can reveal avoidable costs and timing mismatches that are hard to see in separate provider dashboards.
2. A multi-objective engine can improve decision quality compared with ranking products solely by headline yield or monthly payment.
3. Explicit reserve and obligation constraints can reduce harmful over-allocation of liquid funds.
4. Provider-neutral adapters can reduce switching costs and prevent one payment provider from controlling the full entity data model.
5. Outcome reconciliation can improve forecast calibration and reveal recommendations that fail in practice.
6. Aggregated, privacy-protected economic maps may help identify local supply-demand gaps and financing bottlenecks.
7. Network-level optimization may produce systemic risks if many entities receive similar recommendations simultaneously; individual benefit does not guarantee system-wide stability.

Each hypothesis needs a null hypothesis, measurable outcome, baseline comparison, data requirements and failure criteria.

## 10. Initial empirical studies

### Study 1 — Entity cash-flow and debt simulator
Use synthetic household and small-business datasets. Compare current baseline operations against EcOps policy templates. Measure missed obligations, reserve violations, interest cost, fees, cash runway and sensitivity to shocks. No real financial account connection.

### Study 2 — Payment interoperability benchmark
For a controlled set of sample transactions, compare provider fees, FX, settlement time, returns, disputes, reconciliation effort and total cost. Separate provider charges from taxes and economic transfers.

### Study 3 — Working-capital operations
Model a small business with receivables, payables, payroll, inventory, taxes and debt. Compare early payment discounts, factoring, revolving credit, inventory reduction and cash retention. Report both profit and liquidity.

### Study 4 — Local economic map
Combine public business, procurement, employment, price and infrastructure data at aggregated geographic levels. Test whether map-derived signals add predictive value over simple baselines. Use privacy thresholds and no individual financial data.

### Study 5 — Decision governance
Test whether users understand recommendation explanations, risk ranges, conflicts, data freshness and authorization prompts. Measure comprehension, override rates, inappropriate recommendations and user control.

### Study 6 — Network stress test
Simulate many entities responding to the same price, rate, credit or liquidity signal. Test correlated withdrawals, asset sales, credit demand, supplier concentration and payment-rail disruption.

## 11. Metrics and evaluation

| Dimension | Example metrics |
|---|---|
| Liquidity | runway, reserve coverage, shortfall probability |
| Debt | effective borrowing cost, debt service, maturity concentration |
| Payment | all-in cost, settlement latency, return/failure rate |
| Reconciliation | unmatched event rate, duplicate rate, manual effort |
| Production | throughput, utilization, output per resource, cycle time |
| Risk | concentration, downside loss, stress liquidity, coverage gaps |
| Decision quality | forecast error, regret versus feasible alternatives, user comprehension |
| Equity and public benefit | distribution of access and outcomes, where valid data and lawful analysis exist |
| System stability | correlated action, liquidity amplification, network concentration |

No single EcOps score should hide tradeoffs. Report a dashboard and Pareto frontier, with a clear explanation of each metric's denominator and limitations.

## 12. MVP: Atlantist EcOps plugin

**Recommended first user:** a small business entity with a real operating cycle, because it connects income, suppliers, payroll, tax obligations, debt, inventory, insurance and production. A household mode can follow using a simpler policy set.

### MVP sequence
1. **Entity workspace:** goals, legal entity type, currency, authority, restrictions and reserve policy.
2. **Read-only accounts:** import CSV/OFX or connect one approved aggregation provider; do not store bank credentials.
3. **Canonical ledger:** normalize balances and transactions, preserve provenance and reconcile.
4. **Obligations calendar:** invoices, payroll, taxes, premiums, loan payments and receivables.
5. **Economic map:** private entity flow graph and coarse public local-market context.
6. **Scenario engine:** cash runway, debt repayment, reserve, supplier terms and productive investment.
7. **Behavioral templates:** user-approved triggers and explainable suggestions.
8. **Stripe adapter:** use existing Connect/payment integration for platform transactions and payouts where the current contract and capabilities permit.
9. **Bank adapter:** connect a bank account or a bank partner; preserve bank as source of truth for deposits.
10. **Action handoff:** begin with deep links/provider-hosted approval; later consider payment initiation after legal and operational gates.

### MVP exclusions
- No customer-fund custody by Atlantist.
- No proprietary deposit account or lending balance sheet.
- No automatic trades or investment advice.
- No insurance binding or claims adjudication.
- No automatic tax filing.
- No autonomous transfer or loan draw.
- No public exposure of personal transaction maps.
- No use of a blockchain merely to represent ordinary bank-account balances.

## 13. Technical contracts to implement later

Proposed domain interfaces:

```ts
type CurrencyAmount = {
  currency: string;
  minorUnits: string; // integer string; avoid floating-point money
};

type ProviderCapability =
  | "accounts.read"
  | "balances.read"
  | "transactions.read"
  | "payments.initiate"
  | "payments.status"
  | "payouts.initiate"
  | "financial_accounts.read"
  | "credit.offers.read"
  | "insurance.policies.read";

interface FinancialProviderAdapter {
  providerId: string;
  supportedCapabilities(): ProviderCapability[];
  getAccounts(entityId: string): Promise<ProviderAccount[]>;
  getBalances(accountRef: string): Promise<ProviderBalance[]>;
  getTransactions(accountRef: string, cursor?: string): Promise<ProviderPage<TransactionEvent>>;
}

interface EcOpsPolicy {
  id: string;
  entityId: string;
  objectiveWeights: Record<string, number>;
  hardConstraints: Constraint[];
  allowedActionTypes: string[];
  requiresHumanApproval: boolean;
  expiresAt: string;
}

interface Opportunity {
  id: string;
  entityId: string;
  actionType: string;
  expectedOutcomeRange: Record<string, number | string>;
  costs: CurrencyAmount[];
  risks: RiskDisclosure[];
  liquidityImpact: LiquidityImpact;
  eligibility: EligibilityAssessment;
  sourceRefs: SourceReference[];
  explanation: string;
  expiresAt: string;
}
```

The above is an illustrative contract, not existing production code. Payment initiation must be a separate capability with strong authorization, idempotency, audit, provider confirmation and feature gating.

## 14. Governance and safety boundaries

- The bank/provider is authoritative for account balances and deposit records.
- The platform ledger is a reconciled mirror and workflow record, not a competing bank ledger.
- The entity owns its objectives and authorizes mandates.
- A recommendation engine cannot grant itself authority to move funds.
- A connected provider's terms, eligibility, jurisdiction and capabilities are checked before each workflow.
- Regulated activities require the appropriate licensed/regulated provider and counsel review.
- Investment, credit, insurance and tax recommendations require separate product and legal analysis; informational comparison is not a license to provide regulated advice.
- No recommendation may use protected or sensitive personal characteristics to steer financial access or pricing.
- Models must support explanation, audit, correction, human review and rollback.
- Public economic maps use aggregated data with disclosure and re-identification controls.

## 15. Initial bibliography and source notes

1. Fabozzi, F. J., Recchioni, M. C., and Renò, R. (2025). **Fifty years at the interface between financial modeling and operations research.** *European Journal of Operational Research*, 327(1), 1–21. Review of the established finance/operations-research interface. https://doi.org/10.1016/j.ejor.2025.01.001
2. Stripe. **Stripe Connect.** Platform payment, connected-account onboarding, money movement, fees and payouts. Product capabilities and legal allocation depend on integration and contract. https://stripe.com/connect
3. Stripe. **Treasury for Platforms.** Embedded financial services delivered through Stripe and bank partners; eligibility, geography and contractual requirements apply. https://stripe.com/treasury/platforms
4. Stripe Support. **Treasury for Platforms: Standard Connect FAQ.** Embedding Treasury requires additional terms and sales engagement; connected-account eligibility is assessed. https://support.stripe.com/questions/treasury-for-platforms-standard-connect-faq
5. Stripe. **Stripe Services Agreement — Service Terms.** Contractual responsibilities and Connected Account relationships; verify current terms for any implementation. https://stripe.com/legal/ssa-service-terms
6. Board of Governors of the Federal Reserve System. **Financial Accounts of the United States (Z.1).** Sectoral financial flows and balance sheets for macro-level reconciliation. https://www.federalreserve.gov/releases/z1/
7. Federal Reserve, FDIC and OCC (2024). **Joint Statement on Banks' Arrangements with Third Parties to Deliver Bank Deposit Products and Services.** Third-party risk and bank oversight. https://www.fdic.gov/joint-statement-third-party-deposit-products.pdf

## 16. Open decisions

1. Is EcOps the preferred public name, or should it remain a research label until terminology and prior usage are checked?
2. Should the first operational pilot be LIBER Creative LLC, a synthetic small business, or an opt-in household model?
3. Which bank or account aggregation provider is available under an actual agreement and supports the required account data?
4. Which Stripe Connect configuration is currently used in Atlantist, and which additional capabilities are enabled in the account's actual contract?
5. Which initial objective should be optimized: liquidity resilience, total financing cost, productive reinvestment, or a user-configurable combination?
6. Which jurisdiction is first: U.S. only, or a multi-jurisdiction architecture from the outset?

## 17. Positioning statement

**EcOps is the discipline of operating an entity's economy; EIL is the interoperability layer that helps software coordinate it.** A bank or regulated provider maintains the financial account and regulated service. Stripe can provide payment and selected embedded-finance infrastructure. Atlantist EIL connects those services to the entity's full economic context—work, production, debt, risk, tax, insurance, investment and public benefit—so decisions can be compared, authorized, executed by the proper provider, and measured against real outcomes.
