# Known issues and outstanding checks

- Small touch layouts down to 320 × 568 and 568 × 320 have been exercised in Chromium. Verify real safe areas, keyboard and screen reader interactions, unusual aspect ratios and cockpit visibility on iOS and Android.
- With Center on first touch, starting near a screen edge shortens travel in that direction. Check fine steering and pitch control near system gesture areas on physical phones.
- Touch vibration appears on secure pages when the browser exposes the Vibration API and reports a coarse pointer. A successful request can still be silent on a device without a motor or with vibration disabled by the OS. Verify intensity and comfort on hardware.
- In the tightest landscape layouts, individual shift and indicator buttons can be 28 CSS pixels wide. Check thumb accuracy, cutouts and system gesture areas on real phones. The landscape sweep starts at 400 × 320.
- The brake hold uses the normal brakes. A moving car needs stopping distance, particularly in poor grip. Closing the map or driving settings releases the brake and automatic transmissions can creep again. Check steep descents and wet trails.
- The map is an overview. Small labels and narrow roads are harder to read in the full highlands view, especially on short phones. Destination names and distances are also in the scrollable list.
- Tuning is saved by model on this browser. If site storage is blocked, changes last until the simulator remounts. Gear ratios, shift timing and audio settings remain separate from vehicle tuning.
- Chromium supports the test extension for deliberate WebGL context loss. Check real backgrounding and GPU eviction on iOS and Android. A manual reload from the recovery screen restarts the simulator.
- After rebuilding, serve tests from an immutable build directory. Replacing files under live pages can cause transient requests for missing models.
- Vite warns about large shared bundles. Measure execution and GPU costs separately from transfer size.
- Both aircraft can retry unavailable sound. A failed street soundscape retries on scene reload. Check actual sound, device changes and phone interruptions on hardware. A running browser audio context alone cannot verify speaker output.
- Tilt requires HTTPS or a trusted local origin and permission where the browser requests it. A device that stops reporting for 1.8 seconds returns to touch. Check stationary phones, rapid orientation changes and backgrounding on hardware. The accelerometer fallback can react to movement of the entire phone and needs an upward-facing screen for calibration.
- Gamepad checks inject a standard device into the browser. Verify USB and Bluetooth hardware, stick drift and button layouts on real devices. Wheels, flight sticks and controllers that report a nonstandard layout are unsupported. Pairing and wake-up happen on the device before connecting in simulator settings.
- Verify switching back to touch on a real phone during a Bluetooth interruption. The compact gamepad setting hides only the wheel or yoke and pedals. Flaps, throttle levers, engine switches, gear selection and other independent actions remain available.
- Physical phones, motion sensors, hardware gamepads, haptics, sustained frame rates and long-session memory are unverified. Browser emulation cannot establish those results.
