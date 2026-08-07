---
name: Kinetic Terminal
colors:
  surface: '#f9f9f9'
  surface-dim: '#dadada'
  surface-bright: '#f9f9f9'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f3f3f3'
  surface-container: '#eeeeee'
  surface-container-high: '#e8e8e8'
  surface-container-highest: '#e2e2e2'
  on-surface: '#1b1b1b'
  on-surface-variant: '#3c4a42'
  inverse-surface: '#303030'
  inverse-on-surface: '#f1f1f1'
  outline: '#6c7a71'
  outline-variant: '#bbcabf'
  surface-tint: '#006c49'
  primary: '#006c49'
  on-primary: '#ffffff'
  primary-container: '#10b981'
  on-primary-container: '#00422b'
  inverse-primary: '#4edea3'
  secondary: '#006b5b'
  on-secondary: '#ffffff'
  secondary-container: '#26fedc'
  on-secondary-container: '#007261'
  tertiary: '#755b00'
  on-tertiary: '#ffffff'
  tertiary-container: '#c79d15'
  on-tertiary-container: '#483700'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#6ffbbe'
  primary-fixed-dim: '#4edea3'
  on-primary-fixed: '#002113'
  on-primary-fixed-variant: '#005236'
  secondary-fixed: '#26fedc'
  secondary-fixed-dim: '#00dfc1'
  on-secondary-fixed: '#00201a'
  on-secondary-fixed-variant: '#005144'
  tertiary-fixed: '#ffdf90'
  tertiary-fixed-dim: '#eec13d'
  on-tertiary-fixed: '#241a00'
  on-tertiary-fixed-variant: '#584400'
  background: '#f9f9f9'
  on-background: '#1b1b1b'
  surface-variant: '#e2e2e2'
typography:
  display-lg:
    fontFamily: Outfit
    fontSize: 48px
    fontWeight: '700'
    lineHeight: 56px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Outfit
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
    letterSpacing: -0.01em
  headline-lg-mobile:
    fontFamily: Outfit
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  headline-md:
    fontFamily: Outfit
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-sm:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  label-caps:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '700'
    lineHeight: 16px
    letterSpacing: 0.08em
  mono-data:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '500'
    lineHeight: 18px
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  unit: 4px
  gutter: 16px
  margin-mobile: 16px
  margin-desktop: 32px
  panel-padding: 24px
---

## Brand & Style
The design system is a high-performance "Light-Mode Cyberpunk" interface designed for operational command and control. It balances the high-density information requirements of a logistics hub with the clinical precision of modern laboratory software.

The aesthetic merges **Glassmorphism** with **Minimalism**. It utilizes frosted translucent layers and vibrant neon accents to create a sense of depth and technical sophistication. The UI feels authoritative and systematic, favoring sharp data visualization and structural clarity over decorative elements. It is built for professional operators who require immediate situational awareness and rapid interaction.

## Colors
The palette is anchored by the signature "Xanh SM Green," used for primary actions and healthy system states. The "Cyan Accent" provides a high-tech "glow" effect for active selections and highlights.

- **Primary (#10B981):** Operational success, primary buttons, and positive status.
- **Secondary (#00F5D4):** High-tech highlights, focus states, and interactive accents.
- **Warning (#FBCD48):** Attention required, pending states.
- **Critical (#EF4444):** Emergency stops, system failures, and destructive actions.
- **Surface:** Uses a pure white base but relies on varying opacities of neutral blacks to create glass-like overlays.

## Typography
The system employs **Outfit** for headings to provide a geometric, futuristic character. **Inter** is used for body text and data display to ensure maximum legibility at small sizes.

Uppercase labels with increased letter spacing should be used for technical metadata and section headers. For numerical data and coordinates, use the `mono-data` style to ensure tabular alignment in high-density grids.

## Layout & Spacing
The layout uses a **Fluid Grid** model with high-density spacing. The base unit is 4px, allowing for tight, efficient alignment of technical components.

- **Desktop:** 12-column grid with 16px gutters. Lateral panels (sidebar/inspectors) are fixed-width (280px-320px) while the central "Control Map" or "Data Grid" remains fluid.
- **Tablet:** 8-column grid. Side panels collapse into drawers.
- **Mobile:** 4-column grid. Navigation moves to a bottom-docked command bar.

Margins remain generous (32px on desktop) to allow the "floating" glass panels to breathe against the background.

## Elevation & Depth
Depth is achieved through **Glassmorphism** and subtle background blurs. 

- **Surface Levels:** The base layer is typically a light gray or a map view. Above this, "Surface Panels" use `rgba(255, 255, 255, 0.7)` with a 20px backdrop-blur.
- **Shadows:** Avoid heavy black shadows. Use soft, diffused shadows tinted with the primary green `rgba(16, 185, 129, 0.1)` for active panels to simulate a subtle neon glow.
- **Dividers:** Use 1px semi-transparent borders `rgba(0, 0, 0, 0.05)` rather than solid lines to maintain the light, technical feel.

## Shapes
The design system uses **Soft (Level 1)** roundedness. This provides a balance between the aggressive sharpness of classic cyberpunk and the approachability of modern SaaS.

- **Buttons & Inputs:** 0.25rem (4px) corner radius.
- **Panels & Cards:** 0.75rem (12px) corner radius.
- **Status Indicators:** Use circular (pill) shapes for "Active" or "Online" indicators to distinguish them from structural UI.

## Components

### Floating Glass Panels
The primary container for all data. Must feature a `backdrop-filter: blur(20px)` and a thin `1px` white border at 50% opacity to catch the light.

### Interactive H3 Grid Indicators
Used for fleet status. Small, square blocks arranged in a grid.
- **Normal:** White with light border.
- **Active:** Pulsing Cyan Accent.
- **Occupied:** Xanh SM Green.
- **Alert:** Critical Red flashing.

### Dynamic Flow Chevrons
Used in navigation breadcrumbs or process flows. These should be stylized as "Power Arrows" (e.g., `>>`) using the secondary cyan color to indicate direction and velocity.

### Buttons
- **Primary:** Solid Xanh SM Green with white text. On hover, apply a cyan outer glow.
- **Ghost:** Transparent background with a 1px Cyan border. Used for secondary technical actions.

### Input Fields
Strictly rectangular with a subtle bottom-heavy border. When focused, the border transitions to a Cyan glow and a small "Scanning" line animation should briefly trigger.

### Data Lists
High-density rows with alternating subtle gray backgrounds. Hovering over a row should trigger a "Highlight" effect using a low-opacity Cyan tint.