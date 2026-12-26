# Skybound v1 — Research Findings

Research date: December 2026. Primary sources only: manufacturer/FAA publications, library docs and source, MDN/W3C, npm registry metadata. Where a primary source was only reachable through an archive.org duplicate of the official document, that is stated explicitly. No game code was written for this research.

Vocabulary and settled architecture are taken from `GLOSSARY.md` and `docs/adr/0001-browser-threejs-react-ui.md` (Vite + React + TypeScript + Tailwind CSS + Jotai + plain Three.js + Vitest; pure sim step; mutable sim store outside React; throttled HUD snapshot into Jotai; persisted atoms for settings/records only).

---

## 1. Cessna 172 performance (primary: Cessna POH / FAA-approved flight manual)

Sources: Cessna Model 172S Pilot's Operating Handbook and FAA Approved Airplane Flight Manual, Original Issue 8 July 1998, Revision 5 (19 July 2004), Performance Specifications (Introduction, iii–iv), Airspeed Limitations (Section 2, Fig. 2-1/2-2), Normal Procedures / Airspeeds (Section 4), Cruise Performance Table (Fig. 4-3), Takeoff/Landing performance examples (Section 5). Archive.org duplicate of the official manual: https://archive.org/details/cessna-172-operating-handbook-4 (text: https://archive.org/download/cessna-172-operating-handbook-4/cessna%20172%20operating%20handbook%204_djvu.txt). Cross-checked against the Cessna Model 172R POH (160 hp, Original Issue 2 December 1996, P/N 172RIM): https://archive.org/details/172-r-poh (text: https://archive.org/download/172-r-poh/172R-POH_djvu.txt). Both documents carry a notice that they are exact duplicates of the official POH/FAA-approved manual, kept for general purposes.

### Speed envelope (172S, 180 hp IO-360-L2A, 2,550 lb)

| Quantity | 172S | 172R (160 hp) |
|---|---|---|
| Stall, flaps up, power off (Vs) | 53 KCAS | 51 KCAS |
| Stall, flaps down, power off (Vso) | 48 KCAS | 47 KCAS |
| Maximum level speed, sea level | 126 kt | 123 kt |
| Cruise, 75% power at 8,500 ft | 124 KTAS | — |
| Cruise, 80% power at 8,000 ft | — | 122 kt |
| Cruise, sea level | 114 KTAS at 75% power (101 kt at 55%) | 113 kt at 80% power (100 kt at 60%) |
| Never-exceed speed (Vne, red line) | 163 kt | 163 kt |
| Yellow arc (Vno → Vne) | 129–163 kt | 129–163 kt |
| Maximum flap-extended / window-open speed | window-open 160–163 kt; Vfe values in Fig. 2-1 table were image-only and not OCR-recoverable | same |

Sources: summary tables and Fig. 2-2 markings above. The green arc is defined as "maximum weight Vs, at most forward C.G., flaps retracted" up to maximum structural cruising speed; the white arc is the full-flap operating range (lower limit = maximum-weight Vso in landing configuration).

### Operating speeds (172S, maximum weight)

- Normal climb-out: 75–85 KIAS; short-field takeoff speed at 50 ft (flaps 10°): 56 KIAS.
- En-route climb: 75–85 KIAS (sea level), 70–80 KIAS (10,000 ft); best rate of climb Vy: 74 KIAS (sea level), 72 KIAS (10,000 ft); best angle Vx: 62 KIAS (sea level), 67 KIAS (10,000 ft).
- Landing approach: 65–75 KIAS flaps up, 60–70 KIAS flaps 30°, 61 KIAS short-field flaps 30°.
- Balked landing: 60 KIAS, flaps 20°, maximum power. Maximum demonstrated crosswind: 15 kt (not a limitation).

### Takeoff / landing distances (172S, standard conditions)

- Takeoff: ground roll 960 ft, total distance over 50-ft obstacle 1,630 ft (short-field technique; worked example at 2,550 lb / 2,000 ft / 30 °C: ground roll 1,285 ft, 50-ft distance 2,190 ft).
- Landing: ground roll 575 ft, total distance over 50-ft obstacle 1,335 ft (worked example at 2,000 ft / 30 °C: ground roll 650 ft, 50-ft distance 1,455 ft).
- Stall recovery altitude loss may be as much as 230 ft (Section 5, Fig. 5-3 note).
- Stall speeds are tabulated by bank angle and C.G.; stall speed rises in turns (load factor), and the POH notes altitude loss during recovery.

