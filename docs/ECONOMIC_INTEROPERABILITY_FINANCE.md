# Economic Interoperability & Adaptive Finance

![Atlantist EcOps architecture](./assets/ecops-architecture.svg)

**Status:** Research architecture / proposal — not production financial software  
**Owner:** Atlantist research  
**Branch:** `research/economic-interoperability-finance`

![EcOps operating cycle](./assets/ecops-operating-cycle.svg)

## 1. Executive thesis

Build an **Economic Interoperability Layer (EIL)** that helps a person, household, business, nonprofit, or public entity understand the economic work each unit of available capital could perform, compare lawful options, and coordinate selected actions through regulated providers.

The system should not assume that every dollar has a unique identity or that every transaction creates new real value. Dollars are fungible units of account. What can be traced is the **flow of funds, ownership/control, contractual claims, counterparties, purpose, timing, and resulting changes in balance sheets**. The product therefore models economic relationships and flows—not serial-numbered dollars.

The user's central hypothesis is that value can become obscured as funds cross banks, payment processors, lenders, insurers, platforms, tax systems, and other intermediaries. The EIL makes those layers visible, reconciles claims and costs, and compares the productive, liquidity, risk-reduction, debt-reduction, and social outcomes available to each entity.

**Design principle:** every eligible unit of capital should be evaluated against useful alternatives, but the system must not force investment, maximize yield at the expense of the user, or treat all money as investable. Cash needed for food, rent, payroll, taxes, emergencies, debt service, and committed obligations is not idle capital.

## 2. Problem statement and terminology

### 2.1 What the system is trying to fix

Financial information is fragmented across account providers, accounting systems, credit facilities, payment rails, insurance contracts, tax records, marketplaces, and public datasets. An entity may have positive assets and still experience a liquidity crisis because assets are illiquid, obligations mature at different times, or information is delayed.

A payment may also pass through multiple service layers. The gross amount, net recipient amount, processing charges, taxes withheld, financing cost, insurance premium, and settlement timing are often presented in separate interfaces. A user cannot easily see the full economic path or compare alternatives.

### 2.2 Terms used in this proposal

- **Entity:** a person, household, company, nonprofit, public body, or other legally/operationally defined economic actor.
- **Account:** a record of funds or financial claims maintained by a regulated provider or source system.
- **Economic flow:** a transfer or transformation of value between entities, accounts, instruments, and obligations.
- **Financial claim:** a contractual right to receive money or another financial benefit, such as a deposit, receivable, bond, loan, insurance claim, or derivative exposure.
- **Real-economy outcome:** a change in goods/services produced, productive capacity, income, employment, resilience, health, environmental outcome, or other defined non-financial result.
- **Interoperability cost:** explicit and implicit cost of moving, holding, financing, protecting, reporting, or reconciling funds across providers and systems.
- **Opportunity:** a lawful, available action that may improve an entity's stated objectives, with risk, cost, liquidity, eligibility, uncertainty, and conflicts disclosed.
- **Economic map:** a time-aware graph of entities, accounts, obligations, transactions, markets, locations, sectors, and outcome indicators. It is not a public map of individual financial behavior.

### 2.3 Critical accounting distinction

Do not conflate:
1. **Money stock** (e.g., deposits or currency outstanding);
2. **Transaction flow** (the same funds may be transferred many times);
3. **Credit creation** (a bank loan commonly creates a matching deposit and loan asset/liability);
4. **Gross financial claims** (may be large because of intermediation, hedging, and chains of claims);
5. **Net exposure** (after legally effective netting and collateral);
6. **Real output and wealth** (goods, services, productive assets, and net worth).

A transaction volume many times larger than GDP is not by itself proof of duplicated money or waste: financial transactions can refinance, hedge, settle, transfer ownership, or trade existing claims. Conversely, gross activity can hide genuine costs, leverage, maturity mismatch, and counterparty concentration. The EIL must report these separately.

## 3. Product goal and non-goals

### Goal

