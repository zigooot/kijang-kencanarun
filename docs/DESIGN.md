# DESIGN.md — LOKACITA Vol.3 | Kalamarica Run
Version 1.0 · Landscape game UI · Original Lokacita visual system

## 1. Product direction
Create a polished, family-friendly endless-runner set in a magical Javanese forest festival. Players guide Kijang Kalamarica through three lanes, dodge whimsical obstacles, jump and collect golden flower tokens. The camera follows directly behind the deer with a slightly elevated viewpoint. Borrow only the genre conventions of chase-camera runners; all scenery, interface, characters, icons, obstacles and layout must be original to Lokacita. Never reproduce an existing game's screens or artwork.

Working title: **KALAMARICA RUN**. Brand: **LOKACITA Vol.3 — Satu Tempat Banyak Cerita**. Primary UI language: Bahasa Indonesia. Audience: children, families and festival visitors. The experience should feel like a playable festival attraction, not a corporate dashboard.

## 2. Brand foundations
Use the provided Lokacita logo as the source of visual identity. Preserve the original logo artwork: laughing white-fur Hanoman, golden crown, yellow hand-lettered wordmark, near-black outline, red 3, blue decorative cloud border and small pink accents. Do not redraw or typeset it as a substitute, stretch, recolor or crop it. Keep original aspect ratio and 8% clear space around visible art.

### Color tokens
Approximate visual palette inspired by the provided logo; values are design proposals, not sampled official brand specifications.

| Token | Hex | Usage |
|---|---|---|
| brand-gold | #FFDA00 | Primary CTA, coins, important highlights |
| gold-light | #FFF38A | Glossy highlights |
| gold-shadow | #E6A500 | Button lower bevel |
| brand-blue | #0877F5 | Secondary CTA, progress, cloud motifs |
| brand-red | #FF2445 | Collision, critical notices |
| brand-pink | #FF21B8 | Rare collectibles, celebration details |
| ink | #21120F | Thick outlines and button labels |
| cream | #FFF7E7 | Text on dark, cream decorative details |
| forest-dark | #102C26 | Dark HUD surfaces with high contrast |
| forest-mid | #235A42 | Environment accent |
| leaf | #65C54E | Vegetation only, positive feedback |

Use gold as the dominant interface accent, blue as a supporting accent, red only for warnings/impact and pink sparingly. Forest greens establish the world without competing with the mascot. Treat gradients as small glossy highlights rather than covering every surface.

### Typography
- Display: rounded, playful, heavy typeface, e.g. Fredoka Bold; use for headings and CTA labels, with subtle dark outline where needed.
- UI: Nunito Sans / Nunito, weight 700–900; fallback system sans-serif.
- Large scores: bold tabular numerals; avoid cursive or outline-only numerals.
- Do not recreate the bespoke logo lettering for every heading.
- Reference 1920×1080: title 88–104 px, score 56–72 px, controls 34–42 px, supporting labels 24–32 px. Scale responsively.

### Shape and surface
Use rounded chunky cartoon panels with 4–6 px dark outlines at reference size, 20–32 px corners, slight gold rim and a solid offset lower edge for pressed states. UI feels like a glossy mascot sticker placed over a game scene. Cloud curls and leaf ornaments may frame menu panels; gameplay HUD is compact and clean. Use a visible focus ring, strong contrast, and icons paired with labels when ambiguous.

## 3. Canvas and responsive layout
- Base artboard: 1920×1080, aspect 16:9; adapt to landscape tablets, desktop and wide event displays.
- Scale HUD in a safe-area-aware overlay; gameplay camera maintains its own aspect; never stretch sprites. For ultra-wide, extend scenery, not lane width indefinitely.
- Allow 4% horizontal and vertical safe area (minimum 16 CSS px on small screens). Use a centered maximum-width menu panel.
- Playable character, route, approaching obstacles and tokens must remain unobstructed; no decorative overlays in this area.
- Touch targets minimum 48×48 CSS px; allow keyboard and touch input. Portrait devices show a friendly rotate-device prompt with an exit/help option if no portrait mode is provided.

### Gameplay wireframe (16:9)
```
┌──────────────────────────────────────────────────────────┐
│ [compact logo]  [Skor 01240] [Bunga 034]          [Ⅱ]    │
│                                                          │
│             FOREST / DISTANT GOLDEN GATE                 │
│                        ╱   │   ╲                         │
│                      ╱     │     ╲                       │
│                    ╱   token      ╲                      │
│                  ╱    obstacle     ╲                    │
│                ╱         deer        ╲                   │
│ [◀]           ╱           ▲           ╲           [▶]   │
│                    [ LOMPAT ]                            │
└──────────────────────────────────────────────────────────┘
```
HUD anchored top left/top center/top right. Route vanishing point around 52% canvas width and 34% height. Character anchor approximately 50% width, 76–82% height; feet must not overlap controls. Three path lanes are visually readable through path bands and perspective, without thick neon road markings. Jump button and optional lane arrows remain below or outside the critical gameplay region. On keyboard desktop, show short initial hints only, then hide.

