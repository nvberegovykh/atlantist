# Browser-only Atlantist Studio

## Goal
The standalone `/browser-studio.html` route is a static, browser-native BIM sandbox. It is intentionally independent of Express routes, PostgreSQL, authentication, and the private `@atlantist/core` package.

## Current client-side capabilities
- Three.js viewport with orbit, pan, zoom, grid and axes
- Parametric wall, column, and floor primitives
- Editable dimensions, placement, rotation, and names
- Model tree, selection, element deletion, and basic quantity/volume summary
- Local autosave using browser localStorage
- JSON project import/export with schema, element-type, numeric-range, identifier, and 5,000-element validation on import and local restore
- Sample building for immediate exploration

## Architecture boundaries
- This page imports only Three.js and OrbitControls from a public browser CDN.
- Project data remains in the browser. No project content is uploaded.
- Do not bundle `@atlantist/core`, encryption keys, Stripe secrets, tax/PII logic, or other server-only modules into browser assets.
- Account identity, secure payments, private tax workflows, remote collaboration, and hosted compute are not browser-only capabilities. They must remain explicitly separate optional services or be redesigned around safe client-side alternatives where technically possible.

## Next engineering stages
1. Extract reusable geometry, parametric constraints, units, and project schema into browser-safe ES modules.
2. Port suitable analysis and simulation routines to Web Workers and WebAssembly, with deterministic input/output contracts.
3. Add IndexedDB-backed multi-project storage, versioned migrations, and resilient autosave.
4. Add file-based interchange (JSON first; then IFC/DXF where browser-compatible libraries permit).
5. Add a static-host build and test matrix, including offline/PWA behavior and browser compatibility.
6. Audit existing BIM tools one by one for API coupling before migrating them. Never replace server-backed behavior with fake success states.

## Running
Serve the repository's `public/` directory from any static file host and open `/browser-studio.html`. A local static server may be used for development because browsers restrict ES modules on `file://`; no Atlantist application server or database is required. The Three.js CDN currently requires network access. Full offline packaging is a later stage.
