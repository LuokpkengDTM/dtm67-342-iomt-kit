# DESIGN.md — Clear Cobalt Minimal Design System

Single source of truth for visual tokens, typography, layout contracts, and UI rules across the DTM67-342 IoMT Kit.

## 1. Visual Direction: Clear Cobalt Minimal
A calm, tactile light-first interface (with full dark-mode parity) anchored by **Clear Cobalt Blue**. Surfaces rely on crisp `1px` borders and subtle tonal elevation instead of heavy drop shadows or colored accent stripes.

## 2. Color Palette & Tokens (`DTM67-342_IoMT_Kit/assets/tokens.css`)

### Surface & Ink Tokens
| Token | Light (`data-theme="light"`) | Dark (`data-theme="dark"`) | Usage |
|---|---|---|---|
| `--bg-canvas` | `#f7f8fa` | `#111318` | App & viewport canvas background |
| `--bg-surface` | `#ffffff` | `#181b22` | Cards, side panels, topbars, modals |
| `--bg-subtle` | `#f1f3f7` | `#20242e` | Nested boxes, coord tables, secondary surfaces |
| `--bg-elevated` | `#ffffff` | `#232834` | Popovers, floating HUD pills, dropdowns |
| `--bg-code` | `#141821` | `#0d1017` | Code blocks & serial monitor consoles |
| `--bg-code-header` | `#1d2330` | `#161a24` | Code block header bar |
| `--border` | `#e5e8ef` | `#2a303d` | Primary 1px hairline borders |
| `--border-strong` | `#cfd5e2` | `#394254` | Hover borders, inputs, dividers |
| `--ink` | `#111827` | `#f3f4f6` | Headings & primary body copy (>= 12:1) |
| `--ink-secondary` | `#374151` | `#d1d5db` | Descriptions & secondary copy (>= 8:1) |
| `--ink-muted` | `#5b6472` | `#9ca3af` | Captions, metadata, hints (>= 4.5:1 AA) |

### Primary Accent: Clear Cobalt Blue
| Token | Light | Dark | Usage |
|---|---|---|---|
| `--accent` | `#2563eb` (`oklch(0.55 0.19 260)`) | `#60a5fa` (`oklch(0.70 0.16 255)`) | Active indicators, primary buttons, focus rings |
| `--accent-hover` | `#1d4ed8` | `#93c5fd` | Primary hover states |
| `--accent-soft` | `#eff6ff` | `rgba(96, 165, 250, 0.14)` | Selected pill/card fills |
| `--accent-ink` | `#1d4ed8` | `#93c5fd` | High-contrast accent text on soft/surface bg |
| `--accent-border` | `#bfdbfe` | `rgba(96, 165, 250, 0.32)` | Accent pill & active card borders |

### Semantic Status Tokens
Used strictly for hardware safety warnings, circuit verification, and pin polarity:
- **Safe:** `--safe` (`#15803d` / `#4ade80`), `--safe-bg` (`#f0fdf4` / `rgba(74, 222, 128, 0.12)`), `--safe-border` (`#bbf7d0` / `rgba(74, 222, 128, 0.30)`)
- **Warn:** `--warn` (`#b45309` / `#fbbf24`), `--warn-bg` (`#fffbeb` / `rgba(251, 191, 36, 0.12)`), `--warn-border` (`#fde68a` / `rgba(251, 191, 36, 0.30)`)
- **Danger:** `--danger` (`#b91c1c` / `#f87171`), `--danger-bg` (`#fef2f2` / `rgba(248, 113, 113, 0.12)`), `--danger-border` (`#fecaca` / `rgba(248, 113, 113, 0.30)`)
- **Info:** `--info` (`#1d4ed8` / `#93c5fd`), `--info-bg` (`#eff6ff` / `rgba(96, 165, 250, 0.12)`), `--info-border` (`#bfdbfe` / `rgba(96, 165, 250, 0.30)`)

### Elevation, Radii, Layers & Motion
- **Radii:** `--radius-sm: 8px` (pin chips, code badges), `--radius-md: 10px` (buttons, inputs, coordinate boxes), `--radius-lg: 14px` (cards, panels, modals), `--radius-pill: 999px` (chips, toggles, badges).
- **Shadows:** `--shadow-xs`, `--shadow-sm`, `--shadow-md` use neutral dark opacity (`rgba(15, 23, 42, ...)` in Light, `rgba(0, 0, 0, ...)` in Dark). Zero colored glow shadows.
- **Z-index scale:** `--z-sticky: 20`, `--z-drawer: 40`, `--z-popover: 50`, `--z-modal: 70`, `--z-toast: 90`.
- **Easing:** `--ease-out: cubic-bezier(0.22, 1, 0.36, 1)`.

