# PRODUCT.md — DTM67-342 IoMT Learning Companion & Wiring Kit

## 1. Product Identity
- **Name:** DTM67-342 IoMT Kit
- **Register:** `product` (Friendly Learning Companion & Hardware Wiring Toolkit)
- **Course Context:** DTM67-342 Internet of Medical Things (IoMT), NodeMCU ESP8266 hardware labs and practical examination kit.
- **Core Modules:**
  1. **IoMT Hub** (`DTM67-342_IoMT_Kit/index.html`) — Course dashboard, live Pinout Conflict Checker, Modular Code Toolbox, 30-Second Troubleshooting Guide, and Formula Reference.
  2. **3D Step-by-Step Wiring Guides** (`DTM67-342_Lab1_IoMT` through `Lab5_IoMT`) — Interactive Three.js breadboard and NodeMCU wiring walkthroughs synced with 2D SVG schematics and live behavioral simulators.
  3. **IoT Component Catalog** (`Component_Catalog/IoT_Component_Catalog.html`) — Visual reference for 34 kit components with pinouts, resistor codes, and photos.
  4. **A4 Printable Cheat Sheet** (`DTM67-342_IoMT_Kit/cheat_sheet_print.html`) — Print-ready single-sheet quick reference for exam prep.

## 2. Target Users & Contexts of Use
- **Primary Users:** Thai university students enrolled in DTM67-342 IoMT.
- **Device Contexts:**
  - **Mobile (iOS Safari / Android Chrome):** Reading wiring steps and checking pin colors at the lab bench next to a physical breadboard, often one-handed or in portrait mode, including Add to Home Screen (`standalone`) usage.
  - **Laptop Split-Screen:** Docked side-by-side (`50%` width or `640px–768px` viewport) right next to Arduino IDE while uploading `.ino` sketches and monitoring Serial output.
  - **100% Offline & Zero-Server (`file://`) + GitHub Pages (`https://`):** Must load reliably when opened directly from a USB drive via `file://` with no internet connection, no local HTTP server, no ES module CORS failures, and no external CDN dependencies.

## 3. Brand Personality
- **Calm, Approachable, Clear** (Apple / Notion-inspired):
  - Reduces exam anxiety and hardware wiring mistakes through generous breathing room, crisp visual hierarchy, and unmistakable pin/wire color coding.
  - Bilingual technical clarity: Natural Thai explanations paired with exact English hardware/code identifiers (`3V3`, `GND`, `D5`, `SDA`, `SCL`, `115200 baud`).
  - Light mode as the calm default for daytime lab benches; clean Dark mode for late-night study without harsh neon glare.

## 4. Anti-References (What This Product Must Never Become)
- **No dense telemetry consoles:** Avoid cluttered multi-panel cockpit chrome, excessive tiny counters, and wall-to-wall borders.
- **No `border-left` side-stripes:** Avoid generic "AI card/callout" 3-4px colored left accent bars; use full subtle bordered containers with semantic background tinting instead.
- **No badge soup:** Never stack 4+ status pills in a single header or card row. Keep badges purposeful and sparse.
- **No dark-glow effects:** Never use colored neon text-shadows or glowing box-shadows around dark cards or buttons.
- **No external font or script CDNs:** Never load Google Fonts, unpkg, jsdelivr, or remote images. System Thai+Latin typography and bundled `vendor/three.bundle.js` only.

## 5. Accessibility & Platform Standards
- **Contrast:** WCAG 2.1 AA minimum `4.5:1` for all body text, secondary text, muted captions, code labels, and status chips in both Light and Dark themes.
- **Touch Targets:** Minimum `44px × 44px` interactive hit area for all buttons, tabs, toggles, and navigation controls on mobile (`< 960px`).
- **Motion Sensitivity:** Respect `@media (prefers-reduced-motion: reduce)` across all transitions, 3D camera tweens, and schematic highlights.
- **Viewport & Safe Areas:** Support `100dvh` dynamic viewport height, `viewport-fit=cover`, and `env(safe-area-inset-bottom)` for iOS/Android bottom sticky navigation bars with zero horizontal overflow (`overflow-x: clip`).
