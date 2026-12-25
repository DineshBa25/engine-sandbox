# Known issues and outstanding checks

- Small touch layouts down to 320 × 568 and 568 × 320 have been exercised in Chromium. Verify real safe areas, keyboard and screen reader interactions, unusual aspect ratios and cockpit visibility on iOS and Android.
- With WebGL 2 unavailable, the vehicle, jet and fleet entry points can mount a blank page. Confirm a shared recovery flow and in-session context restoration.
- Vite warns about large shared bundles. Measure execution and GPU costs separately from transfer size.
- Physical phones, motion sensors, hardware gamepads, haptics, sustained frame rates and long-session memory are unverified. Browser emulation cannot establish those results.
