# CS405 Project 2 – Space Racer

Student: Zeynep · 34046

GitHub repository: https://github.com/zeynepmenekse/cs405-space-racer (private)

Fly through an asteroid field to a distant planet. Destroy asteroids with the laser, avoid collisions, and reach the planet with at least one of your three lives.

## How to run

The game is built on the Week 9 code and runs from a static local server with the bundled three.js r187 files in `vendor/` (no npm install needed).

```
cd cs405-space-racer
python3 -m http.server 8000
```

Then open **http://localhost:8000** in a current Chrome or Edge (WebGPU).

## Controls

| Key | Action |
|---|---|
| ← → ↑ ↓ | steer |
| W / S | faster / slower |
| Space | fire the laser |
| P | pause / continue |
| C | chase ↔ cockpit view (Bézier transition) |
| G | God mode: freeze the game and fly the camera freely; G again flies back along a Bézier curve |
| God mode: mouse drag · W A S D · Q / E · Shift | look · move · down / up · faster |
| V | ship reflections on / off (environment map) |
| B | bloom on / off (post-processing) |
| R | restart |
| Enter | start (on the start screen) |

## Technique table

| ID | Technique | Where in the code | Where it shows in the game |
|---|---|---|---|
| G1 | Ship control with inertia, speed limits, corridor | `main.js`, game loop (“G1: move the ship”) | arrow keys, W/S |
| G2 | Win sphere around the planet (1.5 R) | `main.js`, `WIN_R`, win check in the loop | “You reached the planet!” screen |
| G3 | 60 instanced asteroids, tumbling and drifting | `asteroids.js`, `makeAsteroids`, `reset`, `update` | asteroid field |
| G4 | Laser with fire-rate limit; segment–sphere hit test | `laser.js`, `makeLasers`, `segmentHitsSphere`; `main.js` `FIRE_INTERVAL` | Space; explosions (`effects.js`) |
| G5 | Bounding-sphere collisions, 3 lives, 2 s blinking invulnerability | `main.js`, “G5: collisions” | hearts in the HUD, ship blinks |
| G6 | Score: one point per asteroid destroyed by the laser | `main.js`, `onHit` callback | HUD score |
| G7 | HUD: lives, score, distance to the planet | `main.js`, “G7: HUD”; `index.html` `#hud` | top left |
| G8 | States: start, intro, playing, paused, God mode, game over, win; restart | `main.js`, `setState`, `restart`, keydown handler | Enter, P, G, R |
| T1 | UV-mapped textures on ship and asteroids; sRGB for colour, linear for data | `main.js` `colourTexture` / `dataTexture`; `ship.js` `metal`; `asteroids.js` | brushed-metal ship, rocky asteroids |
| T2 | Planet: equirectangular texture, spherical mapping from object-space position in TSL, seam fix | `mapping.js` `sphUV`, `wrapped`; `main.js` planet | the planet (texture stays fixed while it rotates, no seam line) |
| T3 | Sky sphere centred on the camera, no depth writes | `main.js` `sky`, `makeSkyTextures`, `sky.position.copy(camera.position)` | stars, Milky Way and the star (sun) |
| T4 | Normal maps | `asteroids.js` (rock normal map), `ship.js` (brushed-metal normal map) | rock relief; brushed lines in the ship’s highlights |
| T5 | Mipmaps on every texture (+ anisotropic filtering) | `main.js` `colourTexture` / `dataTexture` (three.js generates mipmaps by default) | distant asteroids and planet without shimmering |
| T6 | Non-base-colour texture: roughness map | `asteroids.js`, `roughnessMap` | varying shininess on the asteroids |
| S1 | Ship scene graph 5 levels: root → hull → wing → engine → flame; animated flames | `ship.js` `makeShip`, `wing`, `update` | flames flicker and grow with speed |
| S2a | Intro fly-in: piecewise cubic Bézier, C¹ joint (Q1 = 2P3 − P2), ends behind the ship | `bezier.js` `bezier`, `piecewise`; `cameraRig.js` `INTRO`, `update` (intro) | first 4 s after Enter / R |
| S2b | Chase camera: position and look-at trail the ship along Bézier curves rebuilt each frame (P1 = P0 + v·T/3, P2 = P3 − u·T/3) | `cameraRig.js` `trail`, `update` (chase) | normal play |
| S2c | Cockpit view, switched by C with a Bézier transition in the ship’s local frame | `cameraRig.js` `toggleView`, `startCurve`, `update` | C key |
| S3 | Directional light (the star), PBR metallic–roughness materials, day/night boundary | `main.js` `star`, `MeshStandardNodeMaterial`; star also painted in the sky (`makeSkyTextures`) | terminator on the planet; light comes from the visible star |
| S4 | God mode: dt = 0 for the game, free camera, Bézier return | `cameraRig.js` `startFree`, `turnFree`, `updateFree`, `startReturn`; `main.js` G key | G key |
| 3.3 | Instancing | `asteroids.js`, `InstancedMesh`, `setMatrixAt`, `setColorAt` | all asteroids in one draw call |
| 3.3 | Environment mapping (equirectangular, PMREM-filtered by three.js) | `main.js` `makeSkyTextures`; `ship.js` `envMap`, `setReflections` | reflections of the sky and the star on the hull and cockpit glass (V) |
| 3.3 | Multi-pass post-processing: bloom | `main.js` `RenderPipeline`, `pass`, `bloom`; HDR colours in `ship.js`, `laser.js`, `effects.js` | glow around flames, laser bolts, explosions and the star (B) |

