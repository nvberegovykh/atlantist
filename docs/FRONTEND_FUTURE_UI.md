# Atlantist Frontend — Futuristic UI Layer

## Intent

This iteration establishes one coherent futuristic visual language across the public website, project directory, and BIM workspace without replacing the existing frontend or changing application behavior.

The design direction is spatial and technical rather than decorative: deep ocean/navy surfaces, restrained cyan and blue light, thin translucent boundaries, subtle depth, and high-contrast controls.

## Implementation

- `public/css/atlantist-future.css` is an additive presentation layer.
- `public/index.html` loads the layer after the existing public-site styles.
- `public/app.html` loads the same layer after the existing BIM application styles.
- The project directory (Cloud OS / entry screen) is styled through its existing DOM contract and selectors.
- The existing Three.js viewport, project selection, auth, APIs, WebSocket behavior, and model/constraint logic are not modified.

## Surfaces covered

1. **Public website** — atmospheric grid, restrained hero lighting, glass navigation, stronger CTA treatment, and elevated feature surfaces.
2. **Project dashboard** — Cloud OS directory, navigation, search, project cards, empty states, and project creation controls.
3. **BIM workspace** — topbar, tool navigation, active states, panels, status indicators, input focus, and transient surfaces.

## Guardrails

- No JavaScript or backend behavior is changed by this stylesheet.
- No new dependencies or external runtime services are introduced.
- Existing layout dimensions and viewport sizing are intentionally left to the current application styles.
- Reduced-motion preferences are respected.
- The stylesheet is loaded last so its presentation overrides are deterministic.

## Validation still required

The GitHub branch has been updated, but a browser-based visual review and the repository's build/test commands have not been run in this environment. Before merge, verify:
- public landing page at desktop and mobile widths;
- project directory with empty, populated, search, and project-creation states;
- BIM editor startup, tool selection, side panels, dialogs, and all three synchronized views;
- keyboard focus and reduced-motion behavior;
- existing syntax, smoke, unit, integration, and Playwright checks.

## Next design passes

1. Replace placeholder/legacy project thumbnails with real model previews where the existing data supports them.
2. Unify component tokens and spacing across marketing and application UI.
3. Refine mobile and tablet layouts without changing the web-only product scope.
4. Review onboarding, account, documentation, and contributor flows against the same design system.
