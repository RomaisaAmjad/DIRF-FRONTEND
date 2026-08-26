---
name: Digital Identity Rights Framework
colors:
  surface: '#faf8ff'
  surface-dim: '#d2d9f4'
  surface-bright: '#faf8ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f2f3ff'
  surface-container: '#eaedff'
  surface-container-high: '#e2e7ff'
  surface-container-highest: '#dae2fd'
  on-surface: '#131b2e'
  on-surface-variant: '#464554'
  inverse-surface: '#283044'
  inverse-on-surface: '#eef0ff'
  outline: '#767586'
  outline-variant: '#c7c4d7'
  surface-tint: '#494bd6'
  primary: '#4648d4'
  on-primary: '#ffffff'
  primary-container: '#6063ee'
  on-primary-container: '#fffbff'
  inverse-primary: '#c0c1ff'
  secondary: '#5c5f61'
  on-secondary: '#ffffff'
  secondary-container: '#dee0e3'
  on-secondary-container: '#606365'
  tertiary: '#904900'
  on-tertiary: '#ffffff'
  tertiary-container: '#b55d00'
  on-tertiary-container: '#fffbff'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#e1e0ff'
  primary-fixed-dim: '#c0c1ff'
  on-primary-fixed: '#07006c'
  on-primary-fixed-variant: '#2f2ebe'
  secondary-fixed: '#e1e2e5'
  secondary-fixed-dim: '#c5c6c9'
  on-secondary-fixed: '#191c1e'
  on-secondary-fixed-variant: '#44474a'
  tertiary-fixed: '#ffdcc5'
  tertiary-fixed-dim: '#ffb783'
  on-tertiary-fixed: '#301400'
  on-tertiary-fixed-variant: '#703700'
  background: '#faf8ff'
  on-background: '#131b2e'
  surface-variant: '#dae2fd'
  background-subtle: '#F8F9FC'
  border-subtle: '#E2E8F0'
  text-muted: '#64748B'
  text-main: '#1E293B'
  status-error: '#EF4444'
  status-success: '#10B981'
typography:
  display-lg:
    fontFamily: Inter
    fontSize: 48px
    fontWeight: '700'
    lineHeight: '1.2'
    letterSpacing: -0.02em
  headline-xl:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: '600'
    lineHeight: '1.25'
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: '1.3'
  headline-md:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: '1.4'
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '400'
    lineHeight: '1.6'
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: '1.6'
  body-sm:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: '1.5'
  label-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '500'
    lineHeight: '1'
    letterSpacing: 0.01em
  label-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '600'
    lineHeight: '1'
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  unit: 4px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 48px
  container-max: 1280px
  gutter: 24px
---

## Brand & Style
The design system is engineered to project a sense of absolute security, privacy, and institutional trust. It targets a sophisticated audience of compliance officers, developers, and identity managers who require a tool that feels both technically robust and effortlessly usable.

The visual style is **Corporate Modern**, prioritizing clarity and rigorous organization. By utilizing a "Safe" SaaS aesthetic, the system leverages familiar interaction patterns found in high-trust enterprise environments. The interface remains intentionally quiet—utilizing ample whitespace and a restrained color palette—to ensure that critical identity data and framework rights remain the primary focus. It is designed to feel like a premium utility: dependable, precise, and transparent.

## Colors
The palette is anchored by a deep, professional Indigo (`#6366F1`) which serves as the primary brand signal for actions and highlights. To maintain a "privacy-first" atmosphere, the UI relies heavily on a clean, light-mode foundation using a very light gray-blue (`#F8F9FC`) for primary backgrounds and pure white for elevated surfaces.

Neutral shades are carefully tiered:
- **Primary Text:** A deep charcoal (`#1E293B`) provides high legibility.
- **Secondary/Muted Text:** A medium gray (`#64748B`) handles metadata and labels.
- **Borders:** A soft gray (`#E2E8F0`) defines structure without creating visual noise.
- **Semantic Colors:** Red and Green are used sparingly for destructive actions and success states, but are desaturated slightly to remain harmonious with the professional indigo.

## Typography
This design system utilizes **Inter** exclusively for all typographic roles. Inter’s tall x-height and clinical precision make it ideal for data-heavy SaaS environments where legibility is the highest priority.

The typographic scale emphasizes a clear hierarchy:
- **Headlines:** Use tighter letter-spacing and heavier weights to anchor pages.
- **Body Text:** Set with generous line-height (`1.6`) to ensure long-form framework documentation is comfortable to read.
- **Labels:** Utilized for tags, button text, and table headers; these often employ a medium weight to distinguish them from standard body copy.
- **Mobile scaling:** For devices below 768px, `display-lg` and `headline-xl` should scale down by 15% to maintain screen composition.

## Layout & Spacing
The layout philosophy is based on a **Fixed-Fluid Hybrid Grid**. On desktop, the main content area is contained within a 1280px max-width container, while the sidebar remains fixed at 260px. 

We employ a 4px baseline grid. Spacing is intentionally "spacious" to evoke a sense of calm and order. 
- **Margins:** Standard page margins are 24px on mobile and 48px on desktop.
- **Gaps:** Use 16px (md) for related elements within a card and 24px (lg) between distinct sections or cards.
- **Tables:** Use a relaxed padding model (16px vertical) to ensure identity rows are easy to scan.

## Elevation & Depth
Depth is created through **Tonal Layers** and **Ambient Shadows** rather than heavy borders.

1.  **Level 0 (Background):** `#F8F9FC` - The base of the application.
2.  **Level 1 (Cards/Sidebar):** Pure white `#FFFFFF` with a very soft, diffused shadow (0px 1px 3px rgba(0,0,0,0.05)) and a subtle `#E2E8F0` border.
3.  **Level 2 (Modals/Popovers):** Pure white with a more pronounced shadow (0px 10px 15px -3px rgba(0,0,0,0.1)) to suggest physical projection above the interface.

This stacking approach ensures that the most important data (the content within cards) feels closest to the user.

## Shapes
The shape language uses **Moderate Roundedness** (roundedness level 2) to soften the "institutional" feel while maintaining professional rigor. 

- **Buttons & Inputs:** 0.5rem (8px) corner radius.
- **Cards & Modals:** 1rem (16px) corner radius for a more modern, friendly silhouette.
- **Chips/Badges:** 1.5rem (24px) to create a distinct "pill" shape that contrasts against the rectangular nature of data tables.

## Components
- **Primary Button:** Indigo background with white text. High-contrast, no gradient. Hover state: darken by 10%.
- **Secondary Button:** White background with a `#E2E8F0` border and `#1E293B` text.
- **Destructive Button:** Transparent background with `#EF4444` (Red) text. On hover, apply a very faint red tint to the background.
- **Inputs:** Use white backgrounds with 1px `#E2E8F0` borders. Focus state should utilize a 2px indigo ring with 20% opacity.
- **Status Badges:** Use a light tint of the status color for the background (e.g., 10% opacity Indigo) and full saturation for the text.
- **Sidebar:** A clean, vertical navigation with 260px width. Active links are indicated by a subtle indigo vertical bar on the left and a weight change in text.
- **Tables:** Zebra striping is avoided. Instead, use thin horizontal dividers and highlight the row on hover with the `#F8F9FC` background color.
- **Alerts:** Flat blocks with a 4px left-accent border matching the semantic color (e.g., Indigo for Info, Red for Error).