Provide an adaptive financial operating layer that can:
- aggregate authorized financial information from multiple providers;
- maintain a normalized, auditable view of assets, liabilities, cash flows, and commitments;
- map transactions and economic relationships at local, regional, national, and global levels;
- detect avoidable fees, duplicated services, cash shortfalls, expensive debt, concentration, and timing mismatches;
- compare repayment, reserve, operating, investment, insurance, tax, business, and charitable options;
- generate explainable behavioral templates and action plans;
- hand off user-approved actions to the responsible regulated provider or professional;
- measure whether recommendations produced the expected outcome.

### Non-goals

The EIL is not:
- a bank, deposit taker, lender, insurer, broker-dealer, investment adviser, tax preparer, money transmitter, payment network, or charity rating authority by default;
- a mechanism to create deposits, extend credit, pool customer funds, custody securities, or execute trades itself;
- a guarantee of profit, solvency, debt elimination, insurance coverage, tax treatment, or charitable impact;
- an algorithm that moves money automatically because an expected return appears higher;
- a blockchain requirement. A conventional auditable database and double-entry ledger are the default; distributed ledger technology is considered only where multiple parties need shared state and the benefit exceeds privacy, governance, and operational costs.

## 4. Core architecture

```text
User / Entity
    |
Consent, identity, roles, mandates, objectives
    |
Provider connectors (read / initiate / confirm scopes)
    |
Canonical financial data + double-entry event ledger
    |
Reconciliation and entity / obligation graph
    |
Economic map + market / public-data context
    |
Rules, risk, eligibility, scenario and optimization engines
    |
Explainable opportunity set + behavioral templates
    |
User decision and explicit authorization
    |
Regulated bank / payment / lender / insurer / broker / tax / charity partner
    |
Confirmation, reconciliation, outcome measurement and audit
```

### 4.1 Provider and connector boundary

Use a provider-neutral adapter contract. A connector may support one or more explicitly declared capabilities:

- `accounts.read`
- `balances.read`
- `transactions.read`
- `statements.read`
- `payment.intent.create`
- `payment.status.read`
- `payment.cancel` (only where provider supports it)
- `credit.offer.read`
- `loan.application.handoff`
- `investment.positions.read`
- `investment.order.handoff`
- `insurance.policy.read`
- `insurance.quote.handoff`
- `tax.document.read`
- `charity.due_diligence.read`
- `webhook.events.receive`

Each capability must declare provider, jurisdiction, permissions, data freshness, rate limits, idempotency behavior, supported currencies, settlement model, error semantics, and whether it is read-only or can initiate an action. No connector may silently claim custody or deposit insurance.

Start with read-only account aggregation and imported statements. Add payment initiation only after the legal entity, bank partner, payment rail, security review, dispute process, and user authorization model are established.

### 4.2 Canonical entity and account model

Core records (proposed):
- `Entity`: id, type, jurisdiction, legal-name reference, beneficial-owner references where required, status.
- `PartyRole`: entity, person, role, authority scope, start/end, evidence.
- `ProviderConnection`: provider, external subject/account token, granted scopes, consent, expiry, status.
- `Account`: entity, provider, account type, currency, masked identifier, ownership/authority, balance timestamp, status.
- `Instrument`: deposit, cash, loan, credit line, bond, equity, insurance contract, receivable, payable, pension, etc.
- `Obligation`: debtor, creditor, amount, currency, rate, fees, due schedule, priority, collateral, covenants, jurisdiction.
- `TransactionEvent`: source, destination, amount, currency, event time, booking time, settlement time, status, purpose, provider reference, reversal/refund linkage.
- `LedgerEntry`: debit/credit accounts, amount in integer minor units, currency, effective time, source event, reversal reference.
- `EconomicLink`: counterparty, supplier/customer/worker/lender/insurer/charity/public authority relationship, evidence and confidence.
- `Opportunity`: action, provider, eligibility, expected outcomes, cost, risk, liquidity, horizon, assumptions, expiry.
- `ConsentGrant`: subject, grantee, scopes, purpose, jurisdiction, expiry, revocation and audit evidence.
- `Recommendation`: objective, candidates, scoring breakdown, conflicts, model/version, user decision.
- `ActionMandate`: narrowly scoped authorization, limits, expiry, required confirmation, provider capability.
- `OutcomeRecord`: expected versus realized cash flow, cost, risk, and user-selected outcome.

