# Atlantist Polywave Studio

## Product scope

`/browser-studio.html` is the compact, local-first modeling workspace and the GitHub Pages product surface at `/studio/`. It uses one versioned model for geometry editing, the parameter graph, context inputs, Wallt suggestions and concept sheets.

## Working in the studio

- Create and edit straight segments, support nodes, planar surfaces and adaptive polywave surfaces in a Three.js model view.
- Edit dimensions, placement, rotation, wave amplitude, wave count and base segment resolution. Wind and snow assumptions increase the generated polywave tessellation as a geometry sampling choice; they do not calculate structural response.
- Review the compact parameter graph and enter optional wind, snow, seismic and soil assumptions. Missing values remain blank and are never filled with guessed site data.
- Generate a plan concept sheet from the same model and export it as SVG.
- Use offline local intent suggestions for creating proposed geometry. Each model change must be applied from a review card. If the same-origin Atlantist server is reachable, the user may explicitly send a prompt and compact model summary to the existing Wallt transformation endpoint after a notice that provider usage may cost money.
- Autosave to the current browser. Import/export the versioned JSON project format; existing version 1 Browser Studio projects are accepted and converted on load.

## Product boundaries

- Local storage is per browser and device. The studio does not persist projects to the Atlantist database or synchronize accounts.
- GitHub Pages is static. It provides local suggestions only; server Wallt is unavailable there. A self-hosted/server deployment can expose the existing Wallt endpoint if its configured provider and database are available.
- The server Wallt endpoint uses server-managed OpenAI configuration. No API key is collected or stored in this client. Sending a prompt is an explicit user action and may incur provider charges.
- The environment inputs are assumptions, not measured site data. Basic geometry checks, generated triangulation and concept sheets do not establish physical stability, code compliance, permit readiness or constructability. Structural and building-performance solvers are not connected to this local model.
- Polywave information-modeling research is complete. This workspace implements its geometry representation; the connected product does not yet include a polywave mechanics solver, structural verification or code approval.
- The page loads Three.js from jsDelivr and therefore needs network access for the 3D viewport. Project editing and local suggestions otherwise run in the browser.

## Build and publish

Run `node scripts/build-pages.js` followed by `node scripts/test-pages.js` to build and validate the project-path-safe Pages artifact. Copy the resulting `dist/` contents into the tracked `studio/` directory for the branch-source Pages release. The artifact includes only the landing page and client HTML, CSS and JavaScript; it excludes the server, database and credentials.