## 4. Screens
### Title / home
- Full-bleed lush illustrated forest of Kiskenda with distant golden carved gateway, warm morning rays, flowering tropical trees and subtle celebratory streamers.
- Large brand logo near top-left/upper center, at most 34% of width; separate game title beneath if needed. Hero composition: friendly front-three-quarter Kalamarica wink pose on right (about 45% width), title and one main action on left.
- Primary raised golden button: **MULAI BERMAIN**. Secondary blue button: **CARA MAIN**. Optional sound icon accessible at top right.
- Use only requested copy; avoid decorative fake badges or redundant content.
### How to play
Three pictorial instructions: “Geser kiri/kanan”, “Lompat”, “Kumpulkan bunga”. Keyboard arrows and Space as an alternative. Show **MULAI** and **KEMBALI**.
### Countdown
Centered large numbers 3, 2, 1 and “MULAI!” (~1 second each). Controls lock during countdown. Background readable behind numbers.
### Active play
Persistent score, token count, pause. Optional compact distance indicator only if used by scoring. No logo dominating route. Collectibles glint once; obstacles have readable contrast and distinct silhouette. If a hit ends play, freeze safely and transition to result after a brief cartoon stumble.
### Pause
Dark translucent overlay, centered cream/gold panel. **LANJUTKAN**, **ULANGI**, **KELUAR**. Clear confirmation before discarding a run if appropriate. Freeze simulation and scoring; a resumed session has a short restart countdown.
### Result
Front-three-quarter tired-but-happy mascot (seated, tongue out) or confident victory mascot on a personal best. Show final score, flower count and best score only if actually stored. Actions: **MAIN LAGI**, **MENU UTAMA**. Celebrate effort: “Hebat! Coba lagi dan kalahkan skormu.” No fabricated leaderboard or reward.
### Loading/error
Logo + real progress indicator or “Memuat permainan…”; asset error shows **COBA LAGI** and **KEMBALI**. Do not present a fake progress percentage.

## 5. Environment and asset art direction
- Setting: Kiskenda forest trail inspired by Lokacita Puspa Rasa. Layered bamboo, roots, fern silhouettes, tropical flowers and carved wooden festival gateways. Bright, warmly lit and welcoming, not photoreal horror.
- Ground: warm ochre or terracotta trail, soft green verges, selective gold decoration. Ensure route edges are distinguishable.
- Obstacles: fallen branch (jump), bamboo gate (lane dodge), flower crates (lane dodge), playful stone markers; never make an obstacle look like a collectible.
- Collectible: golden flower medallion with pink center or crescent emblem, silhouette readable from distance; rare pink flower optional.
- Character asset set (use existing user-provided/generated artwork when available): rear run A (left hind leg extended), rear run B (right hind leg extended), jump, dodge-left, dodge-right, stumble, front proud / wink, front tired / seated. Transparent PNG or WebP; verify true transparency and clean edges, register matching rear sprites to common anchor and scale. White-background menu portraits require a proper cutout or matching white panel; do not display black matte.
- Requested hero/environment assets: create original illustrations matching the glossy mascot world; no stock/game screenshots. Separate background, foreground obstacle and character layers; export sprites at sufficient resolution for display. Keep obstacles distinct from background.

## 6. Motion and interaction
- Lane change: left/right arrows or A/D, swipe, optional buttons. Give immediate visual feedback (bank sprite, tail opposite movement). Smooth interpolation about 120–180 ms; tune in playtests.
- Jump: Up/Space/swipe up/tap jump; brief arc, no midair duplicate jump unless intentionally designed.
- Run cycle: start by alternating rear sprites; tune to speed and add small vertical bob. Two static frames are a prototype, not a complete smooth animation; add intermediate frames later if needed.
- Collision: use stumble sprite, brief impact animation, optional sound; no gore, shake is mild and optional. Never rely on visual flashes alone.
- Token collection: quick gold sparkle and concise score increment. Keep constant HUD positions; respect reduced motion.
- Scoring proposal: 1 point per distance unit plus 10 per flower; exact tuning configurable. Best score local to this browser/device if implemented. No fake data.
- Game state: loading → title → instructions/countdown → running → paused/resumed or hit → result → retry/title.
- User controls must work; no decorative inert primary buttons. Reset score, positions, spawned obstacles and timers at start/retry. Pause when tab becomes hidden; ensure input and pause behavior do not conflict.

## 7. Accessibility and quality checks
- Contrast: dark text on gold/cream; cream on dark; visible keyboard focus. Do not rely on color alone to communicate score, danger or readiness.
- Large touch controls, no controls beneath safe areas, support mute, respect reduced motion.
- Verify at 1920×1080, 1280×720, 1024×576 and a real landscape phone. Check no clipped logo or antlers, no overlap between HUD/obstacles/character/controls.
- Verify keyboard and swipe controls, countdown, pause/resume, collision, valid score accumulation, replay, mute, graceful asset loading failure.
- Maintain smooth gameplay; decouple simulation from frame rate, reuse rendered obstacles and preload critical sprite files.
- Final visual test: it must look unmistakably like Lokacita, not a skin/copy of an existing game.

## 8. Implementation instructions for an AI coding agent
Read this document before building. Use reusable design tokens in CSS or your chosen game framework, semantic accessible menu buttons, and a separate simulation/render layer. Use bundled mascot/logo assets; if unavailable use clearly labelled temporary placeholders and replace before release. Do not insert unrelated UI copy. Build all states and test the primary game loop. Do not invent backend, payment, ticket or real-world prize integration. The working title, scoring and timing here are suggested defaults, not event rules confirmed by the user.