Money must be stored as integer minor units (or a well-defined decimal type), never binary floating point. Every amount carries currency and precision. Exchange rates carry source, timestamp, spread, and executable/non-executable status.

### 4.3 Ledger and reconciliation

Use double-entry bookkeeping for the platform's own accounting and event-sourced records for imported observations. Do not pretend the platform's mirror ledger is the authoritative bank ledger.

Rules:
- Every posted internal ledger transaction balances debits and credits per currency.
- Imported provider events preserve original identifiers and raw-source hashes where legally permitted.
- Pending, posted, reversed, disputed, refunded, and settled are distinct states.
- Never mutate a posted entry; append a correcting/reversal event.
- Reconcile provider balances and statement totals; surface unmatched and stale records.
- Prevent duplicate processing with provider event IDs and idempotency keys.
- Separate transaction fees, interest, taxes, withholding, insurance premiums, platform fees, and FX spreads.
- Do not infer that two claims are legally nettable merely because graph paths connect them.

## 5. Economic map: local and global

The economic map is a **multi-layer graph with time and geography**, not a single visualization.

### 5.1 Graph layers

1. **Entity layer:** households, businesses, nonprofits, public bodies, providers, counterparties.
2. **Account and instrument layer:** deposits, loans, securities, receivables, payables, policies, reserves.
3. **Flow layer:** income, purchases, payroll, taxes, transfers, debt service, premiums, grants, donations.
4. **Production layer:** suppliers, labor, facilities, inventory, energy, logistics, goods/services, capacity.
5. **Market layer:** prices, rates, yields, liquidity, supply/demand, eligibility and competition.
6. **Risk layer:** counterparty, credit, market, operational, fraud, cyber, climate, insurance and concentration risk.
7. **Public outcome layer:** employment, housing, infrastructure, health, emissions, public procurement and charitable outcomes.

### 5.2 Geography and scale

Each event may have:
- origin and destination jurisdiction;
- optional coarse geospatial region;
- sector and industry classification;
- local supply-chain links;
- settlement/payment jurisdiction;
- reporting currency and base currency.

Use the least precise location sufficient for the task. Individual account and transaction locations must never be exposed on a public map. Public maps use aggregated, thresholded, privacy-protected statistics. Suppress small cohorts and rare combinations that could re-identify entities. Global aggregation must account for currency conversion, jurisdictional differences, timing, and inconsistent classifications.

### 5.3 Map views

- **Personal/household:** cash runway, recurring obligations, debt maturity, insurance gaps, goals.
- **Business:** cash conversion cycle, receivables/payables, payroll, supplier concentration, inventory, financing cost, capex pipeline.
- **Nonprofit:** restricted/unrestricted funds, grants, donation flows, program costs, reserves and outcomes.
- **Local economy:** anonymized demand/supply gaps, procurement, local business liquidity, jobs and investment opportunities.
- **Global:** cross-border flows, currency exposures, trade, financing chains and aggregate systemic concentrations.

A map is an explanatory interface. It does not imply that every node can be traded, that every relationship is causal, or that a local economic multiplier is known with certainty.

## 6. Opportunity engine: allocate capital according to entity objectives

### 6.1 First classify available funds

Before ranking opportunities, classify each unit of available liquidity into:
- committed obligations (rent, payroll, taxes, debt service, supplier invoices);
- protected reserve / emergency liquidity;
- restricted funds (grant, escrow, trust, customer or donor restrictions);
- near-term planned spending;
- discretionary surplus;
- long-term capital.

Only the last categories may be candidates for optional deployment, and only after the entity's own rules and risk limits are satisfied.

### 6.2 Candidate action families

