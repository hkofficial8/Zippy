---
name: SaaS Core
colors:
  surface: '#f8f9ff'
  surface-dim: '#cbdbf5'
  surface-bright: '#f8f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#eff4ff'
  surface-container: '#e5eeff'
  surface-container-high: '#dce9ff'
  surface-container-highest: '#d3e4fe'
  on-surface: '#0b1c30'
  on-surface-variant: '#464554'
  inverse-surface: '#213145'
  inverse-on-surface: '#eaf1ff'
  outline: '#767586'
  outline-variant: '#c7c4d7'
  surface-tint: '#494bd6'
  primary: '#4648d4'
  on-primary: '#ffffff'
  primary-container: '#6063ee'
  on-primary-container: '#fffbff'
  inverse-primary: '#c0c1ff'
  secondary: '#6b38d4'
  on-secondary: '#ffffff'
  secondary-container: '#8455ef'
  on-secondary-container: '#fffbff'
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
  secondary-fixed: '#e9ddff'
  secondary-fixed-dim: '#d0bcff'
  on-secondary-fixed: '#23005c'
  on-secondary-fixed-variant: '#5516be'
  tertiary-fixed: '#ffdcc5'
  tertiary-fixed-dim: '#ffb783'
  on-tertiary-fixed: '#301400'
  on-tertiary-fixed-variant: '#703700'
  background: '#f8f9ff'
  on-background: '#0b1c30'
  surface-variant: '#d3e4fe'
typography:
  display-lg:
    fontFamily: Inter
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.02em
  display-lg-mobile:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
    letterSpacing: -0.01em
  title-sm:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 24px
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 18px
  label-caps:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: '700'
    lineHeight: 16px
    letterSpacing: 0.05em
  button-text:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  base: 8px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  sidebar_width: 260px
  header_height: 64px
  gutter: 24px
---

## Brand & Style

This design system is built for high-performance enterprise SaaS platforms. The brand personality is professional, dependable, and efficient, prioritizing clarity and ease of use over decorative elements. 

The aesthetic is **Modern Corporate**, characterized by a clean light theme, generous whitespace, and a disciplined application of color. The user interface aims to evoke a sense of organized calm, allowing complex data and workflows to remain legible and manageable. We use subtle depth to separate layers of information, ensuring the user's focus remains on high-value tasks.

## Colors

The palette is anchored by a neutral foundation to support extended periods of use without visual fatigue.

- **Primary:** A soft indigo-purple is used for primary actions, active states, and brand highlights.
- **Surface & Background:** We use a cool-toned off-white for the main page background to create a soft contrast with pure white card surfaces.
- **Borders:** A consistent light grey is used to define structure without adding visual noise.
- **Semantic Colors:** Standardized colors for success, warning, danger, and info are used exclusively for feedback and status communication.

## Typography

The design system utilizes **Inter** for all roles to ensure maximum legibility and a systematic, technical feel.

- **Headlines:** Use tighter letter-spacing for larger sizes to maintain visual tension. 
- **Body:** The standard size is 14px, optimized for density and readability in data-heavy environments.
- **Labels:** Small, uppercase labels are used for category headers or metadata to create clear visual hierarchy.
- **Mobile Scaling:** Large display text scales down on mobile devices to prevent awkward line breaks while maintaining weight.

## Layout & Spacing

This design system uses a **Fluid Grid** model with fixed structural sidebars.

- **Grid System:** An 8px base grid governs all spatial relationships. 
- **Sidebar:** A fixed 260px sidebar provides primary navigation. It should remain pinned on desktop but collapse into a drawer on mobile.
- **Margins & Gutters:** Main content areas use 24px margins. Content cards within the grid are separated by 24px gutters to maintain a clean, airy feel.
- **Density:** We prioritize a "Roomy" density for dashboards to improve scanability, while data tables use a more compact 56px row height for efficiency.

## Elevation & Depth

Visual hierarchy is achieved through **Tonal Layers** and very subtle shadows. 

- **Level 0 (Background):** The `#F8F9FC` page background acts as the canvas.
- **Level 1 (Surface):** White cards and containers sit on top of the background. They use a 1px border (`#E7E9EF`) and a very soft, diffused shadow (e.g., `0px 1px 3px rgba(0,0,0,0.05)`).
- **Level 2 (Popovers/Modals):** These elements use a more pronounced shadow to indicate they are floating above the interface, with a slight backdrop blur to maintain context.
- **Interaction:** Hover states on interactive cards should subtly increase the shadow spread rather than changing the background color.

## Shapes

The shape language is modern and approachable without being overly "bubbly."

- **Cards:** Use a 16px radius to create a distinct container feel for dashboard modules.
- **Buttons:** A 10px radius provides a professional yet contemporary appearance that fits well within the larger card containers.
- **Form Elements:** Inputs and small components use an 8px radius to maintain a sharper, more precise look for functional tools.

## Components

- **KPI Cards:** White background, 16px radius, featuring a `title-sm` label, `display-lg` metric, and a small trend indicator (using semantic colors).
- **Area Charts:** Use the primary color with a soft gradient fill (10% opacity). Grid lines should be minimal and match the border color.
- **Data Tables:** 56px row height. Headers use `label-caps` in neutral color. Rows feature a subtle hover state (`#F1F5F9`).
- **Badges:** Small, rounded-pill shapes with 10% opacity background of the semantic color and 100% opacity text.
- **Avatars:** Circular by default. For groups, use a stack with a 2px white border overlap.
- **Input Fields:** 40px height, 1px border, 8px radius. Active state uses a 2px primary border glow.
- **Buttons:** 40px standard height. Primary buttons use solid indigo with white text. Secondary buttons use white background with a border and neutral/primary text.