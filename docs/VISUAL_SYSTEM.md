# Atlantist Visual System

**Purpose:** a shared visual language for project landing pages, research studies, technical documentation and architecture diagrams.

## Visual direction

The reference is a dark, compact architectural interface: high contrast, restrained color, generous card spacing, clear hierarchy and directional flows. It should feel like a system map, not a decorated report.

## Palette

| Token | Value | Use |
|---|---|---|
| Canvas | `#05070B` | Diagram and image backgrounds |
| Primary panel | `#111B31` | Project identity and primary layer |
| Surface | `#080B10` | Neutral architecture cards |
| Banking | `#03150F` | Bank and regulated account foundation |
| Payments | `#0A0B1B` | Stripe and payment infrastructure |
| Text | `#F5F6F8` | Titles and primary labels |
| Secondary | `#AEB4BF` | Explanatory text |
| Border | `#30343C` | Card boundaries |
| Muted line | `#A6ADBB` | Connectors and arrows |

## Components

- **Hero panel:** project name, one-line thesis, short capability line.
- **Architecture card:** one named layer, a plain-language role, and no more than four capability labels.
- **Provider cards:** distinct colors by responsibility, never by decorative preference.
- **Flow connector:** thin neutral arrow; direction must represent a real dependency or information/action flow.
- **Research callout:** evidence status, assumptions, open questions and limitations are explicit.
- **Metric panel:** value, unit, time period and provenance appear together.

## Documentation pattern

1. Start with a visual identity panel or architecture map.
2. State the thesis and status in plain language.
3. Put the system overview before implementation detail.
4. Use short section titles, consistent numbering and compact tables.
5. Pair each major conceptual section with a diagram only when it adds information.
6. Separate established facts, proposals, hypotheses and unresolved questions.
7. Include sources, version/date, scope and safety boundaries.

## Diagram rules

- SVG is the default for diagrams: editable, crisp and reviewable in Git.
- Use a black canvas and rounded cards; avoid gradients except for a subtle identity panel.
- Keep text readable at mobile width; avoid tiny labels and dense paragraph text inside diagrams.
- Use color semantically: navy = product/system, green = banking, violet = payment infrastructure, gray = external ecosystem.
- Every arrow must have an unambiguous meaning. Do not imply that EIL owns bank balances, that Stripe is the bank, or that an external provider executes without authorization.
- Prefer a single clear system map over multiple redundant diagrams.

## README landing-page standard

- One compact hero visual near the top.
- One-sentence product definition and project status.
- A short capability list.
- Architecture / research links grouped by topic.
- Quick start and contribution instructions after the conceptual overview.

## Accessibility and maintenance

- SVGs include a title and description.
- Text contrast must remain strong against dark surfaces.
- Do not encode meaning by color alone; include labels.
- Keep diagram source committed alongside the Markdown that embeds it.
- Avoid badges, shields and emoji clutter. Use only when they communicate real status or compatibility.