For each eligible entity, generate comparable candidate actions:
- retain cash in an eligible insured deposit product;
- move cash to a lower-fee or higher-yield account, subject to liquidity and insurance limits;
- repay expensive debt or refinance it;
- fund inventory, equipment, training, energy efficiency, or other productive business uses;
- purchase appropriate insurance or close a verified coverage gap;
- contribute to retirement or other long-term savings;
- invest through a properly licensed partner after suitability/appropriateness and risk review;
- pay suppliers early only where discounts and liquidity justify it;
- finance receivables or invoices only after full cost and recourse analysis;
- donate or grant funds to a selected charitable purpose;
- maintain liquidity rather than act.

### 6.3 Multi-objective evaluation

Do not optimize only for maximum nominal yield. The system should compare a vector of outcomes:

[
U(a)=w_1 R(a)+w_2 L(a)+w_3 D(a)+w_4 P(a)+w_5 S(a)-w_6 K(a)-w_7 Q(a)
]

Where:
- (R): risk-adjusted expected financial return;
- (L): liquidity and timing fit;
- (D): reduction in interest expense / debt risk;
- (P): productive capacity or income contribution;
- (S): user-selected social/environmental outcome;
- (K): explicit and implicit cost;
- (Q): risk, uncertainty, concentration and downside exposure.

Weights are user- or mandate-defined, not hidden model preferences. Some constraints are hard constraints rather than weighted tradeoffs: legal eligibility, restricted funds, minimum cash reserve, maximum loss, debt covenant, suitability, sanctions, and authorization. An action that violates a hard constraint is excluded, not merely scored lower.

Use ranges and scenarios rather than point forecasts. Show assumptions, source timestamps, fees, tax treatment assumptions, probability limitations, liquidity lockups, downside cases, conflicts, and what information is missing. If candidate returns cannot be compared on equivalent risk, time, currency, and tax bases, label them non-comparable.

### 6.4 Debt handling engine

Debt recommendations should compare:
- effective APR including fees and variable-rate terms;
- minimum payment and amortization schedule;
- secured/unsecured status and collateral;
- prepayment penalties and tax treatment assumptions;
- maturity and refinancing risk;
- covenant and delinquency status;
- cash reserve after repayment;
- opportunity cost and risk of alternative deployment.

Possible strategies: avalanche (highest effective cost first), snowball (smallest balance first, if behaviorally preferred), refinance/consolidate, negotiate hardship terms, restructure business liabilities, or maintain liquidity. The engine must explain tradeoffs and must not promise a credit-score increase or assume that a lower monthly payment reduces total cost.

For a business, model working-capital cycle, receivables quality, payables terms, inventory turnover, tax liabilities, and payroll before proposing additional credit. Credit is not income; a loan adds both cash and a liability.

### 6.5 Behavioral templates

Templates are configurable policies, not covert behavioral manipulation. Examples:
- `cash_runway_guard`: preserve minimum operating/emergency liquidity.
- `high_cost_debt_review`: compare debt repayment with safe liquidity alternatives.
- `invoice_timing_optimizer`: compare early-payment discounts, factoring, and collection costs.
- `reserve_sweep_review`: detect balances above a user-defined reserve and compare eligible accounts.
- `renewal_review`: compare insurance and service renewals before expiry.
- `tax_obligation_reserve`: earmark estimated obligations without claiming tax advice.
- `supplier_resilience`: detect concentration and identify alternate suppliers.
- `impact_allocation`: compare charitable options using user-defined evidence criteria.
- `business_reinvestment`: compare capex, hiring, training, debt paydown and liquidity.
- `cross_border_cost_review`: compare FX spreads, transfer fees, timing and jurisdictional requirements.

Each template must declare inputs, triggers, constraints, expected outputs, exclusions, model version, explanation, and whether it is informational or can request an action.

## 7. Banking, payments and provider strategy

### 7.1 Generic banking-provider model

The EIL should be provider-neutral but not provider-agnostic about legal responsibility. A real bank partner must hold deposits and maintain the authoritative deposit ledger. A licensed payment provider or bank must execute regulated payment functions. The EIL should not market a non-bank software account as a bank deposit or imply FDIC insurance applies to every balance.

A provider adapter should expose a normalized product catalog:
- account and deposit products;
- rates, fees, minimums, limits, withdrawal restrictions;
- bank legal name and charter;
- deposit insurance status and coverage structure;
- program-bank / pass-through structure, where applicable;
- customer funds flow and ledger-of-record responsibilities;
- dispute, complaint, error resolution and support paths;
- provider uptime, data freshness and service-level commitments.

