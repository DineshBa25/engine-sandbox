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

## Touch input

`controls/AxisSlider.tsx` captures one pointer per surface. `controls/road.ts` holds a separate input snapshot for each road session. The pad subscribes for immediate feedback and the simulation reads the same snapshot without routing movement through the React scene. Brakes take precedence and clear latched throttle. A hard reset advances the generation so captured fingers cannot reapply a previous command. Only preferences persist. The keyboard, walking and driver touch states are independent.

`controls/FlightPad.tsx` supplies the shared yoke, wheel brake, rudder and settings dialog. The two aircraft use the same saved preferences. Roll and pitch have independent response curves and a common center dead zone. Positive pitch represents pulling back regardless of display inversion. Momentary pedal inputs range from 0 to 1 for brakes and −1 to 1 for yaw. Each aircraft applies its own control response, ground steering fallback and parking brake. A new flight invalidates captured pointers. Settings suspend the flight model until closed.

## Static city scenery

`city/scenery.ts` assigns scenery parts to spatial tiles by shape and detail range. `city/instanceBatch.ts` stores matrix and linear RGB data in blocks of 256 instances until the final count is known. Each tile produces an exact-sized Three.js instanced mesh. Doors and other movable fixtures retain sparse matrix updates at their original indices and the same bounds margin. The temporary blocks and shared color cache are released after finalization. Run `npm run bench:scenery` to compare construction time, memory and buffer contents.

## Vehicle sound

`engineAudio.ts` creates its Web Audio graph on demand, separately from the drivetrain. The engine can publish telemetry before a browser audio device is available. A vehicle swap releases the old graph. A missing or rejected audio context leaves the controls and physics usable.

## Graphics recovery

Each HTML entry wraps its React tree in `GraphicsGuard`. Failed scene initialization presents a retry button. The capture listeners in `components/graphics.ts` watch for non-bubbling WebGL events from the active canvas. Temporary loss keeps the scene mounted and suspends its physics and rendering. Controls release held commands, and the page resumes only after restoration of the same canvas. The shared `studioEnvironment` rebuilds prefiltered reflections, which are GPU render targets that Three.js cannot re-upload from source images.

For a browser regression run, build the site, then run `python3 scripts/check-graphics.py` with Python Playwright and Chromium available. It serves a loopback-only build, simulates a denied startup, retries and forces a context loss and restoration on each page. Review the before and after screenshots in `.cache/graphics`. Deliberately blocking WebGL produces expected Three.js context errors during the denied startup step.
