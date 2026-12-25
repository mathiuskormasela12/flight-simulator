# Browser-first 3D with plain Three.js and a React UI

Skybound runs in the browser (Vite + React + TypeScript + Tailwind CSS, tested with Vitest), with plain Three.js as the 3D engine and React reserved for the HUD and menus. The flight physics live in a mutable sim store outside React; Jotai holds UI state and a throttled HUD snapshot (~10–15 updates/sec), persisted via persisted atoms for settings and records. Atomic Design applies to the UI layer only; physics, 3D, and audio live in their own folders.

## Considered Options

- **React Three Fiber**: rejected for the 3D world. The flight loop is imperative — per-frame physics and camera work — and would fight the declarative model; it also makes the physics harder to test in isolation. React remains the UI layer.
- **Physics in Jotai atoms**: rejected. Per-frame state in atoms would re-render the UI 60×/second and harm performance. Live flight state stays outside React; only a throttled snapshot crosses into Jotai.
- **Native desktop or mobile first**: deferred. The browser gives instant play and verifiable preview; a desktop wrapper or touch controls are later branches.

## Consequences

- The React tree never renders the 3D scene; the two communicate through the throttled snapshot and explicit actions.
- Persisted Jotai atoms cover settings and records only. Live flight state is never persisted, so a reload returns the Skyhopper to the Main Strip.
- Atomic Design (`components/atoms`, `molecules`, `organisms`, `templates`, `pages`) describes UI only. `sim/`, `three/`, `audio/`, `state/`, and `types/` are organized by responsibility, not by atomic tier.