### 7.2 Transaction lifecycle

`proposed → user_reviewed → authorized → submitted → accepted/pending → settled`

Alternative terminal or exception states include `rejected`, `expired`, `cancelled`, `returned`, `reversed`, `disputed`, and `failed_reconciliation`.

A transaction must not be shown as complete until the provider confirms the appropriate state. Require:
- clear recipient, amount, currency, purpose and timing;
- fees and FX rate before authorization;
- strong authentication and transaction-specific confirmation;
- idempotency and duplicate prevention;
- revocation/cancellation semantics;
- receipt and trace ID;
- dispute and error-resolution path;
- audit record of consent, display, authorization and provider response.

No autonomous transfer, loan draw, trade, insurance purchase, tax filing, or donation in the MVP.

## 8. Banking, insurance, taxation, business and charity modules

### Banking
Account aggregation, balances, cash-flow forecasting, account fee comparison, deposit product comparison, cash runway, payment handoff, and transaction reconciliation. Deposit placement, custody and payment execution remain with regulated partners.

### Credit and debt
Liability inventory, payment calendars, APR comparison, payoff/refinance scenarios, credit offer comparison, debt-service coverage and business working-capital analysis. Credit decisions and underwriting remain with lenders. Any credit scoring must be transparent, tested for disparate impact, and reviewed under applicable law.

### Insurance
Policy inventory, renewal calendar, coverage-gap checklist, premium/deductible comparison, risk exposure map, and quote handoff to licensed insurers or producers. The system must not bind coverage, interpret complex coverage as definitive, or recommend replacement without disclosure of exclusions, waiting periods, limits and cancellation effects.

### Taxation
Transaction categorization, document collection, jurisdiction tagging, estimated-liability reserves, scenario calculations, deadline reminders and export to a qualified tax professional or tax software. Tax outputs must show source data and assumptions; legal filing and advice require appropriate provider/professional authority. Do not hard-code universal rates or treat a single withholding fallback as a tax determination.

### Business
Cash-flow and working-capital planning, receivables/payables matching, procurement comparison, inventory/capex planning, payroll reserve, pricing margin analysis, supplier resilience, and financing alternatives. Separate accounting profit, cash flow, taxable income, and enterprise value.

### Charity and grants
Donor-defined purpose matching, eligibility, geography, evidence quality, governance, restricted-fund handling, conflict disclosures and outcome reporting. Avoid simplistic charity rankings. A donation is not an investment return; tax deductibility must be verified for the donor and recipient jurisdiction.

## 9. Security, privacy, governance and legal gates

Financial data is highly sensitive. Baseline controls:
- data minimization and explicit, revocable, purpose-specific consent;
- encryption in transit and at rest, with managed key rotation;
- tokenized provider credentials; never store bank passwords;
- least-privilege service identities and scoped access;
- tenant isolation and row-level authorization;
- MFA / step-up authentication for sensitive actions;
- tamper-evident audit logs and monitored privileged access;
- retention and deletion schedules, export and correction rights;
- incident response, vendor risk management, penetration testing and secure SDLC;
- no use of raw transaction data to train general models without separate lawful basis and explicit consent;
- no public exposure of individual account balances, counterparties, or precise transaction locations.

Jurisdiction-specific legal review is required before enabling features. U.S. review areas include, as applicable:
- bank charter and deposit-taking boundaries;
- money transmission and payment services licensing;
- BSA/AML, sanctions screening and suspicious activity obligations held by responsible regulated entities;
- consumer financial protection and unfair/deceptive/abusive acts or practices;
- Electronic Fund Transfer Act / Regulation E for covered consumer transfers;
- Truth in Lending Act / Regulation Z and fair lending laws for credit;
- FCRA where consumer reports or eligibility decisions are involved;
- GLBA privacy and safeguards requirements where applicable;
- state insurance producer/carrier licensing and insurance privacy rules;
- federal/state tax-preparer and tax-practice rules;
- charitable solicitation, donor restrictions, and nonprofit law;
- securities and investment-adviser / broker-dealer rules where securities advice or execution is offered;
- PCI DSS for payment-card data environments.

