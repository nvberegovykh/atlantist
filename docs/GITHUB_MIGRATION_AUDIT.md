# Atlantist / REVEX GitHub Migration Audit

**Audit baseline:** `main` at `c4b2a24af3bc94a13ab23aa35d1a20601f15d104` and browser-studio work through `a2883189002951d883f50a2075af92167874446a`.

## Executive finding

GitHub can become the source-of-truth and release-control plane: code review, CI, security checks, artifact generation, versioning, and static frontend deployment can be managed through GitHub. The repository's currently verified Pages route is its existing branch-source deployment from `main`, not a custom Actions workflow.

GitHub Pages is static hosting. It cannot replace a persistent Node process, PostgreSQL, Redis, authenticated API, WebSocket server, payment webhook, private AI proxy, or background worker. Moving those responsibilities into a public Pages bundle would either break features or expose credentials and user data.

The current Pages site is intentionally a **preview deployment of the isolated Browser Studio slice**, not a claim that the complete Atlantist or REVEX platform has migrated. The root landing page links to `/studio/`, which contains only the browser Studio HTML, CSS, and JS. It does not publish the legacy application shell or backend-dependent UI. Deployment uses the repository's existing branch-source Pages configuration because the added custom workflow repeatedly failed before runner assignment.

## Repository and release findings

- The repository default branch is `main`; the repository is public.
- The production-oriented Render manifest remains in `render.yaml`.
- `server.js` requires `DATABASE_URL`, initializes Express, database access, authentication, WebSockets, Wallt stores, and static serving.
- The existing CI is server-centric. It runs secret scan first; lint, unit, and smoke jobs depend on that gate. A failed secret scan skips downstream jobs.
- The separate security workflow runs `npm audit --audit-level=high`. The inspected PR run failed in this job. The exact audit finding was not available in the retrieved logs.
- The current PR workflows repeatedly failed before runner assignment: the affected jobs report `runner_id: 0`, empty `runner_name`, and no executed steps. No scanner or audit step ran in those attempts, so they do not establish a Secret Scan or npm audit finding. Inspect GitHub Actions run annotations and repository/account Actions settings (including billing budgets and hosted-runner policy); escalate to GitHub Support if no reason is provided.
- `publish-open-source.yml` contains a force-push to a separate public repository. Treat that as a high-impact destructive publishing path; audit its target, token scope, source branch, sanitization, and recovery procedure before enabling or relying on it.
- The existing ad-generation workflow uses production credentials and external upload/database integrations. It is not part of the Pages release path.
- Repository rulesets API returned an empty list. Branch protection could not be inspected through the available GitHub integration permissions; verify required checks and protection settings in repository settings.

## Capability inventory and migration classification

