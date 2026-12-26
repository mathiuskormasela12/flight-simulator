# Skybound

A 3D flight simulator game in the browser. Fly the Skyhopper, a high-wing trainer, over a single island: take off from the Main Strip, chase Challenges at the Grass Strips, and land gently enough to earn a Perfect rating.

Built with React, TypeScript, Vite, Tailwind CSS, Jotai, and Three.js. The flight model is a pure, testable step function; the 3D scene renders its state each frame.

## Run

Requires [Bun](https://bun.sh).

```sh
bun install
bun run dev
```

Open the printed local URL in a browser, then press **Start** (or `Enter` on the main menu).

## Test and build

```sh
bun run test
bun run build
```

`bun run build` type-checks with `tsc` and produces a production bundle in `dist/`.

## Controls

| Key | Action |
| --- | --- |
| `Shift` / `Ctrl` | Throttle up / down |
| `W` / `S` or arrow keys | Pitch up / down |
| `A` / `D` or arrow keys | Roll left / right (steer on the ground) |
| `Space` | Brake on the ground |
| `F` | Flaps up / down |
| `T` | Stability Assist on / off |
| `C` | Cycle camera: Chase, Hood, Orbit |
| `L` | Cycle Challenge target Strip |
| `R` | Reset to the Main Strip |
| `Esc` | Pause |

In Orbit view, drag with the mouse to circle the Skyhopper.

## World

One island, three Strips: one paved Main Strip and two Grass Strips. Light wind (4 m/s across the Main Strip takeoff heading) drifts the Skyhopper in flight. Settings and Landing records persist in `localStorage`.

## Structure

- `src/sim/` — pure flight model, landing ratings, challenges, terrain, wind
- `src/three/` — Three.js scene, Skyhopper model, world building, cameras
- `src/components/` — Atomic Design UI: HUD instruments, menus, pages
- `src/state/` — Jotai atoms, persisted settings and records, sim store
- `src/audio/` — procedural engine, wind, chime, and crash audio