The 2024 U.S. interagency statement on bank-fintech deposit arrangements makes clear that a third party's role in marketing, maintaining records, processing payments, compliance, servicing or disputes does not remove the bank's responsibility. The exact allocation of duties must be contracted and supervised. Do not describe an unselected generic provider as an approved partner.

Open-banking access must be designed around current law and actual provider agreements. CFPB's Section 1033 rule is under reconsideration, and the CFPB reports that compliance dates were stayed by a court in October 2025. Do not assume a specific rule deadline or universal access right without checking current legal status.

## 10. Data sources and economic measurement

### Authoritative / candidate sources
- Federal Reserve Financial Accounts (Z.1): sector and instrument transactions, levels, balance sheets, debt, net worth and integrated macroeconomic accounts.
- BEA National Income and Product Accounts: production, income, saving, and capital formation.
- BLS: employment, wages, prices and industry labor statistics.
- Treasury FiscalData: federal debt, receipts, outlays and cash/debt datasets.
- FDIC and OCC public datasets: institution and banking-system context.
- SEC / FINRA public data: securities and registered-firm context where permitted.
- Census, state/local open data and procurement datasets: local economic and public-spending context.
- Provider data: account balances and transactions only under explicit authorization and applicable contracts.

### Measurement dashboard
- available liquidity and cash runway;
- gross and net assets/liabilities by entity and sector;
- debt service / income and debt service coverage;
- effective cost of credit;
- fees and spreads per transaction / per dollar transferred;
- settlement time and failed/reversed payment rate;
- unallocated cash by horizon and restriction;
- capital allocated to productive investment versus debt reduction / reserves;
- expected versus realized outcome;
- provider and counterparty concentration;
- credit loss, fraud, dispute and insurance claim outcomes;
- local procurement share and supplier concentration, when data supports it;
- charitable allocation and independently evidenced outcome.

Do not publish a single "realization ratio" as if it were established macroeconomics. If a research metric is tested, define its numerator, denominator, consolidation perimeter, time window, and treatment of repeated transfers, intercompany claims, derivatives, collateral, and non-cash production. Compare it against standard national accounts and financial accounts.

## 11. MVP roadmap

### Phase 0 — research and governance
- Define entity types, user objectives, consent model, threat model and jurisdictions.
- Establish legal/compliance review matrix.
- Specify data dictionary and accounting policy.
- Build synthetic test scenarios only.

### Phase 1 — read-only financial cockpit
- Connect one account aggregation provider or import standardized statements.
- Normalize accounts, balances and transactions.
- Implement double-entry internal ledger, reconciliation, cash-flow calendar and audit log.
- Provide account map and debt inventory.
- No payment initiation, custody, credit, insurance binding or investment execution.

### Phase 2 — explainable opportunity engine
- Add cash runway, high-cost debt, fee comparison, reserve and renewal templates.
- Show multiple candidate actions with assumptions and downside.
- Allow user-defined objectives and hard constraints.
- Validate against synthetic and opt-in historical data; measure recommendation stability and error rates.

### Phase 3 — local/global economic map
- Add public macro/sector data and coarse geospatial aggregates.
- Link entity-level transactions privately to sector categories.
- Add local supplier/procurement and business opportunity context.
- Apply privacy thresholds and re-identification testing.

### Phase 4 — regulated provider handoffs
- Contract with bank and payment partners.
- Implement read-only first, then narrow user-authorized payment handoff.
- Add lender, insurer, tax and charitable partners one module at a time.
- Complete security, legal, operational, dispute and customer-support readiness before launch.

### Phase 5 — outcome and system learning
- Compare expected and realized costs/outcomes.
- Detect model drift, provider degradation, bias and harmful recommendations.
- Learn only from appropriately consented, minimized, de-identified data.
- Maintain rollback, appeal and human review.

## 12. Acceptance criteria