## 3. Typography
- **Sans Stack (`--font-sans`):**
  Self-hosted `'Google Sans'` (`.woff2` variable font in `DTM67-342_IoMT_Kit/assets/fonts/` for `thai`, `latin`, `latin-ext`, `symbols`, normal & italic) with system fallback:
  `'Google Sans', -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Sukhumvit Set', 'Noto Sans Thai', 'Segoe UI', 'Leelawadee UI', system-ui, sans-serif`
- **Monospace Stack (`--font-mono`):**
  `ui-monospace, 'SF Mono', 'Cascadia Code', 'JetBrains Mono', Menlo, Consolas, monospace`
- **Strict Type Scale:**
  - `0.75rem` (12px) — Badges, captions, HUD hints, pin coordinates
  - `0.875rem` (14px) — Body copy, step descriptions, buttons, inputs
  - `1.125rem` (18px) — Card titles, step titles, section headers
  - `1.5rem` (24px) — View section headings
  - `1.75rem` (28px) — Main page title (Hub / Catalog hero)

## 4. Non-Negotiable UI Rules
1. **Zero `border-left` side-stripes:** Callouts, alerts, and cards use uniform `1px solid` borders around all four edges.
2. **Zero em-dashes (`—`) in UI text:** Use spaces, colons (`:`), middots (`•`), or parentheses instead of `—` in visible Thai/English UI strings.
3. **Zero `<img>` hover transforms:** Do not scale or translate component photos on hover.
4. **Zero layout transitions:** Never transition `width`, `height`, `padding`, `margin`, `top`, `left`, or use `transition: all`. Animate only `transform`, `opacity`, and subtle color properties (`background-color`, `border-color`, `color`, `box-shadow`).
5. **Zero external CDN links:** Every HTML/CSS/JS file must work 100% offline under `file://` and GitHub Pages.

## 5. Shared Theme API (`DTM67-342_IoMT_Kit/assets/theme.js`)
Classic IIFE safe on `file://` (handles `localStorage` SecurityError gracefully). Load in `<head>` before stylesheets/paint.
- Storage key: `iomt_theme` (`'light'` | `'dark'`).
- Sets `<html data-theme="light|dark">` and updates `<meta name="theme-color">` (`#f7f8fa` light, `#111318` dark).
- Exposes `window.IOMT_THEME`:
  - `get()` -> `'light' | 'dark'`
  - `set(theme)` -> applies & persists theme, updates `[data-theme-toggle]`, dispatches `iomt-theme-change`, syncs child `<iframe>`s
  - `toggle()` -> toggles between `'light'` and `'dark'` and returns the new theme
  - `syncIframe(iframeEl)` -> sends `{ type: 'iomt-theme', theme }` via `postMessage`
  - `onChange(cb)` -> registers callback `(theme) => void`, returns unsubscribe function
- Dispatches `CustomEvent('iomt-theme-change', { detail: { theme } })` on `window`.
- Listens for `window` `'message'` events `{ type: 'iomt-theme', theme }` (for embedded 3D guide iframes on `file://`) and `'storage'` events across tabs.
- Auto-binds click handlers on `[data-theme-toggle]` buttons and updates `aria-pressed` + label/icon state.

## 6. 3D Guide Shared Layout Contract (`DTM67-342_IoMT_Kit/assets/guide3d.css`)
- **Topbar (`52px` single row):**
  - `.g3d-header` (or legacy `header`) containing `.g3d-brand` (`.hub-back-link`, `.brand-badge`, `h1`), `.g3d-modes` / `.g3d-mode-btn` (compact mode switcher pills), and `.g3d-actions` (`.g3d-popover-wrap` + `.g3d-popover` for view/display options like `#autoFocusToggle`, `#traceToggle`, `#labelToggle`, plus `[data-theme-toggle]`).
  - `html.in-iframe .hub-back-link { display: none; }` hides the back link when embedded inside the Hub.
- **Main Split Grid:**
  - Desktop (`>= 960px`): `grid-template-columns: 1fr 380px`, `min-height: 100dvh`, `height: 100dvh`.
  - `.viewport-wrap`: relative container with `#canvas3d { touch-action: none; }`, minimal `.hud-top-left` step pill, collapsible `.legend-toggle-wrap` (`? สีสายไฟ` button + `.legend-popover`), `.hud-bottom-center` camera presets, and `.sim-dock`.
  - `.side-panel`: right column with `.schematic-section`, scrollable `.step-content`, and sticky `.nav-footer` (or `.step-footer`) containing `.dots-bar` and `.nav-row` with `.nav-btn` (`min-height: 44px`).
- **Mobile (`< 960px`):**
  - Vertical stack: 3D `.viewport-wrap` (`46dvh` to `50dvh`) on top, scrollable `.side-panel` below, sticky bottom `.nav-footer` with `env(safe-area-inset-bottom)` padding, touch targets `>= 44px`, and zero horizontal overflow.