| Capability | Existing implementation evidence | Browser / GitHub disposition |
|---|---|---|
| Marketing pages and documentation | `public/`, static HTML/CSS/JS | Static Pages candidate after link, path, CSP, and form audit |
| 3D viewport and element UI | `public/js/app.js`, Three.js modules, `public/app.html` | Browser-native foundation exists, but the full app shell is still API-coupled |
| Current Browser Studio | `public/browser-studio.html`, `public/js/browser-studio.js` | Static Pages preview; primitive walls/columns/floors, localStorage, JSON import/export |
| Parametric DAG constraints | `services/dag-solver.js` imports database modules; `routes/dag.js` | Extract pure solver/model functions into browser-safe ES modules; keep persistence behind adapters |
| Families, schedules, annotations, issues, model tree | Public UI plus `routes/` and `db/` modules | Local-first model and file formats can move to browser; sharing, accounts, and durable team state need a service |
| IFC import | `public/js/app.ifc-import.js` uses browser IFC/WASM loading | Browser candidate; validate large-file memory, worker/WASM paths, and model property round-trip |
| IFC export / DXF | `services/ifc-import-export.js`, `services/dxf-export.js` | Port pure serialization to browser modules; test schema and round-trip fixtures |
| RVT import / APS bridge | `services/rvt-import.js`, `public/js/drive-import.js` | Requires Autodesk APS credentials and remote processing; never place client secrets in Pages |
| Energy analysis | `services/energy-sim.js`, `routes/energy.js` | JS calculation core is a port candidate; separate pure calculations from DB/report orchestration and validate against reference cases |
| Structural analysis | `services/structural-engine.js`, `services/structural-audit-engine.js` | Pure calculation portions may be ported; require benchmark fixtures, units validation, engineering disclaimers, and PE review |
| MEP, fire, geotechnical | `services/mep/`, `services/fire-protection.js`, `services/geotechnical.js` | Audit each engine for Node/DB assumptions; port deterministic calculations separately from jobs, persistence, and integrations |
| Wallt interface and action bridge | `public/js/wallt.js`, `public/js/wallt-bridge.js` | Current widget calls `/api/wallt`, probes auth, loads conversations/voice, and dispatches app actions; not standalone |
| Wallt persona and action policy | `lib/wallt/persona.js`, `lib/wallt/actions.js` | Safe, non-secret policy/schema portions can be bundled; action execution must be capability-gated in the client |
| Wallt memory, safety, legal checks, escalation, recovery, voice | `services/wallt-*`, `routes/wallt-*`, `db/wallt-*` | Session/core memory and coordinator currently depend on server services, DB/Redis, credentials, and external notifications; design a local-only mode plus a separately secured AI service if needed |
| Accounts, roles, billing, contributors | `routes/auth.js`, `routes/billing.js`, Stripe and OAuth integrations | Cannot be implemented securely by static Pages alone; use an independently hosted API or remove account/payment semantics from the Pages-only product |
| Collaboration and live presence | `services/ws-server.js`, `public/js/ws-client.js`, database-backed routes | Requires a stateful collaboration service; browser local files can support single-user/offline operation |
| Scheduled jobs and deployment sandbox | `jobs/`, `services/wallt-deploy-sandbox.js` | GitHub Actions can run controlled CI/batch workflows, not act as a continuously available application server |

### REVEX boundary

The audited repository is named `atlantist`. The inspected source tree contains no implementation named `REVEX`. The separate Revit add-in, Revit-hosted workflows, and any REVEX-specific integrations must be brought into this audit from their canonical repository or source package before they can be declared migrated. Do not infer parity from Atlantist's browser BIM features.

## Pages preview contract

The published Studio is a minimal static export of the isolated Browser Studio files. Its project-relative asset paths support the GitHub project-site prefix, and the preview is marked `noindex`. The source-level export checks reject API calls, WebSocket references, cookie access, server environment references, and common credential markers; those checks still need a successful hosted runner execution.

This preview is intentionally limited:
- no full parametric engine or full Atlantist app shell;
- no Wallt AI runtime or memory injection;
- no account, team, billing, cloud compute, or server persistence;
- no Revit/APS import;
- no claim of engineering-grade structural or energy validation.

## Required migration sequence

1. **Secure the repository:** resolve the exact Secret Scan finding; remediate the dependency audit; review third-party Actions and pin actions to verified full commit SHAs; enable branch protection with required checks and no direct pushes to `main`.
2. **Establish static build parity:** keep a browser-only entry point, extract the pure geometry/DAG/calculation layers, add deterministic fixtures, and test import/export round-trips.
3. **Inject Wallt safely:** ship only persona and action schemas to the client; implement a local, opt-in context adapter; keep provider credentials, private memory, privileged actions, and external notifications out of public bundles. If AI inference is required, use a secured API boundary rather than a browser-exposed key.
4. **Migrate remaining disciplines:** IFC/DXF, schedules, MEP, fire, geotechnical, energy, structural, reports, and project persistence, each with feature parity tests and explicit limits.
5. **Deploy progressively:** GitHub Pages preview first; verify the artifact and user workflows; only then plan a custom-domain DNS cutover. Keep the current production host unchanged until a rollback-tested replacement exists.

## Operational safety requirements

- Pull requests must pass secret scanning, dependency/security checks, browser tests, accessibility checks, and static artifact verification before merge.
- Production deployment must be main-only, serialized, and attributable to a commit SHA.
- Keep the previous known-good artifact and document rollback.
- Never put API keys, database URLs, OAuth secrets, signing keys, or personal user data in Pages artifacts.
- GitHub Actions reduces uncontrolled releases; it cannot guarantee that incidents never occur. Monitoring, backups, tested restore, and rollback remain necessary.
