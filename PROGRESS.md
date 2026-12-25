# Progress · 2026-12-25

## Baseline and tooling

Started from `main` at `eff25cc`. Restored the missing Linux x64 glibc entry for Rollup 4.57.1 without changing package versions. Moved bundled test suites out of `node_modules` so Node 24 can execute them. Clean installation passed, all 313 existing tests passed and the production build completed. Chromium rendered the vehicle studio at 320 × 568, 568 × 320, 844 × 390, 390 × 844, 768 × 1024 and 1366 × 768 using software WebGL. These are emulated viewports.

## Current work

Replace the mobile driving buttons with analog controls and verify simultaneous input, safety releases, direction changes and dashboard fit. Next, address the touch flight decks and run the same viewport checks across simulators. See KNOWN_ISSUES.md for outstanding hardware verification.