The first usable prototype is acceptable only if:
1. It imports sample account data and preserves source provenance.
2. It normalizes currencies, dates, pending/posted states and reversals.
3. Its internal ledger balances and reconciliation identifies discrepancies.
4. It calculates cash runway and debt schedules reproducibly.
5. It never recommends deploying restricted or committed funds.
6. Every opportunity includes cost, risk, liquidity, assumptions, freshness and conflicts.
7. The user can change weights, hard constraints and objectives.
8. It distinguishes gross exposure from net exposure and transaction volume from output.
9. It never initiates a transaction without transaction-specific user authorization.
10. It shows provider and regulatory responsibilities without implying Atlantist is a bank.
11. It has privacy controls, access logs, deletion/export workflows and tenant isolation.
12. All calculations have deterministic tests, and all model-generated explanations are traceable to inputs.

## 13. Suggested initial API surface

Read-only first:
- `GET /api/finance/entities/:id/overview`
- `GET /api/finance/entities/:id/accounts`
- `GET /api/finance/entities/:id/transactions`
- `GET /api/finance/entities/:id/obligations`
- `GET /api/finance/entities/:id/cashflow`
- `GET /api/finance/entities/:id/economic-map`
- `POST /api/finance/scenarios`
- `GET /api/finance/opportunities/:id`
- `POST /api/finance/recommendations/:id/feedback`
- `GET /api/finance/providers/capabilities`

Later, only after legal/provider approval:
- `POST /api/finance/payment-intents`
- `POST /api/finance/payment-intents/:id/authorize`
- `GET /api/finance/payment-intents/:id/status`

Every write endpoint needs authentication, authorization, idempotency, request validation, audit, rate limits, replay protection, and explicit user consent. Payment endpoints must be unavailable unless a provider capability and deployment feature flag are active.

## 14. Research questions still open

1. Which first target entity provides the clearest MVP: household, small business, nonprofit, or Atlantist's own contributor/marketplace ecosystem?
2. Which aggregation provider and regulated bank/payment partner can support the intended jurisdictions and capabilities?
3. What is the minimum common financial data model that works across U.S. and international providers?
4. How should the system represent restricted, fiduciary, trust, escrow, custodial and beneficial ownership?
5. Which economic-map insights can be produced from public data without overstating causality?
6. How should opportunity ranking balance liquidity, debt reduction, risk, productive capacity and user-defined social impact?
7. What evidence threshold is required before an opportunity is considered available, suitable, or merely illustrative?
8. What regulatory permissions are triggered by moving from information to personalized recommendations and then to execution?

## 15. Research references

- Federal Reserve, **Financial Accounts of the United States (Z.1)**: sector/instrument transactions and levels, balance sheets, net worth, and integrated macroeconomic accounts. <https://www.federalreserve.gov/releases/z1/default.htm>
- Federal Reserve, **Z.1 explanatory notes**: links production, income, saving and capital formation with changes in sector net worth. <https://www.federalreserve.gov/releases/z1/current/introductory_text.htm>
- FDIC / Federal Reserve / OCC, **Joint Statement on Banks' Arrangements with Third Parties to Deliver Bank Deposit Products and Services** (2024): bank oversight and third-party risk in embedded-finance arrangements. <https://www.fdic.gov/joint-statement-third-party-deposit-products.pdf>
- CFPB, **Personal Financial Data Rights / Section 1033**: current rulemaking and reconsideration status. <https://www.consumerfinance.gov/personal-financial-data-rights/>
- CFPB, **Personal financial data rights compliance resources**: notes the October 29, 2025 court stay of compliance dates. <https://www.consumerfinance.gov/compliance/compliance-resources/other-applicable-requirements/personal-financial-data-rights/>

## 16. Positioning statement

**Atlantist Economic Interoperability** is a consent-based financial coordination layer. It turns fragmented account and market information into a reconciled economic map, then helps each entity compare what its available capital can do—preserve liquidity, reduce debt, support production, protect against risk, invest, meet obligations, or fund public benefit. It does not create money, guarantee returns, or replace regulated financial institutions. Its value is better visibility, lower avoidable friction, more coherent decisions, and accountable execution.
