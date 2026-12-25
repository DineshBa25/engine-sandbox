# Known issues and outstanding checks

- On small landscape screens the piston controls can scroll below the viewport. At 320 × 568 the jet route and pedal bars cover other actions.
- The piston deck has a parking toggle but no touch equivalent of the momentary X wheel brake. Jet start/stop controls are absent from manual flight. The two yokes use different dead zones.
- Browser audio policy can suspend the vehicle audio graph before the first interaction. Check lazy initialization and resume on gesture.
- Vite warns about large shared bundles. Measure execution and GPU costs separately from transfer size.
- Physical phones, motion sensors, hardware gamepads, haptics, sustained frame rates and long-session memory are unverified. Browser emulation cannot establish those results.
