---
name: "Campus Lost & Found"
description: "A clean, trustworthy SaaS design system pairing deep Navy Blue authority with crisp White surfaces and Light Blue accents for college campus item recovery."
---

## Overview

Campus Lost & Found is a modern SaaS web application built for college students and campus safety administrators to report lost belongings, log found items, search missing property, and track recovery status. The interface defaults to a **Professional Dark Mode** pairing deep midnight navy surfaces with crisp off-white typography and soft sky-blue accents for high-contrast legibility and low eye strain.

The aesthetic is Corporate / Modern Minimalism—generous whitespace, rounded cards with subtle ambient shadows, restrained micro-interactions, and clear typographic hierarchy suited for both desktop dashboards and mobile campus use.

## Colors

The palette pairs deep midnight navy (`dark-surface` `#0F141D`, `dark-surface-container-low` `#161D2A`) with crisp light typography (`dark-on-surface` `#E3E2E6`) and luminous sky-blue (`dark-primary` `#B0C7F7`, `dark-secondary` `#A2C9FF`) accents. Semantic status tokens (`success`, `warning`, `error`) are reserved strictly for item states—Returned, Pending Verification, and Lost—and are always paired with clear text labels and icons.

```yaml
colors:
  light-blue-tint: "#EAF1FF"
  light-blue-soft: "#D3E4FF"
  dark-success: "#6DD58C"
  dark-warning: "#FBBF24"
  success: "#157347"
  on-success: "#FFFFFF"
  success-container: "#D1F2E0"
  on-success-container: "#0A4227"
  warning: "#9A5B00"
  on-warning: "#FFFFFF"
  warning-container: "#FFE8C2"
  on-warning-container: "#5C3600"
  light:
    primary: "#00183A"
    on-primary: "#FFFFFF"
    primary-container: "#132D54"
    on-primary-container: "#D7E3FF"
    secondary: "#1960A3"
    on-secondary: "#FFFFFF"
    secondary-container: "#D3E4FF"
    on-secondary-container: "#00315C"
    tertiary: "#2F476F"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#ECF0FF"
    on-tertiary-container: "#173057"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#F5F7FB"
    on-background: "#1B1B1E"
    surface: "#F5F7FB"
    surface-dim: "#DBD9DD"
    surface-bright: "#FFFFFF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F0F4FA"
    surface-container: "#E8EEF7"
    surface-container-high: "#DFE6F2"
    surface-container-highest: "#D5DFEE"
    on-surface: "#1B1B1E"
    surface-variant: "#E0E2EC"
    on-surface-variant: "#44474E"
    outline: "#74777F"
    outline-variant: "#C4C6CF"
    inverse-surface: "#2F3033"
    inverse-on-surface: "#F2F0F4"
    inverse-primary: "#B0C7F7"
  dark:
    primary: "#B0C7F7"
    on-primary: "#173057"
    primary-container: "#132D54"
    on-primary-container: "#D7E3FF"
    secondary: "#A2C9FF"
    on-secondary: "#00315C"
    secondary-container: "#004881"
    on-secondary-container: "#D3E4FF"
    tertiary: "#94ACDA"
    on-tertiary: "#001B3F"
    tertiary-container: "#2F476F"
    on-tertiary-container: "#D7E3FF"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#0F141D"
    on-background: "#E3E2E6"
    surface: "#0F141D"
    surface-dim: "#0F141D"
    surface-bright: "#2A3242"
    surface-container-lowest: "#0A0E15"
    surface-container-low: "#161D2A"
    surface-container: "#1C2434"
    surface-container-high: "#232D40"
    surface-container-highest: "#2C384F"
    on-surface: "#E3E2E6"
    surface-variant: "#44474E"
    on-surface-variant: "#C4C6CF"
    outline: "#8E9099"
    outline-variant: "#44474E"
    inverse-surface: "#E3E2E6"
    inverse-on-surface: "#2F3033"
    inverse-primary: "#1960A3"
```

## Typography

**Wix Madefor Display** brings geometric clarity and modern confidence to page titles, hero headlines, and KPI figures. **Instrument Sans** handles all UI controls, form labels, and item descriptions with clean legibility across desktop and mobile viewports. **Red Hat Mono** formats report IDs, timestamps, and campus building codes with `tabular-nums`.

```yaml
typography:
  display-lg:
    fontFamily: "Wix Madefor Display"
    fontSize: 48px
    fontWeight: 700
    lineHeight: 56px
    letterSpacing: -0.75px
  display-lg-mobile:
    fontFamily: "Wix Madefor Display"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Wix Madefor Display"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.5px
  headline-lg-mobile:
    fontFamily: "Wix Madefor Display"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Wix Madefor Display"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: -0.25px
  headline-sm:
    fontFamily: "Wix Madefor Display"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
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
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  mono-md:
    fontFamily: "Red Hat Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
```

## Layout & Spacing

The application uses a **Fixed-Max-Width Grid** (`max-w-7xl`, 1280px) on desktop with a 12-column structure and 24px gutters, collapsing smoothly to a 1-column **Fluid Grid** on mobile (`< 768px`) with 16px page margins. A strict 4px/8px spacing scale governs internal component padding (`12px`–`24px`) separately from section rhythm (`48px`–`64px`).

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  section-lg: 64px
  page-margin: 24px
```

## Elevation & Depth

Hierarchy relies on tonal layering (`surface` `#F5F7FB` page canvas beneath `surface-container-lowest` `#FFFFFF` cards) paired with subtle ambient shadows (`0 2px 10px rgba(0, 24, 58, 0.05)` resting, `0 8px 24px rgba(0, 24, 58, 0.08)` on hover) and delicate 1px `outline-variant` borders at low opacity. No heavy drop shadows or glassmorphism blurs are used.

## Shapes

Rounded corners soften the institutional Navy palette into a welcoming student utility. Cards and form containers use `md` (`12px`) or `lg` (`16px`) radii; buttons, inputs, and table rows use `DEFAULT` (`8px`); status badges and filter chips use `full` (`9999px`).

```yaml
rounded:
  sm: 6px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp, purposeful, and understated. Button hovers, filter toggles, and card elevations respond within `150ms` using `ease-out`, while modals and drawers enter in `220ms` with a decelerating curve. Only `transform`, `opacity`, and color properties are animated, respecting `prefers-reduced-motion`.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  card-lift:
    duration: 180ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Helpful, calm, and student-friendly—clear instructions without bureaucracy.
- **Capitalisation:** Title Case for navigation items, section headings, and primary buttons; Sentence case for form helper text and descriptions.
- **Terminology:** Consistently use "Lost Item", "Found Item", "Report", "Claim", and "Returned" across all pages and tables.
- **Button labels:** Action-oriented verb phrases ("Submit Lost Report", "Submit Found Report", "View Details", "Mark as Returned").
- **Dates & IDs:** Short readable dates (`Dec 4, 2026`) and monospace report codes (`LF-2048`) with `tabular-nums`.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
