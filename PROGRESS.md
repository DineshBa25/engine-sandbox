# Progress · 2026-12-25

## Baseline and tooling

Started from `main` at `eff25cc`. Restored the missing Linux x64 glibc entry for Rollup 4.57.1 without changing package versions. Moved bundled test suites out of `node_modules` so Node 24 can execute them. Clean installation passed, all 313 existing tests passed and the production build completed. Chromium rendered the vehicle studio at 320 × 568, 568 × 320, 844 × 390, 390 × 844, 768 × 1024 and 1366 × 768 using software WebGL. These are emulated viewports.

## Touch driving

Replaced digital road buttons with a spring-centered steering wheel and two progressive pedals. The adjustment button controls pedal side, size, hold behavior, dead zone and curve. Added a horn, kept the vehicle picker and studio throttle available on short screens, and moved landscape buttons away from the center of the chase view. Keyboard, manual transmission and engineering inputs retain their existing paths.

The production build and all 316 tests passed. Chromium touch emulation registered steering at −40% with 41% throttle, a third touch applied 83% brake and canceled throttle, then wheel speed fell to zero. Reverse reached 50% throttle and came to a stop. Also exercised cancellation, settings storage, map, camera, hidden UI and blur. The scripted input run skipped GPU draw calls. Separate software WebGL captures cover the driving view from 320 × 568 through tablet and desktop sizes.

## Current work

Fix obstructed flight controls, add a common yoke and analog pedals, and repeat viewport and input checks for both aircraft. Profile the cost of entering Port Alder. See KNOWN_ISSUES.md for outstanding hardware verification.
