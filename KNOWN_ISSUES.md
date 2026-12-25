# Known issues and outstanding checks

- Small touch layouts down to 320 × 568 and 568 × 320 have been exercised in Chromium. Verify real safe areas, keyboard and screen reader interactions, unusual aspect ratios and cockpit visibility on iOS and Android.
- Chromium supports the test extension for deliberate WebGL context loss. Check real backgrounding and GPU eviction on iOS and Android. A manual reload from the recovery screen restarts the simulator.
- After rebuilding, serve tests from an immutable build directory. Replacing files under live pages can cause transient requests for missing models.
- Vite warns about large shared bundles. Measure execution and GPU costs separately from transfer size.
- Physical phones, motion sensors, hardware gamepads, haptics, sustained frame rates and long-session memory are unverified. Browser emulation cannot establish those results.