### Verdict on the spec's 45 / 110 / 135 kt

- **Stall ~45 kt: too low.** It sits below even the flaps-down stall (48 kt on the 172S, 47 kt on the 172R) at maximum weight. Because Vs scales with √weight, a lighter arcade aircraft can legitimately stall a few knots lower, but 45 kt as a single number conflates configurations. Defensible arcade tuning: Vs (flaps up) 50–52 kt, Vso (flaps down) 46–48 kt; or a single stall speed of 48–50 kt with a +2–3 kt flap credit. Warn (stall warning) at ~+3 kt above Vs, buffet onset below.
- **Cruise ~110 kt: plausible as a low-power / sea-level cruise, slightly conservative.** Real sea-level cruise is 100–114 KTAS (55–75% power), 122–124 kt at altitude. Defensible: 110 kt at ~65–75% throttle at sea level; allow ~120 kt at full cruise power. A single "cruise" constant is fine for HUD colouring if the throttle→speed curve peaks there.
- **Max ~135 kt: defensible only as a soft arcade cap, not as a real limit.** Real maximum level speed is 126 kt and Vne is 163 kt. 135 kt sits inside the yellow arc (129–163). Defensible arcade tuning: soft speed limit / overspeed warning at 135–140 kt, hard cap at Vne 163 kt (or treat 135 kt as the level-flight top speed if you never model the yellow arc — but then document it as arcade, not "172-like").
- **Missing operating speeds worth adding:** rotation ~55–60 kt, climb 75–85 kt, approach 60–70 kt flaps down. These matter more for landing scoring than the cruise number.

---

## 2. Simplified arcade flight model

Primary sources: FAA *Pilot's Handbook of Aeronautical Knowledge* (FAA-H-8083-15, 2016 edition), Chapter 5 (forces, drag, ground effect, stability), Chapter 8 (instruments) — archive.org duplicate: https://archive.org/details/pilots-handbook-of-aeronautical-knowledge-2016 (text: https://archive.org/download/pilots-handbook-of-aeronautical-knowledge-2016/Pilot%E2%80%99s%20Handbook%20of%20Aeronautical%20Knowledge%20(2016)_djvu.txt). Quantitative Cessna numbers from §1. No single freely accessible primary textbook (Stevens & Lewis *Aircraft Flight Dynamics*; Anderson *Introduction to Flight*) was reachable in full text; the induced-drag formula below is the standard lifting-line form and is flagged as textbook-standard rather than verified against one primary page.

### Foundations the PHAK establishes

- Lift and drag equations: L = q·S·CL and D = q·S·CD, with q = ½ρV² (dynamic pressure), S = wing area, CL/CD dimensionless coefficients varying with angle of attack (AOA). L/D is maximised at one specific CL/AOA; any other AOA increases total drag for a given lift.
- Drag has two basic components: parasite drag (form + interference + skin friction, lift-independent, grows ~V²) and induced drag (inherent to lift production, from wingtip vortices/downwash; predominates at low speed / high AOA, grows as lift is demanded at low speed).
- **Stall is an AOA event, not a speed event**: "An airplane can stall at any speed. Angle of attack is a better parameter… the airplane always stalls at the same AOA, referred to as the critical AOA." Stall speed is the speed at which that critical AOA is reached (at 1 g, given weight/configuration). This is the single most important modelling decision for the pure step function: compute AOA, cap CL at CLmax, and stall handling follows.
- Ground effect: within several feet of the surface, upwash/downwash and wingtip vortices are reduced, induced drag falls, and the aircraft "floats" — a flare aid. Model as an induced-drag (and slightly lift-curve) reduction factor decaying with height above ground, i.e. a function of the injected terrain-height lookup.
- Longitudinal stability: static stability comes from wing/tail moment balance about the CG — a nose-up disturbance produces a restoring nose-down moment. Lateral stability comes from dihedral, sweep, and vertical-tail weathervane effect.
- Turns: banking tilts the lift vector; the horizontal component supplies the turn. Level coordinated turn requires lift > weight (load factor n = 1/cos φ), which raises stall speed by √n. Roll input should therefore drive bank, and bank + speed drive turn rate (ω = g·tan φ / V) — not a direct "yaw" control.

### Recommended arcade structure (60 Hz pure step)

A defensible middle ground between "velocity vector + angular rates" (common in arcade sims) and full 6-DOF:

1. **State**: position (x, y, z), velocity vector, orientation (pitch/roll/yaw or quaternion), plus throttle. Inputs: pitch stick, roll stick, rudder (yaw trim only), throttle, flaps. dt fixed at 1/60 (sub-step if needed).
2. **Aerodynamics per step**: compute airspeed V and AOA from velocity vs. body axis; CL = CL0 + slope·AOA below stall, rolling off to CLmax and dropping after critical AOA (with flap bonus to CLmax / CL0). CD = CD0(config, gear/flaps) + k·CL² (induced term, k = 1/(π·e·AR) form; tune k so the drag polar's minimum-drag speed lands near the §1 cruise numbers). Add propeller thrust T = f(throttle, V) — thrust falls with airspeed; idle thrust ≈ 0.
3. **Forces**: L perpendicular to airflow, D along airflow, thrust along body axis, weight −m·g. Integrate acceleration → velocity; integrate velocity → position. This gives climb/sink and speed change "for free" from the §1 envelope if CL/CD0/thrust are tuned so that level flight at 110 kt needs ~70% throttle and level flight at 135 kt needs full throttle.
4. **Angular dynamics (rate-based, damped)**: pitch rate ≈ pitchAuthority·stick·(V-dependent effectiveness, fading at very low V), roll rate ≈ rollAuthority·stick, yaw rate ≈ rudderAuthority·rudder + small bank-coupled turn. Apply stability as a restoring torque toward level (pitch → 0, roll → 0) whose strength scales with airspeed and is *reduced* while stick is deflected — this is exactly the Stability Assist behaviour in the glossary. Add gentle damping on angular rates so the sim is forgiving.
5. **Ground handling**: below terrain-height + gear threshold, switch to ground mode: roll along terrain normal, lift ignored until airspeed ≥ rotation speed (~55–60 kt), nose-wheel steering from rudder, drag from rolling resistance (grass > paved). Ground-effect factor from §2 above for the first ~1 wingspan.
6. **Stall events**: below critical AOA margin, emit a `stall` event (HUD warning + nose-drop tendency by reducing pitch authority and adding pitch-down bias), CL collapses to post-stall value, drag spikes. Recovery follows naturally when AOA decreases.

Tuning anchors from §1: Vs 50/46 kt (up/down), rotation 55–60, climb 75–85, approach 60–70, cruise 110 @ ~70% throttle, max level ~135 (soft) / 163 (hard), Vy ≈ 74 kt. A good first check: the sim's computed stall speed should reproduce the tuned Vs at 1 g, and its best-glide / min-drag speed should sit in the 70–90 kt band.

### Ground-effect / ground-handling basics

- Ground effect only matters within ~1 wingspan of terrain; make the induced-drag reduction a smooth function of h/span (e.g. factor 1 → 0.5 over that range, tuned by feel). This makes flares float and touchdowns forgiving — desired for arcade-with-soul.
- Fixed gear: no gear-up drag benefit to model; keep CD0 a function of flaps only.
- On grass, increase rolling resistance and ground-roll distance (real short-field numbers in §1 are hard-surface; grass costs roughly +20–30% roll — flagged as an estimate, not a POH figure).

---

## 3. Three.js

Current stable: **0.188.0** (npm `latest`, https://registry.npmjs.org/three/latest ; homepage https://threejs.org/ lists "r188"). Docs now live at `https://threejs.org/docs/pages/<Name>.html.md` (the old `/docs/api/...` URLs redirect; `docs.threejs.org` does not resolve). Addons are imported from `three/addons/...` (package export `./addons/*` → `examples/jsm/*`).

### Renderer and colour

- `new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })` — `antialias` defaults to `false`, `powerPreference` to `'default'`, `preserveDrawingBuffer` to `false`. Source: https://threejs.org/docs/pages/WebGLRenderer.html.md
- `renderer.outputColorSpace` defaults to `SRGBColorSpace` (working colour space is `LinearSRGBColorSpace`; `ColorManagement.enabled` defaults to `true`). Source: WebGLRenderer docs above; source: https://github.com/mrdoob/three.js/blob/dev/src/math/ColorManagement.js
- `renderer.toneMapping` defaults to `NoToneMapping`; `ACESFilmicToneMapping` (or `NeutralToneMapping`/`AgXToneMapping` in current versions) is the usual pick for a golden-hour look, with `toneMappingExposure` for sun intensity. Tone mapping applies only when rendering to screen.
- `renderer.setPixelRatio(value)` + `renderer.setSize(w, h)` on resize; the manual's responsive pattern checks `canvas.clientWidth/clientHeight` and resizes only when the drawing-buffer size differs. Source: https://github.com/mrdoob/three.js/blob/dev/manual/pages/responsive.html ; setPixelRatio: WebGLRenderer docs.
- `useLegacyLights` no longer exists in current source — lights use physical units by default; do not carry that option over from old tutorials.

### Shadows

- `renderer.shadowMap.enabled` defaults to `false`; `autoUpdate` defaults to `true`, `needsUpdate` to `false`, and `type` defaults to `PCFShadowMap`. **Important: `PCFSoftShadowMap` has been removed** — setting it now warns and falls back to `PCFShadowMap` (source: https://github.com/mrdoob/three.js/blob/dev/src/renderers/webgl/WebGLShadowMap.js). Use `PCFShadowMap` (or `BasicShadowMap` for a cheap fake) and set `light.shadow.mapSize`, `bias`, `normalBias`, `camera` bounds per `LightShadow` (https://threejs.org/docs/pages/LightShadow.html.md).
- Cost rule from the manual: every shadow-casting light re-renders the whole scene from the light's point of view. Use **one** shadow-casting directional light (the sun); everything else is fill/hemisphere. Source: https://github.com/mrdoob/three.js/blob/dev/manual/pages/shadows.html
- Static island: consider `shadowMap.autoUpdate = false` + `needsUpdate = true` after terrain/scenery changes, since the aircraft is the only moving caster.

### Fog and sky

- `scene.fog = new THREE.Fog(color, near, far)` (defaults near 1, far 1000) — linear fade, the common choice; `FogExp2(color, density)` (default density 0.00025) grows exponentially and is "closer to reality". Fog is per-pixel, so `scene.background` must be set to the same colour for a seamless horizon. Source: https://threejs.org/docs/pages/Fog.html.md , https://threejs.org/docs/pages/FogExp2.html.md , manual: https://github.com/mrdoob/three.js/blob/dev/manual/pages/fog.html
- `Sky` addon (`import { Sky } from 'three/addons/objects/Sky.js'`) is a Preetham-model skydome, WebGLRenderer only, `sky.scale.setScalar(10000)`. It renders sky/sun only — it does **not** produce clouds. Source: https://threejs.org/docs/pages/Sky.html.md
- Decorative clouds: use `THREE.Sprite`/`SpriteMaterial` billboards (manual: https://github.com/mrdoob/three.js/blob/dev/manual/pages/billboards.html) with a soft radial-gradient canvas texture, or merged low-poly cloud meshes. The `webgl_volume_cloud` example exists but is a WebGPU volumetric demo — overkill and wrong renderer for this stack.

### Terrain

- `PlaneGeometry(width, height, widthSegments, heightSegments)` then displace vertices by height and call `computeVertexNormals()`; the official terrain example builds `PlaneGeometry(7500, 7500, worldWidth - 1, worldDepth - 1)` and displaces it. Source: https://threejs.org/docs/pages/PlaneGeometry.html.md ; example: https://threejs.org/examples/webgl_geometry_terrain.html
- The same height function must feed the sim's injected terrain-height lookup (single source of truth, DRY) — the sim step takes terrain height as an input, per the ADR.
- Strip flattening: carve flats into the heightfield at the three strip locations before displacement; colour/vertex data for grass vs. paved strips can come from the same function.

### Performance

- `InstancedMesh(geometry, material, count)` renders many copies of one geometry/material with per-instance matrices (`setMatrixAt`, then `instanceMatrix.needsUpdate = true`) — the documented way to "reduce the number of draw calls and thus improve the overall rendering performance" for trees, rocks, etc. Source: https://threejs.org/docs/pages/InstancedMesh.html.md
- General rule from the manual: every `Mesh` is one or more draw requests; merging geometry / instancing beats many meshes. Source: https://github.com/mrdoob/three.js/blob/dev/manual/pages/optimize-lots-of-objects.html
- Pixel ratio: cap at `Math.min(devicePixelRatio, 2)` (desktop target, but the cap still matters on high-DPI laptop screens) — this is standard practice, not stated in the docs; the docs only define `setPixelRatio`. Flagged as guidance, not a doc claim.
- Reuse `Vector3`/`Matrix4` temporaries in the render loop; avoid allocations per frame (the sim step already avoids React renders; keep the renderer similarly allocation-light).

---

## 4. Vite + React + TypeScript + Tailwind setup

### Versions (npm registry, `latest` as of research)

| Package | Version | Notes |
|---|---|---|
| vite | 8.4.6 | Engines: Node `^20.19.0 \|\| >=22.12.0`; build uses Rolldown. https://vite.dev/guide/ |
| @vitejs/plugin-react | 6.4.0 | Peer: vite `^8.0.0`. |
| react / react-dom | 19.3.1 | As pinned by the current `create-vite` react-ts template. |
| typescript | 7.1.2 | Native (Go) port, announced by Microsoft (8–12× faster builds); `tsc` still the entry point. https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/ |
| tailwindcss / @tailwindcss/vite | 4.3.5 | v4; `@tailwindcss/vite` peer: vite `^5.2.0 \|\| ^6 \|\| ^7 \|\| ^8`. |
| vitest | 5.1.2 | Requires Vite `>=6.4.0` and Node `>=22.12.0` (engines: `^22.12.0 \|\| ^24.0.0 \|\| >=26.0.0`). |
| jotai | 3.1.1 | Peer: react `>=18.0.0`; engines: Node `>=22.12.0`. Types require TS `>=5.5` (package `exports`). |

Practical consequence: **Node 22.12+ is the floor** (Vitest 5 and Jotai 3 both require it), even though Vite 8 alone would allow Node 20.19+.

### Recommended scaffold

`npm create vite@latest my-project -- --template react-ts` (Vite guide: https://vite.dev/guide/ ; templates listed include `react-ts`). The current template (source: https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) gives:

```
index.html
public/
src/
  main.tsx
  App.tsx
  App.css
  index.css
  assets/
tsconfig.json
tsconfig.app.json        # target es2023, moduleResolution bundler, jsx react-jsx,
                         # noUnusedLocals/Parameters, verbatimModuleSyntax,
                         # erasableSyntaxOnly, noEmit
tsconfig.node.json
vite.config.ts            # plugins: [react()]
package.json              # scripts: dev / build ("tsc -b && vite build") / preview / lint (oxlint)
```

Notes:

- The template now ships `oxlint` for linting, not ESLint. If ESLint is wanted, it must be added deliberately (the project rules say to ask first).
- Keep the template's `tsc -b && vite build` build script so type errors block the build.
- Project layout on top of the template: `src/sim/`, `src/three/`, `src/audio/`, `src/state/`, `src/types/`, `src/components/{atoms,molecules,organisms,templates,pages}/` per ADR 0001 — this is the project's own decision, not Vite's.

### Tailwind CSS v4 (not v3)

- v4 is the current major. Install with the Vite plugin (the recommended path, replacing the PostCSS setup used in v3):

```ts
// vite.config.ts
import tailwindcss from '@tailwindcss/vite'
export default defineConfig({
  plugins: [react(), tailwindcss()],
})
```

```css
/* src/index.css */
@import "tailwindcss";
```

Source: https://tailwindcss.com/docs/installation/using-vite
- v4 is CSS-first: theme customisation via `@theme` in CSS rather than `tailwind.config.js` (https://tailwindcss.com/docs/theme). The PostCSS plugin moved to the dedicated `@tailwindcss/postcss` package; using Vite, use `@tailwindcss/vite` instead (https://tailwindcss.com/docs/upgrade-guide).
- v4 targets Safari 16.4+, Chrome 111+, Firefox 128+ — fine for a desktop-browser game.

---

## 5. Jotai

Docs: https://jotai.org (v3). Persistence guide: https://jotai.org/docs/guides/persistence (self-described as outdated — verify against source, below). Store: https://jotai.org/docs/core/store.

### `atomWithStorage`

Verified against the shipped 3.1.1 package source (`dist/vanilla/utils/atomWithStorage.d.ts` + `.js`, https://registry.npmjs.org/jotai/-/jotai-3.1.1.tgz):

- Signature: `atomWithStorage(key, initialValue, storage?, options?)`. With a sync `SyncStorage` the atom is `WritableAtom<Value, …>`; with an `AsyncStorage` it is `WritableAtom<Value | Promise<Value>, …>` and writes return `Promise<void>`.
- Default storage: `createJSONStorage()` with no argument, which lazily uses `window.localStorage` (guarded by try/catch). `createJSONStorage(getStringStorage, options?)` accepts a `SyncStringStorage` or `AsyncStringStorage` (get/set/removeItem + optional `subscribe`) and JSON-stringifies values; `reviver`/`replacer` options exist.
- Read semantics: **lazy**. The initial atom value is `initialValue` (unless `options.getOnInit` is true, which reads storage eagerly); the real stored value is read on `onMount` (first subscription). Sync storage reads are therefore synchronous at mount; async storage resolves later and the atom value becomes a `Promise` until then.
- Write semantics: on `set`, the value is written through `storage.setItem` immediately (synchronously for sync storage). `RESET` (from `jotai/utils`) restores `initialValue` and calls `removeItem`.
- **No versioning**: the API has no version parameter or schema-version field — versioning must be done by namespacing the key (e.g. `skybound:settings:v1`) and/or wrapping with `withStorageValidator(guard)` (exported alongside) to reject incompatible shapes, falling back to `initialValue`. Cross-tab sync: if the underlying storage has no `subscribe`, `createJSONStorage` installs a `window` `storage`-event listener automatically for `localStorage`-like storage.
- Storage interfaces to implement for tests/custom backends: `SyncStorage<Value>` / `AsyncStorage<Value>` with `getItem(key, initialValue)`, `setItem`, `removeItem`, optional `subscribe`.

### Store usage (tests and non-React code)

- `createStore()` returns a fresh, empty store with `get(atom)`, `set(atom, value)`, and `sub(atom, callback)` returning an unsubscribe function. Pass it to `<Provider store={…}>` to isolate React from the default store. Source: https://jotai.org/docs/core/store
- For the Skybound architecture (mutable sim store outside React + Jotai for UI only), a dedicated `createStore()` instance injected into the `Provider` keeps HUD atoms testable without a DOM; use `store.get`/`store.set` from the sim-loop bridge instead of `useAtom`.

---

## 6. Vitest

Docs: https://vitest.dev/guide/ , https://vitest.dev/guide/environment.html , https://vitest.dev/config/environment.html

- Install: `npm install -D vitest`. Vitest 5.1.2 requires Vite `>=6.4.0` and Node `>=22.12.0` (guide states this explicitly). It is powered by Vite, so it reuses `vite.config.ts` (including plugins) unless overridden.
- Environments: default is `node`. For DOM tests set `test.environment: 'jsdom'` (or `happy-dom`, faster but fewer APIs) in config, or per-file with a docblock:

```ts
/**
 * @vitest-environment jsdom
 */
```

`jsdom` (and `happy-dom`) are separate packages — install `jsdom` as a devDependency (Vitest peer list includes `jsdom: '*'`). CSS/asset imports inside dependencies may need `server.deps.inline` in jsdom/happy-dom environments.
- **Testing a Jotai store**: the pure-sim tests need no environment at all (`node`). For atoms, `createStore()` + `store.set`/`store.get`/`store.sub` works headlessly in the node environment — no jsdom needed unless the test renders React components. The Jotai testing guide (https://jotai.org/docs/guides/testing) recommends testing through rendered components (React Testing Library) and seeding state with `useHydrateAtoms` + `Provider`, which is the right pattern for HUD components; store-level tests are the right pattern for atoms and the sim bridge.
- Suggested split: `vitest.config.ts` (or `test` key in `vite.config.ts`) with `environment: 'node'` default; `// @vitest-environment jsdom` only on component tests that import CSS or render DOM. `atomWithStorage` tests need a stub storage object (implement `SyncStorage` with an in-memory Map) rather than real `localStorage`, so they also run in node.

---

## 7. Web Audio

Primary sources: MDN Web Audio API docs (https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API), MDN Autoplay guide (https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay), MDN "Using the Web Audio API" tutorial (https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Using_Web_Audio_API), W3C Web Audio API spec (https://www.w3.org/TR/webaudio/). Node reference pages: `AudioContext`, `OscillatorNode`, `AudioBufferSourceNode`, `BiquadFilterNode`, `GainNode`, `AudioBuffer` (all under https://developer.mozilla.org/en-US/docs/Web/API/).

### Autoplay / user-gesture policy

- Browsers block audible playback that starts outside a user gesture. MDN: media is allowed to autoplay only if it is muted, the user has interacted with the site (click, tap, key press), the site is allowlisted, or a Permissions-Policy grants it. For the Web Audio API specifically, calling `start()` on a source node outside a user-input handler is subject to the same rules; an `AudioContext` created before any gesture starts in `suspended` state.
- Pattern: create the `AudioContext` lazily (or on first input), call `audioContext.resume()` inside a keydown/pointerdown handler, and check `audioContext.state === 'suspended'` before starting nodes. `Navigator.getAutoplayPolicy('audiocontext')` can report `allowed` / `allowed-muted` / `disallowed`. `resume()` returns a promise; handle rejection.
- For Skybound, this maps naturally: the first key press (or clicking "Start flight") resumes the context and starts the engine loop. Mute/volume-0 audio is exempt — useful for a silent menu state.

### Procedural engine / wind synthesis (standard techniques, per node docs)

The API is a graph: sources → modifier nodes (`GainNode`, `BiquadFilterNode`) → `BaseAudioContext.destination`. Standard practice:

- **Engine**: one or two `OscillatorNode`s (sawtooth for a rich harmonic stack) whose `frequency` tracks throttle (e.g. idle ~40–60 Hz fundamental for a 4-cylinder Lycoming, rising with RPM) plus a second oscillator at a detuned harmonic. Pass through a low-pass `BiquadFilterNode` whose cutoff rises with throttle, and a master `GainNode` set from throttle. Use `frequency.setTargetAtTime` / linear ramps to avoid zipper noise when the sim step updates params at 60 Hz.
- **Wind**: loop a generated noise buffer — create an `AudioBuffer` of white noise (`createBuffer(1, sampleRate * seconds, sampleRate)`, fill `getChannelData(0)` with random samples), play via `AudioBufferSourceNode` with `loop = true`, low-pass filter, and drive the `GainNode` from airspeed (gain ∝ V, e.g. squared or with a soft knee). Pink/brown noise (integrated white noise) sounds more like wind; white noise is the simplest and acceptable at low volume.
- **Stall / impact cues**: a short noise burst through a band-pass filter for stall buffet; a low sine thump (`OscillatorNode` ~50 Hz with fast decay envelope on `GainNode`) for touchdown. Keep all one-shots pooled so the sim step never allocates buffers per event.
- All parameter updates should be smoothed (exponential ramps) — the sim runs at 60 Hz and raw per-step `value` writes will click.

---

## 8. Glass-cockpit HUD conventions

Primary sources: Garmin G1000 Pilot's Operating Manual (Cessna Nav III), 190-00498-07 Rev. A — PFD sections: Airspeed Indicator, Attitude Indicator, Altimeter, Heading/HSI. Archive.org duplicate: https://archive.org/details/garmin-g1000-manual (text: https://archive.org/download/garmin-g1000-manual/Garmin%20G1000%20Manual_djvu.txt). Corroborated by FAA PHAK Ch. 8 (EFD/PFD layout: attitude indicator full width, altimeter right side, heading below horizon) — see §2 source.

### Airspeed tape

- Moving-tape rolling-number gauge; numeric labels and major ticks every **10 kt**, minor ticks every **5 kt**; tape starts at **20 kt** with **60 kt viewable at any time**; indicated airspeed in a black pointer box; pointer turns red at Vne. True airspeed shown numerically below.
- Design implication: show ±30 kt around the current value, 10-kt labels, 5-kt ticks, and colour the pointer/tape red at 163 kt (or at the arcade soft cap if §1's 135 kt is used — decide which and be consistent).

### Altitude tape

- **600 ft viewable at a time**; major labels/ticks every **100 ft**, minor ticks every **20 ft**; current altitude in a black box; increments of 20 ft (PHAK agrees). A trend vector shows altitude reachable in 6 s at current vertical speed (optional for v1).
- Design implication: ±300 ft window, 100-ft labels, 20-ft minors. (The G1000 altitude tape does not change scale.)

### Attitude indicator

- Pitch scale: major pitch marks and numeric labels every **10° up to 80°**; minor marks every **5°** up to 25° below and 45° above the horizon; between −20° and +20°, minor marks every **2.5°**. Horizon line, roll pointer, slip/skid bar below the roll pointer (one bar = one ball).
- Roll scale: major ticks at **30° and 60°**, minor at **10°, 20°, 45°** from zero.
- Design implication for a DOM/SVG attitude indicator: draw the pitch ladder with 10° majors, 5° minors (2.5° inside ±20° if the budget allows), and a fixed aircraft symbol with the horizon/ground-sky field moving behind it; roll ticks at 10/20/30/45/60°.

### Heading

- Full 360° compass rose or an expanded **Arc HSI of 140°** (course/heading bug on the rose). PHAK: heading indicator below the artificial horizon, modelled after an HSI.
- Design implication: a 140° arc centred on current heading with 10° ticks and cardinal labels is the glass-cockpit norm; a full 360° strip is also acceptable. Use magnetic heading in degrees.

### Throttle / other

- The G1000 PFD does not show throttle (tachometer lives on the MFD per PHAK Ch. 8) — a throttle bar is a game HUD affordance, not a PFD convention; keep it distinct from the "glass cockpit" instruments and label it clearly.

---

## Spec impact

Confirmed by research:

- **Stack versions are current**: React 19.3.1, TypeScript 7.1.2, Vite 8.4.6, Tailwind 4.3.5, Vitest 5.1.2, Jotai 3.1.1, Three.js 0.188.0 (r188) are the `latest` releases at research time. The settled `create-vite` `react-ts` template already pins React 19.3.1 + TypeScript ~7.1.2 + Vite ^8.
- **Architecture decisions hold**: Jotai's store API (`createStore` with `get`/`set`/`sub`) and `atomWithStorage` support exactly the ADR's split (mutable sim outside React; persisted atoms for settings/records). Vitest's `node` environment covers the pure sim step; jsdom is only needed for React component tests.
- **Tailwind v4 is the right target** (not v3): the `@tailwindcss/vite` plugin + CSS-first `@import "tailwindcss"` setup is the documented current path.

Contradictions / refinements needed:

1. **Speed numbers need correction (highest priority).** Stall ~45 kt is below the real flaps-down stall (48 kt on the 172S, 47 kt on the 172R); cruise ~110 kt is fine as a low-power sea-level cruise; max ~135 kt is *not* the real limit (max level 126 kt, Vne 163 kt) and only works as a documented arcade soft cap. Recommend: Vs 50 kt (flaps up) / 46 kt (flaps down), cruise 110 kt at ~70% throttle, soft cap 135–140 kt with hard cap 163 kt, plus rotation 55–60 kt, climb 75–85 kt, approach 60–70 kt for landing scoring. Source: §1.
2. **Stall must be modelled as AOA, not speed.** The PHAK is explicit that stall is a critical-AOA event at any speed; a speed-only stall check will feel wrong in turns and at different weights. The sim step should compute AOA and cap CL. Source: §2.
3. **Three.js current APIs differ from older tutorials**: `PCFSoftShadowMap` is removed (default is `PCFShadowMap`); `useLegacyLights` is gone; docs now live at `threejs.org/docs/pages/*.html.md`; `Sky` is WebGLRenderer-only and renders no clouds (clouds need `Sprite` billboards). Source: §3.
4. **Node floor is 22.12+**, not 20: Vitest 5 and Jotai 3 both require it, even though Vite 8 alone accepts Node 20.19+. Pin Node 22.12+ (or 24) in project docs. Source: §4.
5. **`atomWithStorage` has no versioning.** Settings/records atoms must namespace keys by version (e.g. `skybound:settings:v1`) and/or use `withStorageValidator`; stored values are read lazily on first mount, not at atom creation. Source: §5.
6. **Audio cannot start on page load.** The `AudioContext` will be `suspended` until the first user gesture; the first key press / Start click must call `resume()` and only then start engine/wind nodes. Source: §7.
7. **HUD tape ranges should follow G1000 conventions** rather than freeform gauges: airspeed ±30 kt window (60 kt viewable, 10-kt majors, 5-kt minors, red at Vne), altitude ±300 ft (600 ft viewable, 100-ft majors, 20-ft minors), pitch ladder 10° majors / 5° minors (2.5° inside ±20°), roll ticks at 10/20/30/45/60°, heading as a 140° arc. Source: §8.
8. **Vitest 5 needs Vite ≥6.4** — satisfied by Vite 8, but if anyone pins Vite 6 for other reasons, 6.4 is the floor. `jsdom` must be installed separately; it is not bundled with Vitest. Source: §6.

Gaps / unverified (flagged, not blocking):

- 172 Fig. 2-1 numeric table (Va by weight, Vfe by flap setting) was image-only in the OCR text; only Vne 163, yellow arc 129–163, and window-open 160–163 were recoverable. Verify from the PDF page image if Va/Vfe are ever needed.
- The induced-drag coefficient formula (k = 1/(π·e·AR)) and CL-slope values are textbook-standard, cited qualitatively via the PHAK; no single primary textbook page was verified in full text.
- Grass takeoff/landing roll penalties (+20–30%) are engineering estimates, not POH figures (POH distances are hard-surface).
- The 172S/172R POHs and PHAK/G1000 documents were read via archive.org duplicates of the official publications; the archive copies note they are not kept current.
