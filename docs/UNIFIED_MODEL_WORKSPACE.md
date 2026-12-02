# Unified Model Workspace — Integration Architecture

**Status:** implementation architecture and acceptance contract  
**Scope:** Atlantist BIM application, its existing geometry/graph/analysis engines, and the completed Segmental-Tensoric Polywave information-modeling research (STPH) from the Universal Model of Persistent Spacetime.

## 1. Product boundary

Atlantist has two distinct experiences:

- **Full workspace:** the server-backed application at [atlantist.cloud/app](https://atlantist.cloud/app). It uses the application server, database, authenticated project context, and existing BIM engines.
- **Information Model Workspace:** the GitHub Pages workspace at [nvberegovykh.github.io/atlantist/studio](https://nvberegovykh.github.io/atlantist/studio/). It has a chat-first local model editor with editable primitives, the Atlantist curved-surface engine, a control-lattice freeform surface, direct transforms, TPS-PIM-001 field records and model relations, user-supplied site assumptions and concept SVG output. Browser storage is local. GitHub Pages cannot persist to the application database; Wallt can connect only when the same-origin server is available and its provider is configured. The local workspace does not connect its geometry to structural or environmental solvers. Polywave is the information representation defined in Universal Model; it is not treated as a sinusoidal shape.

The preview must never be described as the complete product. The full workspace is the integration target.

## 2. Existing engine inventory

The current repository already contains these building blocks:

| Capability | Existing implementation | Integration role |
|---|---|---|
| BIM document and 3D workspace | `public/app.html`, `public/js/app.js`, Three.js scene and project APIs | Canonical interactive model |
| Visual graph editor | `public/js/node-editor.js`, `public/css/node-editor.css`, `routes/node-editor.js`, `db/node-editor.js` | Dynamo/Grasshopper-style parametric authoring; graph saved per project |
| Constraint propagation | `services/dag-solver.js`, `routes/dag.js` | Dependency evaluation, cycle detection, recomputation |
| Irregular surfaces | `public/js/curved-surfaces.js`, `routes/curved-surfaces.js`, `db/curved-surfaces.js` | Hyperboloid, paraboloid, ruled, NURBS, revolution, sweep and loft geometry |
| Structural analysis | `services/structural-engine.js`, `routes/structural.js`, `services/structural-audit-engine.js` | Linear static/modal analysis, member checks and structural audit |
| Drawing sheets | `routes/sheets.js`, `db/sheets.js`, `services/sheet-pdf.js`, Design Book services | Sheet metadata, title blocks, viewports and PDF output |
| Energy and MEP | `services/energy-sim.js`, `services/mep/*`, related routes | Building-performance and system analysis |
| Site/geotechnical/fire | `services/geotechnical.js`, `services/fire-protection.js` and related routes | Physical context and discipline-specific checks |
| Wallt | `lib/wallt/*`, `routes/wallt*.js`, `services/wallt-*.js` | Conversational reasoning, typed actions, context and compliance support |

This inventory is not a claim that every engine is already connected to every other engine, or that every solver supports arbitrary freeform shell analysis. The integration work must expose actual capabilities and limitations in the UI.

## 3. Canonical project model

All authoring surfaces must read and write one versioned project model. Avoid separate geometry stores for the graph editor, 3D viewport, structural model and drawing sheets.

A project revision should bind:

1. **Design intent:** brief, occupancy/program, constraints, user decisions and provenance.
2. **Site/environment:** coordinates, survey/topography, orientation, climate/weather source, wind and seismic parameters, soil profile, groundwater, adjacent context and applicable jurisdiction.
3. **BIM entities:** levels, grids, spaces, walls, slabs, roofs, openings, columns, beams, stairs, MEP, materials and assemblies.
4. **Freeform geometry:** control nets, curves, surfaces, trims, boundaries, tolerances and generated mesh references.
5. **Parametric graph:** typed nodes, ports, edges, units, constraints, evaluation order and graph revision.
6. **Structural idealization:** nodes, members, shell/plate regions where supported, releases, supports, diaphragms, mass, load cases and combinations.
7. **Analysis records:** solver/version, input revision, assumptions, convergence, warnings, results and provenance.
8. **Documentation:** drawing sheets, viewports, scales, title blocks, schedules, details, revisions and exported artifacts.

Every derived result must record the exact source model revision and analysis assumptions. Editing upstream geometry invalidates dependent results instead of silently leaving stale checks marked current.

## 4. STPH / Universal Model adapter

The STPH information-modeling research is complete. Its representation is distinct from a code-accepted constitutive law and does not replace structural mechanics. Its conservative representation form is:

\[
\Phi_A(x) \approx \sum_a w_a(x)\sum_n c_{an}\Psi_A^{(a,n)}(x)
\]

where the segment/window index (a), representation/component index (A), and mode index (n) remain distinct. The representation must declare its domain, basis, units, observer/coordinate convention, boundary conditions and reconstruction norm.

### 4.1 Engineering use

Implement STPH as an **optional adapter and analysis layer**:

- Segment a geometry or field domain with an explicit partition-of-unity or other documented coverage rule.
- Attach local scalar/vector/tensor/spinor representation metadata only where mathematically appropriate.
- Represent shape variation, displacement, stress/strain fields, thermal fields or environmental signals using selected basis functions (Fourier, wavelet, finite-element basis, spline basis or other declared basis).
- Store coefficients and basis metadata separately from the authoritative BIM geometry.
- Reconstruct the field and calculate relative reconstruction residuals, mesh/segment convergence and sensitivity to segmentation.
- Compare its output against established geometry, FEM, energy and code-check baselines.

Do not conflate geometric segmentation with physical tensor rank, or a basis mode with a physical particle/entity. A tensor component is defined by its transformation law; a mode is defined by its basis/operator and boundary conditions.

### 4.2 Initial schema (proposed)

```json
{
  "schema": "atlantist-universal-model",
  "version": 1,
  "modelRevision": "project-revision-id",
  "domain": {
    "kind": "geometry|structural|thermal|environmental",
    "units": "SI",
    "coordinateFrame": "project-local"
  },
  "segmentation": {
    "method": "partition-of-unity",
    "resolution": 1,
    "segments": []
  },
  "fields": [{
    "name": "displacement",
    "representation": "vector",
    "basis": "finite-element",
    "modes": [],
    "coefficients": [],
    "reconstruction": {
      "norm": "L2",
      "relativeResidual": null
    }
  }],
  "provenance": {
    "baselineSolver": null,
    "sourceRevision": "project-revision-id",
    "researchStatus": "completed",
    "engineeringValidation": "not_performed"
  }
}
```

This is a proposed interchange envelope, not an existing production schema. Validate it before persistence; reject non-finite coefficients, undeclared units, mismatched basis dimensions and incomplete domain metadata.

## 5. Physical-environment pipeline

A model cannot be called physically stable merely because its geometry looks plausible. The workspace should make the following inputs and checks explicit:

- **Site:** survey datum, terrain, boundaries, adjacent structures and orientation.
- **Ground:** stratigraphy, groundwater, bearing/settlement assumptions and foundation model.
- **Climate:** weather file/source, solar exposure, temperature, humidity and wind exposure.
- **Actions:** dead, live, snow, wind, seismic, thermal, soil and water loads as applicable.
- **Building systems:** occupancy, schedules, envelope, HVAC, plumbing, electrical and fire/life-safety assumptions.
- **Rules:** jurisdiction, adopted code editions, occupancy, risk category, construction type and project-specific approvals.

Each analysis must report missing inputs and applicability. Never silently substitute guessed site or load data.

## 6. End-to-end workflow

1. **Brief and site intake** — Wallt may structure the brief and identify missing information; a user confirms the source data.
2. **Concept and graph** — the graph editor expresses design parameters, relationships and constraints.
3. **Geometry generation** — BIM primitives and freeform surface tools create editable native geometry with explicit tolerances and topology checks.
4. **Building system generation** — derive levels, spaces, envelopes, openings, structural candidates and service routes from the same model revision.
5. **Physical context** — bind survey, geotechnical, climate, wind/seismic and jurisdictional inputs.
6. **Analysis** — run geometry/topology validation, constraint checks, load-path audit, structural analysis, geotechnical checks, energy/MEP and fire checks as applicable.
7. **Iteration** — show failed constraints, utilization, deflection, drift, thermal/energy metrics and uncertainty; propose changes as reversible model diffs.
8. **Documentation** — generate drawing sheets, viewports, schedules, details and title blocks from the approved revision.
9. **Issue and export** — produce PDF/IFC/DXF and analysis reports with revision, solver and assumption provenance.
10. **Release gate** — block “validated” status while required inputs, checks, review or professional approvals remain incomplete.

Wallt should use typed, permission-checked actions and show a preview/diff before consequential edits. It may coordinate the workflow; it must not represent itself as the engineer of record or silently certify a design.

## 7. Required engineering gates

| Gate | Acceptance evidence |
|---|---|
| Geometry integrity | Closed/open boundary status, self-intersection checks where supported, manifold/topology diagnostics, units and tolerances |
| Graph integrity | Typed ports, deterministic evaluation, cycle handling, undo/redo and stable project persistence |
| Model consistency | Graph, viewport, schedules, structural idealization and sheets reference the same revision |
| Structural validity | Equilibrium/residual checks, mesh/element convergence, boundary-condition review, load combinations and code-check traceability |
| Environmental validity | Explicit site/weather/soil/action inputs, source dates and missing-data warnings |
| STPH validity | Reconstruction residual, convergence, basis/segmentation sensitivity and comparison against baseline methods |
| Documentation validity | Sheet/viewports linked to revision; title-block metadata and PDF output verified |
| Release validity | Tests, migration checks, audit logs, security review and deployment verification |

## 8. Implementation sequence

### Phase A — establish the new authoring workspace
- Keep the Information Model Workspace as the primary compact modeling surface with honest persistence, provider and solver status.
- Connect the canonical model to existing backend services only through verified, versioned adapters.
- Keep solver applicability, missing physical inputs, and disconnected legacy model stores visible until the shared-model integration is complete.

### Phase B — unify model state
- Define the canonical versioned model contract and revision invalidation.
- Bind graph outputs, irregular surfaces, BIM entities, structural idealization and sheets to that contract.
- Add cross-module integration tests.

### Phase C — environmental and structural orchestration
- Build a transparent analysis dependency graph.
- Enforce explicit inputs and solver applicability.
- Persist reproducible analysis runs and stale-result invalidation.

### Phase D — STPH adapter implementation
- Implement segmentation and basis reconstruction as a separate module.
- Start with scalar/vector fields and known analytical or FEM benchmark cases.
- Compare residuals, stability and computational cost against conventional baselines.
- Do not treat representation outputs as engineering approval; retain explicit links to the applicable validated solvers.

### Phase E — Wallt-assisted building workflow
- Convert a user brief into a proposed program and parametric graph.
- Generate model changes as reviewable transactions.
- Iterate through geometry and engineering checks.
- Generate sheets and exports only from an explicitly selected model revision.

## 9. Current product access

- Full server-backed workspace: [https://atlantist.cloud/app](https://atlantist.cloud/app)
- GitHub Pages local preview: [https://nvberegovykh.github.io/atlantist/studio/](https://nvberegovykh.github.io/atlantist/studio/)
- Main repository: [https://github.com/nvberegovykh/atlantist](https://github.com/nvberegovykh/atlantist)
- STPH research: [Universal Model of Persistent Spacetime](https://github.com/nvberegovykh/Universal-Model-of-Persistent-Spacetime)

The key architectural rule is simple: **one authoritative building model, multiple coordinated editors and analysis views, and research-defined representations kept traceable and separate from validated engineering solvers.**
