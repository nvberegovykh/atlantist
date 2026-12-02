# Atlantist Information Model Workspace

## Product scope

`/browser-studio.html` is a compact, chat-first local modeling workspace and the GitHub Pages product surface at `/studio/`. Its UX uses a persistent command line, direct viewport transforms and a compact inspector. Its freeform geometry is Atlantist modeling; Polywave is used for information records, not as a geometry primitive.

## Working in the studio

- Create and edit straight segments, support nodes, planar surfaces and 4 × 4 control-lattice freeform surfaces in a Three.js view. Create hyperboloids, elliptic or hyperbolic paraboloids, ruled/NURBS/revolution/sweep/loft surfaces with Atlantist's existing `curved-surfaces.js` engine. Family parameters and guide/control curves are editable in the inspector.
- Move, rotate and scale selected objects with viewport gizmos or W/E/R shortcuts. Use the persistent command line to create elements and review/apply simple geometry changes.
- Each freeform surface stores a TPS-PIM-001 vector-field record over its control-lattice graph. Atlantist engine surfaces store sampled mesh vertices and triangle adjacency as TPS-PIM-001 records. Both include graph-diffusion detail/coarse coefficients and measured relative reconstruction error.
- Review model relations and enter optional wind, snow, seismic and soil assumptions. Missing values remain blank and are never filled with guessed site data.
- Generate a plan concept sheet from the same model and export it as SVG.
- Use offline command suggestions for supported modeling requests. Each proposed change has an apply/reject step. If the same-origin Atlantist server is reachable, the user may explicitly send the command and model summary to the existing Wallt transformation endpoint after a notice that provider usage may cost money. Wallt responses are advisory text; they do not directly mutate the model.
- Autosave to the current browser. Import/export the versioned JSON project format; existing version 1 Browser Studio projects are accepted and converted on load.

## Product boundaries

- Local storage is per browser and device. The studio does not persist projects to the Atlantist database or synchronize accounts.
- GitHub Pages is static. It provides local suggestions only; server Wallt is unavailable there. A self-hosted/server deployment can expose the existing Wallt endpoint if its configured provider and database are available.
- The server Wallt endpoint uses server-managed OpenAI configuration. No API key is collected or stored in this client. Sending a prompt is an explicit user action and may incur provider charges.
- The environment inputs are assumptions, not measured site data. Basic geometry checks, generated triangulation and concept sheets do not establish physical stability, code compliance, permit readiness or constructability. Structural and building-performance solvers are not connected to this local model.
- Polywave information-modeling research in the Universal Model repository is complete. This workspace uses the TPS-PIM-001 data record and graph-diffusion baseline for sampled surface position fields. That is information encoding, not physical mechanics, structural verification or code approval.
- The page loads Three.js from jsDelivr and therefore needs network access for the 3D viewport. Project editing and local suggestions otherwise run in the browser.

## Build and publish

Run `node scripts/build-pages.js` followed by `node scripts/test-pages.js` to build and validate the project-path-safe Pages artifact. Copy the resulting `dist/` contents into the tracked `studio/` directory for the branch-source Pages release. The artifact includes only the landing page and client HTML, CSS and JavaScript; it excludes the server, database and credentials.
