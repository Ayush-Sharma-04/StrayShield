---
name: "StrayShield Hearth"
description: "Warmth in winter: an empathetic, high-density editorial-operational design system for StrayShield's winter stray relief and resource dispatch platform."
---

## Overview

StrayShield Hearth pairs the quiet warmth of winter stone and obsidian charcoal with the precision of an operational dispatch ledger. Built for community donors, field volunteers, shelter coordinators, and verified veterinarians, the system defaults to dark mode (`class="dark"`) with a seamless light-mode toggle, combining empathetic editorial storytelling, sculpted organic 3D stages, a floating capsule header (`rounded-full`), and generous `rounded-2xl` / `rounded-3xl` containers anchored by a single Hearth Ember accent.

## Colors

An intentional 3-shade warm stone/paper neutral palette in light mode (and deep obsidian/charcoal in dark mode) anchored by a single crisp **Hearth Ember** accent (`#C45127` / `#A33910`). Pure `#FFFFFF` and `#000000` are strictly forbidden to prevent glare and halation.

- **Primary (`#A33910` light / `#E86B3F` dark):** Hearth Ember — reserved for primary dispatch actions, active route indicators, and the interactive 3D emblem's core warmth.
- **Neutrals:** Warm winter paper (`#F6F2EC`), elevated stone (`#FBF9F5`), and structural divider stone (`#E7E1D7`) with deep charcoal ink (`#1E1A17`).
- **Semantic Status:** Evergreen (`#2E6B4E`) for resolved/fulfilled, Amber (`#9E6312`) for high-urgency deficits, and Crimson (`#BA1A1A`) for critical veterinary triage.

```yaml
colors:
  accent: "#C45127"
  success: "#2E6B4E"
  on-success: "#FBF9F5"
  warning: "#9E6312"
  on-warning: "#FBF9F5"
  error: "#BA1A1A"
  on-error: "#FBF9F5"
  light:
    primary: "#A33910"
    on-primary: "#FBF9F5"
    primary-container: "#C45127"
    on-primary-container: "#FDFCFB"
    secondary: "#5C534C"
    on-secondary: "#FBF9F5"
    secondary-container: "#E7E1D7"
    on-secondary-container: "#1E1A17"
    background: "#F6F2EC"
    on-background: "#1E1A17"
    surface: "#F6F2EC"
    surface-container-lowest: "#FBF9F5"
    surface-container-low: "#EFEAE2"
    surface-container: "#E7E1D7"
    surface-container-high: "#DED7CC"
    on-surface: "#1E1A17"
    on-surface-variant: "#5C534C"
    outline: "#8C8178"
    outline-variant: "#D6CEC4"
    inverse-surface: "#27221F"
    inverse-on-surface: "#F2ECE4"
  dark:
    primary: "#E86B3F"
    on-primary: "#1E1410"
    primary-container: "#A33910"
    on-primary-container: "#F2ECE4"
    secondary: "#B8AFA6"
    on-secondary: "#171412"
    secondary-container: "#27221F"
    on-secondary-container: "#F2ECE4"
    background: "#171412"
    on-background: "#F2ECE4"
    surface: "#171412"
    surface-container-lowest: "#120F0E"
    surface-container-low: "#1F1B18"
    surface-container: "#27221F"
    surface-container-high: "#312B27"
    on-surface: "#F2ECE4"
    on-surface-variant: "#B8AFA6"
    outline: "#7E746B"
    outline-variant: "#36302B"
    inverse-surface: "#F2ECE4"
    inverse-on-surface: "#1E1A17"
```

## Typography

Editorial warmth meets operational clarity: **Instrument Serif** carries display headlines and mission statements, **Instrument Sans** handles all UI controls and body copy, and **Spline Sans Mono** renders geohashes, coordinates, counts, keyboard shortcuts (`⌘K`, `R`, `M`), and API/ledger metadata with `tabular-nums`.

```yaml
typography:
  display-lg:
    fontFamily: "Instrument Serif"
    fontSize: 56px
    fontWeight: 400
    lineHeight: 60px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Instrument Serif"
    fontSize: 32px
    fontWeight: 400
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Instrument Serif"
    fontSize: 36px
    fontWeight: 400
    lineHeight: 42px
    letterSpacing: -0.25px
  headline-lg-mobile:
    fontFamily: "Instrument Serif"
    fontSize: 28px
    fontWeight: 400
    lineHeight: 32px
    letterSpacing: -0.2px
  headline-md:
    fontFamily: "Instrument Serif"
    fontSize: 26px
    fontWeight: 400
    lineHeight: 32px
    letterSpacing: -0.15px
  title-lg:
    fontFamily: "Instrument Sans"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.1px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Spline Sans Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.3px
  mono-md:
    fontFamily: "Spline Sans Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
```

## Layout & Spacing

Desktop uses a 12-column fixed-max-width grid (`max-w-[1280px]`) anchored by a floating capsule navigation bar (`max-w-[1232px]`, `rounded-full`) across all core app screens, and a minimal brand-only header with a centered card (`max-w-[460px]`–`500px`) for authentication flows. Mobile collapses to a fluid single-column stack with 16px horizontal padding and a slide-out navigation drawer.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

No large fuzzy drop shadows. Hierarchy is established through tonal surface shifts (`surface` -> `surface-container-lowest` / `surface-container-low`), layered `1px` borders (`outline-variant`), and subtle `1px–2px` directional contact shadows (`0 1px 2px rgba(30, 26, 23, 0.08)`). Interactive buttons use tactile 1px bottom-edge weight that depresses on `:active`.

## Shapes

Sculpted organic geometry. Primary cards, 3D stage viewports, and auth containers use generous `24px` (`rounded-2xl`) and `32px` (`rounded-3xl`) corners; form inputs and inner panels use `12px–16px` (`rounded-md` / `rounded-lg`), and the floating top bar, status badges, and primary action pills use `rounded-full`.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 20px
  2xl: 24px
  3xl: 32px
  full: 9999px
```

## Motion & Micro-interaction

Responsive and tactile. Interactive button presses and row selections land in `100ms` (`ease-out`), while 3D camera presets and panel transitions glide over `240ms` (`cubic-bezier(0.2, 0, 0, 1)`). Respects `prefers-reduced-motion`.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

Empathetic, direct, and operational. Sentence case for headings and table headers; action labels name the concrete outcome (`Report Stray`, `Pledge Supplies`, `Open Dispatch Map`) rather than generic `Submit` or `Learn More`. All metrics, geohashes (`9q8yy`), coordinates, and timestamps use `tabular-nums` in `Spline Sans Mono`.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`

## Do's and Don'ts

- **Do** default to dark mode (`class="dark"` on `<html>`) with full light-mode parity persisted via `localStorage`.
- **Do** pair `rounded-2xl` / `rounded-3xl` primary surface containers with `rounded-full` floating navigation capsules and pill CTAs, plus `tabular-nums` monospace geohashes (`9q8yy`).
- **Don't** wrap every minor stat or list item in nested boxes ("card soup"); use clean `1px` dividers (`border-light-outline-variant` / `dark:border-dark-outline-variant`) inside primary sections.
- **Don't** use `#FFFFFF`, `#000000`, purple-to-blue gradients, or untokenized hex classes in HTML markup.
