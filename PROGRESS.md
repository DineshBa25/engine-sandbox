# Progress · 2026-12-25

## Baseline and tooling

Started from `main` at `eff25cc`. Restored the missing Linux x64 glibc entry for Rollup 4.57.1 without changing package versions. Moved bundled test suites out of `node_modules` so Node 24 can execute them. Clean installation passed, all 313 existing tests passed and the production build completed. Chromium rendered the vehicle studio at 320 × 568, 568 × 320, 844 × 390, 390 × 844, 768 × 1024 and 1366 × 768 using software WebGL. These are emulated viewports.

## Touch driving

Replaced digital road buttons with a spring-centered steering wheel and two progressive pedals. The adjustment button controls pedal side, size, hold behavior, dead zone and curve. Added a horn, kept the vehicle picker and studio throttle available on short screens, and moved landscape buttons away from the center of the chase view. Keyboard, manual transmission and engineering inputs retain their existing paths.

The production build and all 316 tests passed. Chromium touch emulation registered steering at −40% with 41% throttle, a third touch applied 83% brake and canceled throttle, then wheel speed fell to zero. Reverse reached 50% throttle and came to a stop. Also exercised cancellation, settings storage, map, camera, hidden UI and blur. The scripted input run skipped GPU draw calls. Separate software WebGL captures cover the driving view from 320 × 568 through tablet and desktop sizes.

## Touch flight

The Skyhawk and 738 share an adjustable yoke, rudder, momentary wheel brake and saved layout. Controls include separate roll and pitch sensitivity, pitch inversion and a center dead zone. Both retain an independent parking brake. Manual jet pilots can start and stop each engine from flight settings. The short landscape Skyhawk deck stays in view, and the small jet layout separates the route and control surfaces.

The production build and 320 tests passed. In Chromium touch emulation, simultaneous yoke, wheel brake and rudder input reached 73% brake and −49% rudder in the Skyhawk, then 73% and −50% in the jet. Checked cancellation, focus loss, saved settings after switching simulators, taxi, camera changes, assisted takeoff to 36 ft at 75 kt, jet flaps and trim, pause, guided final at 4×, a 175 fpm touchdown, takeover and engine shutdown. The interaction run suppressed GPU draws. Separate full WebGL captures cover each hangar and flight deck at the six baseline sizes. Manual end-to-end flights on real phones remain open.

## Port Alder construction

Replaced per-part temporary matrix and color objects with packed buffers. Regression tests compare full and partial blocks, transforms, colors, bounding volumes and sparse updates. Three matched benchmark pairs preserved every output matrix and RGB value. Median peak process memory fell by 211 MB and median construction time fell by 1.99 seconds. PERFORMANCE.md records the fixture and limits.

## Current work

Verify the vehicle audio lifecycle and recover from graphics startup failure. See KNOWN_ISSUES.md for hardware checks.
