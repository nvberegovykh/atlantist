# GitHub Pages deployment

## Active deployment model

The repository already has a working GitHub Pages **branch-source** deployment on the `main` branch. The successful generated run `46809645256` completed the Jekyll build and Pages deployment at the pre-release main SHA. The custom `.github/workflows/pages.yml` workflow added during the preview work failed before runner assignment (zero steps and `runner_id: 0`), so it is removed rather than treated as a build-script defect.

This release keeps the existing branch-source deployment and places a static landing page at the repository root plus the isolated Studio under `/studio/`. GitHub Pages/Jekyll publishes those tracked files from the configured branch. Project-relative asset paths keep the Studio working under the repository URL prefix.

## Published scope

- `index.html`: small landing page and explicit preview entry point
- `studio/index.html`: browser-native Studio
- `studio/css/browser-studio.css`: Studio styles
- `studio/js/browser-studio.js`: browser-only runtime

The Studio uses Three.js from jsDelivr, localStorage, and JSON import/export. It does not call the Atlantist API, database, Wallt service, or account systems. The preview is marked `noindex` until product scope and parity are reviewed. The root `_config.yml` explicitly excludes backend source, development tooling, environment examples, and dependency manifests from the Pages output while retaining only the landing page, Studio, and documentation.

## Deploy and rollback

- A commit to the configured `main` Pages source triggers GitHub's generated `pages build and deployment` workflow.
- Verify the generated Pages run reaches success and open the published URL in a browser.
- To roll back the site, revert the commit that changed `index.html` and `studio/`; the next Pages build republishes the previous content.
- Do not change DNS or the Render deployment as part of this preview release.

## Runner diagnosis

The custom Actions workflows created for this PR fail before their first step: jobs have `runner_id: 0`, empty `runner_name`, and no steps. That means GitHub did not allocate a runner; it does not identify a JavaScript build or test failure. Check the run's annotations in GitHub Actions and account/repository Actions settings, including billing budgets and allowed hosted runners. If no annotation explains the rejection, provide GitHub Support the affected run IDs. The branch-source Pages build is the currently verified deployment path.
