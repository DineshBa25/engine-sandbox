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

## Vehicle audio

Moved the synthesizer out of the drivetrain and deferred Web Audio creation until the driver interacts. The production build and all 324 tests passed with the packed city and audio changes. Rechecked 41% throttle, 83% braking, 50% reverse throttle and a complete stop in the Chromium input run. The six audio startup warnings from the previous road run disappeared. Added tests for missing and blocked audio, deferred initialization, and disposal on vehicle swap.

## Graphics recovery

With WebGL 2 blocked, the vehicle, jet and fleet entries had rendered empty pages. The Skyhawk had left inactive controls visible. A shared recovery dialog now offers a retry. Lost contexts temporarily suspend the live simulation and release held inputs. The studio reflection map is regenerated, and the idle Skyhawk redraws even with the engine off.

The Chromium gameplay run verified that a held throttle returned to zero on graphics loss and speed stayed unchanged while paused. The Skyhawk reached 36 ft at 75 kt on assisted departure. The jet completed a guided approach at 174 fpm, followed by manual takeover and shutdown. Both companion models loaded in all three runs. All 20 GLB files were also fetched from the local production build with matching sizes.

The production build and all 325 tests passed. With Chromium software WebGL 2, all four entry points recovered from a rejected startup and a later forced context loss. The parked vehicle, Skyhawk and fleet view produced identical pixels before and after recovery. The jet continued animating. The browser check saves matching screenshots and enforces equality for the parked vehicle and Skyhawk.

## Optional tilt steering and flight

Added calibrated motion input for touch driving, the Skyhawk and the manually piloted jet. Enable it from the adjustment button. The settings show live travel, recentering, smoothing, inversion and the angle for full input. Touching the wheel or yoke immediately returns to manual control. Settings persist across visits, and the sensor session ends on interruption. Missing or denied readings leave touch controls usable. After an impact the car releases the pedals and retains calibrated steering so the driver can back away.

The production build and all 336 tests passed. Chromium emulation verified denial, activation, calibration, inversion, screen rotation, sensor loss, simultaneous control and touch takeover. The road test applied −42% steering and 41% throttle, stopped with 83% brake, switched cameras and reversed at 25% steering and 50% throttle. Opening the map cleared all three inputs. The Skyhawk retained 55% rudder and the jet 56% while applying both motion axes. The Skyhawk started at 720 RPM, reached 37 ft at 75 kt on assisted departure, banked and pitched with motion, then centered on reset. Switched to a manually piloted jet, checked tilt release on pause, landed on guided final at 175 fpm, took over and shut down both engines. The input runs suppressed GPU draws. Separate screenshots use full software WebGL and synthetic orientation. Physical sensor accuracy remains open.

## Standard gamepads

Added a standard browser gamepad mapping for driving and manual flight. Press a controller button, open the adjustment menu and select Connect. The gamepad, tilt and direct touch can take over from each other. Sticks and triggers have to return to neutral before the first command. The controller uses the saved steering or yoke response settings. Wide desktops now include the driving adjustment menu without the hidden touch pad options.

The production build and all 344 tests passed. A synthetic controller in Chromium drove at −42% steering with 50% throttle, stopped on 75% brake, selected reverse and released all commands on disconnection. Both touch and mouse contexts completed that drive. Both aircraft accepted simultaneous analog yoke, throttle, 50% rudder and 75% wheel brake. Verified flaps, parking brake, takeover, loss of focus and exclusion from guided final. The combined browser regression also passed with simulated sensor loss before connecting the controller. The interaction runs suppressed GPU draws. Hardware controllers remain unverified.

## Audio failures during entry

Reproduced a blocked audio device preventing manual jet entry and throwing on Skyhawk unmute. Isolated sound setup from the flight and driving controls. Both aircraft show an amber speaker with a Retry audio action after failure. Repeated street interactions no longer try to recreate a denied soundscape.

The production build and all 349 tests passed. Chromium touch emulation verified jet entry and flap extension, Skyhawk ignition and car startup with both camera changes under a denied audio constructor. Both aircraft recovered after an additional rejected resume and a subsequent retry with the browser audio device. The interaction runs suppressed GPU draws. Separate software WebGL screenshots and hit tests covered both aircraft at six sizes and the manual jet at 390 × 844. Physical audio equipment remains unverified.

## Next

Let players using a gamepad hide touch controls while keeping a clear way back if the controller drops out. Continue improving mobile control placement. Publication of development checkpoints still requires GitHub write access in the environment.