## Assets

| File | Source | Licence |
|---|---|---|
| `textures/2k_stars_milky_way.jpg` | Solar System Scope, https://www.solarsystemscope.com/textures/ | CC BY 4.0 |
| `textures/2k_neptune.jpg` | Solar System Scope, https://www.solarsystemscope.com/textures/ | CC BY 4.0 |
| `textures/rock_color.png`, `rock_normal.png`, `rock_roughness.png` | cgbookcase, “Rock 05”, https://www.cgbookcase.com | CC0 |
| `textures/ship_color.png`, `ship_normal.png` | cgbookcase, “Brushed Iron 01”, https://www.cgbookcase.com | CC0 |
| `vendor/` | three.js r187 (0.187.0) and its add-ons (including `BloomNode`) | MIT |

The ship, the asteroid shapes, the laser and the explosions are built in code.

## Reused code

- **Week 9 race game:** the renderer setup, the animation loop with `dt`, the key-state object and the `1 − e^(−k·dt)` smoothing come from `step01.js` / `run()` in `lib.js`. The equirectangular mapping `sphUV` and the seam fix with `fract(u + 0.5)` and `texture().grad()` in `mapping.js` are adapted from Week 9 step 5. The idea of the sky sphere and the static-server setup with `vendor/` also come from Week 9.
- **three.js add-ons:** `BloomNode` (allowed by the specification).
- Everything else (Bézier evaluation, camera rig, God mode, collisions, laser, asteroids, ship, HUD, states) was written for this project.

## AI use

Tool: **Claude (Anthropic)**, used throughout the project as a tutor and pair programmer.

- **What I asked:** explanations of every concept before using it (colour spaces, mipmaps and derivatives, the seam, depth precision, Bézier curves and C¹ continuity, PBR metalness and F0, PMREM, bloom passes); a step-by-step plan for the requirements; code for each step, which I typed in, ran and tested; debugging help. For debugging I sent screen recordings and screenshots, and it measured them frame by frame (for example the jumping chase camera, the abrupt steering, the jump at the intro hand-off, the dark ship after adding the environment map) and explained console errors (`ReferenceError` from a variable used before its declaration, a missing import).
- **What I kept:** most of the structure and code it suggested, after testing each step in the game and tuning values myself (speeds, distances, camera times, light and reflection strengths, texture choices). I rejected or changed suggestions that did not work in the game (for example the first environment map was too dark, and a brighter planet-surface sky did not look like space).

## Files

```
index.html          page, HUD and screen overlay, import map
src/main.js         scene, textures, sky, star, planet, game loop, states, HUD, input, bloom
src/ship.js         ship scene graph and materials
src/asteroids.js    instanced asteroid field
src/laser.js        laser bolts and segment–sphere test
src/effects.js      explosions
src/bezier.js       cubic Bézier (Bernstein form) and piecewise curves
src/cameraRig.js    intro, chase, cockpit, God mode cameras
src/mapping.js      spherical mapping and seam fix (TSL)
textures/           texture files (see Assets)
screenshots/        screenshots used in the report
vendor/             three.js r187
report.pdf          report
```
