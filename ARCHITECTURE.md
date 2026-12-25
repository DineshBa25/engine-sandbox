# Engine Sandbox architecture

Vite builds four HTML entries. Vehicle, piston aircraft and jet pages share the navigation, scene heading, camera bar, typography and instrument components in `src/components/SimulatorNav` and `SimulatorUI`. The fleet page browses the traffic garage. Each simulator owns its Three.js renderer, scene lifetime and camera.

## Vehicles

`App.tsx` remounts the simulator when the model or paint changes. `engine.ts` owns the engine, transmission and longitudinal motion. The scene reads controls, sends requested levels through `engine:drive-input` and receives `engine:drivetrain` telemetry. The renderer in `components/powertrain/usePowertrainScene.ts` advances the chassis, places wheels and updates the city. The steering rack, speed-dependent lock, tire forces and springs live in `dynamics.ts`. Keep input response separate from this mechanical response.

## Flight

`aircraft/useSimulator.ts` steps the piston model in `flight.ts` and exposes snapshots for the deck. The jet session in `aircraft/jet/session.ts` owns the flight state, camera and sound. Its flight model consumes pilot commands or the director in `guidance.ts`. Hangar inspection, manual flight and guided flight share the detailed airframes.

## Port Alder

`city/world.ts` creates the common world on city entry. Vehicle layout units are converted to metres at the world boundary. The airframes operate in metres, with conversions for cockpit readings. The city shares live road and aircraft data through `city/traffic.ts` using BroadcastChannel when available. It also keeps last positions in browser storage. Avoid creating a second copy of the city for new activities.

## Tests

`scripts/test.mjs` bundles each `tests/*.test.ts` separately with esbuild, preserving the repository working directory for model fixtures. Node runs at most two suites at once to bound city memory use. Generated suites live outside `node_modules` so Node 24 can discover them. Use `npm test -- --test-name-pattern="…"` for focused regressions.
