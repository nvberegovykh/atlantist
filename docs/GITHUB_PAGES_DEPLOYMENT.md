# GitHub Pages deployment

## Active deployment model

The repository already has a working GitHub Pages **branch-source** deployment on the `main` branch. The successful generated run `46809645256` completed the Jekyll build and Pages deployment at the pre-release main SHA. The custom `.github/workflows/pages.yml` workflow added during the preview work failed before runner assignment (zero steps and `runner_id: 0`), so it is removed rather than treated as a build-script defect.

This release keeps the existing branch-source deployment and places a static landing page at the repository root plus Atlantist's Information Model Workspace under `/studio/`. GitHub Pages/Jekyll publishes those tracked files from the configured branch. Project-relative asset paths keep the workspace and its Polywave record codec working under the repository URL prefix.

## Published scope

- `index.html`: Studio launch page
- `studio/index.html`: Information Model Workspace
- `studio/css/browser-studio.css`: Studio styles
- `studio/js/browser-studio.js`: local modeling runtime with allowlisted optional Wallt calls

The Studio uses Three.js from jsDelivr, localStorage, and JSON/SVG outputs. The GitHub Pages host disables the optional Wallt calls and shows local-only status. On a server-hosted page, Wallt can be checked and explicitly invoked through the existing same-origin endpoints; the user sees a cost notice before sending. No project or account persistence endpoint is currently connected. The page is marked `noindex`. The root `_config.yml` excludes backend source, development tooling, environment examples, and dependency manifests from Pages publication.

## Deploy and rollback

- A commit to the configured `main` Pages source triggers GitHub's generated `pages build and deployment` workflow.
- Verify the generated Pages run reaches success and open the published URL in a browser.
- Build and validate with `node scripts/build-pages.js` and `node scripts/test-pages.js`; sync `dist/` into `studio/` before committing. To roll back the site, revert the commit that changed `index.html` and `studio/`; the next Pages build republishes the previous content.
- Do not change DNS or the Render deployment as part of this preview release.

## Runner diagnosis

The custom Actions workflows created for this PR fail before their first step: jobs have `runner_id: 0`, empty `runner_name`, and no steps. That means GitHub did not allocate a runner; it does not identify a JavaScript build or test failure. Check the run's annotations in GitHub Actions and account/repository Actions settings, including billing budgets and allowed hosted runners. If no annotation explains the rejection, provide GitHub Support the affected run IDs. The branch-source Pages build is the currently verified deployment path.
