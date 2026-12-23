# NOIR — The Art of Fragrance (demo)

Immersive luxury perfume e-commerce experience built from Ahmed's master prompt.
Static site (no build step), GitHub Pages compatible.

## Run locally
```bash
cd workspace/noir-perfume
python3 -m http.server 8080
# open http://localhost:8080
```
(ES modules + importmap need http, not file://.)

## Deploy (free)
- GitHub Pages: push this folder to a repo (or a subfolder of an existing Pages repo) and enable Pages on the branch. No build needed.
- Or drag the folder into Netlify / Vercel static deploy.

## Stack deviation (honest)
Master prompt preferred React + Vite + TypeScript + R3F + GSAP + Tailwind.
This build uses **modular vanilla JS + Three.js (local) + CSS** instead, because it
deploys as pure static files with zero build and reuses the existing local Three.js
copy. Architecture is still separated: `js/data.js` (central catalogue/notes/packaging/i18n),
`js/scene3d.js` (WebGL bottle, spray, scroll), `js/app.js` (store logic), `css/style.css`
(typography/design tokens). No GSAP/Framer — animations are CSS/JS with the same easing language.

## Assets & fallbacks
- 3D bottle: "Glass Perfume Bottle" CC0 (Mint), reused from perfume-proof. Generic bottle,
  tinted per product; cap/atomizer are not separate meshes, so the press reaction moves the
  whole bottle slightly and the mist cone is emitted from the computed nozzle position,
  following bottle rotation. For a real brand, replace `assets/perfume.glb` with the product model.
- Ingredients image: AI-generated (from perfume-proof).
- Collection/detail/cart bottles: CSS-drawn bottles (fallback presentation, not claimed as 3D).
- Packaging/unboxing/bag: CSS 3D geometry.
- Products, prices (EGP), reviews, stock: **sample demo data**, labeled on site.
- Checkout: Egypt COD form with validation; **demo only — no backend, no real order/payment**,
  confirmation labeled demo with a generated demo order number.
- Sound: generated spray noise (WebAudio), off by default.
- Fonts: Google Fonts (Cormorant Garamond, Manrope, Montserrat, Alexandria, IBM Plex Sans Arabic)
  with system fallbacks if offline.

## Features
Particle NOIR logo intro (skippable, reduced-motion safe) · cinematic sticky 3D hero ·
drag rotate w/ inertia · pinch/wheel zoom · tap-to-spray cone particles from nozzle ·
scroll storytelling (5 scenes) · interactive fragrance notes (10) · 6 products with distinct
environments · product detail (size 30/50/100, qty, notes, longevity/intensity/occasion) ·
3 packaging concepts w/ drag-rotate CSS 3D box · unboxing open/close/restart ·
fragrance finder quiz w/ matched recommendation · animated bag (fly-to-bag + shake + count) ·
cart drawer (qty/remove/subtotal/delivery/total, localStorage, free delivery ≥ 3000 EGP) ·
Egypt checkout validation · demo confirmation · search · EN/AR toggle with RTL ·
about/best sellers/new arrivals/sample reviews/gallery/newsletter (demo) ·
mobile-first, adaptive particle counts, reduced-motion support.

## V2 visual / 3D upgrade (22 Dec 2026)
All sections, demo data, cart/checkout/finder/search/i18n preserved; vanilla JS, no new CDN libs.
`js/assets-data.js` and `lib/` untouched.

- **Intro**: golden particles assemble NOIR with a light sweep brightening particles as it
  passes, offset depth-shadow pass, floor glow, smooth fade into hero. Skip button works;
  intro never replays on in-page navigation; `prefers-reduced-motion` skips it entirely.
- **Hero 3D**: cinematic key/rim (gold + cool)/fill/top-spot lighting, contact-shadow disc +
  gold pedestal ring that react to the bottle's float, materials converted to
  `MeshPhysicalMaterial` (clearcoat 0.85, env intensity 1.45, guarded try/catch fallback),
  gentle camera dolly-in on load, **Reset view** button (`scene.resetView()`), tuned
  frame-rate-independent inertia, natural rotation limits.
- **Atomizer**: visible gold spray head (stem + press disc + angled nozzle) above the cap that
  travels down on spray; mist emitted from the nozzle's world position following bottle
  rotation, two layers (soft haze + brighter faster droplets), 700 ms cooldown, sound still
  off by default.
- **Collection**: family filter chips (All/Woody/Oud/Amber/Floral/Fresh/Musk) with fade/stagger
  animation and live count; distinct bottle shape+cap per product (square/cube, tall/dome,
  round/sphere, slender/sphere, slender/cylinder, round/flat) reused in cards, detail, cart
  and finder; hover tilt + glow; top/heart/base notes shown on each card; detail open transition.
- **Notes**: Top/Heart/Base/All layer selector highlighting that layer's orbs and dimming the
  rest (layer cards too), selected orb enlarges, detail panel animates, stage parallax on
  mouse/touch.
- **Packaging**: three visually distinct concepts — Signature (matte black, metallic gold
  logo), Royale (embossed logo, champagne frame trim + ribbon cross), Minimal (ivory box,
  small dark logo) — with switch animation and inertia drag rotation.
- **Unboxing**: staged sequence (seal shake → lid lifts/tilts away + ribbon falls → inner
  glow/tray → bottle rises and rotates → particles → final line, stage scale-in);
  open/close/restart all work.
- **Bag**: mini bottle flies to the bag on an arc, bag pulse/glow + counter pop; item removal
  slides/fades/collapses before removal; empty cart uses an elegant floating bag SVG
  (the old ♛ glyph is gone).
- **Finder**: 6 questions (family, notes, occasion, season, intensity, mood) with progress
  bar + step label, back button, slide transitions, result with match reason, note chips,
  bottle, and a runner-up suggestion. Product `match` tags expanded accordingly; products and
  prices unchanged.
- **Scroll storytelling**: word-by-word title reveals (line reveal for Arabic/complex titles so
  letter joining is preserved), fade+rise / left / right / zoom section variants, parallax
  background, subtle per-section background-tone shifts, polished story captions.
- **Micro-interactions**: magnetic gold buttons (desktop fine-pointer only), button shine
  sweep, nav underline animation, subtle cursor glow (desktop only, off for touch/reduced
  motion), toast slide/scale.
- **Mobile/typography**: no horizontal overflow at 390×844, touch targets ≥44 px, adaptive
  particle counts, RTL Arabic verified; heading hierarchy/spacing polished.

### Honest fallbacks / limitations
- The CC0 bottle's cap is part of the model, so the atomizer is an added gold spray head above
  the sphere cap rather than a pressable cap mesh; on a real product model it should be
  replaced by the true atomizer geometry.
- No transmission/refraction on the glass (perf + dark scene); glassiness comes from clearcoat,
  env reflections and lighting.
- Collection/detail/cart/finder bottles remain CSS-drawn (now shape/cap variants), packaging
  and unboxing remain CSS 3D — not claimed as WebGL.
- Products, prices, reviews, stock and checkout remain labeled demo data; no backend.
- Google Fonts needs network; system serif/sans fallbacks apply offline (headless sandbox
  screenshots may show fallback fonts).
- Headless test rendering uses SwiftShader (software WebGL), so screenshots are slower/dimmer
  than a real GPU; motion timings are frame-rate independent to compensate on weak devices.

### V2 test evidence
`preview/v2/` — desktop 1440×900 and mobile 390×844 screenshots of all sections plus
interactions (intro, spray, story, notes layer, filter, detail, fly-to-bag, cart, empty cart,
packaging ×3, unboxing mid/open, finder result, checkout, confirmation, reviews, footer,
RTL Arabic, reduced motion), driven by a headless-Chrome script with functional assertions
(filter counts, mist opacity, atomizer travel, cooldown, staged unboxing classes, finder
back/result/runner-up, checkout demo order, overflow and touch-target checks, console errors).

## V3 mobile performance (23 Dec 2026)
- Removed 1.9MB base64 assets-data.js from startup; GLB loads as binary, notes image as lazy file.
- Adaptive quality HIGH/MEDIUM/LOW (memory/cores/save-data/reduced-motion): DPR cap 2/1.25/1, particle + frame caps, PMREM env only HIGH, perfume-lite.glb (651KB, resized textures) on MEDIUM/LOW, full GLB on HIGH.
- 3D scene lazy-loads after intro/interaction; page interactive first. Intro particles capped on mobile.
- Emulation (390px, 4x CPU throttle, SwiftShader): load 9.2s→1.2s, initial transfer ~4.0MB→1.5MB, max long task ~9.1s→~1.25s. FPS in SwiftShader is not representative; real-phone verdict pending.
- Backup of V3 pre-upgrade: workspace/noir-perfume-backup-v3/
