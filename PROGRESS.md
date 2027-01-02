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

## Compact gamepad controls and collision recovery

After connecting a gamepad, enable Hide touch pads with gamepad in driving or flight settings. The touch pads stay visible during centering. Once the gamepad is active, Use touch restores them with one tap. Loss of the gamepad also restores them. Driving has its own preference and the two aircraft share theirs.

In a live road test an obstacle repeatedly reset the car after impact and the gamepad stayed in centering even after the driver released it. Fixed the loop and added a regression. A fresh Chromium drive reached 8.52 m/s before hitting an obstruction. The gamepad cut power with the trigger still held, returned to active after the sticks and triggers centered, and handed control back to touch during continuing contact. The reconnect test runs separately in neutral to isolate layout changes from traffic.

The production build and all 351 tests passed. Chromium touch emulation exercised both takeover and disconnection in all three simulators. Input assertions used simulated devices with GPU draw calls suppressed. The full software WebGL layout check passed 23 scene and viewport combinations, including extra tablet widths after a Skyhawk sizing correction. The check measures control reachability and panel height. See PERFORMANCE.md for the results.

## First-touch centering

Driving controls and Flight controls now offer Center on first touch. It starts a new drag at neutral wherever the thumb lands, with shorter travel toward nearby screen edges. Absolute position remains the default. Driving stores its own preference. The Skyhawk and jet share theirs.

All 355 tests and the production build passed. Chromium touch emulation verified both response modes, simultaneous pedals, full travel, cancellation, rotation, reset and the flight preference across simulator switches. The 390 × 844 drive logged −37% steering at 41% power, brake takeover at 83%, then +40% steering in reverse at 50% power. After a Skyhawk takeoff at 75 kt, the test moved and recentered the yoke, switched to manual jet flight, paused, resumed, flew a guided final to a 175 fpm landing and stopped both engines. These input runs suppressed GPU drawing. A separate software WebGL run rendered 36 settings and control views at six sizes from 320 × 568 through 1366 × 768 with no reported page, console or HTTP errors.

## Brake hold during map and settings use

The truck could roll in reverse or accelerate behind the map and driving settings. Both now show a brake notice, apply the normal service brake and cancel active steering and accelerator commands. Closing a panel releases the brake only when no other panel is holding it. Normal automatic creep can resume. A held key or gamepad trigger must be released before applying power again.

The production build and all 357 tests passed. Chromium confirmed a complete stop with 0% throttle and 100% brake at idle, with a new keypress and with a key held across a settings change. Camera switching, reverse to forward, Escape, a latched touch accelerator and both dismissal buttons passed. The Skyhawk flew to 37 ft at 75 kt and used the flight map without road braking. The jet responded to manual yoke input, paused, resumed, completed a guided landing at 175 fpm and shut down both engines. GPU drawing was suppressed for gameplay. All 12 map and settings frames from 320 × 568 to 1366 × 768 used software WebGL and showed reachable close controls with no horizontal overflow.

## Port Alder map

An icon style had reduced the entire road chart to 18 × 18 px. It now fills the panel again, and ridge labels appear with the wider highlands chart. In short landscape views the controls sit beside the chart and stay accessible while the driver scrolls the directory.

The production build and all 357 tests passed. Chromium rendered 16 software WebGL screenshots at eight sizes. The chart, filters, travel modes, close action and first and last destination targets passed their layout checks. In 568 × 320 touch emulation the driver selected directions to Exchange Vaults and Glasshouse and ended both routes. The city chart omitted off-map ridge labels and the highlands route showed them. The drive, reverse and brake checks passed again. The Skyhawk opened and closed the map after takeoff, then the test switched to the jet, landed under guidance at 175 fpm and stopped both engines. These gameplay checks suppressed GPU draws.

## Vehicle tuning

Driving controls now opens 13 vehicle adjustments, including a separate return-speed multiplier. Tuning persists across reloads and paint changes, with independent values per model. The engineering drawer uses the same store, including the original slider IDs. Reset tuning affects the current model and leaves touch preferences alone. Adjusting throttle response no longer tries to start sound. The engine and steering rack read cached values instead of polling slider elements.

The production build and 363 tests passed. At 390 × 844 Chromium touch emulation verified changes in both directions, separate Sierra and Integra settings, a paint change, a reload and a reset that preserved first-touch centering. All 13 sliders were reachable at the six standard sizes. A 1366 × 768 desktop run checked each engineering label and value, then moved five sliders by mouse and keyboard. The road checks covered brake hold, reverse, forward, cameras, route selection, tilt, gamepad and touch takeover. A Skyhawk takeoff and map check led into a manual jet session, guided landing at 175 fpm and shutdown. The gameplay tests used simulated input with GPU drawing suppressed. Separate Chromium captures show 19 software WebGL views, including the desktop engineering drawer.

## Short landscape driving

The larger left-pedal layout put the steering wheel 68 pixels off the right edge at 568 × 320, and street actions covered Upshift at 480 × 320. The wheel and pedals now share space around the controls needed for the current transmission. On narrow landscape screens the extra actions move out of the way.

The production build and all 363 tests passed. Chromium checked 28 viewports at both sizes and both hand preferences for the Integra in manual and automatic and the automatic Sierra. All 336 combinations passed. Simulated touch operated the hazard lights and both gear buttons at 480 × 320. At 568 × 320 the clutch held the car stationary at 57% throttle while steering with a third finger. Separate software WebGL captures show steering and braking together at 11 sizes. The gameplay runs suppressed GPU draws. They covered the driving brake and routes, Skyhawk takeoff, map and manual control, jet pause and resume, a guided 174 fpm landing and both engine stops.

## Optional touch vibration

Driving controls and Flight controls offer Touch vibration on supported touch browsers. The option starts off. Turning it on requests a short preview. A browser refusal leaves the box unchecked and shows an explanation. The wheel, gas, brake, yokes, wheel brakes and rudders can request a pulse at full deflection and another when dragged back to neutral. Releasing a finger stays silent. Flight and driving settings save the preference separately.

The production build and all 368 tests passed. Chromium simulated both an accepted and a rejected vibration request on each simulator. The gesture checks recorded a 20 ms request at the stop, 12 ms at neutral and 20 ms on the pedal. The default state, a subsequent mouse click and reset were silent. The setting disappeared when the API was absent. Touch emulation verified the requests only. No physical vibration motor was tested.

Chromium rendered the enabled setting at all six standard sizes on all three pages with software WebGL. All 18 screenshots passed checks for scrolling, horizontal overflow and a reachable checkbox above the footer. The jet's instrument styling also capitalizes the hint text. The gameplay run with GPU draws suppressed checked reversing, braking, cameras, routing, Skyhawk takeoff and map access, switching to the manual jet, pause and resume, a guided 175 fpm landing and engine shutdown.

## Short landscape flight

At 480 × 320 the Skyhawk ignition and yoke originally sat below the visible page. The jet pedals covered the header and blocked flight controls. Both flight decks now use the short pedal layout from 400 pixels wide. The Skyhawk keeps the instrument readings and controls in one row, including a reserved space for the 30° flap and Use touch buttons. The jet keeps flight settings and route controls above the yoke. Cabin views wrap when space is tight. The short hangar fits both engines' readings. Jet instrument capitalization now stays inside the console.

The production build and all 368 tests passed. The driving checks covered speed, direction, brake hold, camera changes and routes. In touch emulation the Skyhawk took off, reached 75 kt and opened the map. The test then exercised manual aircraft controls, switched to the jet, paused, resumed, landed under guidance at 175 fpm and shut down both engines. GPU draws were suppressed for these gameplay checks. Browser checks have yet to be repeated on physical phones.

Chromium passed 300 flight layout checks. These covered two views and both yoke positions at 32 sizes for each aircraft, plus hangar and compact gamepad checks at 11 narrow widths per aircraft. Both flights registered concurrent pitch, roll and rudder input at 400 × 320, then released the rudder on cancellation. A software WebGL screenshot revealed that the jet view buttons covered the runway despite passing hit tests. Lowering that row by 22 pixels restored the forward view. A second build with freshly installed dependencies matched all 43 output files byte for byte.

## Short portrait flight and tall tablets

At 320 × 480 the Skyhawk placed the rudder, part of the yoke and several sliders below the visible page. All now fit. The first layout moved Map over Open cowling in the chase camera. Separating the two actions in exterior views fixed that collision. On tall tablets the jet's route strip follows the top toolbar and leaves a gap below it.

The production build and all 368 tests passed. Chromium passed 564 layout checks, covering the hangars, cockpit and chase or cabin, both yoke positions, a longer airborne prompt and compact gamepad controls. Both aircraft accepted simultaneous pitch, roll and rudder at 320 × 480 and 400 × 320. Cancellation released the rudder. With software WebGL at 320 × 480, touch emulation opened and closed the Skyhawk cowling and map, then switched the yoke side without scrolling the flight panel.

The gameplay checks with GPU drawing suppressed covered reversing and braking, camera changes, route selection, assisted Skyhawk takeoff to 36 ft at 75 kt and manual control, switching to the jet, pause and resume, a guided 174 fpm touchdown, takeover and shutdown. Hardware checks remain open.

## Larger flight controls

Flight controls now offers an optional larger size. The Skyhawk uses taller yoke, brake, rudder and lever targets. The jet enlarges its yoke and pedals and gives thrust more height where room allows. Either aircraft can change the saved size. Toggling it leaves roll sensitivity and other preferences untouched. Reset defaults restores the standard size.

The build and 369 automated tests passed. Chromium compared target dimensions at eight sizes on each aircraft, then passed 620 layout checks with larger controls selected. The sweep includes a 500 × 340 viewport where the first design left just 138 pixels of scene height. The revised layout keeps the controls clear of the forward view. Both aircraft responded to simultaneous yoke and rudder gestures at 320 × 480 and 400 × 320, released on cancellation and restored standard targets on reset.

With GPU draws suppressed, the driving regression exercised shifting, reversing, stopping, camera changes and route selection. The Skyhawk started, took off under assistance and opened the map. The test selected larger controls during flight and took over manually. The jet loaded the saved size, accepted manual input, paused and resumed, landed on guided final at 174 fpm and shut down both engines after takeover. Browser checks used emulated touch.

## Returning to Port Alder

The studio and both hangars skip world-matrix updates for the hidden city. Inside a closed underground garage the exterior can sleep while garage equipment still moves. On re-entry the first visible frame updates the full layer, including changes under static parents.

The production build and all 372 tests passed. Each simulator completed three visits to Port Alder at 390 × 844. A separate software WebGL run captured 36 studio, hangar and return views from 320 × 568 to 1366 × 768. There were no page errors, console errors or HTTP errors in the cycle checks. Input playback with draw calls suppressed covered driving, reverse, braking, a route change, assisted Skyhawk takeoff to 37 ft at 75 kt, switching settings and guided jet touchdown at 175 fpm followed by shutdown.

## Sharing vertices in Port Alder

The painted model builder retains the triangle indices on shapes with normals and still produces flat faces where required. Garage lamps keep independent paint ranges. The mansion now culls indexed furniture by complete triangles and restores them when the camera returns. The offline flight fixture kept every expanded position, normal and color byte across 3,825,015 triangles while saving 103.67 MB of mesh buffers.

The production build and 377 tests passed, including five new regressions for painted geometry, flat normals, large index ranges, room visibility and lamps. All 36 software WebGL captures matched the earlier build pixel for pixel at six sizes from 320 × 568 to 1366 × 768. Chromium returned from Port Alder three times per simulator and retained 104–107 MB less backing storage. Driving playback covered reverse, braking, camera changes and two routes. The Skyhawk took off under assistance to 37 ft at 75 kt and accepted manual control. The jet landed under guidance at 175 fpm and shut down both engines after takeover.

## One-thumb driving

Driving controls offers a saved joystick alongside the default wheel. Each fresh contact starts centered. Slide sideways to steer, up to accelerate or down to brake. Lifting the stick releases its own commands, including when hold is enabled for the pedals. A separate pedal can take over at any point. The stick can still brake after takeover, but it requires a new drag to accelerate again.

Chromium on a manual Integra checked the standard and swapped larger layouts at eight sizes, including 320 × 480 and 400 × 320. The 17 software WebGL screenshots include the setting and a diagonal drag in each layout. Every visible driving target passed the overlap and center hit checks. The smallest measured pedal was 44 CSS pixels wide.

Touch playback restored the setting after reload and checked spring return with both pedal holds on. An off-center grab started at zero. The first diagonal input gave 61% gas with partial steering. A second finger braked to a stop and releasing that brake did not restart the car. A fresh drag reached full throttle, pulled back to a stop, then cancelled successfully. The map held the car, and Reset defaults restored the wheel. The regression steps animation frames while exercising each command so traffic doesn't keep advancing between assertions. Input playback suppresses rasterization. Physical thumb clearance remains unverified.

The production build and 383 tests passed, including gamepad takeover with a fully pressed trigger. The separate wheel, reverse, camera, route and settings checks passed. The Skyhawk took off to 37 ft at 75 kt under assistance. The jet loaded the saved controls, paused and resumed, landed at 175 fpm under guidance and shut down both engines after manual takeover. There were no HTTP errors in the final local playback.

## Independent paint and placement

When two placements shared a flat panel, the second paint and transform replaced the first. The builder now copies external geometry, including flat meshes, and uses internally created boxes, spans and triangles directly. All expanded position, normal and color bytes in the full offline city fixture stayed equal. The focused box and span benchmark fell from 82.11 to 61.00 ms per batch. The complete city built faster in two of three pairs.

The production build and 385 tests passed. All 36 software WebGL captures across six sizes matched the prior build pixel for pixel. Three trips per simulator left the same backing storage as before. The separate input check covered driving, reverse, braking, route selection, Skyhawk takeoff to 36 ft at 75 kt and guided jet touchdown at 175 fpm followed by manual takeover and engine shutdown. The local server recorded no HTTP errors.

## First visit to Port Alder

Drive, Skyhawk and jet now show a brief loading message before building the shared city. Returning to the studio or hangar during that first frame cancels the work. Once loaded, Port Alder remains available immediately on repeat visits. A construction exception opens a recovery dialog with a reload action.

The production build and 388 tests passed. All 96 placement checks passed at 16 sizes in standard and larger swapped layouts. At 320 × 480 there are only 11 pixels between the largest jet yoke and the route strip, so the hands appear as the loading message clears. The 27 software WebGL captures show loading at eight sizes plus a forced texture failure on each simulator. All three pages accepted a fresh entry after reload. Repeated visits used one canvas and stable backing storage on return.

Input playback covered reverse, stopping for the map, route selection, camera changes, Skyhawk assisted takeoff to 36 ft at 75 kt and jet touchdown at 175 fpm under guidance. Both jet engines shut down after takeover. The local server recorded no HTTP errors.

All four pages recovered from a simulated WebGL startup denial and a forced context loss. The single-density Skyhawk captures differed in nine gauge pixels, matching the previous checkpoint pixel for pixel at each stage. At double density the full parked vehicle and Skyhawk screenshots also matched before and after recovery.

## Reading the Skyhawk map

At 320 × 480 the chart previously covered 80% of the flight view. During a ten-frame input check, the plane moved about 49 metres, throttle went from 76% to 100% and the flaps extended to 10° while the map was open. The same check now leaves position, throttle, engine speed and flaps unchanged. The chart shows Flight paused, covers the idle controls when needed and puts destinations beside the map in wider views.

The production build and 390 tests passed. Chromium touch playback checked held rudder and throttle across Escape, new input after release, neutral gamepad recovery, Hide UI, the runway, Harbor Pier and a return to the hangar. The software WebGL checks captured 20 flight map views and 16 road map views. All destination and close-button hit tests passed. Two stylesheet orders produced identical deck, map and settings captures in 30 comparisons.

Separate playback covered reverse, braking, cameras, both road routes, assisted Skyhawk takeoff to 36 ft at 75 kt and manual takeover. The jet landed under guidance at 175 fpm followed by manual engine shutdown. No HTTP errors were recorded. These runs used emulated touch and a simulated controller.

## Manual jet departure

Fly manually used to restart both engines at 21% N1 even when the pilot had switched one or both off. It now respects each switch. For a cold start, stop both engines in the hangar, choose Fly manually and tap Start engines. The parked action starts only the stopped engines. The cockpit shows Starting until both fans are near idle.

The production build and 393 tests passed. Chromium verified the left and right switches separately and exercised a two-engine cold start through rotation using touch alone. The jet held at zero speed under full power with Park set, rotated at 131 kt and climbed to 201 ft at 182 kt with gear up. All 57 size checks passed. Nine software WebGL images show the hangar after cutoff and the stopped jet on the runway at eight sizes.

Separate input playback covered reverse, stopping, both map routes, settings, assisted Skyhawk takeoff to 37 ft at 75 kt and guided jet touchdown at 174 fpm followed by shutdown. The local server recorded no HTTP errors. Hardware touch comfort and performance still require device testing.

## Skyhawk landing practice

Open the Skyhawk map and choose Runway 36 final to start a quarter nautical mile from the threshold at 65 kt with flaps at 20°. The approach leaves the pilot in control. Ease the throttle to idle and raise the nose near 10 ft, brake after touchdown, set Park and stop the engine. Retry final returns to the same approach. Adding at least 75% throttle clears the practice prompts for a go-around.

The production build and 395 tests passed. The approach exposed a wrapped trim label that cost 14 px of runway view at 400 × 320 and a stale map scroll position that hid the approach after rotating the phone. Both are fixed. The browser checked 14 approach layouts plus 668 Skyhawk layout cases with standard and large controls. Touch input at 390 × 844 produced a cockpit landing at 61 kt and 161 ft/min, followed by a complete stop, parking, shutdown, retry and a return to the hangar. The 23 software WebGL captures include the paused chart, flare, touchdown and parked aircraft.

Separate playback checked map pause and travel, reverse and stopping, both road routes, settings, an assisted climb to 36 ft at 75 kt, yoke takeover and a guided jet landing at 175 ft/min followed by manual shutdown. All inputs used Chromium emulation. Physical phone controls and sustained rendering speed still need hardware testing.

## Joystick and gas pedal together

Starting a joystick drag used to cancel the accelerator even with a finger still pressing the pedal. The stick now leaves that pedal in control and shows Gas pedal. When pressure returns to zero, Lift stick prompts a fresh drag before the joystick can supply power. Direct braking still cancels acceleration, and a new drag clears previously latched throttle.

The production build and 397 tests passed. Chromium touch playback held 60% throttle in both contact orders at 390 × 844. The manual Integra retained pedal pressure across eight sizes with standard controls and the same eight with the larger joystick on the right. The 49 software WebGL captures show settings, diagonal steering, active pedal control and release. The driving test also covered hold settings, second-finger braking, cancellation, map braking and a return to the wheel.

Separate playback covered reverse, stopping, both landscape map routes, a Skyhawk climb to 37 ft at 75 kt, camera changes and jet touchdown under guidance at 174 ft/min followed by manual shutdown. No HTTP errors were recorded. The checks used emulated touch. The settings test scrolls the checkbox above the fixed footer before tapping it.

## Shared city graphics

Drive, Skyhawk and the jet now share a saved City graphics setting. Auto reduces supersampling under sustained load and restores detail after a longer period with spare capacity. High keeps the previous city limit and Performance caps rendering at one pixel per CSS pixel. The controls and inspection scenes retain their own resolution.

The production build and 402 tests passed. Emulated 2× Chromium verified changes in both directions, exactly four drawing buffer updates for four automatic steps per scene, saved choices across all three pages, reset and full detail on return to each studio or hangar. The 24 graphics captures cover all six baseline layouts and two render scales in each simulator. A separate 12 captures cover WebGL failure, recovery and restoration. Playback included reversing, braking, map routes, cameras, a Skyhawk climb to 37 ft at 75 kt and a guided jet touchdown at 175 ft/min followed by manual shutdown.

## Progressive manual clutch

Manual cars now accept partial clutch pressure. Hold to disengage, slide up to feed in torque, and lift to return to assist. The button reports pedal pressure and the physical pedal follows it. A separate Q press temporarily overrides touch. A revved launch no longer locks the engine to a shaft turning below idle.

The production build and 404 tests passed, including 25 launches across the Integra, Miata, Mustang, Mini and Carrera. Emulated touch in Chromium verified three simultaneous contacts, half pressure, full release, keyboard override, cancellation, map interruption and the return to assist. The eight rendered launches and one settings view include 320 × 480 and 400 × 320. Separate shifter checks covered 336 combinations of vehicle, gearbox, size, handedness and viewport.

Playback covered reversing, brake hold, camera changes, map routes, a Skyhawk climb to 37 ft at 75 kt, switching simulators and a guided jet touchdown at 175 ft/min before shutting both engines down. No HTTP errors were recorded. Physical clutch ergonomics remain unverified.

## Display cutouts and hidden controls

The four pages share safe-area margins. The header uses the available width after those margins, and dialogs fit between the top and bottom insets. Hide UI now removes the radio and instruments even in short landscape layouts while Show controls stays within reach.

The production build and 404 tests passed. The same 72 states that exposed 200 inset violations now have zero. All three simulators passed live, settings and hidden checks at eight emulated sizes. The separate 80-case header sweep passed across all four entry pages. The 33 WebGL captures include a 320 px phone, portrait and landscape phones, a tablet and desktop. Chromium emulates the browser insets. Hardware behavior remains open.

Playback included reversing, brake holds, two map routes, camera changes, a Skyhawk climb to 36 ft at 75 kt and a guided jet touchdown at 175 ft/min, followed by manual shutdown. No HTTP errors were recorded.

## Return to a painted car

Switching to the Skyhawk and back used to restore the vehicle but erase its custom paint. The previous selection now stays together. Explicit vehicle links can still select factory paint or a new color. The same resolved finish follows the car into garage checkout and its live road snapshot.

The production build and 407 tests passed. Three new tests cover saved selections, explicit links, malformed data and blocked storage. In Chromium the fleet browser’s Cobalt Miata remained blue in the street and studio after a visit to the Skyhawk. A new stock link rendered the red factory finish. The ten software WebGL captures include both finishes and the eight baseline and short-screen sizes. Separate playback checked reversing, braking, map routes, cameras, simulator switching, a Skyhawk climb to 36 ft at 75 kt and a guided jet touchdown at 175 ft/min with manual shutdown. No HTTP errors were recorded.

## Whole drivetrain readings

Short vehicle displays keep complete readings visible. Drivers can swipe the strip or tap Next readings to see all eight values, then return to Speed and Gear. A shorter shifter and single camera row leave the car visible in the 400 × 320 studio.

The production build and 407 tests passed. Chromium checked 162 layout states and captured 36 software WebGL views. Both gearboxes passed touch paging, swipe, wraparound and panel restoration at 320 × 480 and 400 × 320 in all three scenes. Separate playback covered reversing, braking, two routes, cameras, a Skyhawk climb to 36 ft at 75 kt, a guided jet landing at 175 ft/min and manual shutdown. The build server recorded no HTTP errors.

## Preserving active simulator sessions

Tapping the current simulator keeps the session active. A failed full screen request now shows Retry inside its own button. The fleet browser still links to the vehicle studio.

The production build, 407 tests and 80 header layouts passed. Chromium retained manual driving, the flying Skyhawk and manual jet controls through 18 tab taps, 36 simulated denials and 36 successful native retries. The 18 WebGL captures include 320 px, portrait and landscape phones, tablet and desktop sizes. Playback covered braking, reversing, map routes, camera changes, a Skyhawk climb to 37 ft at 75 kt and a guided jet touchdown at 174 ft/min with manual shutdown. The build server recorded no HTTP errors.

## Braking when the driver switches windows

Switching away from Drive applies the brakes and clears held controls. Returning while the map or settings remain open keeps the car stopped. The touch brake shows Held during the interruption.

The production build and 409 automated tests passed. Chromium switched tabs four times and generated trusted focus events. The car stayed at rest from idle, stopped from 6.67 m/s forward and 5.23 m/s in reverse, retained the map hold and required fresh accelerator input. Eight emulated WebGL views show the hold from 320 × 480 through desktop. Separate playback verified braking, routes, camera changes, a Skyhawk climb to 36 ft at 75 kt and a guided jet landing at 174 ft/min followed by manual shutdown. No HTTP errors were recorded.

## Keeping aircraft in position during interruptions

Switching windows holds both aircraft in position and releases active inputs. Returning to the flight discards time away. An open map, a manual jet pause and guided final each retained their state.

The production build, 411 tests and five Chromium tab switches passed. Both manual approaches held altitude and speed through the first frame back. Twelve emulated WebGL views cover the next frames at six sizes from 320 × 568 through desktop. Gameplay checks included driving, braking, camera changes, two routes, a Skyhawk takeoff to 37 ft at 75 kt and a guided jet touchdown at 174 ft/min followed by engine shutdown. The local server recorded no HTTP errors.

## Adjustable reach for steering and pedals

Drivers can move the wheel or joystick and pedals inward together. Both hand layouts adapt to the room left beside the shifter. The saved 32 px distance survived a reload, and Reset defaults returned it to zero.

The build and 412 automated tests passed. A Chromium sweep checked 336 touch layouts and a three-finger clutch, steering and pedal gesture. Eleven emulated screenshots cover settings and two-finger driving from 320 × 480 to desktop. Gameplay checks included road braking and routes, camera changes, a Skyhawk takeoff to 37 ft at 75 kt and a guided jet touchdown at 175 ft/min followed by shutdown. The server logged no HTTP errors.

## Keeping flight controls in view

Keep flight controls visible lets a pilot hide the menus while continuing to use the yoke, pedals, levers and instruments. Show tools restores the menus. The preference follows the pilot between aircraft. Hiding the interface still clears the hangars and remains fully immersive by default.

The production build and 413 automated tests passed. Chromium checked eight sizes per aircraft, both hangars, simulated cutouts, two-finger input and preference reset. Nineteen WebGL screenshots show the results. Replaying driving, camera changes, flight settings and switching included a Skyhawk climb to 36 ft at 75 kt and a guided jet touchdown at 175 ft/min followed by shutdown. The test server recorded no HTTP errors.

## Fewer redraws behind flight dialogs

Flight settings, the Skyhawk map and the jet guide refresh their backdrops at most four times per second between changes. A resize, graphics change or dismissal redraws immediately. Camera changes during manual jet pause retain their normal behavior.

The production build, 415 automated tests, the three city quality checks and the flight dialog counts passed. Chromium submitted about 93% fewer WebGL draw calls behind settings. Twelve rendered views cover 320 px portrait through desktop. Gameplay checks included driving, reversing, braking, settings, cameras, a Skyhawk climb to 36 ft at 75 kt and a guided jet touchdown at 174 ft/min followed by shutdown. There were no HTTP errors.

## Independent tilt calibration in both aircraft

Tilt flight now lets the pilot choose separate 15° to 60° ranges for roll and pitch and reset either neutral position while holding the other. Existing saved angles populate both sliders. Reset defaults returns both to 30°.

The production build, 418 automated tests and twelve emulated flight layouts passed. Chromium checked migration, independent calibration, rotation, touch takeover, simulator switching and reset using simulated motion. Separate gameplay covered road braking, routes and cameras, a Skyhawk climb to 38 ft at 75 kt and a guided jet landing at 174 ft/min followed by engine shutdown. The initial takeoff check exceeded its 200 s wall clock limit on the loaded software renderer. A stepped clock replay completed the same trip. There were no HTTP errors.

## Fewer redraws while parked

A stopped car refreshes the view behind its map or settings at most four times per second when nothing changes in the layout. The driver’s mirrors follow the same rule. All 60 sampled engine updates continued at each stop. Moving cars still drew every frame in this test.

The build and 418 automated tests passed. Chromium checked braking across tab changes, both driving cameras, reverse, route selection, settings, six rendered sizes and the first frame back. The flight replay reached 37 ft at 75 kt in the Skyhawk and a guided jet touchdown at 174 ft/min followed by shutdown. There were no HTTP errors.

## Building painted blocks from a shared box

Port Alder now builds painted blocks and spans from one box template. Six seeded city builds produced matching expanded geometry and paint. Median Node construction CPU time fell from 29.307 to 25.230 s. One revised run was slower under load. The focused part benchmark took about 55% less CPU time.

The production build, 419 automated tests and two Skyhawk city visits passed. Twelve rendered views cover a drive, a return to the studio and re-entry. Browser checks exercised forward and reverse driving, brakes, maps, settings, cameras, a Skyhawk climb to 38 ft at 75 kt and a guided jet landing at 174 ft/min followed by shutdown. There were no HTTP errors.

## Progressive pedals in the engineering panel

The engineering panel now gives proportional brake and throttle control in the studio and Drive. An unrelated release leaves the active pedal alone. The visible controls accept keyboard input, release on interruption and share the main pad’s brake priority.

The production build, 419 automated tests and six rendered studio sizes passed. The browser exercised two fingers, drag, keyboard input, panel closure, cancellation and simulated focus loss. Gameplay included reversing, braking, settings, routes, camera changes, a Skyhawk climb to 38 ft at 75 kt and a guided jet landing at 174 ft/min with shutdown. There were no HTTP errors.

## Hiding vehicle tools during a drive

Hiding vehicle tools now leaves the wheel, transmission, pedals and turn signals in place. Drivers can keep steering or pressing a pedal while closing and reopening the toolbar. The restore button fits above the map on short phones. Hide UI still clears all controls.

The build, 419 automated tests, 29 touch layouts, the desktop mouse check and eight rendered views passed. Driving and flight playback covered braking, reverse, maps, camera changes, settings, a Skyhawk climb to 37 ft at 75 kt and a guided jet landing at 174 ft/min followed by shutdown. There were no HTTP errors.

## Studio inspection with the drawer open

The open engineering panel shares the screen with the live model. On taller phones the camera buttons occupy their own row. Both pedal faces stay inside their housings through full travel.

The build and 419 tests passed. In Chromium the drawer cleared the center of the model in 14 layouts. Eight rendered views and six two-pedal trials passed. The browser reached the advanced time control and restored the instrument strip. Gameplay covered settings, reversing, braking, cameras, routing, a Skyhawk climb to 37 ft at 75 kt and a guided jet touchdown at 174 ft/min followed by shutdown. There were no HTTP errors.

## Keeping the car above the touch controls

The default chase camera now keeps the car above the middle driving buttons on short touch screens. All four affected reference layouts cleared the rear bumper in Chromium. The four larger layouts kept the original lens. Switching to Driver, Hide UI or the studio and back restored the correct projection.

The production build, 421 tests, the manual and automatic control checks and eight rendered views passed. Driving, reverse, braking, settings, routes, a Skyhawk climb to 37 ft at 75 kt, a guided jet landing at 174 ft/min and shutdown completed without HTTP errors.

## Brake protection for the mobile engineering panel

On touch screens the mobile engineering drawer now keeps the live road visible and stops the car, even with an accelerator key held or a latched reverse throttle. Intentional panel pedal pressure remains proportional. Lifting both pedals restores the brake. A wide mouse-only window still has its regular driving controls.

The build, 422 tests, eight rendered views, 14 studio layouts, pedal tests and desktop check passed. Playback included settings, reverse, braking, routes, camera changes, a Skyhawk climb to 37 ft at 75 kt and a guided jet landing at 174 ft/min with shutdown. There were no HTTP errors.

## Independent rudder and yoke on the taxiway

The Skyhawk and jet now honor a centered rudder under a finger even with the yoke banked. Both have an optional Center rudder on touch setting, a live direction and percentage readout and a shared preference. The ground steering assist returns on release.

The production build, 425 tests and 16 rendered two-finger views passed. Playback covered driving, reverse, braking, cameras, settings, a Skyhawk climb to 37 ft at 75 kt, switching to the jet, a guided touchdown at 174 ft/min and shutdown. No HTTP errors were reported.

## Smaller lighting and paint buffers for Port Alder

Port Alder uses 87 MB less memory for resident mesh buffers. Both aircraft and the vehicle retained a single canvas after three visits to the city. Compact shading preserved all triangle positions, indices and the original high-intensity paint values. The median offline build used about half a second more CPU.

The production build, 427 tests, eight rendered comparisons and three round trips per simulator passed. Browser playback included reversing, braking, settings, routes, cameras, a Skyhawk climb to 37 ft at 75 kt and a guided jet touchdown at 174 ft/min with shutdown. No HTTP errors were reported.

## Fine power and trim on short flight sliders

Pilots can now use Fine lever control in Flight control settings. It preserves the existing lever setting on contact and gives short screens enough travel for fine adjustments. Direct slider input is still the default. Both aircraft use the same preference.

The production build, 430 tests, 16 rendered two-finger views and gesture regressions passed. Playback exercised driving, reverse, braking, routes, settings, camera changes, a Skyhawk climb to 38 ft at 75 kt and a guided jet landing at 174 ft/min with shutdown. No HTTP errors were reported.

## Seven steady jet readings on short screens

Bank and fuel are visible on 320 px screens. Jet flight readings keep their positions as the numbers change, including long descent rates and three-digit fan speeds.

The production build, 430 tests, 69 layout checks and eight rendered views passed. Driving, braking, reverse, settings, routes, cameras, a Skyhawk climb to 38 ft at 75 kt, switching aircraft, a guided jet touchdown at 174 ft/min and shutdown completed without HTTP errors.

## Pinch to zoom from the driver and pilot seats

The driver can pinch while steering and use a single drag to look around. Double-tapping the scene restores the forward view and normal zoom in the car, Skyhawk and jet.

The build, 433 tests, 12 rendered cockpit views and chase camera checks passed. Browser playback exercised reverse, braking, routes, settings, a Skyhawk climb to 37 ft at 75 kt, switching aircraft, a guided jet touchdown at 174 ft/min and shutdown. No HTTP errors were reported.

## A clear view of the parked Skyhawk

The Skyhawk now fits between the top actions and camera buttons in the parked Orbit and Side views. Rotating a phone preserves the pilot’s zoom relative to the normal view.

The production build, 436 tests, 114 framing checks and 16 rendered views passed. Playback covered driving, reverse, braking, routes, settings, cameras, a Skyhawk climb to 37 ft at 75 kt, a guided jet touchdown at 174 ft/min and shutdown. No HTTP errors were reported.

## Engine readings on small flight decks

The Skyhawk shows remaining fuel and hourly consumption together on small screens. Short landscape jet hangars now show fan speed, core speed, temperature, fuel flow and thrust for both engines.

The production build, 436 tests, 140 engine-display checks and 18 rendered views passed. Browser playback covered driving, reverse, braking, settings, routes, cameras, a Skyhawk climb to 38 ft at 75 kt, a guided jet landing at 174 ft/min and shutdown. No HTTP errors were reported.

## Pause and resume a Skyhawk flight

Pause and Resume hold the Skyhawk while the pilot looks around or opens a menu. A short final stayed at 126 ft and 65 kt across the chart, flight settings, hidden controls and switching browser tabs. The descent continued to 124 ft after Resume. A rudder drag and held W required fresh input.

The production build, 436 tests and eight paused views passed. Playback covered driving, reverse, braking, settings, routes, cameras, a Skyhawk climb to 37 ft at 75 kt, a guided jet landing at 174 ft/min and shutdown. No HTTP errors were reported.

## Release accelerator input when switching the engine off

Stop engine now cancels live and held accelerator input, including an interrupted startup. A fresh press at the same power works even when it arrives before the next frame. Steering and braking remain available.

The production build, 439 tests and eight ignition views passed. Browser playback covered driving, reverse, braking, settings, cameras, routes, a Skyhawk climb to 38 ft at 75 kt, a guided jet landing at 174 ft/min and shutdown. No HTTP errors were reported.

## Keep flight commands out of focused sliders

The jet and Skyhawk now share a keyboard focus check. Arrow keys adjust the focused slider without steering or changing pitch. Space no longer puts the jet hangar into a hidden pause.

The production build, 440 tests, keyboard checks and 16 rendered views passed. Browser playback covered driving, reverse, braking, settings, cameras, routes, a Skyhawk climb to 38 ft at 75 kt, a guided jet landing at 174 ft/min and shutdown. No HTTP errors were reported.

## Keep the jet’s flight settings steady while paused

Pausing the jet now protects flight settings, engine switches and guidance while leaving camera controls available. Fixed keyboard focus after Take controls so Space can pause flight without toggling Park.

The production build, 440 tests and eight views of a paused final passed. Browser playback covered driving, reverse, braking, settings, cameras, routes, a Skyhawk climb to 37 ft at 75 kt, a guided jet landing at 174 ft/min and shutdown. No HTTP errors were reported.

## Adjust the jet yoke and rudder’s distance from the edges

Added saved jet control spacing, a shared margin slider and automatic limits for both hands and seat selectors. Full-panel controls still obscure much of the runway in short landscape. The next flight layout must measure world visibility in addition to control bounds.

The production build, 442 tests, 390 placement checks, road control checks and eight cockpit views with simultaneous yoke and rudder passed. Browser playback covered driving, reverse, braking, settings, cameras, routes, a Skyhawk climb to 37 ft at 75 kt, a guided jet landing at 174 ft/min and shutdown. No HTTP errors were reported.

## Frame the parked jet between hangar controls

Both hangars now share measurement and camera adjustment code. The parked jet stays clear of the action and camera rows and manual zoom survives rotation. The production build, 443 tests, 179 layout checks and eight rendered jet hangar views passed.

Browser playback covered driving, reverse, braking, settings, cameras, routes, a Skyhawk climb to 37 ft at 75 kt, a guided jet landing at 174 ft/min and shutdown. No HTTP errors were reported.

## Let the paused jet rest between camera changes

Pausing the jet now stops idle redraws while keeping the camera and scene controls responsive. Both aircraft can finish a pending change in lighting or weather without resuming the flight. The production build, 445 tests and eight paused runway views passed. There were no WebGL draws during 60 unchanged frames.

Browser playback covered driving, reverse, braking, settings, cameras, routes, a Skyhawk climb to 37 ft at 75 kt, a guided jet landing at 174 ft/min and shutdown. No HTTP errors were reported.

## Keep the runway clear and group both aircraft together

Both aircraft open into a full-screen world when flying. Secondary controls live in the flight and camera menus. The Aircraft selector groups the Cessna 172S Skyhawk and the Alder Air 738. At 400 × 320 with enlarged, swapped controls, the clear area rose from 14.4% to 72.1% on the jet and from 21.7% to 69.4% on the Skyhawk.

The production build, 445 tests, 260 layout checks and 16 rendered multi-touch views passed. Menu checks included both directions of switching, pausing, changing camera and releasing a held rudder on a panel change. Touch Chromium playback covered driving, reversing, braking, routes, settings, a Skyhawk climb to 37 ft at 75 kt, a guided jet landing at 174 ft/min and shutdown. There were no HTTP errors. Physical phones remain unverified.

## Make the road visible with the driving controls active

Driving now defaults to a clear road view with the camera, engine switch, speed and gear at the top. The menu opens the complete vehicle tools. The 400 × 320 view more than doubled its unobstructed area on both transmissions. A held accelerator remained at 87% while switching panels and returned to zero when released.

The production build, 445 tests, 74 layout checks, eight rendered views and directions at eight sizes passed. Touch Chromium playback covered starting, driving, braking, reversing, routes, settings, cameras, a Skyhawk climb to 38 ft at 75 kt, a guided jet landing at 174 ft/min and shutdown. There were no HTTP errors.

## Offer an unobstructed forward camera

Both aircraft now have a Nose camera that keeps the runway in view without the propeller, dashboard or window pillars. It uses the existing camera gestures and follows the airframe through turns. The production build, 447 tests, 260 layout checks, both camera selectors and 16 rendered two-finger views passed.

Touch Chromium playback covered starting, driving, reversing, braking, route guidance, settings, switching cameras, a Skyhawk climb to 37 ft at 75 kt, an aircraft switch, a guided jet landing at 174 ft/min and shutdown. There were no HTTP errors.

## Change flaps and pitch trim without covering the approach

Tap the compact flight instruments to extend or retract flaps and trim the nose. The menu stays open for repeated changes and closes on pause. The first approach screenshot revealed a low-contrast Skyhawk readout. The adjusted strip inherits the bright instrument type and a regression check now verifies its computed color and weight. The production build, 447 tests and 260 pairs of layout checks passed. All 16 rendered views preserved active yoke and rudder input during adjustments. Touch taps separately verified that changes survived closing and reopening the controls.

Touch Chromium playback covered driving, reversing, braking, cameras, settings, routes, a Skyhawk climb to 37 ft at 75 kt, a guided jet landing at 174 ft/min and shutdown. There were no HTTP errors.

## Hold the simulation while choosing an aircraft

The aircraft selector pauses both flights and brakes the active car. Its heading shows what is being held, and closing it preserves an earlier manual pause. The production build, 447 tests, 24 selector layouts and 12 rendered views passed.

Touch Chromium playback covered reverse, braking, routes, camera and control changes, a Skyhawk climb to 38 ft at 75 kt, an aircraft switch, a guided jet landing at 174 ft/min and shutdown. The climb and approach held while the selector was open and continued after dismissal. There were no HTTP errors.

## Land and park the Skyhawk from the compact view

The Skyhawk now guides the pilot through the flare and braking using the power control area. Both aircraft withhold the rotation prompt during a low-power rollout. The production build, 449 tests and 13 rendered views passed. The touch run landed at 151 ft/min, stopped, parked, shut down, retried the approach and returned to the hangar.

Touch Chromium playback also covered reversing, braking, road routes, camera changes, settings, a Skyhawk climb to 38 ft at 75 kt, an aircraft switch and a guided jet landing at 174 ft/min followed by shutdown. There were no HTTP errors.

## Show the two aircraft together in one chooser

The shared Aircraft chooser now shows both simulator models and identifies the current aircraft. The initial 568 × 320 jet dialog overflowed by 9 px. Tighter spacing on short displays and a width check inside the dialog resolved the issue. The production build, 449 tests, 45 chooser layouts including simulated insets, and 12 WebGL views passed.

Touch Chromium playback covered reverse, braking, camera changes, routes, settings, a Skyhawk climb to 37 ft at 75 kt, switching to the jet, a guided landing at 174 ft/min and shutdown. There were no HTTP errors.

## Show all four approach lights on short screens

The glide path lamps were disappearing in daylight on small screens. The revised shader passed all 72 signal checks at short-final distance. The production build, 449 tests and 14 city captures passed, including a 400 × 320 night approach and a 151 ft/min Skyhawk touchdown followed by parking and shutdown.

Touch Chromium playback covered driving, reversing, braking, routes, cameras, settings, a Skyhawk climb to 37 ft at 75 kt, switching aircraft, a guided jet landing at 174 ft/min and shutdown. There were no HTTP errors.

## Start both aircraft over Port Alder from the city

Selecting the jet from the city goes directly to Chase over Port Alder. Both aircraft retain hangar access. The production build, 449 tests, 260 flight layouts, 45 chooser checks and 16 rendered views passed. The images revealed that banking can put the tail under the controls on short screens.

Touch Chromium playback covered the Skyhawk climb to 37 ft at 75 kt, switching directly to the jet at 1,575 ft and 188 kt, returning to the runway, a guided jet landing at 174 ft/min and shutdown. It also covered driving, reverse, braking, settings, cameras and routes. There were no HTTP errors.

## Brake the jet from the compact controls

The landing gear row now switches to Spoilers and Rev after touchdown, then Park and Stow at walking speed. Taking control in Nose preserves the pilot’s view. A touch run took over during the flare at 4 ft, touched down, deployed both devices, canceled reverse at 55 kt, stopped, parked and stowed the spoilers. The production build, 449 tests, 16 moving and stationary layouts and nine rendered views passed.

Separate Chromium playback covered driving, reversing, braking, settings, routes, cameras, a Skyhawk climb to 38 ft at 75 kt, direct city transfer, a guided jet touchdown at 174 ft/min and shutdown. There were no HTTP errors.

## Choose either aircraft from the driving map

The driving map now offers both aircraft, in this tab or a second one. Opening the jet separately kept the map open. Opening the Skyhawk in the same tab moved directly into flight. A browser harness issue that tried to install the test gamepad twice in the new tab was corrected before rerunning. The production build, 449 tests, eight map layouts, 45 chooser layouts and ten rendered views passed.

Touch Chromium playback confirmed that dismissing the chooser alone kept the brake applied with the accelerator held. It also covered reverse, routes, cameras, settings, a Skyhawk climb to 37 ft at 75 kt, switching to the jet, a guided landing at 174 ft/min and shutdown. There were no HTTP errors.

## Keep the aircraft above the Chase controls

The previous 400 × 320 Chase captures showed the tail beneath the controls. The new rear view keeps the wings and tail above the controls on both aircraft and shows more skyline in the Skyhawk. The production build and 451 tests passed, including the bank and rotation checks. Chromium exercised 260 layouts and captured 16 views with the yoke and rudder held together.

Touch playback covered startup, reverse, braking, routes, settings, cameras, a Skyhawk climb to 38 ft at 75 kt, the transfer to the 738, guided landing at 174 ft/min and shutdown. There were no HTTP errors.

## Hold the last flight frame under a dialog

A stationary flight under the chooser, guide, settings or map now reuses its last frame. Both aircraft redrew on changes and resumed immediately. The production build, 451 tests, the controlled before and after runs and 16 settings captures passed. Repeating the original 400 × 320 runway exercise with larger controls left 71.7% of the jet screen and 69.1% of the Skyhawk screen clear of interface rectangles.

Touch Chromium also covered driving, reverse, braking, settings, routes, cameras, a Skyhawk climb to 37 ft at 75 kt and a switch to the jet for a guided landing at 174 ft/min and shutdown. There were no HTTP errors.

## Keep the compact controls when hiding flight tools

Hide UI with Keep flight controls visible no longer replaces the compact controls with a full panel. The eye restores the tools. Both aircraft retained their yoke element and full-height view. The production build, 451 tests, 260 compact layouts with and without the adjustment strip, 16 captures with simultaneous inputs and the independent Full panel checks passed.

Touch playback covered startup, camera and settings changes, routes, reverse, braking, a Skyhawk climb to 38 ft at 75 kt and a switch to the jet for a guided landing at 174 ft/min and shutdown. There were no HTTP errors.

## Smaller regression builds and deterministic traffic timing

The original and updated runners passed the same 451 cases. One run missed the initial aircraft announcement in the old 1.2 s polling window, then passed in isolation. The revised test keeps message delivery asynchronous, uses a bounded number of event loop turns and advances the vehicle clocks explicitly. Three focused checks and the full 451 tests passed. A separate concurrent check confirmed that test filtering, failure codes, original TypeScript line numbers and temporary file cleanup all work.

The new README covers local startup and both city flyovers. All six local links returned the expected site entries. A clean install using the project cache and a production build passed. Three builds put the same shared stylesheet links in different orders. Chromium produced identical results in all 260 compact layout and adjustment cases. The packaged site uses the order tested through the complete flight and driving journeys.

## Build Port Alder in stages on the first visit

Drive and both aircraft now let the browser handle input between stages of a first visit. Leaving during estate construction discarded unfinished work without extra traffic downloads or lingering storage listeners. Each scene then reopened, completed all ten stages and returned on the next visit in one frame. The production build, 454 tests, geometry comparison, 96 layouts at two loading phases, 33 software WebGL captures and error recovery passed.

The first flight replay mixed an older synthetic timestamp with a later native frame after the long load. After correcting the test clock, touch Chromium covered reverse, braking, settings, cameras, routes, a Skyhawk climb to 38 ft at 75 kt, the switch to the 738, touchdown at 174 ft/min and shutdown. No script, console or HTTP failures remained. No physical phones were tested.

## Show Port Alder and a direct exit during construction

A full-screen view over Crown Center replaces the blank background and inactive controls during the first build. Back to hangar or Back to studio and Escape return to the previous scene. Cancellation at Estate released the temporary listeners in all three modes, each restart finished, and each warm visit drew on the next frame. The production build, 454 tests, 192 phase and layout checks, 57 captures and three forced failures with recovery passed.

Touch Chromium exercised startup, driving, reverse, brakes, settings, route changes, cameras, the Skyhawk climb to 38 ft at 75 kt and the switch to the 738 for a guided landing at 174 ft/min and shutdown. Both cockpits retained a clear horizon while the pilot operated the yoke and rudder together. No HTTP or console errors were reported. These were emulated devices and software WebGL.

## Build consecutive painted boxes in a shared set of buffers

Consecutive painted boxes now share intermediate buffers. The city retained the same triangle data. Seven of the eight street captures matched byte for byte, and two pixels differed near a vehicle at 768 × 1024. Repeating the original build also produced a small difference at 320 × 568. The cause is unresolved. The production build, 455 tests and 24 software WebGL captures passed.

Touch Chromium covered reverse, braking, camera and settings changes, routes, a Skyhawk climb to 38 ft at 75 kt, the switch to the 738 and touchdown at 174 ft/min with shutdown. Both aircraft responded to simultaneous yoke and rudder input. No HTTP or console errors were reported. The tests used browser emulation.

## Remember the runway camera across aircraft

Both hangars now offer Auto, Nose, Cockpit and Chase for the next manual runway start. The setting survives reload and aircraft changes. The 738 had no Flight control settings button in its hangar. Adding it made the shared setting reachable before boarding. Guided, assisted and city views kept their own cameras.

The production build and 457 tests passed. Touch Chromium checked 65 hangar frames and 26 captures from 320 px phones through desktop, including simultaneous yoke and rudder input on both aircraft. The driving and flight check covered reverse, braking, routes, settings, camera changes, a Skyhawk climb to 38 ft at 75 kt, switching to the 738, touchdown at 174 ft/min and shutdown. No console or HTTP errors appeared. These were emulated devices.

## Expand the 738 hangar on short phones

In the 738 hangar the 400 × 320 view now leaves 141 px clear for the aircraft, up from 55. Both switches and thrust are always available. Gauges shows the detailed engine readings. The first extended sweep exposed 53 px of scrolling at 320 × 320. The shorter layout now fits all eight readings at that size.

The production build, 457 tests, 77 engine layouts, 65 camera checks and 18 software WebGL captures passed. Touch Chromium also exercised startup, reverse, braking, route and camera changes, settings, enlarged and swapped controls, a Skyhawk climb to 38 ft at 75 kt, aircraft switching, 738 touchdown at 174 ft/min and shutdown. No console or HTTP errors appeared. Phone tests used emulation.

## Open up the Skyhawk hangar

The parked Skyhawk at 400 × 320 now has 141 px of usable height, up from 64. The Controls button opens the whole deck and turning on tilt or a gamepad also opens it. A test exposed a small shift in the throttle as RPM reached four digits. The final layout keeps it still.

The production build, 457 tests, 70 engine layouts, 114 Skyhawk and 65 jet camera checks and 25 captures passed. Touch Chromium covered centering, simultaneous yoke and lever drags, settings, simulated tilt and gamepad, startup, reverse, braking, routes, a Skyhawk climb to 38 ft at 75 kt, aircraft switching, 738 touchdown at 174 ft/min and shutdown. No console or HTTP errors were observed. Tests used browser emulation.

## Keep thrust and cutaway controls in reach

An off-center touch with Fine lever control enabled moved the hangar thrust lever from 31% to 68% before dragging. It now stays at 31%. A 24 px drag in the 400 × 320 and 320 × 480 tests produced 41% in the hangar and cutaway and returning the finger restored 31%. Thrust, fuel and animation controls fit on the screen. The new picker exposes all seven stages with live readings in Details.

The production build, 457 tests, 67 cutaway layouts and 33 captures passed. Touch Chromium also covered direct sliders, keyboard steps, rotation, simultaneous yoke and lever inputs, reverse, braking, camera and route changes, settings, a Skyhawk climb to 39 ft at 75 kt, switching to the 738, touchdown at 174 ft/min and shutdown. The checks reported no console or HTTP errors. Hardware testing remains open.

## Restart the Skyhawk after mixture cutoff

With mixture cut off in the hangar, Flight view offered a disabled Mixture low button and no mixture lever. The new Set full rich action restores the mixture, leaving the engine stopped until the pilot taps Start engine. The touch check kept throttle at 26% and Park on, confirmed running RPM and repeated recovery on the full panel.

The production build, 459 tests, eight captures, slider keyboard and engine controls checks passed. Touch Chromium covered reverse, braking, routes, settings, camera changes, a Skyhawk climb to 38 ft at 75 kt, switching to the 738, touchdown at 174 ft/min and shutdown. No console or HTTP errors appeared. These tests used emulated devices.

## Keep the Skyhawk and parking brake in view after resizing

The Skyhawk shrank abruptly when a phone or tablet reached 581 px tall. The folded controls now cover those screen sizes and the expanded panel keeps Park inside the screen. In touch Chromium, 136 aircraft framing checks, 89 control layouts and 21 additional large-control cases passed. A fresh manual 738 start left 73.5% of a 400 × 320 viewport clear of controls in Cockpit and Nose, with no controls across the central horizon. Switching to the Cessna 172S through Aircraft opened its hangar.

The production build, 459 tests, 47 captures and the large flight controls sweep passed. Browser play covered reversing, braking, routes, settings, changing cameras, a Skyhawk climb to 38 ft at 75 kt, the 738 transfer, touchdown at 174 ft/min and shutdown. No console or HTTP errors appeared. These tests used emulated touch and software rendering.

## Keep city loading interruptible inside downtown blocks and the estate

The city can now check for input sooner while building downtown lobbies, the pool deck, the sky lounge and Lake Alder. In six paired Chromium samples the median longest step fell 26.3%, while median total construction time increased 6.8%. Drive, the Skyhawk and the 738 each canceled at Estate without leaving extra traffic requests or storage listeners, then opened normally and returned on the next visit in one frame.

The production build, 461 tests and the full geometry comparison passed. Touch Chromium covered reverse, braking, camera and settings changes, routes, a Skyhawk climb to 38 ft at 75 kt, switching to the 738, touchdown at 174 ft/min and shutdown. Eight Chase captures with simultaneous yoke and rudder input kept the central horizon clear. No HTTP or console errors were reported. Tests used emulation.

## Write painted city parts directly into the finished mesh

Painted city objects now skip unused texture data and write their colors into the finished mesh. Median city construction time fell from 12.17 to 9.46 seconds in four paired Chromium runs excluding rendering. On the first comparison two street captures differed by 34 and two pixels. Repeats of unchanged builds reproduced both differences, including the red and blue responder light changing sides. After adjusting the test clock, all eight pairs matched pixel for pixel.

The production build, 463 tests and geometry comparison passed. Emulated Chromium touch covered reverse, braking, cameras, settings, routing, a Skyhawk climb to 38 ft at 75 kt, switching to the 738, touchdown at 174 ft/min and shutdown. Eight full WebGL runway captures kept the horizon clear under simultaneous yoke and rudder input. No HTTP or console errors were reported.

## Keep Back active through the first city draw

A tap at the visible Back button during the first draw could open the simulator menu underneath. Port Alder now keeps that button active while the browser delivers input. Emulated Chromium sent real-time taps during the first city render from Drive, the Skyhawk and the 738. All returned to their starting screen. A held 738 press also stayed on Back through four animation frames. The first render can still delay input.

The production build and 467 tests passed. The loading dialog fit 192 combinations of layout, simulator, progress state and control settings. Full WebGL checks covered the loading screen, recovery from a texture failure, the 738 cockpit and Nose camera at 400 × 320 and switching to the Skyhawk. Touch gameplay included reverse, braking, cameras, settings, routes, climbing to 39 ft at 75 kt in the Skyhawk, switching to the 738, touchdown at 174 ft/min and shutdown. No HTTP or console errors were reported. These are emulation results.

## Prepare Port Alder materials before the first draw

Drive and both aircraft now prepare visible shaders and batch texture uploads before the first city draw. In three alternating pairs on the same host, the median longest 738 first view callback fell from 1,946 to 608 ms. This came with 236 ms more work in that phase. The dialog now waits through consecutive callbacks that arrive before a queued touch. Three held presses and a separate fully rendered 738 tap returned to the hangar.

The production build and 472 tests passed. In each simulator the browser left during construction and again during texture uploads, returned and revisited the completed city. The 24 WebGL captures cover eight layouts from 320 px to desktop. Touch gameplay covered reverse, braking, camera and settings changes, routes, climbing to 39 ft at 75 kt in the Skyhawk, switching to the 738, touchdown at 174 ft/min and shutdown. No console or HTTP errors appeared in these final checks. These are emulation results. GitHub write access to the development branch is working again.

## Keep the Skyhawk yoke on the same side in both flight layouts

Skyhawk pilots can now save their own edge distance. A layout check found that switching to Full panel moved the yoke to the opposite side of the throttle. Both aircraft now keep it on the side selected in Flight control settings. The larger controls account for the home indicator on short screens.

The production build, 473 tests and 608 spacing checks passed. Touch Chromium captured 16 three-finger combinations of yoke, rudder and power plus eight cockpit views. In a separate short final the Skyhawk touched down at 130 ft/min, stopped, shut down and retried. The driving and flight checks covered reverse, braking, cameras, settings, routes, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. No console or HTTP errors appeared in the final runs. These results come from browser emulation.

## Let gravity start a car rolling in Neutral

The last gear used to keep a stopped car in Neutral from rolling downhill when gravity pulled the other way. The car now changes direction at rest. On Ridge Highway, the Integra rolled 2.17 m downhill from either orientation. The opposing gear stayed locked out until braking brought the wheels to rest.

The production build and 475 tests passed. Chromium produced 16 WebGL captures of the hill and the 738 cockpit across eight sizes. Touch checks covered shifting, reverse, progressive braking, settings, cameras, routes, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. No console or HTTP errors appeared in the final runs. These are emulated inputs.

## Clear the runway in Full panel on short screens

Both aircraft now keep the camera and seat choices behind the camera button in Full panel at heights up to 580 px. At 400 × 320, the share of the entire screen showing the 3D cockpit rose from 15.5% to 29.3% on the 738 and from 21.7% to 39.3% on the Skyhawk. Flight view remains the default. The cabin seat selector no longer moves a large yoke when the requested edge distance is 64 px.

The production build and 475 tests passed. Touch Chromium checked 71 layouts per aircraft, 390 jet control placements, focus, camera selection, rotation, hidden tools, simultaneous yoke and rudder input and 27 rendered views. Gameplay included reverse, braking, cameras, settings, routes, a Skyhawk climb to 39 ft at 75 kt, switching aircraft, a 738 touchdown at 174 ft/min and shutdown. The final emulated runs recorded no console or HTTP errors.

## Enlarge the runway in wide cockpit views

The forward cockpit camera now brings the runway closer on wide screens. At 400 × 320 in Full panel the focal length in pixels grew by 51% for the 738 and 66% for the Skyhawk. The level horizon stayed in the same place. The flight deck, engine inspection, passenger seats, nose view and manual zoom remain available.

The production build and 477 tests passed. Chromium measured and captured 32 cockpit views and exercised manual zoom and reset. A Skyhawk short final ended in a 154 ft/min touchdown, stop, shutdown and retry. Touch gameplay covered reversing, braking, camera changes, settings, routes, a Skyhawk climb to 39 ft at 75 kt, transfer to the jet, touchdown at 174 ft/min and shutdown. The final emulated runs recorded no console or HTTP errors.

## Manual hill starts in first and reverse

Pressing the manual clutch on a slope now lets the car roll downhill. Applying power and releasing the pedal brings the wheels through a stop before driving uphill. The gearbox input turns backward during rollback and the shifter blocks opposing gear changes at speed.

The production build and 479 tests passed. Tests covered all five manual gearboxes in both directions plus brake hold at 30, 60 and 120 Hz. Chromium reproduced the previous standstill, then verified two uphill starts, Neutral coasting, simultaneous steering and pedals in eight layouts, keyboard override and touch cancellation. The 15 captures come from emulated viewports. Touch gameplay covered reversing, braking, routes, cameras, settings, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors.

## Show the direction of travel during rollback

The speedometer now shows Forward or Backward while coasting in Neutral or rolling against the selected gear. First and reverse stayed visible throughout both hill starts. Gear changes and clutch contact now update between routine speed samples.

The production build and 481 tests passed. Touch Chromium verified both hill starts, coasting in both directions, the Driver instrument texture, 23 captures, road and expanded panel layout, and keyboard and touch clutch operation. Gameplay covered reversing, braking, routes, cameras, settings, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. These are emulated screens.

## Shift gears with a pedal held

A second finger can now change gears while braking or holding the clutch. A continuous clutch press survived an upshift and a downshift. Steering remained active while operating turn signals, hazards, the horn and the compact camera switch. A cancelled touch or a drag away and back produced no shift. Single taps, mouse clicks, Enter and Space each produced one upshift.

The production build and 481 tests passed. Chromium exercised eight emulated touch layouts with screenshots, 74 road layout checks, clutch pressure, keyboard takeover, both uphill starts, reversing, braking, routes, cameras, settings, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors.

## Change flaps and trim while steering

The flight deck now accepts button taps while other fingers steer and brake. Both aircraft kept bank and rudder input through a complete flap and trim adjustment cycle. On the jet the wheel brake stayed fully applied when the pilot deployed spoilers and reverse, cancelled reverse at 55 kt and parked after stopping.

The production build and 481 tests passed. Chromium captured 16 emulated views, tested expanded controls, switched between both aircraft and landed the Skyhawk at 130 ft/min before braking, shutdown and retry. Other gameplay covered reversing, driving routes, cameras, settings, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors.

## Change views while steering

A third finger can open the camera picker, switch to Nose, glance around the cockpit or select a passenger seat without releasing the yoke or rudder. Both aircraft retained steering in 20 tested layouts. Six checks also confirmed the actual camera turned to the side and returned to the forward heading.

The production build and 481 tests passed. Chromium captured 22 views, checked both expanded decks at 71 sizes each and exercised drag, pinch and reset. Touch gameplay covered reversing, braking, routes, cameras, settings, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final emulated runs logged no console or HTTP errors.

## Keep failed jet approaches ready to retry

After a failed approach, the 738 keeps the reason and Try again in view, including after pressing Space. The stopped scene no longer redraws on every animation frame. Across 60 callbacks, WebGL calls fell from 23,021 to zero. All eight emulated sizes kept the retry button reachable and the next approach descended normally.

The production build, 481 tests, pause, covered views and rollout checks passed. Chromium recorded eight retry views and exercised reversing, braking, routes, cameras, settings, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final emulated runs logged no console or HTTP errors.

## Lower the 738 cockpit window sills

From the 738 captain’s seat, the side presets now show the horizon and nearby ground. The side window openings follow the sill while retaining the pillars and lower wall. The eye position and forward projection are unchanged.

The production build and 483 tests passed. Chromium captured 20 views, including both sides at eight sizes and a city flyover. Checks covered the forward lens, drag, pinch, reset, reversing, braking, routes, settings, a Skyhawk climb to 39 ft at 75 kt, switching to the 738, touchdown at 174 ft/min and shutdown. The final emulated runs logged no console or HTTP errors.

## Use the ignition with a pedal down

Drivers can start or stop the engine with a second finger while holding a pedal. Brake pressure held at 100% through both actions. Switching off cleared the accelerator and moving the original finger did not restart the engine.

The production build and 483 tests passed. Chromium captured 16 views and tested 74 manual and automatic layouts. Playback included reversing, braking, routes, settings, camera changes, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final emulated runs logged no console or HTTP errors.

## Start an automatic uphill against rollback

With the engine running in Drive or Reverse, a steep grade can overcome idle creep. The gear selection stays in place, the turbine spins backwards and applying power can take the car back uphill. All 12 automatic drivetrains passed both directions in the simulation tests.

The production build and 484 tests passed. Chromium captured 16 views of rollback on Ridge Highway and checked manual and Neutral runs. Playback included reversing, braking, routes, settings, camera changes, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final emulated runs logged no console or HTTP errors.

## Start aircraft while pressing the wheel brakes

A second touch now starts the Skyhawk and 738 with the wheel brakes held. The Skyhawk also shuts down from the flight menu with the original pedal contact still down. Both layouts keep the existing startup checks.

The production build and 484 tests passed. Chromium captured 20 views and checked jet spool-up, departure and Skyhawk mixture recovery. Playback covered reversing, braking, routes, settings, camera changes, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final emulated runs logged no console or HTTP errors.

## Open tools from an active driving gesture

The city map and driving settings now respond to a second finger with the pedal down. Both clear the gas and apply the brakes. Switching between Vehicle tools and Road view keeps steering active. Opening the flight map with a second finger clears the Skyhawk rudder and pauses the aircraft.

The production build and 484 tests passed. Chromium captured eight road menus and checked live steering, gas and rudder contacts. Gameplay included reversing, braking, directions, settings, camera changes, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final emulated runs logged no console or HTTP errors.

## Keep driving controls when hiding tools

Keep driving controls visible is a saved option in Driving controls. Hide UI then leaves the essentials in place while hiding the surrounding menus. At 400 × 320 it increased the unobstructed share of the screen by 9.8 percentage points. Returning to the tools preserved both steering and braking in all eight captured layouts.

The production build and 485 tests passed. Chromium checked both transmissions, simulated cutouts, route guidance and hiding the flight tools. Playback covered reversing, braking, settings, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final emulated runs logged no console or HTTP errors.

## Read both jet engines during startup

Pilots can follow a cold start from core rotation through fan acceleration in the compact flight view. Starting shows both N2 values first, then both N1 values. The same space returns to Release park at idle.

The production build and 486 tests passed. Chromium captured 11 views and checked cold starts, braking and jet departure. Playback covered reversing, braking, settings, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final emulated runs logged no console or HTTP errors.

## Use the whole height of the larger flight power control

Larger flight controls now gives the Skyhawk throttle and 738 thrust controls a 44 px touch area in Flight view. The surrounding card, default layout and fine lever option keep their existing size. In both aircraft, a fourth touch selected Nose without releasing power, the yoke or the rudder.

The production build and 486 tests passed. Chromium captured 16 views and tested direct and relative levers. Playback covered reversing, braking, routes, settings, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final emulated runs logged no console or HTTP errors.

## Walk away from a braked car without losing the street

Walk and Back to car accept a second touch without lifting the brake or walking finger. The car stays braked on foot. The scene applies the new canvas size when it can draw a replacement frame.

The production build and 486 tests passed. Chromium captured 16 transition frames and checked normal browser scheduling, the speed restriction, brake pressure and fresh input on return. Playback covered reversing, braking, routes, settings, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final emulated runs logged no console or HTTP errors.

## Reuse matching triangle lists in Port Alder

Port Alder now shares matching static triangle lists within a single city. The offline fixture saved 5,202,192 B while preserving every expanded triangle. Dynamic room visibility still has its own writable index data.

The production build and 487 tests passed. Chromium checked eight rendered city views and three visits to the city from the vehicle studio. Gameplay included reversing, braking, routes, settings, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final emulated runs logged no console or HTTP errors.

## Walk and use nearby actions without covering the conversation

The simulator panel toggle stays in the header on foot. At the coffee shop the walking arrows and conversation remain reachable together, including at 320 × 480 and 400 × 320. The driver can still return to the car while holding the walking control.

The production build and 487 tests passed. Emulated Chromium captured eight street views and checked the walking controls, road controls, map, camera and settings. Playback included reversing, braking, routes, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final emulated runs logged no console or HTTP errors.

## Park on a hill without holding the pedal

Tap the circled P at a stop to park. The red indicator stays on through engine start, a transmission change or a walk outside. Releasing it with the accelerator already down requires a fresh gas press. Grip still limits how steep a slope the brake can hold.

The production build and 489 tests passed. Scripts checked every automatic and all five manual models, the 12% Ridge Highway slope in both directions and 16 parking views in emulated Chromium. Playback covered reversing, braking, routes, settings, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors.

## Hold the first city view and let an unpowered automatic roll

An automatic stays still while the first street view loads. Once the driver has control, gravity can move the car downhill in Drive or Reverse even with the engine off. The driver can stop it, park it or start the engine and pull away uphill.

The production build and 492 tests passed. The city entry tests checked release, cancellation and failed loading. The emulated Chromium checks covered 16 slope views, reversing, braking, routes, settings, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors.

## Restore flight tools and pause with both hands on the controls

Pilots can restore the flight tools while steering with two hands. Pause and Resume accept the third touch on the full panel in both aircraft. Restoring tools preserves deflection. Pausing clears it and requires fresh input.

The production build and 492 tests passed. Chromium captured 32 emulated views across eight sizes, both aircraft and both layouts. Playback included reversing, braking, routes, settings, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Keep the road in view on climbs and descents

The chase camera follows the road on hills. It tilts at the start of a climb without changing the driver's zoom and eases back as the road levels out.

The production build and 494 tests passed. The Chromium checks covered 16 emulated hill views, level roads with automatic and manual transmissions, camera switching and repeated frames. Gameplay included reversing, braking, route and settings controls, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Stop walking when the city map opens

The pedestrian stops when the map opens. Holding a walking arrow, typing a movement key or pressing the return shortcut behind the map no longer moves the player or sends them back to the car. Close the map and make a fresh input to continue.

The production build and 495 tests passed. Chromium checks covered eight emulated map sizes, leaving the vehicle, returning, reversing, braking, settings, route and camera changes, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Spend less CPU time on Port Alder tile bounds

Port Alder calculates the box around each group of scenery directly from the stored transforms. This cut the median CPU time for the box calculation by 85.5% in the isolated test. Every box matched the reference.

The production build and 496 tests passed. Chromium covered eight emulated view sizes, reversing, braking, settings, routes, camera changes, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Give gear changes more room between the steering wheel and pedals

Drivers get wider gear buttons in the second row under the signals. The short landscape layout uses the available width while keeping room for both hands.

The production build and 496 tests passed. Chromium exercised simultaneous braking and gear selection, clutch and shift, drag cancellation, steering, signals, horn and cameras. It captured 16 emulated views. Playback also covered reversing, settings and directions, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs had no console or HTTP errors.

## Fit the city chart above the fold on short phones

The street map fits its height to the space inside the phone's safe areas. On short screens it covers the instrument strip while the car is braked. Travel mode sits beside the title on narrow screens, keeping the runway visible before scrolling.

The production build and 496 tests passed. Chromium captured 30 emulated views, including destination lists, simulated cutouts and the on-foot map. Playback covered reversing, braking, settings, routes, camera changes, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors.

## Zoom the Port Alder chart to the current position

A magnifier on the city map centers the view on the player. Use it in the car, on foot or in the Skyhawk to read nearby streets and track the aircraft. Tap it again for the overview. The city zoom is 3× and the wider highlands zoom is 6×.

The production build and 498 tests passed. Chromium captured 20 emulated views across eight sizes and checked zoom, category changes and reopening. Playback covered reversing, braking, settings, routes, camera changes, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Reuse planted and shoreline geometry during city construction

The scenery builder reuses the same flower, shoreline and campsite shapes before applying local transforms. All expanded city triangle positions, normals and colors matched the previous build.

The production build and 499 tests passed. Chromium covered eight emulated views after fast travel to the Glasshouse, driving, reversing, braking, directions, settings, camera changes, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors.

## Switch aircraft while holding the controls

The aircraft chooser accepts another finger while holding the yoke and rudder or the accelerator. Closing the selector keeps the old contacts from commanding a flight or adding throttle.

The production build and 499 tests passed. Chromium captured 24 emulated views and checked the chooser in both flight layouts and on the road. Playback covered reversing, braking, settings, directions, camera changes, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors.

## Preserve wheel speed when selecting a gear on a slope

A gear change while coasting slowly no longer erases the vehicle’s speed. The car keeps rolling until the brakes or an opposing force slow the wheels to a stop.

The production build and 500 tests passed. Chromium exercised both directions on Ridge Highway at eight emulated sizes, including coasting through gear selection, starting the engine, climbing and braking. Playback covered reversing, settings, directions, camera changes, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Account for rear tire load when parking on a slope

The parking brake now accounts for how much weight the rear tires carry on a slope. A car sliding with the parking brake engaged shows Sliding by the speed readout.

The production build and 504 tests passed. Chromium checked both directions on the same wet trail and recovery with the service brake across eight emulated sizes. Playback included reversing, braking, settings, directions, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors.

## Release captured controls when the phone rotates

The road and flight controls cancel a live drag when the device rotates. This prevents a captured finger from setting full throttle after the pedal moves to a different place on the screen.

The production build and 504 tests passed. Chromium exercised 24 emulated orientation changes with simultaneous contacts. Playback covered reversing, braking, settings, routes, camera changes, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors.

## Stop walking and looking when choosing an aircraft or rotating

Opening Aircraft on foot or rotating the device clears walking and looking input. Closing one overlay leaves any other open overlay in control, and the player can move again with a fresh press.

The production build and 506 tests passed. Chromium checked eight emulated sizes with Forward held, keyboard movement and rotation. Playback covered reversing, braking, settings, directions, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors.

## Share identical mesh positions and lighting normals within Port Alder

The city can reuse identical vertex positions and lighting normals even when the rest of the mesh is different. The seeded city used 8.96 MB less geometry storage. Independent parking lights and moving parts retain separate buffers.

The production build and 508 tests passed. Chromium covered eight emulated street sizes, three visits from the vehicle studio, reversing, braking, directions, settings, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Keep direct throttle, thrust, mixture and trim steady through rotation

Rotating during a direct flight lever drag keeps the last setting. A finger at the old position cannot command a large power change. Lift and touch again to continue adjusting.

The production build and 508 tests passed. Chromium exercised the native levers in both hangars, both runway power controls at eight emulated sizes and the separate fine controls. Playback covered reversing, braking, settings, directions, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Widen turn signals and gear buttons on automatic vehicles

On short phones, vehicles with only R, N and D now give the signals and gears a row each. The six buttons are 44 px wide at 400 × 320 and the road stays in view.

The production build and 508 tests passed. Chromium checked left and right layouts, both control sizes and the largest inset, then operated the shifter, signals and horn with the brake held across eight emulated sizes. Playback covered reversing, braking, settings, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Use spare portrait width for gear and signal buttons

The portrait shifter and turn signals use the available space above the wheel and pedals. Manual controls reserve room for the clutch and current gear before enlarging the adjacent buttons.

The production build and 508 tests passed. Chromium checked both hand preferences and control sizes, manual and automatic shifting, touch cancellation, keyboard input and steering during signals, horn and camera changes. Playback covered reversing, braking, settings, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## See more of the road and flight deck through the controls

Added an optional translucent background to the wheel, joystick and pedals on the road, and to the yoke, pedals and power slider in Flight view. It starts off. The default appearance and touch targets stay the same.

The production build and 509 tests passed. Chromium checked touch input and reset behavior in the Integra, Skyhawk and 738, including steering while braking and holding the yoke, brake and rudder together. The driving HUD initially overrode the wheel and pedal backgrounds. The corrected build passed all three simulator checks. Gameplay covered reversing, braking, settings, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Widen landscape signals without moving the wheel or pedals

Short landscape screens use the room left between the wheel and pedals for wider turn signals and manual shift buttons. The layout preserves custom edge settings.

The production build and 509 tests passed. Chromium checked 1,056 layouts covering 44 sizes, two hand preferences, two control sizes, two edge distances and three vehicle and transmission combinations. Touch checks covered gear and signal changes with the brake held, shifting with the clutch down, cancellation and simultaneous steering. Playback covered reversing, braking, settings, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Cancel a pending button press when the phone turns

Fixed a pending touch that could release the parking brake after a phone rotation when the button stayed under the original finger. The same protection applies to the starter, gear selector and other shared touch buttons.

The production build and 509 tests passed. Chromium exercised the three controls, including fresh taps after interruption. Gameplay covered reversing, braking, settings, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Download Port Alder on the first drive or flight

The initial vehicle studio and aircraft hangars now defer loading Port Alder until the player starts a drive or flight. Measured starting JS fell by 41.5% in the studio, 59.4% in the Skyhawk hangar and 60.7% in the jet hangar. A direct visit to the city still needs the full scenery.

The production build and 511 tests passed. Chromium exercised cancellation while waiting for code, during district construction and during texture uploads, then re-entry. Blocking the city request intentionally opened the recovery screen and reloading restored each starting view. Normal gameplay covered reversing, braking, settings, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. No unexpected console or HTTP errors were recorded.

## Keep a landing touch on the original command

A finger held on Gear DN across touchdown could trigger reverse thrust. At the end of the rollout, a finger held on Rev could activate Park. Both changes of command now require a fresh touch.

The production build and 511 tests passed. Chromium checked manual takeover, gear, touchdown, braking, spoiler and reverse selection, parking, stowing and simultaneous contacts. Separate gameplay covered reversing, braking, settings, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Keep the brake held while keyboard focus moves

A repeated key could restart the engine after a shutdown from the focused accelerator. A change of focus could also cancel a finger braking the car or either aircraft. The active finger now keeps control until lift or cancellation, and a stopped engine requires a new power command.

The production build and 511 tests passed. Chromium checked touch and keyboard handoffs, starter interruption, the engineering pedals in the studio and during a drive, reversing, braking, settings, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Extend Larger flight controls to ignition, parking and rollout

Larger flight controls now extends the engine, landing gear and parking buttons as well as the jet’s spoiler and reverse controls. The smallest rollout buttons measure 44 × 44 CSS pixels at 320 px wide. The default layout is unchanged.

The production build and 511 tests passed. Chromium checked the power slider, yoke, rudder and camera together, then braking with the edges of the new landing buttons. Separate gameplay covered reversing, braking, settings, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## See behind the car from the driver’s seat on a phone

Rear camera in Reverse is available in Driving controls. In Driver view the street fills the screen when the car shifts into Reverse. The new option is off by default. Shifting back restores the previous view and zoom. The full-screen view does not include dashboard parking guides or alerts.

The production build and 513 tests passed. Geometry tests covered all 12 vehicle bodies at five aspect ratios with a tilted chassis. Chromium checked manual and automatic shifts, a second finger on the brake, Chase, walking, re-entry and Reset defaults. The Integra, Sierra and Miata retained full brake pressure during shifts. Gameplay checks covered driving and braking, routes, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Jump to a control in driving, tuning and flight settings

Go to is available beside Reset defaults and Done in driving and flight settings. The list adapts to available controls, including Vehicle tuning, manual flight and a desktop without touch. The rear camera preference is now available on a mouse-only desktop.

The production build and 513 tests passed. Chromium checked every listed destination, focus and visibility, unchanged preferences during navigation, slider adjustment, reset and closing in all three simulators. The browser opened the native picker by touch and keyboard, with keyboard confirmation. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Larger manual shifts in Road view

Manual shift buttons, the clutch and the transmission switch now have 44 × 44 px targets in compact Road view. The selected gear remains visible above the road. The steering wheel and pedals keep their space.

The build and 513 tests passed. Chromium emulated touch on phones from 320 px wide in portrait and 400 × 320 in landscape through tablet and desktop sizes. Checks covered the edges of upshift buttons, gear readings, held brake and clutch, steering during shifts, cancellations, mouse and keyboard. Gameplay included reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Interruptible shoreline construction at Lake Alder

Lake Alder now builds the rocks, trees and water plants in small groups. Canceling during this stage stops work before the bank meshes are attached. All terrain, paint and collision samples matched the previous version.

The build and 516 tests passed. Chromium canceled at the lakeside stage with the car and both aircraft, checked storage listeners and model requests, retried and returned. The camera test parked on the flat ground four meters back from the steep path and checked the view at eight sizes. Driving and flight checks covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Mixture, RPM and fuel flow in Skyhawk Flight view

Tap the mixture percentage in the Skyhawk flight menu to adjust mixture while keeping the primary controls visible. RPM and fuel flow update beside the lever. The throttle and mixture tracks are now visible in compact flight.

The build and 516 tests passed. Chromium exercised direct mixture changes with both axes held, fine adjustment, cutoff and recovery, separate ignition, pause, the full panel and the compact view on both aircraft. Driving and flight checks covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Flight menu taps with the yoke and rudder held

Menu controls now accept another finger while the yoke and rudder are held. Settings, reset, hangar and route commands, weather and sound use the shared touch handling.

The production build and 516 tests passed. Chromium checked both menus at eight sizes, canceled drags, real settings and hangar transitions and navigation including denied full screen requests. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Frame parked cars around the studio shifter

In the vehicle studio, the five manual cars now fit above or beside the gear buttons. The camera makes room without changing the vehicle’s position or the orbit pivot. The original framing returns for close inspections.

The build and 517 tests passed. Chromium checked eight screen sizes, manual and automatic selection, tool visibility, camera choices, the engineering drawer and road views. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Larger gear and clutch buttons in the studio

The Integra and the other four manual cars have larger studio transmission controls. Short landscape screens use two rows beside the car. The shifter now clears the camera selector at laptop widths.

The production build and 517 tests passed. Chromium checked both transmission layouts in the Integra and Miata, upshifts and downshifts with the clutch held, release, studio framing and the inspection views. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Inspect the vehicle with both hands on the controls

Cutaway, Remove body and Labels now respond to another finger while holding the throttle and clutch. Drivers can also restore hidden tools and readings, then enter Drive without carrying studio throttle into the city.

The build and 517 tests passed. Chromium exercised the studio controls with two and three contacts, drag cancellation, the view presets and layout transitions. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Hangar actions with one finger on power

Stop and restart either jet engine, open the Skyhawk cowling or select an inspection action with a finger still on power. The manual runway buttons work with a second contact on both aircraft.

The build and 517 tests passed. Chromium checked simultaneous touches, the 738 engine switch handoff, start prompts and the inspection controls. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors. The Skyhawk captures showed a separate obstruction in the short engine view.

## A clear Skyhawk engine view on short screens

The Skyhawk Engine view now starts with the flight instruments folded on short screens. RPM, ignition and throttle remain visible. Controls restores all instruments. The labels and the close-up respond together to screen rotation and hiding the tools.

The build and 517 tests passed. Chromium checked projected labels, touch targets, independent panel choices, engine placement, both aircraft in the hangar and manual departures. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Preserve power when leaving a flight tab

Leaving a tab mid-drag now keeps the last throttle, thrust, mixture or pitch trim setting. Touch the control again to change it. Chromium changed tabs with the levers held, moved the original contact after returning and exercised new input. Both aircraft also passed rotation and keyboard checks.

The production build and 517 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Reuse the parked studio image

The parked studio stops redrawing an unchanged exterior once the vehicle, camera and effects come to rest. Each of three vehicles went from 60 clear passes to zero in 60 idle callbacks. The Integra matched its previous image at every pixel in eight sizes.

The production build and 519 tests passed. Chromium exercised camera movement, cutaway, controls, ignition and studio framing. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Vertical speed on a small flight display

Both aircraft now display vertical speed on narrow screens. The new layout keeps the same instrument height and leaves room for the flight menu, cameras and pause. Chromium checked the instrument bounds and controls, then captured the Skyhawk and jet on manual final in eight sizes each.

The production build and 519 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Jet landing gear position and low approach alerts

A low descent with the jet gear selected up now gives an early warning. Both panels show travel as the wheels move. A pilot who lowers the handle sees confirmation that the gear is still deploying.

The production build and 521 tests passed. Chromium checked both panels, pausing, gear reversal, rollout, failed landings and retry. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Port Alder navigation for the 738

Both jet panels now offer the same Port Alder chart as the Skyhawk. The flight menu keeps the normal runway view clear. Close the chart to resume or choose a new approach, runway start or flyover. Chromium verified both layouts, the aircraft marker, zooming, pause and input isolation, then reached Eagle Lookout, Harbor Pier and the runway.

The production build and 523 tests passed. Regression checks covered the Skyhawk map and the jet flight deck. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Readable glide path lights from the start of jet final

The four glide path lights stay visible farther out on final. The lighting test now covers the starting distance of both aircraft, and the original 763 m checks remain in place. All 144 color groups passed in emulation. Chromium also captured both manual approaches over Port Alder at eight sizes.

The production build and 523 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Independent touch rudder response

Flight control settings now include Rudder response. Use a lower sensitivity for smaller steering corrections or increase the neutral zone without changing the yoke. Existing pilots keep the same response until they adjust it.

The production build and 525 tests passed. Chromium exercised both flight panels, saved settings, touch releases, cancellation and the settings picker. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Shorter pauses while building the Glasshouse balcony

Port Alder can return control to the browser while assembling the Glasshouse balcony. A regression stops the builder partway through and checks its next complete run. Chromium also left during the estate build, checked for lingering listeners and returned to the city. Eight views cover the Glasshouse from the street.

The production build and 526 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Responsive airfield painting during first entry

The first trip to Port Alder can yield to input while the runway and terrain are being painted. Chromium left a partially prepared Skyhawk scene, checked for extra requests and storage listeners, started again and returned to the loaded city. The Nose camera and large flight controls were checked at eight sizes per aircraft.

The production build and 527 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Flare and touchdown guidance during manual landing

The Skyhawk’s expanded panel previously prompted a flare below 5 m, about 16 ft. Both views now wait for 10 ft. In the 738, taking control near the runway preserves a flare cue and shows touchdown rate without replacing the live instruments. Normal cues use the existing status area. Warnings and pause take priority.

The production build and 529 tests passed. Chromium exercised both Skyhawk panels, the 738 handoff and rollout, normal and large controls, gear alerts and two-finger braking. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Shorter construction steps in downtown hotel lobbies

Port Alder can yield while preparing a hotel’s first lobby. The four hotel styles share repeated geometry within individual fixtures and keep the original room detail. A regression checks interruption and a fresh build of the Cassia Grand. Chromium reached the hotel from the map at eight viewport sizes.

The production build and 530 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Engine RPM in Road view on narrow phones

Drivers can see RPM while shifting on a small phone. Tests covered the compact layout, a neutral throttle sweep in the Integra, simultaneous clutch and shift touches and returning to first gear.

The production build and 530 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Optional pitch assistance for the 738 flare

A pilot flying the 738 manually can opt into pitch help for the last few seconds of the approach. The control is off by default. The touch check covered the setting, manual takeover, idle thrust, pitch override, touchdown, spoilers, reverse, wheel brake and resetting the controls. The settings footer stayed accessible in all eight layouts.

The production build and 532 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Share identical artwork across the city’s hotels and offices

Port Alder paints a single copy of each identical gallery landscape, lettering plate and valet sign. Tests checked texture sharing across hotels, isolation between builds and the four suite visits. Chromium compared every placement with the previous city and captured the Cassia Grand driveway at eight sizes.

The production build and 533 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Prepare outdoor parking signs as the player approaches

The 16 hidden outdoor levels now wait until the player approaches before painting signs. Tests covered the distant facade, overhead flight, partly prepared signs, a jump to the parking structure and bay changes before and after the first draw. Chromium also captured the approach to Exchange Parkade in eight sizes.

The production build and 535 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Keep the runway in sight while choosing a camera

The camera picker no longer covers the runway center on short screens. The look directions and cabin seats move to the edges while the primary views stay on one row. Chromium changed the camera with the yoke and rudder held and released both controls back to neutral. The overlap test now excludes the map button when the camera menu hides it.

The production build and 535 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Skyhawk approach and landing surface

Skyhawk landing practice now distinguishes the runway from its surroundings. Both the compact view and the full panel warned about drifting off the strip. Retrying cleared the touchdown result. The centered approach retained the flare prompt, landing rate and stop controls. Tests cover both edges, both ends, flying the wrong way and a power loss.

The production build and 537 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Independent touch pedal response

Drivers can set how much gas or brake to apply at half travel. The default remains linear. The touch test covered saving the setting, holding throttle, braking to clear power, reaching full pressure and resetting to defaults. The settings checks covered short and desktop layouts.

The production build and 539 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## A clear centerline before Skyhawk engine start

The Skyhawk now starts with its parked propeller clear of the runway centerline. The camera and blade geometry are unchanged. Eight Chromium views checked the parked cockpit. Both hangars retained access to engine controls and inspection while the power lever was held, followed by a manual departure.

The production build and 541 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Vertical dead zone for one-thumb driving

One-thumb driving now offers a separate gas and brake dead zone. The Chromium test covered two fingers, steering drift with the gas pedal down, full braking, release, fresh acceleration and resetting the setting. The existing joystick test checked both input orders and driving in gear.

The first suite exposed a flaky flight clock comparison. The test now starts on a whole millisecond so subtracting successive timestamps gives an exact 16 ms. The simulation still accepts fractional timestamps.

The production build and 543 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Keep pedal labels readable throughout their travel

Short marks on each side of the gas and brake pedals keep the pressure line out of the labels. Eight touch runs checked held throttle, braking, full travel and resetting the pedal curves. The same controls stayed clear of the city center.

The production build and 543 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Paint Glasshouse interiors in smaller loading steps

The city loader now pauses between groups of paint strokes on eight Glasshouse textures. Tests cover complete and interrupted builds. A touch jump to the Glasshouse showed the finished scenery at eight screen sizes. A separate check compared texture pixels and both opening frames with the previous version.

The production build and 545 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Ask for directions while walking

Holding Forward no longer prevents the player from joining a conversation and choosing directions. A regression test reproduces the pending GPS request that used to activate an unrelated object after the player walked away. The browser checks cover the two recommendations, map controls, return to the car, and the conversation layout at eight sizes.

The production build and 547 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Release walking inputs independently

Forward, Backward and the two side steps now stay engaged until the last finger or matching key lifts. The map, chooser, focus and rotation resets discard the held inputs. A separate regression covers releasing W with Ctrl held. Touch tests in Chromium checked three handoffs per size, a complete stop, the return trip and getting back in the car.

The production build and 549 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Keep fine driving control when changing Shift keys

A driver who holds both Shift keys can now lift one without a jump in throttle, steering or braking. A regression covers both orders and ignoring repeated keys after closing the map. Chromium tested actual engine and brake readings at eight sizes. The screenshots also exposed a mismatch between the keyboard commands and the on-screen touch readings.

The production build and 550 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Show keyboard commands on the road controls

Physical driving keys now move the Road view indicators. The regression exercises a held key, a second Shift key, both brake levels and a single step of a focused slider. Unit tests include touch and simulated controller input, impact, ignition, map interruption and disposal. Eight views checked the same controls with keyboard steering and gas applied.

The production build and 552 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Call a missed 738 approach before the flare

The 738 now calls Go around early enough for a delayed manual recovery in the tested approach. The flare prompt checks the same runway limits as the pitch aid. Tests cover missed approaches on both sides, a short approach, wrong direction, fuel and engine loss, higher-priority warnings and a manual recovery. A separate touch run checked the warning in both panels and added power and pitch after a 2.5 second delay.

The production build and 554 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Pick up a held gas pedal without changing pressure

Driving controls now offers Drag from current gas pressure under Pedal response. A 66 CSS pixel upward drag from idle yielded 50% with the standard curve. Touching the held pedal near the top kept that pressure across eight emulated viewports. Tests checked the brake interlock, preference reset, direct control, focused sliders and the settings menu.

The production build and 556 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Keep full 738 braking during keyboard shortcuts

The 738 now retains full analog input while the pilot uses Shift. The rejected takeoff regression checks speed with a held touch brake and a keyboard modifier, then continues to a stop. Eight emulated sizes checked brake reach and a clear center view. The normal rollout, reversers, parking and slider keyboard checks also passed.

The production build and 558 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Show keyboard brake and rudder commands in both aircraft

Keyboard pedals now move the indicators in both layouts of the Skyhawk and 738. The flight check used left and right rudder, gentle and full braking and a focused slider under a held key. Sixteen cockpit captures covered narrow phones through desktop emulation. Separate checks exercised release on interruption.

The production build and 559 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Shorten the longest Ridge Highway loading steps

Ridge Highway now paints and builds in smaller steps. The loader can return control while it creates the road surface, without adding draw calls or changing ground heights. Tests covered interruption, another entry to the city and pixel comparisons. Eight emulated views exercised the parking brake on wet Cedar Pass and stopping with the service brake.

The production build and 561 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Change gear while keeping fine braking

Drivers can use the gear shortcuts during gentle braking without releasing Shift. Checks covered both transmissions, both Shift keys, the clutch, touch gear changes and a held steering wheel during signals and camera changes. Eight emulated sizes recorded the same manual shift sequence.

The production build and 563 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Match seat zoom to finger movement

A pinch from 50 to 90 pixels gives 1.8× magnification within the lens limits. Browser checks measured the rendered projection in Driver view and both cockpits across eight emulated sizes. The other finger could still steer or apply rudder. The separate forward-view tests checked horizon clearance and zoom reset.

The production build and 564 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Give Back time to receive a press during city entry

The loader polls queued graphics work between frames. In three emulated Drive pairs the median longest texture upload callback fell from 4,154 to 787 ms. The longest first view callback rose from 4,154 to 4,328 ms. After a delayed press landed under the loading dialog, Back now stays active for another frame. Three held presses reached Back. Checks also covered leaving during shader work and texture uploads, retrying and eight views of Runway 36.

The production build and 567 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Set wheel brake pressure at half travel

Brake response is now available in Flight control settings. Choose 25% to 75% braking at the middle of the slider. Both aircraft still reach full brakes. Browser checks used eight emulated sizes per aircraft, both panels, simultaneous rudder and brake input, keyboard override, cancel, release, saved settings and Reset defaults. The driving controls kept their own preferences.

The production build and 569 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Park the Skyhawk with the engine off

Flight view keeps Park available after the Skyhawk engine stops with the parking brake off. It shares a row with the restart action at low speed. Tests covered fuel exhaustion, mixture cutoff, the 3 kt cutoff for parking controls, parking availability in the air, both tap orders and keeping the wheel brake held. Eight sizes used both control sizes and both yoke sides.

The production build and 570 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Give turn signals room on short phones

Road view now fits 44 px turn signals and hazards above the automatic or manual shifter on short phones from 400 px wide. The settings shortcut moved above the left pad on the narrowest layouts. Checks covered button size, hit testing, steering on either side, large controls, the map, safe areas and simultaneous inputs.

The production build and 570 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Spread shader checks across city loading frames

Port Alder checks linked programs in batches before uploading textures. Leaving after the first shader log and reopening finished all 67 checks on the driving route. The Skyhawk returned from a cancelled texture upload and the 738 released a pending shader fence. Across three paired Chromium runs, the median first draw callback fell from 3,487 ms to 426 ms with rasterization suppressed. In three additional rendered pairs the median fell from 2,497 to 467 ms. Texture upload peaks grew and total entry time varied.

The production build and 571 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Let the Skyhawk instruments rest in the hangar

The Skyhawk hangar stopped publishing identical instrument readings while parked. Each of four idle checks changed from 30 commits to zero. The engine still produced an update on all ten running samples. Checks included pressure and release, moving flaps, startup and shutdown, eight screenshots, engine and cutaway controls with a finger on power, and simulated motion and gamepad input.

The production build and 574 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## End a thrust drag when a dialog takes focus

The jet discards a thrust drag when a dialog takes focus. The hangar tests covered settings, engine details, touch, mouse and relative motion. The Skyhawk also held 50% throttle through the settings dialog. The 738 full panel kept thrust steady through the flight map. Both a fresh touch and the next keyboard step worked after closing.

The production build and 574 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Discard a hidden thrust control until the next press

Hide UI now ends a held thrust drag when the whole panel disappears. Show controls restores the setting and accepts a new press. The eight hangar captures and full panel check used emulated touch. Checks with a mouse, Fine lever control and Keep flight controls visible also passed.

The production build and 574 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Cancel a tap after its button disappears or a dialog opens

Holding a button through Hide UI and restoring the controls could stop the engine or apply the parking brake on release. The same problem affected buttons behind Driving controls. The new interruption regression verified all 13 interrupted contacts and their fresh taps. The eight road captures tested keeping the wheel and brake active. Steering stayed active through signals, horn and both cameras. The clutch stayed down through two gear changes. Rotation checks passed for both aircraft. The tests used Chromium touch emulation.

The production build and 574 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Give flaps and trim larger touch targets

In Flight view, Larger flight controls now enlarges the four flap and trim buttons. Chromium emulated a third finger pressing 2 px from the edges of the larger buttons with both primary controls held. At eight screen sizes in each aircraft, the test selected 10° of flaps, adjusted trim and restored the previous settings. The runway stayed visible through the center.

The production build and 574 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Keep unchanged studio readings in place

A parked Integra, Sierra and Miata each retained all 30 drivetrain samples while avoiding 15 repeated React updates and 270 replacements of unchanged text. The touch Chromium check covered automatic and manual changes, the engineering drawer, startup, the Skyhawk readout regression and eight rendered studio sizes.

The production build and 576 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Refresh the 738 hangar gauges when readings change

In the 738 hangar the instrument panel now waits for a displayed value to change. Both engines and the scene keep animating. Chromium also exposed a focus problem on an earlier build. Opening Engine details by touch and closing with Escape or Close left focus on the page body. Focus now returns to Details and Enter opens the dialog again. Checks covered 67 cutaway layouts and eight rendered cockpit views.

The production build and 579 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Keep flight settings usable with the yoke and rudder held

Both aircraft accept a third finger for camera and graphics changes, reset and dismissal in Flight control settings. Touch Chromium checked 16 combinations of aircraft and screen size, including 400 × 320 and 320 × 480. The original yoke and rudder contacts stayed down through the menu and dialog. The keyboard and touch picker checks also covered Drive.

The production build and 579 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Adjust vehicle tuning while holding a pedal

A second finger can open, adjust, reset and close Vehicle tuning while the brake is held. The car stays stopped through Back and reentry. After Done the original finger cannot reapply the brake. Touch Chromium checked eight screen sizes, both views of the tuning values, vehicle-specific changes and interrupted presses.

The production build and 579 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Change layout and input devices with fingers still on the controls

Touch settings accept a second finger in Drive and a third finger in both aircraft. Emulated checks covered checkbox activation, storage and reset on 24 layouts, plus tilt calibration and a simulated gamepad. The first combined check defined the simulated gamepad twice, blocking its sensor setup. The corrected check uses the layout fixture’s existing controller. Physical-device verification is still open.

The production build and 579 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Expand flight menu and camera tap areas into clear space

In both aircraft, Larger flight controls now extends the menu, camera, pause and instrument targets without enlarging the dark tiles. Touch Chromium exercised menu and camera taps while holding both axes, landing adjustments, pause and resume from the edges, long readings, hidden tools and simulated safe areas. The runway center remained free of controls.

The production build and 579 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Keep shared vertices in Port Alder traffic

Port Alder reuses vertices within traffic models. The resident city fixture retained 8,191,964 fewer bytes across 1,328 geometries. Two GLB checks initially counted stored positions as triangle corners. Their original detail limits now use the index count when present. The tests also compare the near models against the exact source triangle counts. Eight seeded street views matched the earlier render and Back interrupted vehicle loading before the model downloads.

The production build and 583 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Expand Road view tap areas around the speed display

Vehicle tools, map, parking brake, camera and ignition have 44 px touch areas with Larger controls. The visible icons keep their compact size. Touch Chromium opened and closed the map and tools, toggled Park, started the engine and switched cameras with a second finger while holding the accelerator. RPM tracked the simulation within 1 rpm in the eight captured views. Route guidance stayed above the center of the road.

The production build and 583 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Keep steady steering and yoke tilt with sparse orientation readings

On a steady tilt, matching gravity readings can now confirm the last orientation in the car, Skyhawk and 738. Conflicting motion, a changed screen angle or a silent sensor still allow the existing timeout to release the controls. Simulated phone inputs exercised a 40% steady command, both gravity signs and signal loss. Both aircraft also passed independent centering, range, rotation and touch takeover checks.

The production build and 585 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Choose and cancel Port Alder directions with another finger down

The map now accepts a second finger for destination filters, trip mode, route selection, time, weather and flight practice. On the road, ending directions left the driver's held brake unchanged. The regression also verified one click per tap and cancellation after moving away and back. Both flight charts accepted runway 36 practice with another finger on the rudder. Reaching a distant item by scrolling while still holding a pedal remains a separate issue.

The production build and 585 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Limit 738 turns by the runway grip left after braking

The 738 has less steering authority when braking hard on a wet runway or when the wings unload the tires. The jet held its heading after a turning stop. A 10 kt taxi turn and straight stops from 60 kt matched the previous measurements. Touch Chromium exercised the wheel brake and full right rudder together at eight sizes. The capture showed the Taxi cue during a high-speed stop before the first liftoff.

The production build and 588 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Bring the 738 stopping controls into reach during a rejected takeoff

A pilot can now use spoilers and reverse to stop a 738 before its first takeoff without changing panels. A second finger selected both devices while braking in touch Chromium. The jet stopped, parked and stowed the devices. The Skyhawk now cancels assisted rotation when either touch or keyboard wheel braking starts on the runway. An airborne brake input leaves the assist alone.

The production build and 591 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Scroll the Port Alder map while holding a pedal

With a finger still on a pedal, a second finger can now scroll the map in all three simulators. The browser checks exercised single touches, interrupted swipes, route and weather selection and runway 36 practice. Physical phone behavior still needs verification.

The production build and 591 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Scroll Driving controls, Vehicle tuning and Flight controls with other fingers down

The car settings, tuning page and flight settings accept vertical swipes after a multi-touch opening gesture. All 32 combinations of settings page and screen size scrolled without editing controls. A separate check repeated map scrolling, route selection and landing practice. Browser touch emulation does not test the system gestures on phones.

The production build and 591 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Open the native Go to picker while other fingers stay on the controls

A multi-touch tap now opens Go to in Driving controls, Vehicle tuning and both aircraft settings panels in Chromium. The test used a real browser popup and confirmed the last item with keys. A separate check exercised ordinary touch, keyboard and mouse navigation. The emulator cannot establish iOS or Android picker behavior on hardware.

The production build and 591 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Share painted cap centers without softening edges

The city stores 107,495 fewer vertices in the offline scene. Expanded triangle data stayed identical, including hard edges and paint boundaries. The geometry change saved 2.40 MB before any graphics driver copies. CPU time varied between runs.

The production build and 593 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Limit tight turns by grip and distance traveled on wet gravel

Tight turns on wet gravel now respect the same grip limit as the dynamic steering model. Checks covered the steering transition, front-drive travel, reverse, steering lock, the driven wheels and a downhill stop at Cedar Pass. The longer road-edge test identified a separate brake release after an impact.

The production build and 595 tests passed. Gameplay covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. Final runs logged no console or HTTP errors.

## Keep the service brake applied through a collision

A roadside impact now preserves applied braking while cutting power. Regressions cover a held gamepad trigger, mixed keyboard and touch braking, partial pressure, a stick crossing neutral and release. In Chromium touch emulation the 4Runner stopped on wet gravel and kept braking through contact with a tree until the finger lifted.

The production build and 597 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Clear the road and shoulder under Cedar Pass firs

The Cedar Pass drive now has a clearer view under the trees along the road. The updated geometry kept the tree count, triangles and collision map. The regression checks the actual transformed tips against the road and terrain. Chromium emulation exercised the same wet downhill turn and recorded eight views.

The production build and 598 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Let a vehicle rest against an obstacle and reverse away

Stopped vehicles wait against an obstacle without repeated drivetrain resets. The driver can reverse clear, and a vehicle can coast again when traffic moves away. Automated checks exercise travel in both directions and distinguish the applied brake from the stop at the road edge.

The production build and 602 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Keep the center clear when adjusting an aircraft during a warning

On short screens the flight warning sits just above the controls while the pilot adjusts flaps, trim, mixture or the camera. Landing controls stayed visible during the 738 gear warning and Skyhawk missed approach. The pilot can still read the normal instruments at the top.

The production build and 602 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Keep a flap press or camera choice active when touching power

Pilots can press a flap button, adjust throttle or thrust, then lift their finger to complete the flap change. The camera list stays open during the same power adjustment. The regression holds both steering axes and checks the result after each finger lifts.

The production build and 602 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Wait for a neutral gamepad after closing the aircraft selector

Closing Choose aircraft with a deflected gamepad now displays Center pad. Both aircraft wait for the pilot to release the controls before accepting more rudder, power or flap input.

The production build and 602 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Resume tilt flight at the angle held when the aircraft picker closes

After moving a phone to read Choose aircraft, the pilot can resume at that grip without commanding bank or pitch. Tilt stays active and moving the phone again steers. The yoke still accepts an immediate touch takeover.

The production build and 602 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Build adjacent painted triangles in one pass

The painted model builder now groups adjacent flat triangles and computes their normals directly in the final buffers. Different colors share the work while keeping the original triangles and paint order.

The production build and 603 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Let the browser respond while building the Glasshouse roof garden

The city loader can accept Back between sections of the Glasshouse roof garden. The loading screen identifies the garden and sky lounge. The same plants, pond, awning and animated fish remain in the completed city.

The production build and 603 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Cancel held throttle on a brake tap between driving frames

S or Down Arrow can stop held throttle even if the key is up again by the next driving frame. A joystick still steers and brakes after the tap. Lift and touch it again to accelerate.

The production build and 604 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Keep the selected 738 controls through the map, guide and pause

Opening the map, reading the flight guide or pausing the 738 no longer requires enabling tilt or reconnecting the gamepad after returning to manual flight. The pilot resumes at neutral even if the phone or controls moved in the meantime.

The production build and 604 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Keep Back responsive during Market Loop and shop construction

The city can respond to Back between bus seats, destination signs, shelters, storefronts and shop windows. The same buses, pedestrians, buildings and art remain visible on arrival. Leaving during construction and retrying worked on the same page.

The production build and 605 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Keep steering connected while checking the driving map or panels

Drivers can read the map, open Choose aircraft or look at the compact engineering panel without reconnecting a gamepad or turning tilt back on. The brake hold remains in effect as long as another panel still owns it. Returning at a different grip or with the accelerator and gear button held leaves steering and power neutral.

The production build and 606 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Share the advertising boards and build Alder FC in stages

The two stands share four advertising designs across 18 boards. The city can now handle Back between painting the field, net and individual signs. Stadium construction uses 14 fewer canvases. The pitch and roof garden matched the previous renders at all eight sizes.

The production build and 607 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Raise the driving controls while keeping the road in view

Raise road controls moves steering, pedals, signals and shifting together above the bottom edge. The horizontal distance stays independent. On a short phone the game limits both settings to leave room for the road and adjusts the chase camera to keep the car above the controls. The default layout is unchanged.

The production build and 608 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Raise the yoke, pedals and power lever together in Flight view

Raise flight controls lets the pilot move both hands and the power lever up together. Each aircraft remembers its own height and distance from the sides. The compact layout reserves room for the runway and landing warnings. The new position controls are available from Go to setting in all three simulators.

The production build and 609 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Interrupt the parked Skyhawk build during driving entry

The first drive now has a separate Loading parked aircraft stage where Back can interrupt construction. The upholstery textures share their grain calculation. All four maps and all eight cabin renders matched their previous pixels. The flight model, working cockpit and inspectable powerplant still use the complete aircraft.

The production build and 611 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Share repeated geometry within each Skyhawk

Repeated Skyhawk parts now share immutable geometry within one plane. The detailed cabin, working instruments and engine inspection keep their individual moving parts. The airfield and runway also reuse matching shapes locally.

The production build and 613 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Use B or circle to set and release the car parking brake

Press B or circle to park or release the brake while driving. A held button toggles once. Pressing while moving leaves the brake off, even if the driver stops before releasing the button. Releasing park with the accelerator held requires a fresh squeeze to drive.

The production build and 615 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Check only the controls mapped to driving when centering a gamepad

A road controller could stay at Center pad indefinitely because of drift on either stick’s vertical axis. Driving now checks only the mapped controls. The settings instructions describe the controls to release. Both aircraft keep the full centering check.

The production build and 617 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Paint lobby signs and panoramas as the player approaches

Hidden hotel entrances and garages no longer draw full-size murals, lettering or directories at city startup. Approaching a lobby starts the work, and direct travel completes it before the first view. Matching layouts and the penthouse reuse the same finished pictures.

The production build and 619 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Tune gamepad stick drift independently in driving and flight

Drivers and pilots can widen the gamepad stick dead zone when a resting stick drifts, or narrow it for a tighter response. The slider appears after connection. Driving and flight remember separate values and reset to the previous 12% default. Small corrections now respond above that setting even with a wider touch dead zone.

The production build and 624 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Prepare underground garage entrance signs as the street comes into view

Underground garages now prepare signs near the player. Visiting a garage directly fills in the sign before drawing it. Ticket and vacancy indicators keep the same artwork and states.

The production build and 625 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Keep street signs visible and use the garage map while braking

On short landscape screens the driving gauges covered the name and vacancy count over Orchard House. The speed and parking brake now sit on the left, with gear and RPM on the right. The view of the road opens up between them. A driver can take a parking ticket and open or close the bay map while braking. The diagram now shows the bay layout at a readable size and leaves the controls available.

The production build and 625 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Readable Glasshouse floor plans and stable walking controls

The Glasshouse guide now shows all six floor plans at a readable size. Two pairs of crowded room numbers have separate markers. Opening the guide with a second finger cancels walking and looking, so the player can read and close it without drifting.

The production build and 626 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Keep the car in view when leaving a residential garage

Facing out from a driveway could put the chase camera inside the garage roof and fill the screen with a flat color. The camera now clears the roof and keeps the car above the driving controls. The garage door and radio accept a second touch while braking.

The production build and 630 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Stop the chase camera before it enters a house or storefront

An outward chase view could end up behind a front door or inside the wall of a neighboring building. The camera now stops short of marked houses, stores, towers and stacks at the container port. Turning the camera back toward open space restores the player’s orbit. A close view under a porch still needs work to keep the roof clear of the bumper.

The production build and 635 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Take control of the 738 while panning the camera

A player moving the 738 camera can now adjust the speed of guided flight, take the controls, or retry a failed landing with a second finger. Both instrument layouts use the same flight actions. The guide and loading map also respond to a second touch.

The production build and 635 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## See the whole car when parked under a porch

The chase view now clears the porch over a car parked directly beneath it. Zoom and near clipping revert after the frame, preserving the selected orbit and other camera views.

The production build and 636 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Keep the approach when taking control from the 738 flight guide

Fly manually in the 738 guide used to put a pilot back on the runway mid-flight. From the hangar it still launches a new flight. On approach, Take controls leaves speed, position and descent intact. The guide now separates landing, takeoff, controls and keyboard instructions, with the exit and flight action always in reach.

The production build and 636 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Use the Port Alder directory while walking

A second touch can now open and scroll the directory while the player is walking. The directory clears movement on entry and exit. Search starts at the first result after a query changes, and short phones have a larger close button and a shorter search prompt.

The production build and 637 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Read the Skyhawk flight guide without leaving the aircraft

The Skyhawk has touch instructions for pitch direction, mixture, flaps and trim, assisted takeoff and landing practice. The guide opens on Takeoff from the runway and Landing during a practice approach. It shares the 738’s navigation, keeps all instructions out of the active flight view and respects a manual pause.

The production build and 637 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Reach the last flight menu action with two fingers on the controls

Both aircraft show every flight menu action at 400 × 320 with large controls. A pilot holding the yoke and rudder can swipe the list on a shorter or inset screen, tap the final action and get back to the first row on reopening. The regression sends actual touch coordinates without scrolling a button into view for the player.

The production build and 637 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Keep each Market Loop bus display attached through stop changes

The five Market Loop buses draw stop messages when needed. Each keeps the same display through boarding and departure, so scene cleanup can release it. The memory check covered all ten messages, with an additional 16 passenger screenshots compared against the previous build.

The production build and 638 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Practice runway 36 crosswinds in the Skyhawk and 738

Flight control settings now offer Calm, W 6 kt and E 6 kt for both aircraft. The default is calm. The wind is shown under the heading in manual Flight view. The landing guides describe how to correct for drift on runway 36. Both aircraft use ground track for flare guidance, including the 738’s optional flare assist. A touch-only Skyhawk test touched down at 130 ft/min. The separate missed approach called for a go-around at 48 ft and reported the off-runway landing when the pilot continued descending.

The production build and 643 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Finish scrolling after lifting another finger

Drivers and pilots can lift the finger holding a brake or rudder and finish the swipe already under way in a list. This applies to the map, flight menu, guide, settings and directories that share the gesture handler. The browser test checks the travel expected from the original finger, including moves sent after the release.

The production build and 643 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Select Neutral and start or stop the engine on a gamepad

Drivers can now start or stop the engine with Y or triangle and select Neutral with X or square. Both controls appear in Driving controls under Gamepad. Holding a button through connection or a map visit requires a release before it can act. Neutral takes priority over a simultaneous shift and ignition clears a held gas command.

The production build and 645 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Keep the fields continuous beneath both approaches

Both aircraft now fly over fields with continuous boundaries and crop rows. The straight seam pointing down the runway centerline disappeared from the 738 approach. A small reusable grain tile cut median CPU time for painting grass by 43% in Chromium. The runway, mountains and controls stayed in place.

The production build and 646 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Use only the two sampled Glasshouse lighting channels

The three Glasshouse floors now use half the requested GPU texture storage for contact shadows and lamp footprints. All mask samples and 16 room renders matched the four-channel reference in Chromium. The wall switch and texture disposal passed.

The production build and 647 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Adjust pitch trim with the gamepad D-pad

Manual pilots can trim the nose up and down using the D-pad. Both aircraft show the controls in Flight control settings when the connected pad supports them. Holding a direction, pressing both directions or returning from the aircraft selector cannot repeat a trim adjustment.

The production build and 649 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Turn the 738 under unequal engine thrust on the runway

The 738 now turns toward a stopped engine during the takeoff roll. In repeatable 12-second touch tests the uncorrected aircraft turned five degrees either way. A small opposite rudder input held the indicated heading at 000°. Parked thrust did not rotate the jet and a reversing engine changed the direction of the turn.

The production build and 651 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Replace unsafe 738 rotation hints with engine warnings

The 738 no longer asks for rotation with one engine switched off. The current warning identifies the stopped side on both panels. Wheel braking and restarting remain available, and a return to normal thrust restores the rotation target.

The production build and 652 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Cull street tiles after positioning the walking camera

Walking now checks the final camera before submitting street tiles. The eight rendered views at the Roastery were identical to the earlier build, with 7.13% fewer instanced triangles submitted. The mirror fallback and driving and flight views remain available.

The production build and 653 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Drive with a single joystick and hide both pedals

Under Driving controls, enable One-thumb driving and Hide separate pedals to steer and use gas or brake on one stick. The readout shows pressure and both hand layouts leave more of the road visible. A regression covers the transition from tilt with the brake still held.

The production build and 654 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Recenter tilt without covering the runway

After enabling tilt, pilots can choose Compact tilt controls in Flight control settings. In both aircraft Center recalibrates without opening a panel and Yoke restores touch control. The browser tests verified a held rudder through both actions and fresh movement after centering.

The production build and 655 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Skip offscreen shop displays and roof details on foot

Window displays, fire escapes and rooftop equipment now wait for the final walking camera before submitting instances. The eight street comparisons showed 21.02% fewer instanced triangles with identical rendered images. A regression covers delayed updates, turning in place, repeated draws, mirrors and returning to a vehicle.

The production build and 656 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Draw traffic after placing the walking camera

Walking now uses the final camera when filling traffic buffers. The eight street images matched the previous build with 27.83% fewer instanced draws. A new test turns between a moving car and a parked taxi, checks the mirror view and exercises the workshop lift.

The production build and 657 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Keep street interactions active while skipping unseen pedestrian poses

Walking now checks the final camera before posing nearby people. The eight street frames showed 11.90% fewer instanced triangles and the same number of draws. The tests kept conversations, dog positions and collision checks available when turning away.

The production build and 658 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Recenter tilt steering from the road view

Driving controls now offers Compact tilt controls after the driver enables motion steering. A single tap sets the current phone angle as neutral or restores the regular wheel or joystick. The road and flight views share the same buttons. Tests cover both steering layouts, held brakes and the return to touch after loss of a simulated flight sensor.

The production build and 659 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Prevent overlapping controller shifts and flap inputs

An overlapping press of the opposite shoulder no longer changes gear or flaps. With a simulated controller, both aircraft kept flaps at 10° through the overlapping press and release. A fresh press restored 0° on the Skyhawk and 5° on the 738. Automatic and manual car shifts also held their previous selection. Physical controller timing remains open.

The production build and 660 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Restore the 738 thrust lever when reverse loses ground contact

The 738 no longer leaves the thrust lever disabled after the wheels lift with reverse selected. A touch test recovered the lever and a separate rejected takeoff retained braking, parking and stowing. A fresh ground request is required to engage reverse again.

The production build and 662 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Operate airborne 738 spoilers without leaving Flight view

Manual pilots can deploy spoilers from the 738 flight menu and stow them beside the gear. The browser checks covered a held yoke, Full panel handoff and gear travel without requiring a larger control area.

The production build and 663 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Prevent parking brake engagement in flight and during the ground roll

The keyboard and controller B commands and the Park switch in Full panel now follow the same engagement rule as Flight view. An invalid press cannot set the brake for a future touchdown. Simulated controller wheel brake pressure remains available independently, and the 738 continues a guided final after an invalid key press.

The production build and 664 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Keep 738 guidance engaged after an unavailable switch command

An attempt to raise the gear on the runway or select reverse in flight could silently drop 738 guidance and reset playback speed. Both requests now leave the guided flight running. A valid gear command or Take controls still transfers control to the pilot.

The production build and 666 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Filter Port Alder for the driver and live mirrors together

Port Alder now keeps objects visible to the driver or any of the three mirrors. Tests check a turning mirror, overlapping views and a switch to the rear camera. The browser checks also cover backing up, holding the brake and restoring the previous look and zoom in the Integra, Miata and Sierra.

The production build and 667 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Calibrate gamepad trigger drift separately from the sticks

A worn trigger could prevent controller activation even with both sticks centered. Connect the gamepad and adjust Trigger dead zone in Driving controls or Flight control settings. The 0–20% range preserves full travel. The browser regression checks both profiles on three simulator pages.

The production build and 669 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## See the road from the seat without the dashboard

The optional Clear driver view keeps the camera at the driver’s seat and removes the dashboard and pillars from view. The detailed cabin is the default. The new setting turns on the rear camera when backing up. The touch checks include a held brake through the gear change, walking and returning to the car, camera reset and both manual and automatic shifts.

The production build and 670 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Trace the bumper path in the full-screen rear camera

Manual steering now curves the optional guide lines in the full-screen rear view. Tests compare each rear corner to an independent rotation about the turning center for all 12 vehicles. In touch emulation, both Clear driver view and the standard rear camera support the guides. The separate dashboard display keeps its existing proximity system.

The production build and 672 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Warn about traffic across the full reversing path

The previous center check missed the ends of stopped buses. The new traffic warning uses the full vehicle footprint. Road view replaces Rear with Stop or Cross without introducing another panel. Chromium tests restore real street positions beside a bus and an approaching car, freeze street time for screenshots and verify that alerts clear in Chase or Drive.

The production build and 675 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Detect parked vehicles behind the car on the current floor

An occupied parking space could block the driver without triggering the rear warning. The check now includes waiting taxis, curbside vehicles and the current garage floor. Regression cases cover a cab leaving the rank, a car behind the camera, an empty bay, a workshop lift and decks above and below the driver.

The production build and 676 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Let pilots reach true idle after fractional thrust

The 738 could ask for idle while showing 0% thrust, leaving no room to lower the lever. The display now shows <1% and the pilot can move one step down to zero. The control uses the full simulation value when deciding whether the aircraft can start. The Skyhawk uses the same indication for low throttle.

The production build and 678 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Keep cockpit directions and cabin seats above the pedals

The Larger flight controls setting now includes cockpit directions and cabin seats. On short screens they sit to either side of the runway. Checks cover both yoke layouts, simulated notches, all five 738 seat choices and camera switching with the yoke and rudder held.

The production build and 678 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Build only the visible powerplant parts for the parked Skyhawk

Entering Port Alder by road now skips 288 hidden meshes in the parked aircraft. The detailed flyable Skyhawk still has its moving engine, cutaway and flow visualization. The regression checks compare the closed models, exercise the open engine and verify cancellation during entry.

The production build and 679 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Skip distant companion transforms outside the active views

The companion car and parked Skyhawk no longer update every child transform when out of range or safely outside the camera and mirror views. Checks cover turning, restoring visibility in a mirror, walking, a moving city origin and a close shadow caster.

The production build and 681 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Keep touch power settings while a gamepad stick is held

The gamepad could immediately overwrite the pilot’s touch correction. Returning the power stick to center now hands that one axis back. Browser tests exercise direct and fine levers on both aircraft and in both panels, hold rudder and brake through the change, reverse the stick, then restore power control after centering.

The production build and 682 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Warn when the turning rear bumper reaches traffic

A driver could reverse along the displayed curve into a waiting taxi without a warning. The rear camera and dashboard now include the turning path. On Market Street, Stop and the spoken warning appeared on right lock and cleared on straightening, with the brake held.

The production build and 685 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Retry road audio with Unmute while driving

An audio failure previously silenced the car or street until a reload, and a second finger could not mute with a pedal held. Unmute can now recover each failed output without restarting the drive. The regression checks browser context state and input continuity. Actual speaker output still needs a physical device.

The production build and 687 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Open and close the engineering panel while holding a pedal

A second thumb can now open Vehicle tools’ engineering panel during acceleration and close it during a panel brake press. The driver can then make a fresh brake application. Tests check both transitions, continued finger movement, stopping, and desktop behavior.

The production build and 687 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Keep steering after a screen rotation interrupts orientation updates

Steering recovers after a screen rotation even if the phone supplies only accelerometer readings in the new orientation. The regression covers the car and both aircraft with synthetic events.

The production build and 689 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Start the engine and shift while holding the studio brake

The studio shifter and ignition now work during a brake press. The three gear buttons fit at the shortest tested height. The pedal check starts the car, selects all three gears and checks brake pressure after each change.

The production build and 689 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Align two-way traffic and paint across Port Alder

The previous stripes divided each direction into a 5.5 m lane and a 2.05 m curb strip. The new cross sections place one travel lane each way, keep the parking strip clear of traffic and move stop bars behind the crosswalks. The 64-second traffic run now checks rotated vehicle bodies in neighboring spatial cells. The route to the dealership still calls for the Exchange Street turn at 115 m. Chromium captured the Integra on Market Street, the Sierra at Pine Hills and a rainy night at the highway entrance in eight sizes each.

The production build and 691 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Drive into Alder Fuel and refuel on Library Street

The Integra and Sierra drove 24.3 and 24.5 m from the Library Street driveway, stopped at the first pump, turned off, dispensed 1.1 L, paused with E and resumed via touch. Restart cut off the pump with the brake held. The stored volumes read 39.44 L and 74.56 L after restart. The initial approach landed in the outbound lane. The final eight captures use the corrected lane and both cars repeated the stop there. The driving and flight smoke run preceded the driveway correction.

The production build and 694 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Project separate low beams and rear lamps onto Port Alder

In the 844 × 390 driver view, the single bright disk on the market wall separated into two peaks. They are 58 pixels apart on the Integra and 67 on the Sierra. A 51 × 15 pixel region behind the right rear lamp at x 447–497 showed mean red values of 47 with tail lamps and 121 under braking for the dry Integra at y 284–298. The rainy Sierra changed from 80 to 165 at y 308–322. These are 8-bit screenshot samples. Optical tests check that the beams overlap 22 m ahead.

The production build and 697 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Give each vehicle a distinct dual-tone horn

Listened to the previous shared horn and four new Chromium renders. Fourier peaks measured 400 and 500 Hz on the Integra and 345 and 425 Hz on the Sierra. Sustained RMS changed from 0.03234 outside to 0.02218 in the Integra cabin and from 0.03660 to 0.02636 for the Sierra. The live horn button started two voices in both views after recovering denied sound. Mute and Unmute stayed usable with the brake held in eight viewport sizes.

The production build and 697 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Follow five stops on the Harbor drive

The path test sampled the trip from Pine Hills to Ridge Highway at most four metres apart. It advanced through all five stops, avoided the runway and water and completed the final leg. The browser started on Pine Avenue and automatically selected stop two. The Sierra drove 24.07 m and stopped before the Central Avenue turn as its cue counted down from 50 to 26 m. The eight screenshots show the first turn and do not represent a continuous drive in traffic.

The production build and 699 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Match the four-stroke cutaways and the two reference engine sounds

The original pin throw and piston stroke disagreed and changed rod length. A sweep in one-degree increments through 720° verifies the corrected pair motion and fixed rod lengths on both engines. The cam tests check lobe orientation at peak lift. Chromium opened each Engine view, started the engine, detected the periodic waves, observed advancing crank angles and stopped the engine.

Listened to the previous shared engine and both procedural replacements. A five-second 48 kHz trace covers startup, idle, acceleration to 3,900 rpm, throttle lift and shutdown. The final idle, pull and lift RMS values were 0.02665, 0.11973 and 0.01971 for the Integra and 0.04684, 0.16054 and 0.02990 for the Sierra. Peaks stayed below 0.31. These are controlled renders of the game graph. A full road mix and physical phone measurements remain open. The road and flight run preceded the final camera fit adjustment. The final browser run covers both engine cameras, removal and restoration of the shell and engine shutdown.

The production build and 701 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Stop for through traffic at Port Alder intersections

Added 261 signed approaches across 123 T junctions and 69 four-way intersections. Cross traffic retains priority. The Sierra followed a queue, stopped and turned at Birch Lane in the live browser drive. The rainy Integra comparison shows the sign and stop markings on the Harbor Pier approach. Captured driver and chase views and tested stop placement, waiting and through traffic.

The production build and 703 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Give Alder Fuel a visible turn and level pedestrian crossings

From the same point in the Sierra, the cue changed from “Arrive 71 m” to “Turn right 43 m” with 65 m left to the forecourt. The station name and price now face the approaching driver. The Integra and Sierra both drove over 24 m along the pump lane, stopped, shut down, dispensed fuel, paused, resumed and cut delivery on engine restart. Both ramps were sampled in both travel lanes.

The production build and 704 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Brake for a pedestrian crossing the fuel station exit

In the same 844 × 390 Chromium exit scenario, each vehicle previously registered one contact. The Integra stopped 2.20 m earlier and the Sierra 2.43 m earlier with the assist. Both showed a warning and full brake pressure, recorded zero contacts and stayed at zero throttle after the pedestrian passed despite the accelerator key being held. Each resumed under a fresh input. `scripts/check-crossing-brake.py` captures the stops and the cleared exits.

The production build and 711 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Yield to opposing traffic before turning left

The scripted Sierra drive stalled at 5.31 km on Airport Road when an oncoming pickup turned across the lane. In an isolated Union Square reproduction four of seven approach distances produced contact. With the gap rule, all seven let the truck pass before the left turn. At Laurel Street, `scripts/check-left-turns.py` reproduced a contact in the earlier build. The same northbound Integra at 22 mph cleared the intersection with zero contacts on the new build. The repeat Sierra drive recorded a separate contact when the scripted driver turned left in front of an oncoming compact at Union Square. This scenario exercises the player's responsibility to yield.

The production build and 713 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Connect the airfield edges to Airport Road and Birch Lane

Linked Airport Road and Birch Lane to the field, with the main entrance, taxi walkway and runway corridor checked for clearance. Added a public viewing area along Birch Lane and signed the turn toward the terminal. The night rain Integra run passed Crown Center and Alder Fuel with no contact in the first 2.6 km. A previous Sierra test reached the Harbor Pier leg and registered one contact as the test driver turned into traffic at Union Square. The workspace interrupted that drive after 3.89 km. The full route and highway approach remain open.

The production build and 714 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Switch the high beams and bumper fog lights

Added high beams, manual low beams and independent fog switches. Tested the controls in both cars at Alder Fuel. The Integra in rain showed two separate hot spots above the low cutoff. In the 844 × 390 driver frames, 9 × 9 pixel samples on the wall brightened from 38 and 54 to 184 and 185 out of 255. The Sierra in clear weather went from 33 and 49 to 180 and 182. The fog pair broadened the foreground without brightening the upper wall. Checked tap targets and instrument bounds down to 320 × 480.

At a2df385, the Integra followed the five Harbor drive stages from Pine Hills through Crown Center, Alder Fuel and Harbor Pier to the Ridge Highway entrance. In nighttime rain it recorded 7,918.91 m, all five stages and zero contacts. The browser used emulated gamepad inputs, active traffic and selected rendered frames with a stepped clock. This test passed through Alder Fuel without a refueling stop. Pump operation has separate checks.

The production build and 716 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Keep headlight spill beside a parked taxi

Moving and parked traffic now interrupt each forward lamp separately on the ground. On Airport Road a fixed 9 × 9 road sample beyond the taxi fell from 42 to 14 in the Sierra low beams and from 56 to 15 on high beams on a 0–255 luminance scale. A rear body sample stayed at 213 on low beams. In rain the Integra sample at (482, 31) fell from 19 to 6 on high beams. These comparisons used the same 844 × 390 camera in each build.

At a2df385 the Sierra reached Ridge Highway on the fifth stage of Harbor drive in clear daylight, covering 7,924.53 m with zero contacts under emulated gamepad control. As in the Integra test, the city clock advanced in steps and selected views were rendered. On the deployed a2df385 build, the Sierra’s wet pavement samples behind each lamp went from mean red values of 113 and 117 to 211 and 219 under full braking. Chromium used production assets retrieved over HTTPS and checked against the local build.

The production build and 718 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Fit the Sierra with a 5.3 L V8 and rebuild the Integra engine sound

The Sierra now starts with a naturally aspirated 5.3 L V8 and shifts through a ten-speed automatic. The 2.7 L turbo remains selectable. Chromium confirmed that changing from the turbo truck to the V8 and then the Integra closed the old audio contexts. The two new engine voices respond to individual firing events, with independent exhaust banks on the truck and pressure relief under lift on the Integra.

In two 15.26-second stepped drives, the Sierra reached fifth gear and 64 mph, and the Integra reached 62 mph on its CVT. Both stopped and switched off. Engine-only cabin and exterior renders at 55% volume stayed below full scale. The earlier five-second traces remain useful for comparing starts, idle and load at the same commanded RPM. The speeds describe the simulation only.

The production build and 720 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Use Acura Step Shift under load and keep overrun audible

The Integra formerly sat near its limiter on a hard pull. Over seven seconds of full accelerator input on runway 36 the new ratio control produced three RPM drops of roughly 1,000–1,140 rpm. Peak engine speed changed from 6,499 to 5,982 rpm. Neither car touched an obstacle. The Integra reached 65 mph and the Sierra reached 64 mph before braking to a stop.

Across the same 10.55–11.12 second window after lift, exterior RMS increased from 0.021 to 0.038 for the Integra and 0.033 to 0.081 for the V8. The starter now turns the Integra at up to 248 rpm and the Sierra at 192 rpm in these runs. Both engines were still during prime. Both cabin and exterior renders settled to digital silence after shutdown. The measurements describe isolated 48 kHz browser renders at 55% master volume.

The production build and 722 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Return headlight beams from lane paint and road markers

After dark, headlights now pick out the amber center markers and white pavement edges. In paired 844 × 390 low-beam captures, mean RGB values in 3 × 3 pixel patches over the most visible marker on each side of the rainy Integra view rose from 31 to 163 at (373,181) and from 22 to 194 at (496,182). In the dry Sierra view the changes were 85 to 207 and 79 to 220. An existing 9 × 9 sample in the taxi’s shadow remained unchanged in both cars. These are display values on a 0–255 scale.

The Sierra V8 also completed the full 7,924.35 m Harbor drive in night rain at e43f605. The stepped Chromium gamepad run reached all five stops with live traffic and no registered contacts. The truck stopped 0.19 m past the scripted target on the Ridge Highway approach. The drive included selected rendered frames.

The production build and 723 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Give the player audible tire contact on pavement and gravel

`scripts/check-road-mix.py` observed two tire sources during both drives and the additional gravel source on Cedar Pass. Moving from outside to the driver seat lowered the wheel filter cutoff from 8,900 to 1,360 Hz. Both cars measured zero wheel signal after braking to rest. Chromium also checked the mute and horn controls in eight layouts.

`scripts/check-tire-sound.py` replayed both 15.26 s powertrain runs in stereo with tires at 55% master volume. The highest absolute sample in the engine and wheel mix was 0.518. At 20 m/s the isolated Integra tire RMS went from 0.0206 dry to 0.0262 wet and 0.0116 inside on the wet road. Sierra readings were 0.0227, 0.0278 and 0.0130. These are linear amplitudes on the same speed trace, with ambient weather and passing vehicles excluded.

The production build and 725 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Time the intake and exhaust pulses for the Integra and Sierra

The Integra now routes cylinders 1 and 4 through one exhaust port and 2 and 3 through the other. The Sierra carries the spacing between firings on each bank through to its outlet. At a steady 2,400 rpm, the Sierra retained strong 60 and 100 Hz components either side of the Integra’s 80 Hz firing note. The starter in both cars follows the speed of the crank against compression.

I listened to exterior and closed-cabin runs and compared the previous and revised AudioWorklets using identical 763-step control traces for each car. At 55% volume, Sierra idle from 1.55 to 2.40 s rose from −37.70 to −31.68 dBFS RMS after a 250–4,600 Hz bandpass. Over 4.2 to 4.5 s the 128 Hz bin in the Integra fell from 18.6% to 13.9% of the signal power using Welch’s method with 4 Hz bins. At full volume the largest sample in the stereo engine and wheel comparisons reached 0.891 of full scale. The runs exclude other traffic and ambient weather.

Optimizing the renderer preserved all four matched engine WAVs sample for sample at 16 bits. The stereo wheel mixes differed at most by one quantization step, including when repeating an unchanged browser run. The Sierra switched between the 5.3 L and 2.7 L and released both contexts before the Integra started. The control checks covered eight emulated screen sizes.

The simulator ran a fresh drive with each powertrain at 50 steps per second on runway 36. Both accelerated for seven seconds without ignition cuts or contacts, then stopped. Peak speeds were 64 mph for the Sierra and 65 mph for the Integra. In a separate real-time pass on Ridge Highway, the change in filter on moving into the Sierra cabin was abrupt.

The production build and 726 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Follow the engine from the cabin onto the sidewalk

Both engines now blend between camera views. In the Chromium check, the Integra roof slid through 42% open with cabin filtering at 0.773, reached 0.46 fully open and returned to 1 when shut. Walking away reduced engine gain from 0.859 to 0.223 for the Integra and from 0.828 to 0.208 for the Sierra. Both returned to centered, full-level cabin audio when the driver got back in.

Stereo engine recordings at 2,400 rpm and 55% volume preserved centered exterior levels. Moving the Sierra source from one side to the other changed left and right RMS from 0.1195 and 0.0199 to 0.0199 and 0.1198. During the Integra roof segment RMS rose from 0.0686 to 0.0799 compared with 7e33ab8. Control checks covered eight emulated layouts. The comparison player switched recordings at the same point in the drive and played at five viewport sizes.

The production build and 727 tests passed. Chromium touch emulation covered reversing, braking, routes, cameras, a Skyhawk climb to 39 ft at 75 kt, transfer to the 738, touchdown at 174 ft/min and shutdown. The final runs logged no console or HTTP errors. Physical phone verification remains open.

## Reach flaps directly in Flight view

Manual pilots can move the flaps from the upper right of the Skyhawk and 738 screens. The number shows the selected setting and the bar follows the wing surfaces. Opening Trim on the left keeps the flap buttons in place. The 738 shows automatic flap selection in guided flight and keeps Spoilers beside Gear in manual flight.

Chromium touch emulation covered all four Skyhawk and nine 738 flap settings, full travel and retraction, and using flaps and trim while holding the yoke and rudder. The flight journey included a Skyhawk climb to 39 ft at 75 kt, a transfer to the 738 at 1,575 ft and 188 kt, touchdown at 174 ft/min and engine shutdown. The production build and 727 tests passed. Physical phone verification remains open.

## Give Port Alder dedicated left turns

Library Street gained eight left-turn lanes, Grand Avenue 30 and Ferry Boulevard 30. The median opens at the dotted line, then a solid line and two arrows mark the turn queue. The stop bar spans both lanes. Both signal heads reflect in rain. Bridge supports no longer protrude through the sidewalks.

The first Sierra drive stopped at the Alder Fuel entrance after about 2.43 km. A following pickup overlapped the bed while pedestrians waited in open space ahead. After the driveway clearance fix, a Chromium gamepad replay drove 7,924.62 m from Pine Hills to Ridge Highway through Crown Center, Alder Fuel and Harbor Pier with no reported contact. The same build supplied the complete drive before the final signal reflection and CPU changes. Separate tests covered pedestrian braking at the opposite driveway, parking, pumping fuel, and ignition cutoff on both vehicles.

The Integra entered the turn lane at Library and Market in night rain, waited for the opposing stream, turned onto Market and stopped after 123 m with no contact. Chromium rendered the cabin and mirrors at eight sizes from 320 × 480 to 1366 × 768. Flight checks covered Skyhawk climb, transfer to the 738, landing and shutdown. The production build and 732 tests passed. Touchscreen and gamepad tests used emulation.

## Climb Ridge Highway

The city median now tapers into two 3.66 m lanes. Pavement markers and edge lines pick up the headlamps. Two tail reflections remain visible as the truck climbs past 30 m in the rain and brighten when the driver brakes. Beyond the homes, either side of the car can trigger the shoulder rumble.

In Chromium with an emulated gamepad the Sierra covered 985.13 m from the city boundary, climbed 40.02 m and stopped in a bend with no reported contact. The recorded poses put only the right wheels over the strip during this maneuver. The isolated Web Audio test produced 50 and 80 impacts per second on opposite sides in both vehicles. It used scripted tire contacts at 15.24 and 24.384 m/s.

The production build and 736 tests passed. The Sierra's wet cabin and mirrors rendered at eight emulated sizes from 320 × 480 to 1366 × 768. The dashboard map lacked a road under the arrow above Alder Heights. Physical phone verification remains open.

## Extend the dashboard map from Library Street to Eagle Lookout

In the Sierra and Integra, the road vanished from the in-car map when the last city street left the display. The vehicle arrow now follows the same surveyed road, even without route guidance. Lake Alder, the estate drives, the change to gravel and the single-lane bridge help locate the next bend. At the same point near the start of the climb, the dashboard displayed 11 m and +12% going up and 11 m and −12% coming down.

The Integra drove 985.25 m uphill from Library Street in daylight with the driver camera selected. It stopped in the first bend at 40 m elevation. The five sampled map frames followed the road and kept the mirrors active. The simulator recorded no contact. Steering and pinch zoom worked together at eight sizes from 320 × 480 to 1366 × 768. The Integra drew parking guides at both steering angles. The Sierra restored the forward view and zoom with the brake held after reversing. The production build and all 737 tests passed. Browser checks used emulated touch, a simulated gamepad and software WebGL.

## Retune the Sierra V8 and Integra turbo under load

The Sierra now carries the common V8 firing tone through the exhaust while retaining the uneven spacing of each bank. The Integra has a short reflected exhaust path, quieter mechanical noise at idle and more intake sound as airflow rises. The starter follows crank speed and briefly runs free as the engine catches. All three available engines use the same updated processor in the worklet and compatibility path.

The 844 × 390 browser drives reached 64 mph in the Sierra and 65 mph in the Integra, then stopped. Each car's captured inputs were also replayed through both audio versions with dry tires, wet tires and a closed cabin on wet pavement. Listening checks included starts, full throttle, lift and braking. The sound remains synthesized. The build and 738 tests passed.

## Walk from the grille to the tailpipes

The stereo image now follows each engine block and both exhaust outlets on foot. Opening the Integra hood exposes more valve and fan sound as the panel lifts. In Chromium both cars shifted the balance toward the nearest source, faded down the street and returned to centered sound on re-entry. Tests also covered the Integra roof, the Sierra engine swap and a stationary start on a 12% grade. The centered browser recordings differed by at most one 16-bit step from the previous build.

The production build and 739 tests passed. On each aircraft, a third touch moved flaps and trim while holding the yoke and rudder across eight emulated sizes, from 320 × 480 to 1366 × 768. The test now checks that flaps return on resume and tracks the new yoke after each intentional pause. The Skyhawk climbed, the aircraft switch transferred to the jet over the city and the jet landed at 174 ft/min before shutdown. Physical phones remain unverified.

## Hear the shutter close at 61 Airport Road

The camera on foot now checks the engine and each exhaust tip against city walls. The residential garage door shades light and muffles sound along its moving lower edge. At night the two headlight patches on the driveway faded to the surrounding pavement level when the door closed. Both the Integra and Sierra sounded quieter through the shutter and regained their open-door levels on the way up. The high-frequency loss and overall attenuation are approximations.

The browser captures cover a rainy night from inside the car and outside the garage. At Alder Fuel both reference cars still showed separate beams on the wall and stronger red reflections under braking. The production build and all 740 tests passed. The door test checked all 1,640 residential bays, including the 82 where a parked vehicle intercepted the original two-metre test ray outside the door.

## Walk through Alder Market

The side walls on Library Street now have continuous masonry courses, rainwater heads and downpipes, a meter cabinet on the east side and a ventilation grille on the west. The canopy no longer obscures the shop name from the front walk. Enter between the yellow bollards and follow the tiled centre aisle past the checkout belts to the backlit drinks coolers.

The rainy-night walk exposed drops in front of the shelves. Each roof now blocks falling rain in the shared world. The rain layer gets quieter under the pump canopy and softer again inside the shop. The Integra and Sierra retained their separate headlight patterns. Both drove to the pump, stopped, dispensed fuel, paused, resumed and cut off the pump on restart. The build and 741 tests passed.

## Step out beside the pump

Walk at a dispenser now places you by a clear front door facing the handle. On the raised forecourt, both cars offered the correct driver door and vehicle name. The previous exit could put the driver on the sidewalk across the forecourt. Inspection now compares the car and pedestrian heights instead of requiring sea level.

At 844 × 390, both cars reached a pump, refuelled, stopped dispensing on restart and shut down. On foot, the driver door opened and closed on each car. Re-entry restored the refuel prompt at exactly the parked coordinates. Saved volumes from exit to re-entry held at 39.4443 L for the Integra and 74.5667 L for the Sierra. The Integra also opened on a 320 × 480 rainy night. The production build and 741 tests passed.

## Seeing the car at Alder Fuel after dark

The pump panels now reflect across the passing bodywork. The two map lights and the rear cabin lamp fade on with a door in the Integra and Sierra, including away from the pumps. Chromium screenshots cover day, rain at night, driver and walking views, and screens from 320 × 480 to 1366 × 768. A six-position night drive in the Sierra recorded mean luma of 3.2, 3.4, 14.6, 14.5, 12.9 and 3.1 over the same area of the truck between (395,190) and (455,233) at 844 × 390. The baseline stayed between 3.1 and 3.2. The truck braked to a stop beyond the roof. The production build and 742 tests passed.

## Shadows under the tyres and open doors

Soft shadows now follow the car’s wheel contacts, including the floor under the rear bumper and the open door beside a pedestrian. The car has one extra draw in the chase view at every measured point of the pump drive. The Sierra started, drove past all four dispensers and stopped clear of the canopy. A daylight stop on the Ridge Highway grade and a rainy stop outside Alder Coffee confirmed that the nearby road kept its original brightness while the patch beneath each car darkened. The grade sample went from 34.7 to 16.7 and the city sample from 71.7 to 56.2 on a 0–255 scale. In the daylight Camry check at the same spot, the patch under the bumper went from 22.9 to 15.1 and the nearby road stayed at 87.1.

The production build and 743 tests passed. In Chromium with touch emulation at 320 × 480 and 844 × 390, a third finger extended and retracted the flaps and adjusted trim on both the Skyhawk and 738 while the yoke and rudder stayed held. This sweep used the larger controls on the opposite side. It did not include physical devices.

## Pass under the Market Street lamps

The streetlamps illuminate the player car as it rolls past Alder Coffee. In 844 × 390 Chromium side views the mean display brightness of the Integra’s doors rose from 4.1 to 10.8 and the Sierra’s from 6.5 to 14.7. The road beside the cars held at 44.8 in rain and 29.1 in dry conditions. Both cars started, drove north under the lamps and stopped. The clear driver views at night and the daylight Integra chase view matched the previous build pixel for pixel. Browser captures also covered the dashboard, the view after walking to the curb and the Integra in rain from 320 × 480 to 1366 × 768. The production build and 744 tests passed.

## Walk through Alder Market

The front windows now frame a pair of sliding doors. In Chromium with touch emulation I walked from the pump lane to the coolers in daylight and again on a rainy night. I stood still in the doorway for 5.5 seconds of simulation time, watched the doors close from inside and walked back out through them. Both walks used the 844 × 390 directional pad with keyboard input for the turn. The rainy approach also used the pad at 320 × 480. The daylight approach cost two additional draws and 708 triangles. The production build and all 744 tests passed.

## Hear the entrance from the cooler aisle

The rollers and motor follow the measured speed of the door leaves. Rain and traffic carry through the opening, with the cooler fans behind them. In a controlled Chromium stereo render the mix rose by 7.1 dB with the doors open at a listener position 1.6 m inside. Listening to the first pass exposed a prominent motor buzz. The second pass reduced that tone and added roller variation and a tap when the seals meet.

On the rainy walk the motor reached the opening and closing rates and the seals sounded once. Muting stopped both machinery sources and unmuting restarted them without an extra tap. Touch emulation also covered three simultaneous inputs on both aircraft across eight sizes from 320 × 480 to 1366 × 768. Flaps and trim responded with the yoke and rudder held. The production build and 745 tests passed. Physical devices remain untested.

## A drink for the drive

From a parked Integra in daylight and a Sierra in night rain, the driver walked through the sliding doors, picked a can, scanned it, paid $2.25 and returned to the same car. Each visit used a different register. Both recorded one scan. The can appeared in the cup holder and disappeared after drinking while stopped. The scanner beep was audible in a separate stereo render through the city audio graph.

Chromium touch emulation covered the 320 × 480 shelf view, 390 × 844 register, landscape walking, tablet and desktop. Moving the can up cleared the small phone prompt. The production build and 747 tests passed. Physical devices remain untested.

## Daylight in the cabin

The first shopping drive exposed how much detail disappeared in shadow during the day. Window light now reveals the vent mesh and shifter on the Integra, the steering controls and stitched armrest in the Sierra and both cars’ door trim.

Chromium repeated engine starts and low-speed Market Street drives in both cars. Checks covered 320 × 480 and 844 × 390 through the windscreen, the console, and 900 × 620 passenger, sunset, wet daylight, night rain and chase views. All 16 pairs kept their original draw counts and triangle counts. Both 900 × 620 rainy night frames matched pixel for pixel. In daylight, samples of the street, hood, speed readout, sky and navigation display also matched. The production build and 747 tests passed. These checks used touch emulation and software WebGL.

## Fitting drinks in the two front consoles

Following a purchase at each checkout, the orange soda now sits inside the front Integra well and the driver-side Sierra well. The cans lift vertically before moving across the trim. Chromium replayed the walks and sips, opened both sets of doors in the fleet viewer and downloaded both detailed models. The downloads matched the exported files byte for byte. Sampling all four exported openings at 24 angles found a 52 mm drop from the plate to the pad and an unobstructed 66 mm passage. The production build and 747 tests passed.

A separate check against the live production site at 6e50b06 exercised both aircraft at 320 × 480 and 844 × 390. With the yoke and rudder held, a third touch extended and retracted the flaps and adjusted trim. Screenshots show Flaps 10 in each aircraft. These checks used Chromium touch emulation. Physical phones remain untested.

## Crossing the pump pad in rain

Alder Fuel now has a jointed concrete pad, two slotted drains and worn asphalt approaches. The twenty overhead fixtures reflect on exposed pavement. The brighter red brake reflections remain visible on the approach, while sheltered wheels regain grip and throw less spray. The Integra drove through at night in rain and the Sierra in daylight. Both braked to a stop beyond the second drain. Captures include the driver’s seat, rear chase view, mirrors and walking on phones, tablet and desktop sizes in Chromium. The build and 749 tests passed, followed by 23 focused checks after adjusting glare.

## Tyres on the concrete pad

Driving across either drain now gives a short double impact at each axle. The quieter concrete cuts, tyre resonance, cabin attenuation and left and right contact timing follow the vehicle. The Integra and Sierra crossed in both browser runs with 16 steel impacts and 20 concrete impacts each. The simulated steering and wheelbase set the timing. Stereo replays in the cabin and outside used the captured engine settings. The build and 751 tests passed.

## Wet tyres and stepping out at Alder Fuel

The Integra and Sierra leave temporary tyre tracks as they enter the sheltered pump lanes. A small steering correction on the entry run displaced the Integra’s path. Both cars came to a stop between the dispensers. Walking at this position previously moved the driver to the street. Walk now uses the clear space beside a front door anywhere on the paved apron. The driver could look back at fresh tracks, wait for them to fade, and get back into each car at the original coordinates with the engine off. The hose still requires a stop beside a dispenser.

The build and 752 tests passed. Chromium with touch emulation also extended and retracted flaps and changed trim with the yoke and rudder held in the Skyhawk and jet, at 320 × 480 and 844 × 390. The usable scene estimates ranged from 68.5% to 80.6%. These checks still need physical phone coverage.

## Reading the road beside Alder Market in rain

The twenty overhead panels used to merge into a broad white patch beside the shop from a low seat. Each now projects its own rectangular footprint, with a softer reflection near the shop corner. The paired headlights on the wall and the two red reflections behind the Integra remain visible. A 324 × 84 sample at the corner went from 29.45% near-white to zero. The Sierra’s wet wall view also cleared. Its four dry views at the Library Street exit matched the original pixels.

The Integra stopped before a pedestrian with a dog at the exit, crossed the raised sidewalk and turned right onto Library Street. After unwinding the steering it was within 0.1 m of the lane center. The production build and 752 tests passed. Chromium captured the road from the seat and on foot, low and high beams, and the rear of the car before and during braking. The Integra driver views include 320 × 480, 844 × 390, 768 × 1024 and 1366 × 768. These were software-rendered browser checks with emulated touch.

## Independent brake lamps at the Library Street exit

The Integra hatch strip and the Sierra cab lamp now illuminate when the driver presses the brake. The outer tail guides stay dim after release at night. Red stop segments brighten within the outer lamps on both cars. All four road and traffic models were rebuilt, including the Integra traffic headlamp rows.

The production build and 752 tests passed. In Chromium with emulated touch, both center lamps lit during daytime and returned to their initial brightness on nighttime brake release. The 14 matched captures include clear and rainy views, portrait and landscape. See PERFORMANCE.md for the screen samples.

## Paired shadows at the Library Street exit

The Integra and Sierra now cast separate shadows behind the yield post. Light continues to the open side of the market corner. Concrete islands stay impassable and the spaces between pump cabinets admit beams. The production build and 754 tests passed. The comparisons include low, high and fog beams, walking beside the Integra, the Sierra on a dry road, and a wet drive on the approach to pump 1.

In Chromium the Integra started at x = −1025 m, made a steering correction on the approach and stopped at x = −1052.015 m. The refuelling prompt appeared after engine shutdown. The mobile and desktop captures use browser emulation.

## Seeing pedestrians from Alder Fuel

Both driveways now have a braced overhead lamp and a pedestrian yield sign level with the row of painted triangles. The arm reaches over the outer pump lane while the footing stays clear. The first closer pole position interfered with through traffic. Moving the footing back and placing it beside the yield triangles restored both outer lanes and kept the sign clear of the Walk button in the 844 × 390 daylight check.

In the rainy Integra drive the car stopped for a pedestrian with a dog at x = −1015.047 m. The driver crossed the sidewalk, turned right onto Library Street and stopped at x = −1003.045 m, z = −279.636 m. The production build and 754 tests passed. See PERFORMANCE.md for the matching daylight and rain captures.

On the public deployment at 0338da0 both the Skyhawk and the jet extended and retracted flaps, changed trim and retained the yoke and rudder positions during three simultaneous touches. Chromium touch emulation covered 320 × 480 and 844 × 390. The estimated open area ranged from 68.5% to 80.6%, with no overlap at the horizon. Physical phones remain untested.

## Library Street from the fuel station to Market

At Willow, a Mini had already reserved a left turn when the player started moving. The Mini crossed the player’s path and stopped the Integra at z = −319.68 m and the Sierra at −321.41 m. It now waits clear of the through lane and resumes after the driver passes. A stationary player can still be passed.

Both Chromium runs started the engine at z = −296 m, crossed Willow under power and braked behind traffic waiting at the Market Street red light. The Integra stopped at −386.63 m in daylight and the Sierra at −389.11 m in night rain. Neither drive recorded blocked travel. The earlier test with the throttle held into the queue made contact with a stopped car. The production build and 755 tests passed.

## Marina Way and Harbor Drive

Thirty signs cover 934 m of the 25 mph approach and 3,580 m of streets at 20 mph. A driver with a high cruise target approaching an empty Marina Way junction at 25 mph used to slow to 13.29 mph, then pass the new sign location at 31.32 mph. In the same isolated traffic replay the driver held 25 mph through the junction and passed the sign at 20 mph. The return and rain cases passed too.

The Integra drove toward Harbor Drive in daylight and braked at z = −1420.76 m. In night rain the Sierra reached −1416.32 m. No blocked travel was recorded. Both views show the cyclist waiting at the intersection. The production build and 756 tests passed.

On the public site at fba694c, Chromium extended and retracted the flaps and changed trim on both aircraft while holding the yoke and rudder. The emulated 320 × 480 and 844 × 390 viewports retained 68.5% to 80.6% open area. No control touched the horizon. Physical phones remain untested.

## Lighting the last crossing and the waterfront walk

Library Street now has 26 lamps between Airport Road and Harbor Drive. The promenade beside Harbor Pier has 28 lanterns, 27 benches and two guardrail sections. The new lights reveal the cyclist and the pedestrian under an umbrella, reflect in rain and light the doors of the parked Integra.

The 500 m path check sampled a walking line at 25 cm intervals and verified the pier opening. Both reference vehicles drove to the Harbor Drive stop again without blocked travel. The browser checks included walking, chase view, low and high beams, rain and daylight, and emulated sizes of 320 × 480, 844 × 390, 768 × 1024 and 1366 × 768. The production build and 758 tests passed.

## Tap or hold the horn

Hold the horn on screen or press H for a sustained note. A tap gives a short toot. The Integra uses a brighter 400/500 Hz pair and the Sierra a lower 335/435 Hz pair with a longer release. Each simulated diaphragm starts and stops separately. Compared the original, tap, hold and cabin renders in Chromium. Verified horn and brake together, transfer to the keyboard and release. The production build and 759 tests passed.

The Sierra completed all five stops in night rain, covering 7.92 km to Ridge Highway with no collisions detected in the automated drive.

## Flaps on Board flight and Final

Guided departures and approaches previously showed just a flap reading. Use − and + next to Flaps to take control and change one notch. Open Trim to inspect it before deciding whether to intervene. Both Flight view and Full panel support these actions.

In Chromium the 738 switched from the cabin to the cockpit with flaps 5 to 10 while another finger panned the view. On final, retracting selected 25 from 30 and the position meter followed. Opening Trim left guidance engaged. A trim change restored manual control. The production build and 759 tests passed.

## Westview Drive and the highway entrance

Eight 25 mph signs and 26 more lamps lead from Birch Lane to the highway junction. The two approaches on Westview now have stop signs, painted stop lines and marked crossings. Both paths reach paved waiting areas with benches. Library Street continues straight into the hills.

In 252 staged encounters, cars leaving Westview or turning across a driver returning from the hills made contact 59 times before the change and zero times afterward. Another 168 encounters approaching from Library Street ended without contact. These checks used the Integra in clear weather and Sierra in rain at 16 m/s. Browser drives in daylight and night rain continued across the junction and stopped on the highway without a reported collision.

A 390 × 844 touch run started the Skyhawk, climbed to 39 ft, switched to the 738 over Port Alder and checked the manual pause and the guided approach. The simulator reported a 174 ft/min touchdown. After takeover both engine switches responded to shutdown. The production build and 760 tests passed.

## Anti-lock braking down to Westview

The player vehicles now vary hydraulic pressure when the wheels begin to slip. The pressure releases trigger short pump and valve sounds. The shaft and wheel animation slow relative to the car under braking. The suspension accounts for the distinction between free rolling downhill and holding the car on the same grade.

The 844 × 390 Chromium touch checks measured 34 pressure releases on the wet Sierra descent and 26 for the Integra in dry sunset conditions. Both held at zero speed after the stop. The production build and all 762 tests passed.

## Highway 8 into Port Alder

Returning drivers pass a 12% descent warning and a reduced speed sign before the timber gateway. The next signs mark 25 mph and the Westview Drive intersection. On the way uphill, a winding road sign introduces the forest bends and another warning marks the end of the pavement before the gravel course.

Both cars descended from the crest and braked before Westview in Chromium. The Sierra in night rain came to rest at z = 1,319.42 m and the Integra at sunset at z = 1,322.89 m. The new high beam picks up the grade warning at the edge of the pattern. Rain and fog now hide distant static tiles once the entire tile is effectively obscured.

## Combustion through a shift

The Integra and Sierra now use the torque delivered to the clutch or converter for sound and gauges. Pedal position still controls inlet flow and turbo recirculation. The V8 retains more of the pressure difference between banks under load. The Integra gives more weight to the shared collector and less to broadband noise. The workshop shows torque in N·m and power in hp beside the bars.

At 41 mph on lift, the Sierra previously showed 19% load with zero input torque. Both cars now showed zero on overrun. With the crank turning through 720° in the assembly check, each piston lit once under power and stayed dark during fuel cut. On the live 982a06f release, the jet and Skyhawk also retained both control axes during flap and trim input at 320 × 480 and 844 × 390 in Chromium.

## Westview at road level

At sunset, the Integra's forward view lost the median, asphalt and edge line for part of the return from Highway 8. A diagnostic tint identified the field below the road. Shorter ground triangles around the city restored the marked approach and intersection while retaining the horizon and the holes for parking ramps, water and the runway.

On the same approach in the Sierra, wet streaks ended in a straight line across the carriageway. The rain pass now follows each surveyed change of slope and returns to a single quad per streak on level streets. The [FHWA study on wet pavement markings](https://www.fhwa.dot.gov/publications/research/safety/15065/002.cfm) describes how surface water affects night visibility. The simulation uses an artistic approximation.

## Pine Hills on foot

The first return drive passed the path to Plaza Way without any visible indication of the entrance. A timber gateway marks each of 12 residential paths along Library Street. The entrance from Westview has planted borders, a pair of lanterns and street names facing both ways. Walking across each block now takes two gradual slopes in place of the abrupt 94 mm height changes.

## Library Street gardens

The Integra and Sierra passed the same uninterrupted panels on either side of the road. The 24 street-facing yards now have capped posts, stone piers, battens and staggered planting. Twelve red hydrants stand beside the walks, each aligned with a two-way blue reflector at the median. Checking the pedestrian routes at Pine Avenue exposed a pier too close to a turn. Narrowing its base and leaving the corners open restored clearance. The lawns now have mowing lines and fine grain. Along this stretch 196 firs have tiered, irregular branches.

## Boarding from the sidewalk

All five bus stops and both River Line lifts sit on paving 60 mm above the road. The old height check hid the arrival and boarding actions on that paving. In Chromium the Market Street lift now offers **Take train**, and the camera follows the rider to the train bound for Crown Exchange. At Library Street the player started and cancelled a wait, then boarded a bus with its doors open and stepped back onto the same sidewalk. At Pine Avenue the walking signal now appears before stepping off the curb. The daytime and rainy night runs both showed nine seconds and then eight seconds left in the crossing.

## Pine Avenue on foot

The old signal bases stood in the walking line. At all 20 signalized intersections the bases now sit beside the ramps. Each of the 80 corners has a flat landing between the two grades. Pedestrians have room to pass between the landing and the signal. From the opposite sidewalk the crossing behind the player no longer tells them to wait.

## Starting on green

When the Integra waited at the red light on Library Street, an oncoming pickup took the left turn as soon as the light changed. It cut across the Integra's lane and the simulator registered a collision. Opposing turns now give the driver at the stop bar time to start. In Chromium the Integra at sunset and the Sierra in night rain both crossed Pine Avenue from a standing start and braked to a stop beyond it. Neither run registered a collision.

## Passing on Library Street

The first person with an umbrella blocked a 320 px phone view 2.63 m into a walk. Moving the player farther from the corner exposed another conflict in the middle of the crossing, then a pedestrian approaching from the side at the exit. Walkers now check the space on both sides of a head-on encounter. At the exit they slow down when their paths would intersect. Feet follow the city paving survey, correcting a 65 mm gap above the Pine Hills sidewalk.

With Forward held from the same parking spot, both the daylight and rainy night runs covered 30.4 m and reached the opposite sidewalk. A second 320 px touch run entered on Walk and passed the oncoming umbrella on the stripes. All 773 tests passed. The jet check now tests that the two flap buttons remain available during a guided approach in all eight layouts.

## Library Street storm drains

The old atlas repeated the same blurred rectangle at the curb every 16 m. Concrete joints, weathered iron frames, crossbars and bolts now follow actual blocks. In rain, water darkens the gutter and moves toward each inlet. No frame crosses a stop bar or runs out across a river span.

In Chromium the Integra at sunset and the Sierra in night rain drove along the curb at Market Street. Each triggered four right-channel impacts at the inlet and stopped without contact. The recordings compare both tyre mixes in the cabin and outside. All 776 tests passed, including the comparison between frame positions in the road mesh and the wheel survey.

## Market Street crossings

Seventy-two corners now give each crossing its own graded approach and warning panel. Concrete darkens and catches rain under the streetlights. A 320 px night walk showed both tactile strips clear of the signal base. A separate survey found continuous paving across 570,312 samples around the new corners and checked the ten public garage lanes.

The original Exchange Street photo route exposed a blocked path along the curb. Two longer arms keep that walk open. Moving the anchor hardware to a shared batch brought city geometry back within the original budget and kept the paving visible at altitude. All 776 tests passed after the corrections.

## Under the Alder Fuel canopy

In the first run both windshields still received full rain three seconds after stopping at the pump. The Integra and Sierra now sample the rain at the glass. Both use the motor position to move the blades, clear droplets and play the linkage sounds. They accelerate in heavy rain and finish the current cycle before stopping under the canopy. The production build and all 777 tests passed.

The Integra drove 49.6 m and the Sierra 50.8 m through the bay, stopping at the pump and again outside. In both drives the glass reported full rain, then zero at the pump with the blades parked, then full rain again. After leaving cover, the sound graph registered seven further reversals for the Integra and six for the Sierra. Neither drive registered a collision.

On the public site at 2899ed9, Chromium touch emulation at 320 × 480 and 844 × 390 retained yoke and rudder inputs while a third touch changed flaps and trim. The Skyhawk and jet both extended and retracted. Across the four views, 68.5% to 80.6% of the screen remained open with the central horizon clear. Physical phone checks remain open.

## Orchard House parking ramp

On the original drive the Integra and Sierra both reached B1 with dry windshields while the tires still used the full wet-weather reduction. The simulation now samples the front and rear axles separately and uses their average for grip and wheel noise. Tire spray follows the grade and comes from the trailing wheels.

The grip multiplier rose from 0.74 at the ticket gate to 1.00 on the descent, with 36 readings in the Integra and 38 in the Sierra. With the same inputs as the original runs, the Integra stopped 1.33 m earlier and the Sierra stopped 1.59 m earlier. Neither hit the wall. These are in-game measurements. The production build and 778 tests passed, including coverage of the public underground garages, the estate, a rooftop deck and reversing on the ramp.

## Listening with reduced bass

With the same simulated idle near 750 rpm, the strongest components of the Sierra V8 and Integra were 50 Hz and 125 Hz respectively. A two-pole 180 Hz high-pass filter reduced idle RMS by 5.73 dB for the V8 and 1.83 dB for the Integra. Both lost about 2.4 dB during acceleration. This controlled comparison isolates the effect of reduced bass. It does not characterize a particular phone.

## Sierra bank pulses and Integra induction

Recorded both vehicles on Runway 36 before and after the sound change using Chromium at 844 × 390. Each 15.26-second run included startup, seven seconds under power, lift, braking and shutdown. The pedal and gear inputs matched across all 763 frames. Startup jitter varied by up to 12 rpm on the Sierra and 25 rpm on the Integra. The vehicles reached 64 and 65 mph respectively and stopped without impacts. The build and 778 tests passed.

Listened to the engine processor in isolation and through a two-pole 180 Hz high-pass filter. In the 1.68 to 2.48 s idle window the Sierra lost 4.76 dB with the filter, down from 6.43 dB. The strongest full-range peak was 43.75 Hz. On the Integra it moved from 127.5 to 77.5 Hz. The new exterior peaks over the whole run were 0.398 and 0.455 of full scale. A controlled 4,800 rpm test checks that the V8's 320 Hz firing note stays within 6 dB of the stronger bank peak.

## From starter engagement to the last compression stroke

Recorded and listened to the Integra and both Sierra engines in Chromium. Compared 15.86-second drives in the 1.5 L and 5.3 L cars with the same pedal inputs on the previous production build from before both audio changes. During cranking from 0.18 to 0.58 s, the exterior signal above 2.5 kHz dropped 11.23 dB on the V8 and 11.59 dB on the Integra. Both still have a distinct engagement and motor sound. The engine processor kept reporting the falling shaft speed for 28 updates after the ignition cut in each drive. The last 100 ms of all four new cabin and exterior WAV files were silent to within one 16-bit sample unit. The production build and 779 tests passed.

## Crossing Market Street at Library

Replaced a 2.5-second start window with up to seven seconds and extended clearance to 15 seconds. The raised hand flashes alongside steady amber digits, then remains lit without digits. The walk tone ran at nine taps per second in Chromium at 44.1 and 48 kHz with 10, 30 and 60 updates per second. The previous chirp produced seven, nine and ten sounds respectively over the same two seconds.

In two uninterrupted walks from the staged curb, held the touch control at 40.77 seconds into the cycle. The display showed **Walk** at the start, ten seconds while crossing and no crossing cue on the far sidewalk. Both the 320 × 480 rainy night and 844 × 390 daylight runs covered 23.86 m. Compared close-ups at 1366 × 768 and 768 × 1024. All four views used browser emulation.

Then checked through traffic and restored early admission on a clear green. A tracked car on Market maintained 9.41 m/s without braking through the observed approach. The Integra followed the first Harbor drive cue from Pine Hills and stopped 27 m before the turn. The longer crossing phase still costs about 9% of sampled vehicle throughput over five minutes. The production build and all 780 tests passed.

## Permissive left turn on Market Street at Union Square

A driver waiting at Union Square missed five consecutive greens. Saved the traffic before the first green and replayed it from the sidewalk. In both daylight and night rain the driver advanced 9.91 m beyond the old waiting position, stopped with the wheels straight and turned after oncoming traffic passed. In the rainy replay the car was turning 12.7 seconds after green and on Union Square at 16.3 seconds. In the original build it was still behind the bar.

In ten minutes at 50 ms per step, the same stopped left-turn driver led the queue at both ends of a green 26 times across the sampled approaches, down from 126. The total across all movements fell from 140 of 1,124 observations to 39 of 1,176. At 100 ms sampling intervals the vehicle footprints near the 94 signalized intersections did not overlap in either run. No pedestrian signal lost its entire walk interval in the revised run. See PERFORMANCE.md for wait times and simulation cost.

The production build and 781 tests passed. Drove the Integra past the left turn from Airport Road to Laurel Street and stopped with no contact at 844 × 390. The van test covers crosswalk clearance, opposing traffic and a flight joining during the wait.

## Couriers and Route 7 on Market Street

Replayed the same daylight approach to Maple Street from a saved queue. Before the change the bus was still at the stop line 22.27 seconds after green. This time it advanced 12.5 m, waited with its rear bumper 30 cm beyond the stripes and completed the turn onto Maple. At Plaza Way a courier rode 7.58 m past the original waiting point, signalled while stopped and brought both hands back to the bars to turn. Checked the front and rear bicycle reflections in night rain.

With a 320 × 480 touch viewport the panel used to hide both grips and a drawer control covered part of Bell. The six riding controls now fit in one row. Checked hit targets in the handlebar view at 320 × 480, 400 × 320, 568 × 320 and 844 × 390 and tested the chase view at 768 × 1024 and 1366 × 768. Reached Exchange Street after 99 m of riding with Left, Sprint, Bell, Bars and Chase input. These were browser checks with software rendering. The production build and 783 tests passed.

Over ten simulated minutes in clear weather, the five buses covered 6.37 km in total across 55 blocks, up from 5.80 km across 50 blocks. The 116 cyclists finished 1,978 blocks over 283.87 km, up from 1,877 over 269.24 km despite taking fewer left turns. We also checked simultaneous yoke, rudder and flap input on the production site at 9f9efce.

## Reading a turn through the rain

The Integra and Sierra now cast an amber reflection on the signalling side. Both sides flash with hazards, even while the brakes are held. Selecting reverse adds two white glints at the reversing lamps. Traffic uses the positions, colors and timing of the model's actual lights. Route 7 has separate tail and stop intensities, a high stop strip and a side repeater.

Compared seven night rain states per car outside Alder Market and two phases of the bus signal on Market Street in Chromium. Took both cars to the pump, parked, dispensed fuel, restarted to stop the pump and checked the driver door and return to the pump on foot. The production build and 784 tests passed.

## Opposing left turns at Grand and Library

A station wagon and pickup reached the head of their turn lanes a tenth of a second apart. At the next green only the pickup could enter. The wagon waited through a second cycle. With the same vehicles, positions and individual waits restored, the wagon moved 56.95 seconds earlier in both wet and dry runs. In daylight it cleared the intersection at 111.85 seconds on the simulation clock, down from 179.40. The pickup still cleared by 115 seconds.

Added dotted guides and tire wear at all 32 junctions with matched turn lanes. Both drivers can wait inside on green while through traffic passes. Route 7 still needs the full turn. At Market and Library an early test in rain found a 100-second stop for one bus. Holding an opposing left request during the through traffic startup interval let it move after 43 seconds. A bus on the other axis at Grand still had a long wait.

Checked the view on foot inside and outside the crossing. Both streams stayed stopped when the player was in the crosswalk. A first drive let the idle car creep forward, so both timed passes used the brake until green. With a controlled clock and live traffic the Integra drove 64.83 m in clear daylight and the Sierra drove 63.61 m in night rain. Both stopped beyond Grand without a recorded collision. The production build and 786 tests passed, including two 6.18 m vans meeting at each receiving lane width in clear weather and rain. PERFORMANCE.md records the narrower and broader traffic results.

## Short blocks on Grand and Ferry

Replayed the wet queue that left Route 7 stopped for 102.65 seconds at Grand and Library. With the same traffic, pedestrians and waiting times restored as the bus entered the block at second 312, it cleared the junction at 332.75 instead of 441.90. Starting later at second 365, after the bus had already stopped, saved only 4.1 seconds at the exit. The earlier opportunity to separate the queues mattered.

Twenty approaches now fit two lanes in the last part of the block. The bus slows before moving into the median. Its peak lateral acceleration on the short taper in the isolated approach was 1.67 m/s² in the dry and 1.23 m/s² in rain. Cars behind can pull alongside once the bus clears the opening. Both streets have curved guides at the two Library Street intersections.

A late bus at Market needed more time for its rear to clear the stripes than the signal allowed. The pedestrian phase can now move by up to nine seconds. A new handoff check exposed a floating point error at the start of green. The driver and the opposing turn now use the same clock. PERFORMANCE.md records both the improvements and the slower queues.

All 789 tests passed. On the local release in Chromium, each car started on the brake at Grand Avenue, drove through Library Street on green and stopped with no collision. The Sierra covered 60.09 m in night rain and the Integra covered 61.87 m in daylight. The drives used touch ignition and keyboard pedals, with the dashboard hidden for the Integra. Captures at 320, 390, 768, 844 and 1366 CSS pixels used browser emulation and software WebGL. The saved street view shows through traffic passing Route 7 while the bus waits for the light. The exit times above come from the separate fixed-step traffic replay.

## Library Street at eye level

Opened 60 side bays and brought the glazing around the corners of ten furnished lobbies. At Aria the street is visible between the columns behind the window seat. At Cassia the original landscape stays on the gallery wall and another impression faces the sidewalk. The entrance still faces Grand.

A rainy walk inside Aria revealed drops falling across the closed lift doors. The rain shader now reads the 254 lobby roofs and their entrance canopies. The new captures show the dry lift, beads on the glass at 320 CSS pixels, and rain still falling over Library Street.

All 791 tests passed. Chromium ran the release with software WebGL in daylight and night rain. Walked from Grand into both buildings and up to the sills. Walking toward the street and entrance glass from outside stopped the pedestrian at the frame. The Integra covered 61.87 m and the Sierra covered 60.09 m across Library Street on green, with a full stop and no reported contact. Captures included 320 and 390 pixel phones, 844 pixel landscape, tablet and desktop sizes in emulation.

## Beacon Studio on two levels

The garage wall at Grand and Library now houses the ten paint samples and five wheel designs from Beacon Square’s B4 studio. The first display showed broken white highlights. Reshaped the samples with a crown and shoulders and filtered the light strips across the curved paint. Added a louvered return beside the ticket lane.

In the browser, tapped **Try Riviera** on Library Street, rode the lift, verified the blue 911 Carrera S, changed to Citron and confirmed the marker on the sidewalk. The browser placed the walker at each test station. A separate continuous walk in the simulation followed the sidewalk, lobby and bay map in both directions. The 196 m trip took 85 simulated seconds, including lift selection. This walk used the city collision model without live traffic. The studio stayed unloaded while the player tested colours on the street.

The Sierra started outside the ticket barrier in night rain, collected a ticket, entered through the raised gate and stopped 18.85 m from its starting point with no reported collision. Chromium emulated touch and keyboard input on the release build. All 791 tests passed.

In daylight the Integra started 1.70 m right of the centre line. Tapping **Take ticket** raised the barrier. It travelled 20.43 m under power and braking, stopping 1.91 m below street level with no reported contact. This run kept the city clock continuous. Two other attempts jumped the clock forward with the car on the sidewalk and triggered the collision guard.

On production a9fe8ce the Skyhawk and jet flap buttons changed the simulated surfaces on both runway tests. Tapping retract on a guided jet approach selected Flaps 25 and returned control. At 320 × 480 and 844 × 390 the controls stayed clear of the horizon. These were browser checks, with physical phone testing still open.

## Wet pavement at underground entrances

The Sierra drive exposed a gold reflection across the B1 sign. Following the slope removed the streak over the sign. A second pass carried the surface under the guardrail to fix a smaller streak along the wall. Both brake lamps still cast separate red reflections on wet concrete.

In the matched 844 × 390 Chromium drives, the truck stopped 18.85 m from the ticket point and 1.59 m below street level with no reported contact. All four shots retained their draw counts. The production build and 792 tests passed.

## Alder Air 738 over the city

The guided circuit used to stay at Flaps 5 until it selected 15. It now levels off over the harbor, accelerates when the wings are nearly level, retracts to 1 and UP, then extends through 1, 5 and 15 before the base turn. On a dry departure with the usual fuel load it flew clean for 17.73 seconds and stopped with 527 m of runway left.

Thirty independent trajectory replays finished without a stall warning, overspeed or runway excursion. A separate standalone V8 runner exercised 34 cases from `tests/jet.test.ts`, including manual takeover during retraction and the cockpit readout. The destination and 3D terrain cases require their full dependencies. The Vercel check passed for 41c25b1a. The cloud workspace could not start, so a browser flight remains open.

## A second approach without resetting the jet

Added **Go around** to the 738 flight menu and Full panel settings, with **O** as a shortcut. The pilot can ask the guide to climb back into the circuit on a stable approach. The jet retains its position, velocity, fuel, engine spool and camera. The guide returns to normal playback speed. The pilot can take control during the climb.

In the flight equations, all 72 approaches completed a go-around and landed. A separate regression case flew two attempts before landing in the wet. The standalone runner passed 36 jet cases and skipped the two requiring the map or Three.js geometry. Isolated command checks exercised paused and active sessions, held inputs and four camera choices. The full build, rendered flight and mobile checks are still pending.

## 738 wing and flight deck geometry

[Compare the wing and cockpit meshes](docs/738-geometry.svg). Fixed track fairings and seam strips used to pass through the deployed flaps. The revised wings have moving two-element flaps, separate housings, folding main gear braces and recessed spoilers. The captain now looks through fitted frames over a lower brow at an inclined six-display panel. The yokes pivot with the columns and the throttle, flap and speedbrake levers move with their controls.

A CPU geometry check used the project mesh builders with Three.js r186, stripping TypeScript annotations and substituting canvas calls. Both wings cleared the tested contacts at each whole degree from 0° to 40° with varied spoiler and aileron inputs. Both main gear assemblies cleared the flap and spoiler skins at 20 gear positions for each of nine detents and at full compression with the gear down. The lightweight wing also passed the nine detents.

The forward projection at 552 × 310 exposed 50.5% of the frame to the outside, up from 42.6%. In the panel preset the captain’s two displays each passed nine visibility rays at 320 × 480, 320 × 640, 390 × 844, 844 × 390, 1024 × 768, 1366 × 768 and 1920 × 1080. Browser gameplay and physical device verification remain open.

## 738 leading edge and instrument panel

[Compare the wing at flaps up, 5 and 30](docs/738-leading-edge.svg). The inboard panels unfold below the nose of the wing. The outer slats run along curved tracks and open a slot at landing settings. The cockpit now has a moving flap needle, leading edge lights, a wheel-shaped gear handle and three gear lights.

The isolated TypeScript and Three.js runner passed 48 jet checks. Rays through all eight slat openings confirmed coverage at the first stop and an open slot at the second on both detail levels. A separate intersection sweep found no crossings between the tested leading edge meshes, fixed wing, pylons, body and simplified nacelles across 45 detailed and 11 lightweight poses. All 361 sampled rays to the gauge cleared the handle at both stops. This evidence covers geometry and simulation. Browser flights and physical device checks remain open.

## 738 windshield and rain response

[Compare the nose, window outlines, cockpit and moving wipers](docs/738-windshield.svg). Lowering the top of the front panes restores the roof above them. A curved pillar follows each frame. Two rods that protruded into the flight deck gave way to exterior wiper assemblies with spindles, arms, clips, backing and rubber.

The isolated runner passed 49 jet checks. A separate sweep found no intersections between the moving assembly and either side of the fuselage at 97 positions. The captain’s 552 × 310 forward projection retained 50.9% outside visibility against 50.5% at `9123ef6`. The shell openings and the modeled cockpit cleared all 63 sampled side rays at yaw magnitudes 70° through 95°. No browser or physical-device flight was possible for this check.

## 738 mode control panel

[Compare the old strip with the new controls on departure, downwind and final](docs/738-mode-panel.svg). The 3D panel carries course selectors, a heading knob, speed and altitude controls, a vertical speed wheel, a disconnect bar, raised keys and moving switches. The speed window tracks the director reference and blanks in VNAV. The dedicated flap and gear panel retains its indications.

The isolated runner passed 50 jet checks. In a separate check, 210 rays from the captain’s eye reached the six numeric windows without striking hardware. A 502-second simulated wet flight with a go-around ended at the same position, touchdown rate and fuel level as the previous model. The mode panel texture version dropped from 3,923 to 15. Actual WebGL output, mobile controls and device performance remain unverified.

## 738 track housings and passenger views

[Compare the fairings and cabin views](docs/738-cabin-wing.svg). The track covers now end in rounded caps. The new passenger eye positions let a rear passenger see all three housings at flaps 30 in the landscape projection. The front passengers see more of the engine and leading edge.

The isolated runner passed 50 jet checks. A separate sweep found no unintended crossings in the tested trailing edge geometry over 41 detailed positions and nine lightweight detents. The wingtip projection stayed within the camera frame for four window seats across eleven viewport sizes. Six of those 44 combinations previously cropped the tip. The software comparisons include 320 × 640 portrait and 480 × 270 landscape. Live gameplay and device checks remain open.

## 738 control stand

[Compare the cockpit, power settings and displays](docs/738-control-stand.svg). The stand now has curved tracks, moving trim wheels, separate reverse handles and start levers, a parking brake light and two live flight computer pages. The first version displayed navigation and progress. The later route update connects both sets of keys.

All 53 isolated jet checks passed. A 101-position sweep found no unintended crossings between the tested stand components after moving the two reverse pivots. The neutral yoke left all 1,458 sampled sightlines clear across nine displays with the gear handle up and down. A manual switch sequence checked the full flap selector range, trim travel, spoilers, individual engine cutoff, brake light, reverse idle and stow.

Two guided circuits in the isolated simulation matched `82cf1a1` exactly on touchdown rate, fuel and stopping position. The normal circuit stopped at x = −1,012.71 m after a 175.55 ft/min touchdown. A go-around with grip set to 0.60 stopped at x = −1,255.00 m after a 175.82 ft/min touchdown. These runs exercise flight and cockpit code without a browser or physical device.

## 738 navigation and linked flight controls

[Compare crosswind, approach, go-around and rudder pedal views](docs/738-navigation-and-pedals.svg). A 12 kt wind blowing east at 75 m/s airspeed changes track to 005° while the nose stays at 000°. The track-up map shows both values, the runway, flight director circuit and a 30-second trend. Both pilots now have moving rudder bars and toe brakes on slotted guides.

All 56 isolated jet checks passed. Ground travel matched the map at −12, 0 and +12 kt crosswind. The normal circuit and reduced-grip go-around retained the same leg sequence, elapsed samples, touchdown rate, fuel and stopping position as the preceding control stand checkpoint. A 165-pose check of 11 rudder positions, five brake settings and three column positions found no crossings between the tested pedals and fixed cockpit, columns or yokes. The evidence uses isolated simulation and software projections. Live browser and physical device checks remain open.

## 738 nose wheel well

[Compare steering and retraction](docs/738-nose-gear.svg). The revised nose gear steers below two fuselage-mounted doors and folds forward into a lined opening. The paired lamps follow the fork and the beam turns off on a retraction command.

The isolated runner passed 58 jet checks. Across both detail levels, the clearance sweep found no unintended crossings among the tested surfaces in 172 retraction and 150 steering and compression poses. A reduced-grip go-around replay sampled 582 intermediate gear positions over two cycles. Both doors met at each stow and the beam stayed off in transit. The flight stopped at x = −1,255.00 m with 6,137.90 kg of fuel. Browser and physical-device checks remain open.

## 738 exposed main wheels

[Compare the belly, gear and wheel wells](docs/738-main-gear.svg). The wheels fold into two openings with rubber seals. Their outboard hubcaps remain visible, and the braces clear the inner tire sidewalls after repositioning their lower pins.

The isolated runner passed 59 jet checks. Clearance checks found no unintended crossings against the tested fixed surfaces, flaps or spoilers over 91 detailed and 37 lightweight poses and 61 further compressed or ground poses. A separate check of the moving parts covered 46 retraction and nine compression poses on one side outside intended joints. Rays from below reached both caps and their surrounding tires on both detail levels. Actual browser flight and mobile testing remain open.

## 738 wing and go-around review

Seat 24A showed a ripple across the port wing on final. The corrected normals and shadow offsets clear the painted surfaces. Aft flap rollers now travel in paired slots under the main leaves. Compare the [original](docs/738-wing-before.jpg) and [revised](docs/738-wing-after.jpg) WebGL captures at 136 kt, 452 ft and Flaps 30.

All 811 tests passed and the production build succeeded. In Chromium the [rainy night go-around](docs/738-missed-approach.jpg) started at 453 ft on a 320 × 480 touch viewport. The jet selected 15, climbed, reached zero flaps downwind and returned to 30 for landing. The [wet rollout](docs/738-wet-landing.jpg) ended at 0 kt after a 175 ft/min touchdown. This run used guided flight, 4× after the missed approach and stepped browser frames with selected WebGL draws.

The previous four development commits also received their first browser review. A separate run started the Skyhawk at 1,523 rpm, climbed, switched to the 738, landed at 174 ft/min and shut down the engines. Camera checks covered eight emulated viewports from 320 px wide to 1366 × 768. Physical hardware remains untested.

## Rain and fog on runway 36

At 452 ft on final, the glide indicators were almost the only approach lights visible through the rain. Compare the [previous flight](docs/738-rain-before.jpg) with [the same approach](docs/738-rain-after.jpg). Paired flashes identify the threshold. The pilot can follow the [touchdown bars](docs/738-rain-threshold.jpg) and see [lamp reflections during rollout](docs/738-rain-rollout.jpg). The [fog approach](docs/738-fog-approach.jpg) shows the nearer lights appearing first.

The production build and all 811 tests passed. Chromium ran the rainy approach through the cockpit at 320 × 480, 400 × 320, 390 × 844, 844 × 390, 768 × 1024 and 1366 × 768. A separate touch run changed daylight to sunset and night, then cycled through rain and fog. Both the rainy and daylight guided landings ended at 0 kt after 174 ft/min touchdowns.

With the new lights, the pilot initiated a guided go-around from 453 ft on the 320 px viewport. The 738 selected Flaps 15, accelerated to 191 kt with Flaps 0 selected on downwind and returned to 30 on final. It touched down at 175 ft/min and stopped. This run used 4× after the missed approach. The browser runs used stepped simulation time and emulated screens. The hardware check remains open.

## 738 production check and side consoles

The production release at `e8adf11` includes the flap guides, landing gear, cockpit stand, navigation displays and runway lighting. All four public HTML pages and 25 linked files matched the local build. A separate Chromium run fetched the public 738 with the normal frame loop at 400 × 320, entered the [pilot seat](docs/738-live-runway.jpg), selected Flaps 10 and 5 by touch and switched to [24A on final](docs/738-live-window.jpg). Both captures came from the live deployment. The development preview request after release hit the hosting rate limit.

Both consoles now meet the lower window frames and floor. Compare the [previous outboard panel](docs/738-side-before.jpg) with the [new console](docs/738-side-after.jpg). At the runway start the captain's steering wheel and pedals move with [left](docs/738-steer-left.jpg) and [right](docs/738-steer-right.jpg) touch inputs, and return to center on release. The [night view](docs/738-side-night.jpg) shows the smaller steering marks are dimmer than the primary displays. The left, right and forward views passed at eight emulated sizes from 320 px wide to 1366 × 768. All 811 tests passed and the production build succeeded.

## 738 taxi from runway 36 to J1 · 2026-12-27

The [previous turn](docs/738-taxi-before.jpg) ended with a runway excursion at 5 kt. Both exits now have painted curves and support the jet's three landing gears. Turn right onto [A](docs/738-taxi-exit.jpg) at walking pace, then left onto the [parallel taxiway](docs/738-taxi-rain.jpg). Slow before the right turn into J1. The cue counts down to the nose wheel stop bar. Set Park to confirm [parking](docs/738-taxi-park.jpg).

In Chromium at 844 × 390, both the dry daytime and rainy night touch runs reached J1 at 090° and stopped at 0 kt. The [wet cockpit view](docs/738-taxi-deck.jpg) shows the terminal and parking confirmation. Stepped browser frames exercised the actual flight controls. Physics runs placed the nose wheels within half a metre of the mark. A separate wet runway check used simultaneous brakes and rudder at 59 kt. All 815 tests passed and the production build succeeded.

## 738 pushback and engine start · 2026-12-27

Choose **Stand J1** in the hangar or flight menu for a parked 738 with the [tractor attached](docs/738-tug-attached.jpg). Use Push back, Hold push and Resume push to manage the [turn onto the taxiway](docs/738-tug-turn.jpg). Set park at 180°. Once the tug clears, start both engines, select Flaps 5, release the brake and taxi to A. Propeller Coffee now stands by the flight school. The viewing party has moved outside the wingspan.

The first 320 × 480 camera [cropped the tractor](docs/738-tug-crop.jpg). Rotating the orbit target with the aircraft [keeps it visible](docs/738-tug-phone.jpg). The night test paused and resumed the push in rain. The dry 844 × 390 run continued through fan startup and three taps on Extend flaps to [the runway hold line](docs/738-tug-hold-short.jpg). Chromium hit tests covered eight sizes from 320 × 480 to 1366 × 768. The production build and 816 tests passed. Physical devices remain untested.

## Port Alder 738 round trip · 2026-12-27

Start at **Stand J1** and push back. After the tractor clears, start the engines. Choose **Taxi A** for guided taxi or **Release park** to taxi manually. The jet [waits at the runway](docs/738-circuit-holdline.jpg) for **Depart 36**. That command lines up and flies the harbor circuit. Take controls hands the same aircraft back to the pilot.

The [previous landing stop](docs/738-exit-before.jpg) left the aircraft beyond the last available exit. The [new exit C](docs/738-exit-c.jpg) connects to the terminal. At the stop choose **Taxi to J1**. The jet stows its spoilers, turns right and follows [the illuminated parallel taxiway](docs/738-circuit-parallel2.jpg) to the apron. Once [parked at J1](docs/738-circuit-park.jpg), open the flight menu and choose **Stop engines**.

Chromium completed the local guided trip at 320 × 480 in daylight and in night rain. The 844 × 390 wet run went around at 256 ft, [climbed over the runway](docs/738-circuit-second.jpg), flew a second approach and landed at 176 fpm. The 320 px wet run repeated that maneuver. A separate manual handoff at 15 kt on the return taxi retained steering and brake controls. Touch hit checks covered eight emulated layouts through 1366 × 768. The production build and 819 tests passed. Reproduce the wet trip with `python scripts/check-jet-circuit.py --port 4173 --rain --go-around` against a local preview. These results cover Port Alder and browser emulation only.

## A second flight from J1 · 2026-12-27

The [old view from the stand](docs/738-dock-before.jpg) gave the captain no outside reference for the stop. The new [J1 docking board](docs/738-dock-inbound.jpg) shows the steering correction and metres remaining to the nose wheel mark. Watch for STOP and set Park for [green OK](docs/738-dock-parked.jpg).

After returning, open **Flight menu → Stop engines**. Choose **Call tug** to watch the [tractor leave its bay](docs/738-tug-call.jpg). Keep Park set through fan coastdown, the brake check and coupling. Choose **Push back** once connected. Use **Set park** when the turn is complete and wait for **Start engines**. The next departure uses the fuel left from the first flight. Choosing **Stand J1** instead starts a fresh flight.

Daylight and rainy night Chromium runs each flew two guided circuits on one aircraft. The 320 × 480 wet run landed at 175 and 177 feet per minute and shut down twice at J1. Touch checks at eight emulated sizes from 320 × 480 through 1366 × 768 covered dispatch, the alternate engine restart, coupling and departure controls. The production build and 821 tests passed. Run `python scripts/check-jet-circuit.py --port 4173 --rain --turnaround` against the preview to exercise a second flight in rain.

## Port Alder to Gannet Bay · 2026-12-28

Choose **Gannet Bay** in the Jet hangar to depart from runway 36. For a cold start choose **Stand J1**, push back, set Park when prompted, start the engines and taxi on A. At the hold choose **Flight menu → Depart for Gannet Bay**. **Depart 36** follows the harbor circuit unless the crew has loaded the crossing in the flight computer.

The 738 climbs to 6,000 ft on the 41 NM route. Compare [the old ocean at the planned cruise position](docs/738-sound-before.jpg) with [the view from 10F during the flight](docs/738-sound-wing.jpg). Open **Map** in the flight menu to see range and bearing, or switch to the [airport diagram](docs/738-gannet-chart.jpg). Follow the illuminated approach to 09L in [daylight](docs/738-gannet-09L.jpg) or [night rain](docs/738-gannet-night.jpg). Once stopped, choose **Taxi to B2** and let the jet take E2 to the [stand](docs/738-gannet-B2.jpg). Use **Flight menu → Stop engines**.

Chromium flew the daylight route from 36 and a rainy night run from J1, including a go-around from 270 ft on the latter. The landings registered 176 and 177 ft/min. Touch checks covered departure, both charts, flaps and manual handoff at eight emulated sizes from 320 × 480 to 1366 × 768. The production build and 824 tests passed. Reproduce the wet run with `python scripts/check-jet-circuit.py --port 4173 --gannet --go-around --rain --capture /tmp/gannet` against a preview.

## Gannet Bay to Port Alder · 2026-12-28

The [previous trip ended at B2](docs/738-b2-before.jpg). After parking, choose **Flight menu → Stop engines → Call tug** to return with the same aircraft, clock and remaining fuel. Leave Park set until the [tractor couples](docs/738-b2-tug.jpg). To fly only the return leg, choose **Stand B2** in the hangar for a fresh cold start.

Choose **Push back**, wait for the 738 to face east, then choose **Set park**. After the tug clears, use **Start engines → Taxi E4**. At the [E4 holding position](docs/738-e4-hold.jpg), choose **Depart 27R**. The [route map](docs/738-westbound.jpg) follows the westbound climb to 6,000 ft, the crossing and descent through [South Inlet](docs/738-inlet-channel.jpg). The jet [banks over the farms](docs/738-south-inlet.jpg) to line up with Port Alder 36. After stopping, choose **Taxi to J1** and shut down at the stand.

Two guided Chromium round trips from J1 parked and shut down at both stands on the same aircraft. The dry run landed at 176 and 179 ft/min. The [rainy night run](docs/738-rain-return.jpg) included a go-around at each airport and landed at 177 and 179 ft/min.

A separate daylight run from B2 parked at J1 after a 177 ft/min landing. A separate touch run took control at 460 ft, idled the engines, used flare assist, [touched down at 201 ft/min](docs/738-return-landing.jpg) and deployed spoilers, reverse and wheel brakes. Eight emulated layouts from 320 × 480 to 1366 × 768 covered stand selection, departure, route and airport charts, and handoff to manual controls. The production build and 827 tests passed. Run `python scripts/check-jet-circuit.py --port 4173 --rain --round-trip --go-around --capture /tmp/alder` against a preview for both legs with a missed approach at each destination.

## Gannet Bay arrivals on foot

The [previous B2 stand](docs/738-arrivals-before.jpg) ended the journey at the parked aircraft. Now stop both engines at B2 and choose **Enter terminal**. For a short visit start with **Stand B2** in the hangar. The [bridge moves into position](docs/738-arrivals-seal.jpg) as soon as both engines have spun down. The [glass corridor](docs/738-arrivals-head.jpg) leads into Terminal B.

Use the walking pad or WASD and drag to look. Left and right arrows turn. Choose **Walk to bags** to follow signs past the lounge to [reclaim](docs/738-arrivals-belt.jpg). Use **Collect bag** to remove the nearest suitcase from the belt. Compare [before](docs/738-arrivals-case.jpg) and [after pickup](docs/738-arrivals-pickup.jpg). **Walk to exit** goes through the automatic doors to the [taxi rank](docs/738-arrivals-threshold.jpg). **Walk to B2** leads back to the [open forward door](docs/738-arrivals-forward.jpg). Choose **Board 738** and wait for the bridge to retract before departure. The parked jet keeps the remaining fuel and tug state.

The production build and 830 tests passed. A route sweep returned to B2 or reached the curb in 1,534 of 1,534 trials. Chromium touch emulation checked eight sizes from 320 × 480 to 1366 × 768. The 900 × 460 daytime run collected a suitcase, walked to the curb, returned and began pushback. A separate test used two simultaneous touch contacts to walk and turn, took manual control with W, then checked the cabin, wing and cockpit after boarding. A 320 × 480 [night arrival](docs/738-arrivals-night.jpg) in rain included a go-around on 09L and a 177 ft/min touchdown. Run `python scripts/check-jet-circuit.py --port 4173 --rain --round-trip --go-around --terminal --capture /tmp/b2-arrivals` against a preview to exercise both flights and the visit.

## Gannet Sound by taxi · 2026-12-28

The [previous visit ended at the curb](docs/738-quay-before.jpg). From **Stand B2**, choose **Enter terminal → Walk to exit → Taxi to pier**. A passenger arriving from Port Alder can make the same trip after parking and shutting down both engines.

Stay with the driver, choose **Cab view** for the [hybrid dashboard](docs/738-quay-drive.jpg), or **Take wheel** to accelerate, brake and steer within the lane. Auto drive restores the guide. Press **1x ride** to switch to 4×. Cross [Gannet Sound](docs/738-quay-cables.jpg), descend to [Quay Street](docs/738-quay-station.jpg) and follow the [covered walkway](docs/738-quay-market.jpg) toward the [moored ferry](docs/738-quay-landing.jpg). Choose **Walk to taxi → Taxi to B2 → Walk to B2 → Board 738** to return to the same aircraft.

The 320 × 480 guided night run went around on 09L, landed at 177 ft/min, parked at B2, collected a suitcase, crossed the [bridge in rain](docs/738-quay-night.jpg), walked under the [pier lights](docs/738-quay-lamps.jpg) and reboarded. The bag indicator persisted through the walk back to the jet. Run `python3 scripts/check-jet-circuit.py --gannet --rain --go-around --waterfront` against a local preview. Use `--round-trip` in place of `--gannet` to add the return flight.

A separate Chromium run checked touch targets across eight sizes from 320 × 480 to 1366 × 768. [Simultaneous acceleration and steering](docs/738-quay-touch.jpg) reached 19 mph, braking reached 0 mph and keyboard input resumed motion. These are browser results. Physical phones and gamepads remain unverified.

## Gannet Bay shadow reuse

The public build at `8cf5a42` completed a guided 320 × 480 night round trip from J1. The test went around at each airport, landed at 177 and 179 ft/min, visited Ferry Pier with a suitcase between flights and shut down at J1. All four published HTML pages and 35 linked assets matched the local build.

Profiling the drive found that the parked 738 still rendered its shadow from over 2 km away. The passenger can now use the existing shadow map while away from B2. At the same daylight Quay Street camera, refreshing it took 311 calls and 402,480 triangles. Reusing it took 226 calls and 313,156 triangles with identical pixels. Live updates resumed on the walk back to the aircraft. The build and 833 tests passed.

## 738 pilot instruments and manual final

A cockpit scan on [the old panel](docs/738-approach-panel-320.jpg) left the primary display about 95 pixels wide. The [PFD glance](docs/738-approach-pfd-320.jpg) looks directly at the same gauge. The captain and first officer have a moving sky pointer, slip bar, pitch ladder, tape markings, speed reference and approach scales. In [the forward view](docs/738-approach-runway.jpg), the needles sit above the windscreen sight line. Check the Landing guide for how to read them.

A guided departure from Port Alder reached the descent to Gannet Bay in night rain. The pilot took over at 4.1 NM, set 33% thrust and monitored the [09L approach](docs/738-approach-09L.jpg). With the optional flare aid enabled, idle thrust at the cue led to a [202 ft/min touchdown](docs/738-approach-09L-landing.jpg). Manual spoilers, reverse, braking, stow and Park let the guide take E2 to B2. The engines shut down and the bridge started connecting. The recording stopped before the Walk to exit action became available.

The build and 840 tests passed. Chromium checked the instrument and forward views at 320 × 480, 390 × 844, 568 × 320, 768 × 1024 and 1366 × 768. These were browser viewports on a software renderer.

## 738 clocks and cautions

A second instrument pass added ribbed selectors, key legends, clock bezels, live elapsed and airborne counters and illuminated caution indications. Compare the [powered panel](docs/738-panel-normal.jpg) with [the left engine off](docs/738-panel-caution.jpg). The caution cleared after re-enabling that engine. On the [night approach](docs/738-panel-clock.jpg), the airborne timer showed 12 minutes 11 seconds against 12 minutes 32 seconds elapsed.

The next 09L test waited for the bridge to finish moving. After taking over in descent, using flare assist and stopping on the wet runway, the pilot taxied under guidance, shut down at B2, left through the bridge and [reached the pickup curb](docs/738-approach-curb.jpg). The production build and 842 tests passed. Chromium exercised larger touch targets at 320 × 480, 400 × 320, 568 × 320 and 812 × 375.

## 738 wing controls and wet return trip

[Seat 24F before](docs/738-spoilers-before.jpg) showed empty shelves under the raised panels. [The same window after](docs/738-spoilers-after.jpg) shows fixed and moving brackets, ribs, cylinders and extending rods with the flaps at 40. A [right wheel input at 442 ft](docs/738-spoilers-roll.jpg) lifts the right aileron and four flight spoilers and leaves the ground pair down. Chromium also exercised left roll, release, airborne speed brakes and stow on final. A subsequent bracket adjustment leaves a 53 mm gap around a 46 mm barrel.

The build and 844 tests passed. At 40 spoiler positions, 31,680 samples of the twelve actuators had at least 40.9 mm to the upper faces and 25.0 mm to the fixed bay floors. The 900 × 460 browser check used the mobile buttons for all nine flap positions from 0 to 40 and back, with views from 24A and 24F.

The preceding clock build completed a guided night round trip in rain at 320 × 480, including a go-around in each direction. The recorded landings were 177 ft/min on 09L and 179 ft/min on 36. At B2 the passenger crossed the bridge, collected luggage, reached Ferry Pier and returned to the same aircraft for the flight to J1. Both tests used browser emulation. Fully hand-flown gate-to-gate verification is still open.

## 738 wing loading and cabin views

Compare [24A at 411 ft before](docs/738-bend-before.jpg) and [the same approach after](docs/738-bend-after.jpg). The wing now takes load progressively. The [10F view in the climb](docs/738-bend-climb.jpg) shows the straight part of the winglet moving toward vertical. The coloured bands follow both faces of the airfoil. The top skin has individual spar and panel markings. Exit arrows move with their panels.

In a 120 Hz physics replay the right tip rose from 6.401 m in airframe coordinates to 7.565 m at 27 seconds. At 100 seconds the flaps were up and the winglet measured 6.19° from vertical. The 45-point transition ring stayed within 0.001 mm of its mating surface across that replay. In a separate sweep varying bend and spoiler deflection together, 31,680 actuator samples retained at least 40.9 mm to the upper faces and 25.0 mm to the bay floors.

Chromium followed the guided local circuit from both sides in rows 10 and 24 through the landing at 176 ft/min. The night-rain pass checked cockpit, cabin and exterior views on final. A 568 × 320 check caught the flap buttons over the raised tip. [The corrected view](docs/738-bend-short.jpg) and the extension from 30 to 40 and back passed. The browser also checked 320 × 480, 390 × 844, 400 × 320, 812 × 375, 768 × 1024 and 1366 × 768. The build and 847 tests passed. These are emulated viewports.

## 738 exterior lighting in rain

Compare [the left side before](docs/738-lights-before.jpg) and [after](docs/738-lights-after.jpg) at 441 ft on final. The steady position lights stay with the bending wingtips. The leading edges, engine cowls and tail emblem are visible between pulses. The [white flash](docs/738-lights-strobe.jpg) reaches the outermost panels. The [red beacon](docs/738-lights-beacon.jpg) lights the inboard wing and engine.

A 48-frame Chromium recording sampled the actual WebGL output at 100 ms intervals in Orbit, 24A and Chase. Each colour pulsed four times with a 0.6 second offset. The two wing strobes and tail strobe lit together. With reduced motion active, five samples 300 ms apart had the same shader levels. The build and all 850 tests passed.

At 320 × 480 the guided local circuit ran from a cold J1 through pushback, start, Taxi A and departure on 36. After a night go-around in rain the jet landed at 176 ft/min, exited at C, parked at J1 and shut down. The 568 × 320 manual check extended flaps from 30 to 40 and back. The 10A and 24F window checks also covered 390 × 844, 400 × 320, 812 × 375, 768 × 1024 and 1366 × 768. These were emulated touch viewports.

## Port Alder from the left seat and Lake Alder

Compare [the previous ridge](docs/738-ridge-left-before.jpg) with [the same view at 439 ft](docs/738-ridge-left-after.jpg). The inlet and snow ridge now have connected slopes, and the skyline includes the outer survey points of Ridge Highway. A comparison from seat 10A at 320 × 480 shows the view [before](docs/738-ridge-phone-before.jpg) and [after](docs/738-ridge-phone-after.jpg).

For the local circuit and the crossing in both directions, a still-air physics replay sampled the aircraft centre and four corners of a 36 m square every 100 ms while airborne over the Port Alder terrain grid. Of 49,105 samples, none overlapped the new divide. Where the underlying coastal mesh rose above zero, the smallest vertical separation to the sampled aircraft height was 351.5 m. The nearest divide vertex was 601.7 m outside the planned arrival turn and its straight extensions. The surveyed crest near the lake reached 1,204 m.

A guided daytime round trip in Chromium at 320 × 480 began at J1. After a go-around the aircraft landed on 09L at 177 ft/min and parked at B2. The passenger took a bag through Terminal B, rode to the waterfront, walked to Ferry Pier and returned to the same aircraft. Departure from 27R led to [the inlet turn](docs/738-ridge-inlet.jpg), a go-around on 36 and [a second approach](docs/738-ridge-return.jpg). The jet landed at 180 ft/min, taxied to J1 and shut down. This run predates the last change to the colours and vertex sharing on the highway slopes.

The [first high flyover of Eagle Lookout](docs/738-ridge-eagle-before.jpg) exposed the old grass colour meeting a much lighter surface. [The corrected flyover](docs/738-ridge-eagle-after.jpg) shows the two survey levels using the same slope colours. Inspection of the 339,720 triangles found no downward-facing ones. Four have zero projected area at coincident strip ends. Both terrain levels can now hide their undersides. The separate bridge deck remains intact.

The 738 window and cockpit checks covered 320 × 480, 390 × 844, 400 × 320, 568 × 320, 812 × 375, 768 × 1024 and 1366 × 768. Touch controls moved Flaps 30 to 40 and back in landscape. The closing flyover checked Lake Alder, Eagle Lookout and Cedar Pass. Ground checks covered the parked Integra at the lake and the 4Runner coasting, turning and braking on wet gravel. The build and all 850 tests passed. These are simulated flights and browser-emulated viewports. Hand-flown gate-to-gate and physical phone checks remain open.

## 738 night taxi and landing

Compare [the previous runway view](docs/738-pavement-before.jpg) with [the new view at rest](docs/738-pavement-after.jpg). The two wing roots now carry separate landing and outward turnoff lights. The nose beam steers and wet pavement responds to the lamps at both airports. The captain leans toward the glass at taxi speed.

The wet night check showed [the landing roll on 36](docs/738-pavement-36.jpg) at 105 kt and [the line to J1](docs/738-pavement-J1.jpg). The aircraft landed at 175 ft/min, turned off at C, parked and shut down. A separate guided cold start at J1, pushback, startup, departure, crossing and go-around at Gannet ended with a 177 ft/min landing, [exit E2](docs/738-pavement-E2.jpg), B2 parking and shutdown. This used a 320 × 480 emulated touch viewport. Six additional screens covered 390 × 844, 400 × 320, 568 × 320, 812 × 375, 768 × 1024 and 1366 × 768.

At 101 positions per side the narrowest lateral separation between the new housings and moving Krueger assemblies was 55.4 mm using axis-aligned bounds. Neither beam centre struck a flap. This is a sampled geometry check. The production build and 852 tests passed. Browser checks used Chromium and SwiftShader.

## 738 forward overhead and the turn off C

Open **Flight menu → Lights** or **Flight control settings → Lights** in Full panel. The [ten physical switches](docs/738-overhead.jpg) now let the pilot take over individual circuits. On runway 36, compare the [left beam on the 3](docs/738-left-landing.jpg) with the [right beam on the 6](docs/738-right-landing.jpg). After pushback the taxi light alone followed the [left input](docs/738-taxi-left.jpg) and [right input](docs/738-taxi-right.jpg) across the wet apron.

At 4 kt the [previous view from C](docs/738-apron-before.jpg) showed grass above the nose as the centreline dropped out of sight. The new APRON sign points right in [rain after dark](docs/738-apron-sign.jpg) and [daylight](docs/738-apron-day.jpg). All three runway exit boards now have backlit faces and raised housings. Exit A was outside the nose view in the first pass. Moving the signs to offsets of 20 m along and 21 m across the strip brought it back into view.

Two 60 Hz replays from J1 through runway 36 and back at grip 1.0 and 0.74 compared the horizontal wing envelope and the four sign housings. The sampled separating gaps were at least 1.66 m at A, 1.05 m at B and C and 6.30 m at the APRON board. The estimate pads a flat rectangle around the main wing stations by 20 cm on each edge and follows heading on the guided track. It excludes pitch, bank and off-centre manual taxiing.

Chromium checks covered the tug and gear locks, automatic reset and the [small phone panel](docs/738-overhead-phone.jpg). The same guided approach on 36 paused at 450 ft and resumed at 449 ft after switching off the left lamp. Touch controls were checked at 320 × 480, 390 × 844, 400 × 320, 568 × 320, 812 × 375, 768 × 1024 and 1366 × 768. All sizes used browser emulation. The production build, 854 tests and the two-aircraft menu check passed, including changing flaps and setting the parking brake while steering.

## 738 spoiler response on approach

The [old panel](docs/738-spoiler-before.jpg) gave the same indication for either wing. In [rain on final](docs/738-spoiler-bank.jpg), watch the two banks split as the pilot turns the wheel. In [daylight at 24A](docs/738-spoiler-wing.jpg), rolling left raises the four flight panels while the ground panels stay shut. The same positions now affect lift, drag, roll and wing flex.

At 136 kt with 30° flap, the old model reached 5.35°/s after 0.7 s at 34% wheel input with or without speed brakes. The revised model reached 5.35°/s clean and 6.00°/s at the flight detent after 1.1 s to settle the lever. Reversing the input mirrored the result. These are repeatable simulator values. The build, 855 tests and simultaneous yoke, gear and spoiler checks passed.

## 738 speed brake and aft electronics panel

The [first Levers view](docs/738-pedestal-before.jpg) exposed a bare pedestal. The [revised stand](docs/738-pedestal-armed.jpg) has paired active and standby windows, audio controls, guarded switches and fire handles. The striped lever has moved to ARMED. The [phone view](docs/738-pedestal-phone.jpg) keeps the same pilot eye at 320 × 480.

From the manual Final preset, the pilot armed the lever, cancelled and rearmed it with Shift + Z, then used the thrust slider at 38 ft. With flare assist, the aircraft touched down at 197 ft/min. The lever moved to UP on its own. Compare [reverse selected at 124 kt](docs/738-pedestal-reverse.jpg) with [the raised panels from 24A at 122 kt](docs/738-rollout-panels.jpg). Advancing forward thrust after cancelling reverse stowed the spoilers.

The first enlarged camera layout overlapped Forward and Levers. All 75 screen and safe-area combinations then passed in both standard and large modes with the cockpit and the cabin selected. The 400 × 320 touch test with the pitch override and a second flare-assist engagement measured 190 ft/min. The pilot could arm from Full panel settings and disarm from Flight menu. The simulated NAV window changed from 109.90 for Gannet Bay to 110.50 for Port Alder. Both aircraft passed the six-size menu check including changing flaps and setting the parking brake while steering. This used Chromium touch emulation. The production build and 857 tests passed.

## 738 crosswind recovery and flight path display

Previously the 6 kt practice wind vanished when the pilot selected Go around. After manual roll inputs on final to 36, the guide now carries the wind around the entire circuit. In night rain the heading changed from [357° at 35 ft](docs/738-crosswind-flare.jpg) to [000° at 2 ft](docs/738-crosswind-align.jpg) with W 6 kt still showing. The [320 × 480 daylight run](docs/738-crosswind-phone.jpg) approached at 003° in E 6 kt. Both stopped on the runway with Taxi to J1 available, at recorded touchdown rates of 176 and 175 ft/min respectively. The browser used time acceleration and skipped intermediate draws.

The [old display](docs/738-vector-before.jpg) showed attitude without a ground path marker. The [FPV key above the captain’s display](docs/738-vector-panel.jpg), P shortcut and Flight control settings now select a common flight path vector. In [a west wind](docs/738-vector-drift.jpg) the aircraft points to 000° and tracks 003°. The marker moves right. At [6 ft above the runway](docs/738-rising-runway.jpg) the green runway rises behind it. Touch and mouse activation of the 3D key left guidance engaged in seven Chromium viewports from 320 × 480 to 1440 × 900.

On the preceding speed brake build a guided round trip in rain included a missed approach at each field, touchdown at 177 ft/min on 09L, a walk through Terminal B, luggage collection, a taxi to Ferry Pier, reboarding at B2 and a return to 36 at 179 ft/min. The jet taxied to J1 and shut down. The public build also completed a separate assisted manual landing with armed speed brakes. Full hand-flown legs and physical phone checks remain open.

With larger controls on the 400 × 320 phone, compare the [Skyhawk before](docs/skyhawk-landing-before.jpg) and [after](docs/skyhawk-landing-compact.jpg), and the [jet before](docs/738-landing-before.jpg) and [after](docs/738-landing-compact.jpg). The indicator above the Skyhawk throttle now fits its text. Both aircraft keep the same yoke, pedal and lever input sizes. The jet’s [automatic rollout](docs/738-auto-rollout.jpg) and [taxi selection](docs/738-auto-taxi.jpg) no longer report manual control. Both aircraft passed the eight-size crosswind check. A separate 738 touch takeover at 4 ft recorded 191 ft/min before reverse, braking and parking. The build and 861 tests passed.

## South Inlet from runway 36

In the 738 choose **Flight menu → Final**, then **Camera views → Cabin → 24F**. Compare the [old shoreline at 452 ft](docs/738-inlet-before.jpg) with the [same approach over the new canal](docs/738-inlet-shore.jpg) and [the bridge in rain at night](docs/738-inlet-rain.jpg). From [24A](docs/738-inlet-farms.jpg) look for silos, farm tracks and greenhouses towards the hills. The [forward view](docs/738-inlet-36.jpg) shows the approach across the 6.63 km² district into the city.

During a guided daylight flight in Chromium, selecting Go around at 209 ft led back to a 176 ft/min landing and the Taxi to J1 option. With rain at night, the cockpit and 24F were reachable at 320 × 480, 400 × 320, 568 × 320, 390 × 844, 844 × 390, 768 × 1024 and 1366 × 768. Both flap controls stayed in bounds. A separate parked run used the two touch buttons through every detent, recording extension on the left and retraction on the right. These were emulated viewports. The production build and 862 tests passed.

## Inside the 738 wing

In the 738 hangar, tap **Flaps**. Select **Full flaps** to see the [wing at 40°](docs/738-flap-wing.jpg). **Track** looks up at the opening between the covers. **Drive** [removes the left inboard cover](docs/738-flap-drive.jpg) so you can watch the screw, nut and two arms as you tap **Retract**. The selector holds any of the nine settings. The amber bar follows actual movement and turns green at the selected angle. Both selectors fit in [320 px](docs/738-flap-phone.jpg).

Compare the [old support](docs/738-track-before.jpg) with the [new rails and screw](docs/738-track-after.jpg) from below in an isolated model render. The guide check sampled both ends and the middle of each roller every 0.1° from 0° to 40°. The smallest measured gap to a guide lip was 1.81 mm. The original centreline estimate missed a clash at the outer support near full travel.

On a guided go-around over South Inlet, the touch meter passed through 27.1°, 19.6°, 15° and 9.5° during the climb. At 192 kt and 1,174 ft both [24A](docs/738-flap-clean-left.jpg) and [24F](docs/738-flap-clean-right.jpg) showed the flaps up. Selecting **Take controls** returned the pilot to the cockpit, where **Extend flaps** moved the gauge to 1°. The production build and 864 tests passed. Touch and resize checks used Chromium emulation from 320 × 480 to 1366 × 768.

## 738 slats and wing sound

In the 738 hangar, turn on sound and choose **Flaps → Slats**. Select Flaps 1 to see the slats reach 8° after the trailing flap has stopped. Flaps 5 holds this seal. Flaps 10 [opens the slot to 22°](docs/738-slat-open.jpg). Compare the [previous leading edge](docs/738-slat-before.jpg) and the [new rails, cylinder well and fasteners](docs/738-slat-after.jpg) from the same isolated camera. The [320 px view](docs/738-slat-phone.jpg) keeps both selectors below the model.

In Chromium the touch meter and flight deck followed a command from 5 to 10, [reversing through 6°](docs/738-slat-reversal.jpg) after reaching 7.3°. During the [go-around seen from 24F](docs/738-slat-climb.jpg) the same flap passed through 21.2° on its way to 15°. The flap drive and slats now sound separately in the hangar, cockpit and cabin. Matched recordings show a 35 dB reduction of the old continuous 349 Hz component in the aft seat at idle.

Both cylinder ends followed the pin centres through flex and reversals. A separate sweep checked 160 positions on both wings at three bends. Outside the joints, sampling 21 points along each part and subtracting its radius gave minimum clearances of 3.4 mm to the moving slat and 6.9 mm to the fixed wing. The browser checks covered eight emulated layouts from 320 × 480 to 1366 × 768. The production build and 867 tests passed.

## 738 inboard flaps and cockpit indicator

Choose **Flaps → Krueger** in the jet hangar and select Flaps 1. Compare the [old underside](docs/738-krueger-before.jpg) and [new hydraulic cylinders, ribs and folding nose linkages](docs/738-krueger-after.jpg) from the same isolated camera. The [phone view](docs/738-krueger-phone.jpg) uses a selector for the six inspection angles. Switch to **Dial** before the panel finishes swinging to see [amber at 1°](docs/738-krueger-transit.jpg). The light changes to green once the leading edge reaches position.

In flight choose **Flight menu → Flap indicator** or tap the cockpit gauge beside the engine display. The [needle at 7.5°](docs/738-krueger-dial.jpg) shows actual travel toward Flaps 10. Tap the gauge again to see the wider panel. The [320 px flight view](docs/738-krueger-mobile.jpg) keeps all three gear lights above the parking prompt.

The first sweep caught interference between adjacent hinge sleeves. Fitting each end to the swept pin and separating the folding lip resolved those contacts. A repeat at 121 positions per wing found only pin and fitting contacts between the fixed wing, moving leaf and folding nose. Sampling 31 points along each moving cylinder section and subtracting its radius gave a minimum gap to the skins of 15 mm. The two nose links on each flap stayed attached during reversal. The production build and all 868 tests passed. Chromium touch emulation covered ten hangar layouts from 320 × 480 to 1366 × 768.

## 738 root flap drives and wheel wells

In the jet hangar choose **Flaps → Root**. Select any detent and tap **Gear DN** or press **G** to raise the wheels. Tap again to reverse in transit. The progress bar on the gear control follows the legs. Switching to **Wing** refits the skins and commands the gear down. The flight controls still lock retraction on the ground.

Compare the same angle [before](docs/738-root-before.jpg) and [after](docs/738-root-after.jpg) with the wheels stowed. The new drives fit behind the leg channels, with one on each side of the fuselage. The [cutaway at 40°](docs/738-root-cutaway.jpg) shows the carriage at the aft end of the screw. The [phone view](docs/738-root-phone.jpg) keeps both selectors and the gear control on the same row.

An early fairing touched the underside of the aft flap from 32.5°. Lowering the tail and changing its taper cleared the aft leaf. A triangle sweep sampled both sides at 161 positions from 0° to 40°. A separate gear sweep covered 161 leg angles and 40 additional compression settings with the gear down. At these samples the moving root parts cleared the gear, and the fixed cases cleared the well walls. The wing regression checks cover the full stroke and the return from inspection to normal rendering.

The production build and 870 tests passed. Chromium exercised both controls at ten emulated sizes from 320 × 480 to 1366 × 768. From final at 454 ft, a guided go-around reached clean flight at 1,174 ft. Taking control and extending one notch by touch gave 1° at 194 kt. Physical phone checks remain open.

## 738 main gear inspection

In the jet hangar open **Flaps → Gear**. Use **Gear DN** or **G** to retract. Tap again to reverse. Change the flap setting while the wheels are moving. Switch to **Root** for a cutaway without interrupting travel. Both cameras show the aircraft on jacks. Compare the [moving gear](docs/738-gear-cycle.jpg) with the [320 px view](docs/738-gear-phone.jpg).

The [old panel](docs/738-gear-before.jpg) left the upper cylinder exposed. The [three new doors](docs/738-gear-after.jpg) close around the circular wheel opening. A 60 × 55 grid of upward rays across each stowed leg channel hit a door or its fittings at 94.91% of the samples, up from 45.58%. The fraction reaching the bare well ceiling dropped from 50.15% to 2.24%. The round wheel opening is outside the grid.

The first swing test caught the inner door on the tripod. Moving the jack forward and rotating its feet cleared the door. A repeat sampled 161 gear positions with the flaps moving from 40° to 0° and 40 additional shock positions up to 157 mm compression. On both sides at both detail levels the doors cleared the jacks, tires, piston, wing and flap hardware apart from the intended hinge attachments.

During the daylight go-around the wheels folded as the flaps retracted through 19.6°. Both cabin views showed the flaps up at 1,174 ft. After taking manual control, a tap extended them to 1° at 194 kt.

The production build and 872 tests passed. Chromium touch emulation covered 12 layouts from 320 × 480 through 1366 × 768. Physical devices remain untested.

## 738 takeoff and touchdown

In the jet hangar choose **Flaps → Gear** and orbit around the [new tread profiles](docs/738-treads.jpg). For a takeoff, choose **Board flight → Camera views → Orbit**. The [same wheels at liftoff](docs/738-wheels.jpg) used to stop at the instant the aircraft left the runway. On a guided departure they now coast until the main brakes engage during retraction. At 120 physics steps per second the mains stopped 4.34 seconds after liftoff. The nose wheels stopped on their pads at 10.42 seconds. The first test with wider tires caught contact with the ceiling and piston. Raising the bay by 41 mm and moving each wheel out 5.9 mm cleared both at 161 leg angles and 40 additional compression settings on each side at both levels of detail.

Choose **Flight menu → Final** with sound on. In a guided dry arrival the main tires reached ground speed in 0.20 seconds. At grip 0.74 they took 0.48 seconds. In the recorded approach the nose tires touched about 1.18 seconds after the mains. The dry and rainy conditions now produce different scrubbing sounds. Stereo recordings from the exterior, cockpit and rear cabin used Chromium Web Audio at 48 kHz. Peaks stayed below full scale in every sample.

The 320 × 480 touch run started cold at J1. It included pushback, taxi, departure on 36, a crossing at 6,000 ft, a go-around on 09L, a second approach in rain and a landing at 177 ft/min. From B2 the passenger walked through the terminal, collected a bag and made a return taxi trip to Ferry Pier before reboarding. The return flight left B2 via E4 and 27R. After a second crossing and a go-around on 36, the jet [landed at 179 ft/min](docs/738-wet-return.jpg) and taxied via C to J1 for shutdown. Both flights used guidance and time acceleration. In a separate daylight departure, taking control and reversing the gear in transit returned it to full stow at 772 ft.

The production build and 874 tests passed. The hangar gear and flap tests covered 12 emulated layouts, including both sides of the 860 px camera selector breakpoint. The previous public build at `e6fa372` passed a guided go-around and second approach in night rain, landing at 176 ft/min and taxiing to J1.

## 738 captain’s windshield

Select **Cockpit → Forward** and look below the wipers. At 438 ft on the same approach the [old liner](docs/738-sill-before.jpg) intersected the vents and left a light triangle under the sliding window. The [new trim](docs/738-sill-after.jpg) follows the pane down to the track. Each grille has five blades, a dark recess, two supports and four fasteners.

From both pilot positions, rays to 51 points along each blade reached 189 of 255 samples before the change and 255 afterward. The counts matched with the eye leaning forward for taxi. The comparison checks the blade tops against the surrounding liner and frame. The vents do not yet simulate airflow.

The build and 874 tests passed. Chromium touch emulation covered the forward view on runway 36 at 320 × 480, 390 × 844, 568 × 320, 768 × 1024, 900 × 460 and 1366 × 768. On final the pilot looked forward, left and down at the instruments.

## 738 navigation from either seat

On the crossing at 31.1 NM compare the [old 5 NM panel](docs/738-map-before.jpg) with the [independent 40 and 5 NM displays](docs/738-map-after.jpg). Choose **Flight menu → Navigation display** or tap either map on the instrument panel. The [captain’s view](docs/738-map-close.jpg) shows the destination, planned descent and approach intercept. Tap the left or right third to change the range. Tap the middle to return. Both physical selector collars turn. On the keyboard use **N** for the map and comma or period for range. Hold Shift with those keys for the first officer.

In the hangar, taps on the two knobs set 10 and 20 NM, then 5 and 10 NM. Two quick mouse clicks advanced the captain’s display from 5 to 20 NM without resetting the view. In [night rain](docs/738-map-night.jpg) the 320 × 480 flight stayed in guided cruise at 4× while the captain switched from 40 to 20 NM and back. In [manual flight](docs/738-map-manual.jpg) the pilot changed range, extended Flaps 1 and retracted them with the screen still in focus.

The production build and 877 tests passed. Touch Chromium covered 320 × 480, 390 × 844, 568 × 320, 768 × 1024, 900 × 460 and 1366 × 768. No physical phone was tested.

## 738 route selection before pushback

Start at **Stand J1** or **Fly manually**. With Park set, open **Flight menu → Flight computer** or tap a keyboard in **Cockpit → Levers**. On **RTE** choose **GANNET** on the fourth line, then **ACTIVATE → EXEC**. **Done** returns to the aircraft. **U** opens the captain’s unit and **Shift U** the first officer’s. Review bearing and distance on **LEGS**, fuel and engine readings on **PROG** and the current navigation data on **MENU**. Closing before EXEC or using ERASE cancels a pending change.

Previously, tapping Gannet Bay from Taxi A [started another flight on 36](docs/738-dispatch-before.jpg). That shortcut now says **New Gannet flight**. With the [new route page](docs/738-dispatch-route.jpg) the engines keep running and the jet [stays at the same spot](docs/738-dispatch-after.jpg). Pushback from J1 retains a route loaded before engine start. **Depart 36** follows the active route. Pilots can still choose the crossing at the hold.

In a [manual departure](docs/738-dispatch-flight.jpg) the pilot applied full thrust, released Park, rotated at 131 kt and raised the gear on positive climb. The map showed 09L during the climb and route changes were locked in flight. The manual check ended at 170 ft. In a separate night test with rain, the 738 flew the programmed crossing from cold J1, went around on 09L, landed at 177 ft/min and parked at B2. After a trip to the waterfront and back the pilot [loaded Port Alder 36](docs/738-dispatch-return.jpg) with 5,760 kg of the original 6,450 kg remaining.

The production build and 880 tests passed. Chromium touch emulation covered 320 × 480, 390 × 844, 480 × 320, 568 × 320, 768 × 1024, 844 × 390, 900 × 460 and 1366 × 768. No physical phone was tested. To repeat the guided trip run `python3 scripts/check-jet-circuit.py --preflight --round-trip --go-around --rain --waterfront` against the built simulator on port 4173.

## Flying the 738 by hand

The [captain](docs/738-director-night-captain.jpg) and [first officer](docs/738-director-night-officer.jpg) can now select their own flight directors. Tap the two F/D levers above the instruments or open **Flight menu → Flight control settings**. Tap either primary display to focus it from that seat and tap again for the full panel. **I** and **J** focus the captain’s instrument and switch its director. Hold Shift for the other seat.

In a [320 px descent before the change](docs/738-director-before-phone.jpg), taking over at 198 kt brought up the final speed of 137 kt as soon as the localizer appeared. The [same handoff](docs/738-director-after-phone.jpg) now retains the 178 kt descent target. The [left correction](docs/738-director-after-banking.jpg) follows a deliberate right roll. With FD indicated the pilot still flies. CMD indicates automatic control.

An initial Chromium replay programmed Gannet Bay on runway 36 and [landed on 09L](docs/738-director-touchdown.jpg) with the autopilot off. The synthetic gamepad and keyboard trace rotated at 131 kt, climbed to 6,000 ft, retracted and extended the flaps and gear, flared, touched down at 152 ft/min and stopped with Park set. This was a scripted manual-input flight starting on the runway. A subsequent correction kept 137 kt throughout hand-flown final and preserved the active speed on a go-around disconnect. The updated physics replay stopped 1,100 m from the threshold.

Daylight and rainy night browser checks included 320 × 480, 568 × 320, 390 × 844, 768 × 1024, 900 × 460 and 1366 × 768. The night check toggled both physical switches and the touch settings without disconnecting guidance. See [timings and draw counts](PERFORMANCE.md#738-flight-directors). No physical phone or controller was tested.

## Keeping the selected 738 instrument during a handoff

Taking the controls from the first officer’s display used to [jump to the captain’s windshield](docs/738-handoff-before.jpg). In the [same rainy climb](docs/738-handoff-after.jpg) the instrument stays in view and the annunciation changes from CMD to FD. Both primary displays and both navigation displays keep their selected seat. [Short landscape view](docs/738-handoff-landscape.jpg) shows the additional space available for the speed and altitude tapes.

The follow-up flight with the speed changes in `186d863` ran from runway 36 to 09L on emulated gamepad and keyboard input. The crossing stayed in manual control through a [153 ft/min touchdown](docs/738-handoff-landing.jpg), reverse, braking and a full stop. The flight menu started guided taxi via E2 to [stand B2](docs/738-handoff-b2.jpg). After engine shutdown, the player entered the [jet bridge on foot](docs/738-handoff-bridge.jpg). Changing the lens in the subsequent camera pass did not change flight dynamics. The new lens was exercised separately in a rainy night handoff.

## Following the 738 over the sound

[Previously](docs/738-progress-before.jpg) the pilot could check fuel and flow but had to estimate fuel at the runway. In flight on either crossing choose **Flight menu → Flight computer → PROG**. The [new page](docs/738-progress-phone.jpg) shows the last fix, fuel on board and the planned distance, time remaining and estimated fuel at the next fixes and runway threshold. Compare ETA with the lower ET clock. Use [ENGINES](docs/738-progress-short.jpg) to check both engines on a short screen and **PROG** to return. The PREV and NEXT keys also switch pages when visible.

[Both maps](docs/738-progress-officer.jpg) count down to the active fix in magenta in guided or manual flight. The guidance strip measures remaining route distance to the destination. The route home includes the inlet turn onto runway 36. **LEGS** still gives direct bearings and distances and **MENU** shows direct runway range.

The [night arrival on 09L](docs/738-progress-approach.jpg) reached the threshold at 51 ft and landed at 176 ft/min in rain. The flight computer worked at 320 × 480, 390 × 844, 568 × 320, 768 × 1024, 900 × 460 and 1366 × 768 in Chromium. See the [forecast comparisons](PERFORMANCE.md#738-crossing-progress) for both directions.

## Stepping off at J1

The guided 738 from Gannet Bay landed on 36 at 177 ft/min, took exit C and parked at J1. [Previously the trip ended here](docs/738-j1-before.jpg). After both engines spin down, **Enter terminal** brings [passenger stairs to L1](docs/738-j1-deployed.jpg). Wait for the feet, door and guard to finish moving, then take [the marked apron path](docs/738-j1-rail.jpg) to [baggage claim](docs/738-j1-aisle.jpg). The automatic doors lead to [Airport Road](docs/738-j1-curb.jpg). Returning to [the top platform](docs/738-j1-door.jpg) lets you board the same aircraft.

Chromium completed the day trip from B2 through bag collection and back aboard. A separate cold start at J1 repeated the walk in [night rain](docs/738-j1-night-approach.jpg) and preserved the attached tug. Checked six emulated sizes from [320 × 480](docs/738-j1-night-stairs320.jpg) through 1366 × 768, including 568 × 320. The production build and 890 tests passed. See [measurements and limits](PERFORMANCE.md#port-alder-passenger-stairs-and-arrivals).

## Following a go-around at both airports

On the night approach to 09L, pressing **O** at 365 ft previously left [an empty map at 40 NM](docs/738-missed-before-go.jpg) and [the original crossing on LEGS](docs/738-missed-before-legs.jpg). The [same maneuver](docs/738-missed-go.jpg) now shows both runways, the right-hand circuit and the current climb point. [LEGS](docs/738-missed-legs.jpg) sequences the new route. The [downwind view](docs/738-missed-base.jpg) separates the closely spaced BASE and FINAL labels. Turning either pilot’s range knob keeps that pilot’s setting through descent and a missed approach.

Chromium completed the guided circuit in rain and [stopped on 09L](docs/738-missed-stop.jpg) after a touchdown at 177 ft/min. Physics checks followed all five points to both 09L and 36. The production build and 893 tests passed. See [map checks and rendering counts](PERFORMANCE.md#738-go-around-displays).

## Gannet Bay north shore · 2026-12-28

Replaced the rows of striped boxes and conical peaks with stepped towers, lower neighborhoods, a vaulted waterfront hall, freight cranes, wooded approaches and a continuous ridge. Checked the same view over the right engine at 167 kt and 778 ft [before](docs/738-bay-before.jpg) and [after](docs/738-bay-after.jpg), the [shore from 24F](docs/738-bay-coast.jpg) and [rain at night on a 320 px viewport](docs/738-bay-rain.jpg).

A guided trip from B2 used 27R, crossed the sound, landed on 36 at 177 ft/min and reached J1 and baggage claim. Another passenger took the taxi to Ferry Pier and returned to the same jet. Compare the bridge turn [before](docs/738-bay-bridge-before.jpg) and [after](docs/738-bay-bridge-after.jpg). The production build and 895 tests passed.

## Espresso at Ferry Pier · 2026-12-28

From **Stand B2**, choose **Enter terminal → Walk to exit → Taxi to pier → Walk to café**. Bay Roasters was [a solid wall](docs/738-roasters-before.jpg). Now the [sliding entrance](docs/738-roasters-night.jpg) opens to a [furnished room](docs/738-roasters-counter.jpg). **Brew espresso** runs [the left group](docs/738-roasters-brew.jpg). Take the cup, follow **Window bar**, set it down and [look out over the sound](docs/738-roasters-window.jpg).

The day trip returned to Terminal B and [reboarded the same aircraft](docs/738-roasters-board.jpg). The night run collected luggage, walked through the doors manually in rain and kept the bag on the return to the taxi. Checked six screen sizes including [320 × 480](docs/738-roasters-phone.jpg). The production build and 896 automated tests passed.

## Rain on the flight deck · 2026-12-28

Compare [the original departure](docs/738-wet-before.jpg) with [the captain’s view in rain](docs/738-wet-departure.jpg) on runway 36. Each front blade now clears its own arc. The droplets thin and the automatic wipers park [above the shower](docs/738-wet-climb.jpg). Rain returns for [the approach to 09L on a 320 px phone viewport](docs/738-wet-mobile.jpg). The cockpit rain sound follows the same altitude range.

Both guided flights stopped at Gannet Bay after a 176 ft/min touchdown. Chromium exercised the cabin, panel and forward views, including six sizes from 320 × 480 to 1366 × 768 on approach. The production build and all 898 tests passed.

## 738 overhead wiper controls and sound · 2026-12-28

Select **Fly manually → Flight menu → Wipers**. Tap either [selector](docs/738-wipers-auto.jpg) to step through Park, Int, Low and High. **Auto both** restores weather control. Check the [left override at 320 px](docs/738-wipers-320.jpg) and [the next intermittent pass](docs/738-wipers-return.jpg) with the other side parked. The night run returned to Lights, moved the flap lever from 5 to 10 and back, then flew the [wet approach to 36](docs/738-wipers-night.jpg) through rollout.

Listen to the same cold stand [before](docs/738-wipers-before.mp3) and [after](docs/738-wipers-after.mp3). The captain selects Low at 1 s, the first officer selects High at 3 s as the left parks, then the left side makes one intermittent sweep from 5.4 s. The sounds come from the game’s Web Audio graph in an offline Chromium recording.

The final build and all 898 tests passed. At 320 × 480 Chromium exercised both dials, returned them to automatic, toggled the left landing light, confirmed actual Flaps 10 and 5, then landed on 36 in daylight rain.

## 738 flap track inspection · 2026-12-28

In the hangar, select **Flaps → Track → Full flaps**. Compare [the previous crop](docs/738-cover-before.jpg) with [the moving cover at 40°](docs/738-cover-extended.jpg). Each fixed and moving section carries its own seal, retainers and lower access plate. Select [Drive](docs/738-cover-open.jpg) to expose the mechanism. The camera leaves room for the [controls on a short phone](docs/738-cover-phone.jpg).

The clearance survey projected rear cover vertices onto the two skin meshes at all six supports. The main skin shares its transform with the cover. The aft skin moved through 161 positions from 0° to 40°. The smallest sampled gap was 73 mm. None of the 166,016 vertex and surface comparisons showed a penetration. A separate regression check follows the cutaway through Drive and back to Track.

Chromium exercised the cameras at 5°, 30° and 40°, retracted and lowered the gear, then returned the flaps to zero. Six emulated screens from 320 × 480 to 1366 × 768 covered full extension and the open carriage. Physical phone checks remain open.

## 738 flap drives on both wings · 2026-12-28

In the 738 hangar choose **Flaps → Drive**. Compare [the old crop at 40°](docs/738-ball-before.jpg) with [the full L3 linkage](docs/738-ball-drive.jpg). Select **Nut** during travel to [follow the orange ball](docs/738-ball-section.jpg) through the return tube, then reverse the flaps. All six stations share this inspection. **Root → Right** exposes [the other inboard drive](docs/738-ball-root.jpg) beside the wheel well.

The hollow housing and its short pins leave room for the screw. At Flaps 40 the outer scraper has 7.5 mm of shaft left. At the reference angle a survey of 4,096 positions along the section found minimum sampled gaps of 0.19 mm to the shaft and 0.28 mm to the split housing. Neighbouring balls stayed at least 0.52 mm apart in that sample. These numbers describe the game geometry.

Chromium exercised all six covers and drives, both root sections, gear travel and flap reversals. The controls fit [a 320-pixel screen](docs/738-ball-phone.jpg) and six larger emulated layouts up to 1366 × 768. Physical devices remain untested.

## 738 integrated standby flight display · 2026-12-28

Compare [the original instrument gap](docs/738-standby-before.jpg) with [the new centre panel](docs/738-standby-panel.jpg). Choose **Cockpit → Standby** or press **K**. The instrument follows pitch, bank, slip, indicated airspeed, heading and altitude. It has separate pressure, brightness and approach controls. At rest, [1020 hPa indicated 180 ft](docs/738-standby-pressure.jpg). STD returned the reading to zero and pressing again restored the preset.

In Chromium with emulated touch, the [320-pixel approach](docs/738-standby-phone.jpg) showed both pointers. [Back course](docs/738-standby-back.jpg) removed the glide scale. The [wet night go-around](docs/738-standby-missed.jpg) cleared the pointers as the aircraft began climbing. Taking control at 697 ft retained the instrument view. A separate daylight arrival [stopped on runway 36](docs/738-standby-stopped.jpg) after a reported 174 ft/min touchdown. The bench now leaves room for the whole instrument on a [568 × 320 display](docs/738-standby-short.jpg). No physical device was used.

## 738 passenger maps · 2026-12-28

In Cabin, select 10A, 10F, 24A or 24F and Look in. Tap the mounted display or choose Screen. The moving map and details page follow the aircraft and use the cockpit's arrival prediction. M opens the display or changes pages. The seat number or Home returns to the wing.

[Before](docs/738-seat-before.jpg) · [Fitted screen](docs/738-seat-installed.jpg) · [568 × 320](docs/738-seat-landscape.jpg) · [320 × 480 over the sound](docs/738-seat-phone.jpg) · [Westbound](docs/738-seat-return.jpg) · [Go-around](docs/738-seat-missed.jpg)

In daytime Chromium touch emulation the 738 reached 6,001 ft and 475 km/h over the sound. The seatback showed 9 min 26 s to 09L. It landed at 176 fpm, stopped, taxied to B2 and shut down. Enter terminal connected the bridge. That recording preceded a one km/h true airspeed rounding correction. In the release build the westbound flight left B2 at night in rain, flew 27R to Port Alder, disconnected guidance at 457 ft, then flew a guided go-around. The map switched to the local circuit and cleared the crossing estimate. The second approach ended at 177 fpm and the 738 stopped on runway 36.

The production build and 910 tests passed. Chromium checked taps, camera changes and keyboard controls in a 900 × 460 window and captured 320 × 480, 390 × 844, 568 × 320, 768 × 1024 and 1366 × 768. Physical devices remain untested.

## Aft service and tail clearance · 2026-12-28

The 738 now has 180 seats, down from 192. In Cabin, choose Aisle and Galley. Roll out, M or a tap on the centre cart releases the latch, rolls the cart out and sets the wheel brake. Stow reverses the operation. Try it in the hangar or with the jet parked and shut down at J1 or B2.

[Old aisle](docs/738-galley-before.jpg) · [New aisle](docs/738-galley-aisle.jpg) · [First fit with tail intrusion](docs/738-galley-clipping.jpg) · [Corrected fit](docs/738-galley-locked.jpg) · [Cart extended](docs/738-galley-out.jpg) · [External tail](docs/738-galley-tail.jpg) · [320 px](docs/738-galley-phone.jpg) · [Short landscape](docs/738-galley-short.jpg)

In a guided, rainy night flight from B2, a pushback request stowed the extended cart. The aircraft started both engines after tug release, flew from 27R to Port Alder, disconnected guidance briefly on final and flew a guided go-around. The cart was [locked at cruise](docs/738-galley-cruise.jpg). The second approach ended at 177 fpm and the aircraft stopped on runway 36. The jet taxied to J1, shut down and opened L1 for the walk to [baggage claim](docs/738-galley-claim.jpg).

That flight revealed that the manual controls [obscured the lower trolley at B2](docs/738-galley-dark.jpg). A repeat on the [revised build](docs/738-galley-night.jpg) checked the new work lights, terminal access and pushback row in the stationary galley. Manual controls returned on pushback. The last adjustment reversed the rocker so the red pedal goes down when the brake is set. The check covered 320 × 480, 390 × 844, 568 × 320, 768 × 1024 and 1366 × 768. The production build and 915 tests passed. All captures use Chromium emulation, with physical-device verification still open.

## 738 reading lights · 2026-12-28

Choose **Cabin → Look in → Screen → Lights** at any window seat. Tap a seat letter, lens or the corresponding button beneath the camera menu. Use **Look in** to see the trays. The key beneath the map and **L** both switch your own reading light. **Shift L** looks up or back into the row.

[Old aisle](docs/738-reading-before.jpg) · [New channel](docs/738-reading-channel.jpg) · [Lamps](docs/738-reading-panel.jpg) · [Phone switches](docs/738-reading-panel-phone.jpg) · [320 px](docs/738-reading-touch.jpg) · [Short landscape](docs/738-reading-short.jpg) · [Landscape map](docs/738-reading-map.jpg)

In a guided night flight in rain, the 738 departed Port Alder, climbed to 6,001 ft and landed on 09L at 176 fpm. Both selected lights remained on through a seat change, a visit to the flight deck and [taxi to B2](docs/738-reading-taxi.jpg). The engines shut down and the [jet bridge opened for walking](docs/738-reading-bridge.jpg). That crossing preceded the final channel, window optimisation and short-display camera adjustment. Another departure checked those changes.

At the same patch on each of the three row 10 trays, the [initial image](docs/738-reading-off.jpg) averaged RGB 42, 61, 94. With [only 10F lit](docs/738-reading-window.jpg) its patch reached 237, 219, 188. [Switching on 10E](docs/738-reading-pair.jpg) took that patch to 232, 215, 186. The 10D sample held its original value throughout. These measurements describe captured image colour.

Chromium touch emulation covered 320 × 480, 390 × 844, 568 × 320, 768 × 1024 and 1366 × 768. All 918 automated tests and the production build passed. Testing on physical phones is still open.

## 738 flight deck dimmers · 2026-12-28

In **Cockpit → Panel**, tap below either pair of displays. **L** opens the captain's controls and **Shift+L** opens the first officer's. In flight, open **Dimmers** from the menu. Choose a knob, adjust the slider and select **Done**. Choose **Pedestal** for the levers and radio panels. Flight pauses during adjustment. Reset all restores the initial positions on all three panels.

- Replaced the fixed controls with twelve adjustable rotaries. The display units keep their separate brightness settings even with independent map ranges and flight directors. Background and autopilot lighting follow the instrument panel. Separate pedestal controls light the handles and lettering.
- A touch trace caught an extra browser click on the map knob after a pilot tapped the installed panel control. A successful pick now consumes that touch. Repeated the tap at 320 and 900 px, checked the touch targets, changed the six display levels and compared the captain and first officer displays.
- Completed the guided wet-night Port Alder circuit in Chromium. At 611 ft the installed panel opened in the climb, held the aircraft state during adjustment and returned to the same view. The jet landed with Flaps 30, stopped on the runway and retained the selected 87% panel setting. The run used stepped time and accelerated guidance. A separate normal-clock Chromium run checked station changes on the phone layouts.
- Checked 320 × 480, 568 × 320, 390 × 844, 768 × 1,024 and 1,366 × 768 with touch emulation. Physical devices remain unverified. The production build and 922 tests passed.

[Before](docs/738-dimmers-before.jpg) · [After](docs/738-dimmers-panel.jpg) · [Previous levers](docs/738-dimmers-old-levers.jpg) · [New levers](docs/738-dimmers-levers.jpg) · [320 px](docs/738-dimmers-phone.jpg) · [Short landscape](docs/738-dimmers-short.jpg) · [Different brightness](docs/738-dimmers-split.jpg) · [Captain](docs/738-dimmers-captain.jpg) · [First officer](docs/738-dimmers-right.jpg) · [Pedestal](docs/738-dimmers-pedestal.jpg) · [Low light](docs/738-dimmers-low.jpg) · [Final](docs/738-dimmers-final.jpg) · [Stopped](docs/738-dimmers-stop.jpg)

## 738 control wheels and simultaneous touch inputs · 2026-12-28

Choose **Cockpit → Yoke** and choose **Yoke** again to swap seats. **Y** selects the captain and **Shift+Y** the first officer. Tap the checklist or a grip for a closer view. Tap a drum to advance its digit. The outboard grip has the nose down and nose up switches and the red autopilot disconnect. Both trim and disconnect hand control to the pilot. Use **Forward** or **Home** to look out again.

- Rebuilt the columns, bearings, grips and clipped card. Moved the pivot aft after the original position let the rim cross the line from the seated eye to the primary display. Both wheels now clear that line by at least 12 mm at 51 sampled combinations of column and wheel travel per seat.
- Corrected a touch interaction that could swallow later button taps during a sustained drag. In the runway test, a third finger set Flaps 10 and trim +0.5° while the yoke and rudder were moving. On final, operating the thumb switches at 440 ft ended guidance. Checked the camera menu at 14 sizes with default and raised, enlarged controls. Checked the shared drag behavior on the manual car at eight sizes.
- In a daytime approach, pressing the red button at 451 ft changed APP CMD to APP FD. Forward view kept the horizon clear in five layouts ranging from 320 × 480 to 1,366 × 768. With flare assist on, the aircraft touched down at 187 ft/min and stopped using spoilers, reverse and wheel braking. A separate guided circuit in rain at night ended at 175 ft/min and a full stop. The two flights used stepped time before the final menu spacing, drag fix and suppression of the approach cue in wheel inspection.
- The suite passed 926 tests. The production build, touch checks and menu checks used the final layout. Browser checks used Chromium touch emulation and software rendering. No physical device was tested.

[Before](docs/738-yoke-before.jpg) · [Same view after](docs/738-yoke-after.jpg) · [Captain](docs/738-yoke-captain.jpg) · [Switches at 320 px](docs/738-yoke-trim.jpg) · [Three fingers](docs/738-yoke-drag.jpg) · [Runway](docs/738-yoke-approach.jpg) · [Night landing](docs/738-yoke-landed.jpg)

## Alder Air 380 and Gannet Bay · 2026-12-28

Open **Aircraft → Alder Air 380** or [start at B3](./a380.html). Use **Tour** for the guided camera sequence. Retract both passenger bridges, push back, then start each engine or run the staggered sequence. Taxi to E4, line up and select **Fly circuit**. Tap **1×** twice for 10× playback. At 1× the scripted route takes about 19 minutes including the taxi back, plus time waiting for your commands.

- The new exterior has two window decks, four rotating fans, moving flaps, illuminated windows and five gear assemblies. The 92 m stand has separate galleries aligned with the main and upper decks. The parked aircraft appears beside the 738 when starting at B2.
- The right-hand circuit passes over the ridge at up to 3,740 ft and returns past the village, sailboats, breakwater and lighthouse at Lantern Point. The aircraft now vacates 27R via E2. The initial 380 release used guided exterior views.
- Chromium completed the day and wet-night circuits with a stepped clock and returned to the stand. Browser checks covered 320 × 320 through 1,320 × 760, including engine start at 320 × 568 and 568 × 320. Checked the selector in 45 layouts across the car, 738 and Skyhawk pages. A separate 738 departure followed B2 to E4 and climbed over the coast. That departure preceded the parked aircraft batching. The final B2 check used the same start camera.
- All 928 tests passed, including sampling wheel paths through the turns and comparing wet and dry stops. The production build passed. These are browser and numerical checks, with no physical phone test.

[Before](docs/380-before.jpg) · [After](docs/380-b3.jpg) · [Boarding bridges](docs/380-boarding.jpg) · [Phone](docs/380-start.jpg) · [City](docs/380-bay.jpg) · [Harbour](docs/380-harbour.jpg) · [Night](docs/380-night.jpg) · [Approach](docs/380-final.jpg)

## From runway 27R back to B3 · 2026-12-28

On touchdown the guided 380 slows for exit E2. Select **Taxi to B3** after the tail clears the holding position. Watch the distance count down on the stand approach. Select **Shut down** after the parking brake sets, wait for all four fans to stop and select **Dock bridges**. Both decks reconnect before **New flight** appears.

The day and rainy night runs returned to the original nose gear mark in Chromium. Both reached the docked state and the next flight opened with the tug attached. Tests tracked all 22 wheels every 50 ms, checked the shutdown interlock and verified the wet braking distance. All 928 tests passed. These return captures preceded the final clearance adjustment to the direction signs. A subsequent browser flight used 568 × 320 for the approach, 320 × 480 at E2, 320 × 568 during shutdown and 1,024 × 768 for docking.

[Exit](docs/380-exit.jpg) · [Stand guidance](docs/380-stop.jpg) · [Shutdown](docs/380-shutdown.jpg) · [Docked](docs/380-docked.jpg)

## Inside the Alder Air 380 · 2026-12-28

Use **Cockpit** to look out over 27R. Drag to look around and tap to centre. **Flight deck** looks forward between the seats. In **Panel**, tap a display to inspect it and tap again to return. **Pedestal** allows separate engine starts after tug release and cutoffs after parking. The guided flight also offers the existing one-touch sequence.

A Chromium flight used the 320 × 568 pedestal to start 2, 3, 1 and 4. The engine display showed different speeds during spool-up. The flight returned to B3 and waited for all four fans to stop after four individual cutoffs. Both bridges connected and the next circuit opened. A rainy night flight repeated the four starts and cutoffs on the closer 568 × 320 pedestal and completed the circuit. Checked runway visibility and controls at 320 × 480, 568 × 320, 390 × 844, 768 × 1024 and 1366 × 768. Browser emulation only. The build and 929 tests passed.

[Previous runway view](docs/380-before-deck.jpg) · [Pilot](docs/380-pilot.jpg) · [Engine switches](docs/380-masters.jpg) · [Engine start](docs/380-n1.jpg) · [Bank over the ridge](docs/380-nd.jpg) · [Night rain](docs/380-wet-pilot.jpg)

### Tern Strait and stand B3

Take the 380 from Gannet Bay on **Tour**. After Gannet Ridge, the camera follows the aircraft over two rows of turning wind turbines. The channel between the new islands also appears through the cockpit windows and in the shared bay scenery. After landing and clearing E2, choose **Taxi to B3**. Tour switches to the cockpit for the turn onto the stand. Watch the alignment cue, closing distance, red STOP and green OK. The terminal now has passengers behind the upper windows, bollards, cones and a train of four baggage carts.

On a rainy night, the original landing light washed out the gallery at 5.7 m. Repeating the approach with the forward light off at the stand kept the display legible. Chromium also followed the 738 from B2 into the galley, through pushback and engine start, past the E4 hold and up to 1,232 ft over the city. The 380 runs used touch emulation, including four separate starts and cutoffs in 568 × 320 landscape. No physical phone was used.

[Eastbound before](docs/380-east-before.jpg) · [New coastline](docs/380-east.jpg) · [Tern Strait](docs/380-strait.jpg) · [B3 before](docs/380-dock-before.jpg) · [Closing distance](docs/380-guide.jpg) · [Stop](docs/380-red.jpg) · [Night glare](docs/380-glare.jpg) · [Night arrival](docs/380-night-guide.jpg)

### Travel on either deck

Choose **Main deck** or **Upper deck** in the 380 camera menu. Tap the scene to switch between the aisle and a window seat. Drag to look around. The main deck has 13 rows of ten seats and looks out to port. The upper deck has ten rows of eight seats and looks across the starboard engines toward the city on departure. Both sections have overhead bins, service panels, recessed windows, tray tables, exit lights, curtains and live route displays. The separate exterior **Wing** camera remains available.

The window view exposed a logo intersecting the engine cowling. Three curved stripes now follow the outer radius. A daytime circuit showed 163 kt and 75 ft on the upper seatbacks and the flight readout at the same time. Chromium touch emulation checked aisle and window selection, dragging and returning to the cockpit, plus controls across 320 × 480, 320 × 568, 568 × 320, 390 × 844, 768 × 1024 and 1366 × 768 viewports. The cabin audio uses each engine's distance and direction relative to the listener.

[Earlier Wing view](docs/380-cabin-before.jpg) · [Climbing over the city](docs/380-upper-climb.jpg) · [Main aisle](docs/380-main-deck.jpg) · [Upper aisle](docs/380-upper-deck.jpg) · [Seatback display](docs/380-map.jpg) · [320 px window](docs/380-main-window.jpg) · [Rainy night](docs/380-wet-window.jpg)

## Sound Landing on the Gannet Bay waterfront

Replaced a spare pier opposite the airport with a pile-supported pier, canopy, planted promenade and an illuminated observation wheel. The 380 upper window now looks past it on departure from 27R. Compare the [previous shore](docs/sound-wheel-before.jpg), [daytime climb](docs/sound-wheel-climb.jpg) and [rainy night](docs/sound-wheel-night.jpg). The tests use Chromium emulation and accelerated playback.

## Shared flight controls, 380 nose and depth stability

The [380 at B3](./a380.html) now uses the common flight menu, telemetry, camera picker and pause button. Choose **Front** in the camera menu for a close look during pushback. Use **Tour** for the automatic camera sequence. The four independent engine starters, both passenger decks, touch displays and gate operations remain available. **Restart at B3** returns the aircraft and tug to the stand.

The new radome has a closed tip, one joint below the windows and six individually framed cockpit panes. The same model appears beside the 738 at B2. The wing sections no longer double up end plates or seals at shared edges. Changes also cover 738 fixed coves and elevator strips, Skyhawk wing and tail caps, Gannet runway shoulders, the depth buffer and shaders across all five views.

[Before pushback redesign](docs/380-front-before.jpg) · [Nose during pushback](docs/380-front.jpg) · [320 px phone](docs/380-phone.jpg) · [27R in rain](docs/380-rain.jpg)

## Manual 380 flight at Gannet Bay

Choose **Fly 27R** at B3 for a runway start, or **Final 27R** in the flight menu for a 5 km approach in landing configuration. **Retract bridges** still begins the guided circuit. **Take controls** hands the existing aircraft over to you at normal speed from engine idle through runway exit. Keep your view, even at a cabin window. **Nose** now looks ahead over the runway.

Use the shared thrust slider, stick and pedals. Pull back at the 145 kt cue and retract the gear once airborne. On a narrow phone tap the airspeed strip for flaps and trim. Keyboard controls include W/S for thrust, arrows for pitch and roll, Q/E for rudder, G for gear, F and Shift+F for flaps, brackets for trim, B for parking brake, X for brakes and V for reverse at idle. **Restart at B3** restores the tug and both bridges.

[320 px departure](docs/380-manual.jpg) · [Right turn](docs/380-turn-manual.jpg) · [Rainy night touchdown](docs/380-landing-manual.jpg)

## Port Alder surfaces in motion

At Alder Fuel, walk up to the driver's door on the [Integra](docs/integra-door-motion.jpg) or [Sierra](docs/sierra-door-motion.jpg). The two doors now have their own weatherstrips at the pillar and the console insert rests on a single metal deck. The steering wheel in the Bronco, Camry, Mustang and Sienna has one continuous horizontal spoke through the hub. The affected showroom and traffic files were rebuilt.

The same check found duplicate rails on the canopy over the pumps and duplicate beams on the Market Street bridge. The Gannet tower now has open connecting sections with ledges at the changes in width. The J1 display, pier posts, mansion window corners, lake pavilion and summit platform have also had duplicate surfaces removed.

## From the jet bridge to Sound Landing

At [Stand B2](./jet.html) choose **Enter terminal**, **Walk to exit**, **Taxi to pier** and **Walk to pier**. Board [Sea Lark](docs/sea-lark-rain.jpg) and watch the wheel approach from the sun deck or the trailing camera. After docking at [Sound Landing](docs/sound-landing-pier.jpg), walk up the pier and ride the wheel. Look across the sound at the [airport](docs/sound-wheel-ride.jpg) or turn inland toward the [city](docs/sound-wheel-city.jpg).

To rejoin the aircraft, choose **Return ferry**, **Walk to taxi**, **Taxi to B2**, **Walk to B2** and **Board 738**. The parking stand, time and weather stay with the session.

## Flight controls and fittings in motion

The [380 engine masters](docs/380-centre-pedestal.jpg), pedestal switches and seat trays now have open mounting faces. On the 738, inspect [Krueger](docs/738-krueger-joints.jpg) under **Flaps** and watch the hydraulic rods slide through their seals. Switch to [Gear](docs/738-gear-clearance.jpg) for the door hinges during retraction. The Skyhawk now joins the wing root at one station and draws the blurred propeller disc and tip ring side by side.

## Across the apron at Gannet Bay

Follow the 380 pushback from B3, start the engines and select **Taxi to 27R**. In **Nose**, look along the right side of the taxiway. The asphalt now extends to the broken double yellow line, where the concrete slabs begin. All eight runway exits have flared mouths. Both B3 bridges carry the glass inside the end frames. Changes to the airport road, terminal fascia, seawall, ferry wheelhouses, café, canopy and hangars remove competing faces along the passenger route.

[Previous taxi lane](docs/gannet-taxi-before.jpg) · [Same position at 11 kt](docs/gannet-taxi.jpg) · [Rain at night](docs/gannet-taxi-night.jpg)

## Next

Extend the two cabin sections to the doors and stairs. Check the tug approach and equipment clearance on turnaround.

Add a working junction, a destination with parking and a usable interior. Verify a fully manual return flight with the same parked aircraft.

For the next driving pass, walk and drive the whole approach into Beacon Square. The ticket test started in line with the gate. Check the curb cut, the turn across the sidewalk and the exit sightline from both vehicle cabins.

## Arriving at B3 on either deck

Open [the 380](./a380.html) on stand, or complete the circuit, shut down and dock both bridges. **Enter terminal** uses the main bridge by default. For the [higher bridge](docs/b3-gallery.jpg), select **Upper deck** in Camera views first. Turn around to see the [door and galley](docs/b3-portal.jpg). Walk with the pad or WASD, drag to look, or follow **Walk to bags**. The [two paths](docs/b3-ramp.jpg) lead through the glass atrium into Terminal B.

Choose **Collect bag**, **Walk to exit** and **Taxi to pier**. Return using **Taxi to B3**, **Walk to B3** and **Board A380**. Reboarding preserves the aircraft and the flight clock. **New flight** resets them after a completed circuit.

## Listen from the gate to Sound Landing

In the 380 flight menu, select **Unmute** before leaving the aircraft. Choosing Stand B2 on the 738 starts sound on that gesture. Walk on the carpet, turn near baggage claim, take the taxi and switch to **Cab view**. At the pier, board the ferry and switch to **Sun deck** to hear the change in wind and water. Both B2 and B3 now follow the traveler. Port Alder also has footsteps and a carousel positioned for its own hall. The B3 cabin camera now follows the door used to reboard when walking back by the other bridge.

### A380 wing, tail, undercarriage and four-engine sound

Choose **Final 27R** from the flight menu and **Controls** from the camera picker. Move the stick right to raise the [starboard spoilers](docs/380-roll-spoilers.jpg) and ailerons. Use **Tail** to follow [rudder and elevator travel](docs/380-rudder.jpg). The wing bends during rotation, banks and lift dump. Flaps extend on tracks and each leading edge has two hinged noses and six sliding slats.

Use **Gear** or **Nose gear** in flight and toggle the gear handle. The [nose gear](docs/380-nose-retract.jpg) folds forward while the [body trucks and wing trucks](docs/380-main-bays.jpg) move aft and inboard in sequence. **Wing** shows the [inner reverser opening](docs/380-inboard-reverse.jpg) after touchdown. Unmute to hear the engine starts, fan spool, rolling wheels, gear motor, locks, air noise and reverse. Try the cockpit and an exterior orbit at the same power setting.

The day flight landed on 27R at 129 kt and 383 fpm, then stopped under brakes and reverse. The rainy night manual departure reached 785 ft with the gear and flaps retracted. A separate wet guided circuit returned to B3, docked at both decks and allowed upper-deck boarding at 320 px.

#### A380 touchdown and wheel rendering

Listen during the first fraction of a second after landing. The wheels spin up as they meet the runway. The brief tire sound fades as the tread reaches the speed of the pavement. The ten pairs of main wheels now draw together. The parked A380 remains visible from stand B2 with its individual wheels in place.

#### A380 fan, starter and engine instruments

In **Camera views**, select **Intake** to inspect the [swept blades and spinner](docs/380-cold-intake.jpg) on the right inboard engine. Unmute, retract the bridges and push back. Keep playback at 1× and tap **ENG 3**. Listen for air, the rising compressor, a brief low sound as fuel ignites and the starter cutting out. In **Panel**, tap the upper centre display to see [engine 3 during ignition](docs/380-engine-three.jpg) alongside three cold engines.

**Start engines** brings the other three to idle. **Engines** shows both fans on the right wing [at takeoff power](docs/380-fan-power.jpg). The fast blades lose their individual highlights. The spiral remains visible longer because it passes once per revolution.

#### A380 wing flex and flap clearance

Select **Final 27R** and open **Controls**. Compare [full flaps](docs/380-flap-tracks.jpg) with a [right roll](docs/380-lift-transfer.jpg). The starboard spoilers rise, the right wing unloads and the two wings settle as you release the stick. After 0.8 seconds of full right roll at 138 kt the model showed 2.08 m of port tip rise and 1.50 m of starboard tip rise. The same left input reversed those values.

Orbit below the wing to inspect the [five split fairings](docs/380-track-covers.jpg). The forward sections stay in place and the aft sections pivot under the three sliding flaps. Full-extension flap edges sit about 1.54, 3.39, 4.55 and 5.10 m above a level ramp. The lowest track points sit at 2.19, 2.87, 3.09, 3.49 and 3.87 m.

A manual go-around reached 2,007 ft with the flaps retracted. Touch holds and releases were exercised at 320 × 480, 568 × 320, 768 × 1024 and 1366 × 768 in Chromium. The rainy night circuit returned to B3, shut down and reopened upper-deck boarding. These checks used emulated input and software WebGL.

### A380 touchdown in stages

From **Final 27R**, select **Gear** to see the [hanging trucks](docs/380-approach-gear.jpg). At touchdown the leading wheels of each truck spin up first, the struts compress and the [beams settle onto the runway](docs/380-loaded-gear.jpg). Switch to **Nose gear** to see the later nose contact. Each truck carries moving torque links. During a turn the outer wheels cover more ground and the aft body axles steer opposite the nose.

On a manual 383 ft/min landing, the contact on the body gear preceded the wing gear. The nose pair stayed still through the initial impact. In a repeat with 20 ms steps the first contacts were about 1.7 seconds apart between body and nose. The two impacts have separate positions in the stereo mix.

### A380 tire and rim geometry

Choose **Bogie** to compare the [six-wheel truck at B3](docs/380-bogie-ramp.jpg) with the [unloaded assembly on final at 320 px](docs/380-bogie-phone.jpg). The two nose tires are 1.27 m in diameter and the twenty mains are 1.40 m. The three body axles have tracks of 1.53, 1.55 and 1.53 m. Each wing axle uses 1.35 m. The nose pair spans 1.05 m between centres.

A sweep against the airframe triangles found contact with a roof brace and open doors. Raising the nose well roof, changing the nose stowage angle, shifting the wing door split and widening the inner body door swing cleared the tires at all 121 sampled gear positions and 80 steering positions.

### A380 roll and landing surfaces

Watch the right wing in **Controls**. In a [right turn](docs/380-outer-six.jpg), the two innermost spoiler panels stay down. In a [landing rollout](docs/380-lift-dump.jpg), all eight panels on each side rise and the six ailerons come up from their drooped positions. The wing sheds lift and the wheels can brake more effectively. On return to taxi speed the ailerons droop again with the flaps.

Left and right flap and spoiler sounds now follow the camera and the surfaces on that wing. The flight deck and passenger windows use the existing cabin filter. The exterior sound comparison used 42% thrust with full flaps, first a right roll, then left, then both speed brakes.

### A380 slats and flaps

From **Final 27R** choose **Slats**. The [curved tracks](docs/380-slat-tracks.jpg) move with the leading edge beside engine 3. Switch to **Panel** and tap the wheel display to see the separate slat and flap positions. On a manual go-around, the lever stayed at 1. At 206 kt the configuration was 1+F. By 217 kt the flaps were retracted and [the slats held 20°](docs/380-conf-one.jpg).

A geometry sweep caught the rounded fixed nose crossing the slat shell near the stowed position in four poses. Sharing the spanwise joints cleared the intersections at 41 positions and four wing loads. In a rainy night Chromium run, touch inputs changed 1+F to 2 and back at 320 × 480, 568 × 320, 768 × 1024 and 1366 × 768. These checks used emulation.

### A380 landing and thrust reversal

On **Final 27R**, select the **Reverse** camera. After touchdown at idle choose **Rev** or press **V**. Watch the [turning vanes](docs/380-reverser.jpg) appear, then use the same power slider or W and S to vary reverse. At idle reverse the doors stay open. Press **Rev** again to stow. The middle two engine levers and the engine display follow the selection. From [behind engine 3](docs/380-nozzle.jpg), the bypass doors move around the fixed core.

In a rainy night manual landing at 320 × 480, touch input changed reverse from 100% to idle to 50%. Forward power stayed locked during stow. The dry run also covered 568 × 320, 768 × 1024 and 1366 × 768. The guided wet circuit returned to B3 and reconnected both bridges. These runs used Chromium emulation. A subsequent camera pass exposed the top of the nozzle through the pylon. A new saddle and slot cleared that overlap. A 41-position triangle sweep checked the sleeve against the pylon, vanes and blockers, and the blockers against the pylon. A second manual rollout checked the corrected rear views.

### A380 takeoff audio

On **Fly 27R**, unmute and compare **Intake**, **Wing** and **Cockpit** while advancing power. The four fans now build up distinct sets of tones as their tips reach transonic speed. Each fan keeps its own sound across flights. The 24-blade passage tone and its surrounding noise move with N1.

In the first recording all four engines shared one pattern. The cockpit level pulsed through a 4.22 dB range at steady power. The revised mix narrowed that range to 1.77 dB. See [the four listening positions](PERFORMANCE.md#a380-fan-audio) for the comparison method. In an offline Chromium rainy night departure, touch input advanced power at 320 × 480 and 568 × 320. The cockpit mix continued playing in the 768 × 1024 panel view. At 1366 × 768 the audio fell silent on pause and returned on resume. The pilot rotated, retracted the gear and reduced thrust at 773 ft. The flight deck was still climbing at 802 ft. The run used emulation and a software GPU.

### Inspecting the A380 wing at night

Select **Night** and **Rain**, start **Final 27R** and open **Wing**, **Slats** or a window on either deck. The [leading edges and intake rims](docs/380-scan.jpg) and [upper deck view](docs/380-scan-window.jpg) now pick up the inspection lights. Cycle **Wing lights** in the flight menu to compare Auto, On and Off, even with the flight paused. In Full panel mode use **Flight control settings**. The fin remains lit on approach with the wing lights off.

Chromium touch emulation exercised the switch at 320 × 480, 390 × 844, 568 × 320, 768 × 1024 and 1366 × 768. The first Full panel layout crowded the settings icon offscreen. After moving the switch into settings, the 320 px and landscape checks reached both controls. A right bank raised the starboard spoilers in Wing view.

### A380 exterior signals and intake shadows

The [first pulse on final](docs/380-wing-pulse.jpg) includes the beacons and white strobes. Chromium captured a second pulse with only the white wingtip strobes firing, then steady position lights. During pushback the roof beacons flashed with the white strobes off. The [daylight intake](docs/380-intake-day.jpg) retains the strut and wheel shadows without the band of fine stripes across the rim.

A 900 × 460 offline Chromium run started at B3, flew the guided rainy night circuit, cleared at E2, parked, shut down and redocked. The passenger left the upper deck, collected a bag at the terminal, reached the curb and reboarded. Both daylight and rainy approaches also ran in the built web app. The complete suite passed 959 tests. All browser checks used software rendering.

### Hear the A380 landing gear

Choose **Final 27R**, unmute and select **Gear**. Tap **Gear DN** to retract. The first doors open while the wing doors wait for clearance. The rush subsides as the wheels fold. Tap **Gear UP** to extend again. Listen for the wing locks before the body and nose locks, followed by the doors.

The standalone build ran this cycle offline in Chromium. It paused at partial retraction, resumed to the uplocks, extended through a 320 × 480 bogie view and a 568 × 320 nose view and reversed a partial retraction. The output analyser measured silence on pause and mute and active sound on resume. The 960 tests include a reversal guard for the gear sounds.

### A380 gear door mechanisms

Select **Final 27R**, **Camera views**, then **Gear bay**. Tap **Gear DN** to retract. Watch the [two body door cylinders](docs/380-gear-hydraulics.jpg) extend, the six wheels fold in and the rods slide back into the barrels. Tap **Gear UP** to lower the gear. At B3 the view lowers toward the tires.

Chromium exercised the view at 900 × 460, 320 × 480, 568 × 320, 1366 × 768 and 768 × 1024 in daylight and rainy darkness. The standalone run included a pause and a reversal. Geometry checks found and corrected interference at the rear wheels and several bay ribs. The final sweeps found no actuator intersection with the 22 tire envelopes at 521 airborne positions or the cylinders with the door skins and bay lining at 121 positions. These are sampled checks in simulation.

### A380 spoiler drives

Choose **Final 27R** and **Camera views → Spoilers**. Roll right to see [the exposed actuators and the raised outer panels](docs/380-spoiler-drives.jpg). Roll left to bring them down and move the opposite side. The **Brake** control or X extends the inboard pair as well.

Chromium captured the right wing in daylight and rainy darkness, with the brakes applied, released and during opposing rolls. The daylight run included 320 × 480, 568 × 320, 768 × 1024 and 1366 × 768. A geometry test checks which of the sixteen linkages move and verifies the return to the original pose. A separate 101-position sweep found no actuator tube crossing the sampled upper and lower spoiler faces or wing skins.

### A380 wing sound on approach and landing

The two wings now use separate spoiler sound positions. Above the aircraft, the louder side followed the roll command. During the same simulated approach the sound rose 2.01 dB above the wings when the air brakes deployed and 1.02 dB in the cockpit. See the four listening positions in PERFORMANCE.md.

A guided rainy night circuit on the standalone build went from B3 to 27R and back via E2. The panels stayed shut at 34 ft, [lifted on rollout at 131 kt](docs/380-spoiler-rollout.jpg) and closed by 15 kt. After parking, shutdown and docking, a passenger entered the terminal from the upper deck and returned. In a separate Chromium touch run the brake reached 100% and released at 320 × 480. The yoke rolled right and recentered at 568 × 320. These checks use a software GPU and phone emulation.

### A380 wing flex with stowed spoilers

The renderer now skips transfers for the 9,168 vertices hidden under closed spoilers. Seven matching 568 × 320 screenshots from Final 27R were byte-identical before and after the change. They cover the closed wing, the first frame and sustained movement of a right roll, centering, the first frame and sustained movement of the air brakes, and release. The geometry test also covers several changes in pose between renders.

The optimized build repeated the rainy night circuit at 568 × 320 in Chromium, including touchdown, rollout, parking at B3, shutdown, docking and boarding from the terminal. The right wing showed closed spoilers at 34 ft, exposed linkages at 131 kt on the runway and closed panels at 15 kt.

### A380 Fowler mechanisms

[On approach](docs/380-flap-layout.jpg) and [close to the tracks](docs/380-fowler-drives.jpg), the panels move aft on two supports each and tip down as the fairings open. Checking the linkage against the skin caught a carriage entering a flap and a rod through a fairing. Changes to the sockets, rod path and fairing lips cleared the sampled interference. The 101-position sweep covers both sides and reversal.

The production build and all 964 tests passed. Chromium exercised Flap tracks at 320 × 480, 390 × 844, 568 × 320, 768 × 1024 and 1366 × 768, including approach and a separate ground sequence through the detents. The small screens were emulated.

### A380 flap drive audio

At idle on 27R, select **Flap tracks**, turn on the sound and extend from 2 to FULL. The rollers ease off as the panel pitches down. The shared drive remains audible until the surfaces stop. Try reversing the movement, then listen from the window seats and the cockpit. The new mix was compared against the previous drive with the same extension, retraction and reversal inputs.

The production build and all 965 tests passed. Touch emulation at 320 × 480 covered extension, pause, resume, reversal and settling at 2. Pausing silenced the output and preserved the position. The same session extended to FULL at 568 × 320 and changed cameras during retraction. A separate rainy night run checked the new view from 320 through 1366 pixels. The guided circuit ran from B3 through takeoff and touchdown, returned via E2 to B3, shut down, docked, entered the terminal from the upper deck and reboarded.

### A380 wing CPU pass

The production build and 965 tests passed after switching the wing deformation loops to packed attribute access. The comparison against 76714fa produced identical vertex positions, normals and update ranges over 1,058 active and parked poses. All 44 corresponding screenshots were byte identical across the daytime wing checks, touch sequence with pause and reversal, and rainy night guided flight through stand return and reboarding.

### A380 roll response

Select **Final 27R** and the **Ailerons** camera. Compare the [first 200 ms of a right roll](docs/380-aileron-onset.jpg) and a [reversal after 900 ms of right stick](docs/380-aileron-reversal.jpg). At the second frame, 400 ms into the reversal, the middle panel still deflects up as its neighbours drop. The roll history continues after the stick centres. The same release, reversal and catch-up ran with [touch in rain on a 320-pixel phone layout](docs/380-aileron-rain.jpg). A 1366 × 768 desktop run used keyboard input without touch emulation.

A [close view of the pin recesses](docs/380-aileron-hinges.jpg) exposed shadow stripes on the spar lips and dots along the slots. Reorienting the faces and leaving material above and below the pins reduced these artifacts. The sampled clearance check on one wing found only the intended rib and pin contacts against the surrounding geometry over 101 poses. The production build and 968 tests passed, including roll timing at 20, 40 and 60 simulation steps per second.

In the rainy night guided circuit the [ailerons and spoilers rose together on rollout](docs/380-aileron-rollout.jpg). The aircraft cleared 27R via E2, parked at B3, shut down and connected both bridges. The upper-deck walk into the terminal and back completed without browser errors.

### A380 engine 3 from cold

At B3 retract the bridges, push back, select **Intake**, enable sound and start only **ENG 3**. Listen for the air supply, ignition and two changing pitches at cutout. The starter winds down as the compressor continues towards idle. On return, shut down at the stand to hear the fan coast after combustion ends.

Compare the same 23 seconds [before](docs/380-engine-start-before.mp3) and [after](docs/380-engine-start-after.mp3). Both stereo clips use the simulator's audio graph with a fixed 16 dB playback boost. The start command is at 0.8 seconds and starter cutout is near 11.1 seconds.

A Chromium touch run started only No. 3. Pause, resume, mute, unmute and a second pause cycle switched correctly between silence and the same idling engine. Intake remained accessible at 320 × 480, 568 × 320, 390 × 844, 768 × 1024 and 1366 × 768. A separate rainy night run flew the guided 27R circuit, returned via E2 and shut down at B3. The terminal sound took over on leaving the upper deck and the parked mix returned on boarding.

### A380 inlet and spinner

Select **Intake** during engine start. Compare the [previous rotor](docs/380-fan-original.jpg) with the [swept blades and retained spinner](docs/380-fan-platform.jpg). [Pause at takeoff thrust](docs/380-fan-paused.jpg) to see light catching the edges. [Resume](docs/380-fan-running.jpg) to see the reflection spread across the moving fan.

The first automated pause capture skipped the only frame drawn on pause. Capturing that frame directly confirmed the detailed blades returned both at idle and during the takeoff roll. The second engine test started No. 3 alone, selected the remaining engines and continued via 27R. The production build and 970 tests passed.

A frame at 17% N1 revealed [dark spokes at the roots](docs/380-root-gap.jpg) after the highlights had already merged. The [retested frame](docs/380-root-blend.jpg) includes the blur in the gaps behind the blades. That adjustment passed the production build and 38 focused tests. The 1366 × 768 rainy night run used Chromium desktop input. The five-size touch check used browser emulation.

### A380 flex and load alleviation

The wings now move in level flight and respond differently across the span in rougher air. Compare the same rainy right turn [before](docs/380-load-before.jpg), [with the outer spoilers and ailerons lifting](docs/380-load-raised.jpg) and [after release](docs/380-load-settled.jpg). Both clear and rainy Chromium circuits passed through takeoff, level flight, approach, rollout and the E2 exit. The full suite passed 972 tests. The production build and 40 focused checks passed with the final low-speed accessor.

A separate rainy night manual approach at 1366 × 768 showed the gear cycle, opposite roll inputs and neutral recovery with FULL selected. Both the outboard panels and the open spoiler bays were checked in Ailerons view.

### A380 cowls, strakes and wing seat

Compare the [old surface](docs/380-cowl-pre.jpg) with the [new engine finish](docs/380-cowl-day.jpg), the [open inboard reverser](docs/380-cowl-reverse.jpg) and [both engines on the stand model](docs/380-cowl-stand.jpg). The inspection included the two sides of the parked B3 assembly in an isolated WebGL scene, plus day and rainy night circuits in the simulator.

The nearer intake was [behind the bottom controls](docs/380-seat-before.jpg) at 568 × 320. Tilting the camera slightly down in landscape while retaining the seat position keeps the inlet clear in [guided flight](docs/380-seat-after.jpg) and on a [manual approach](docs/380-seat-rain.jpg). At this size the gear control still covers a small area of paint behind the lip. Chromium emulation covered 320 × 480, 390 × 844, 568 × 320, 768 × 1024, 900 × 460 and 1366 × 768. The production build, guided 27R circuit through E2, manual night view switches and 972 tests passed.

### A380 flyby

Flyby tracks the aircraft from a fixed vantage point through each pass. Compare the [waterfront profile](docs/380-flyby-bay.jpg), [flare](docs/380-flyby-flare.jpg) and [rainy night approach](docs/380-flyby-night.jpg). The four engines move through the stereo field. The sound of the gear locking up and the doors closing follows liftoff during the climb.

A sound-enabled Chromium run went from B3 through pushback, startup, taxi, 27R departure, the circuit, landing and exit E2. Manual tests switched between Flyby and Cockpit at 320 × 480 and 390 × 844 and checked the approach at 568 × 320, 768 × 1024 and 1366 × 768. The browser reported no errors in these runs. These were emulated displays. A separate Port Alder to Gannet Bay flight in the 738 verified the [parked A380 at B3](docs/380-b3-arrival.jpg) during arrival at B2. The production build and 974 tests passed.

### A380 elevators and pitch trim

Open **Elevators** from the camera picker. Compare [the previous tail](docs/380-elevator-pre.jpg) with [full back stick](docs/380-elevator-up.jpg), [nose-up trim with the stick released](docs/380-elevator-trim.jpg) and the [guided flare](docs/380-elevator-flare.jpg). The [WHEEL / F CTL display](docs/380-elevator-systems.jpg) shows actual stabilizer and elevator angles separately. The narrow [320 px wet night approach](docs/380-elevator-wet.jpg) retains the trim controls.

Chromium ran the production build with sound from B3 through pushback, engine start, taxi, rotation, flare, rollout and exit E2. Manual checks covered both travel limits, taps on the trim control and full forward stick at 568 × 320. Day and wet night runs included 320 × 480, 390 × 844, 568 × 320, 768 × 1024 and 1366 × 768. These were emulated. An offline mesh sweep found no crossings between the tested elevator panels and the stabilizer or skin at 44 sampled poses after adjusting hinge bores and the upper lip. The build and 976 tests passed.

### A380 auxiliary turbine and tail cone

At B3, unmute and choose **APU** before retracting the bridges. Compare the [previous exhaust](docs/380-apu-pre.jpg) and [revised collar](docs/380-apu-b3.jpg). The inlet opens [during ground operations](docs/380-apu-push.jpg). Tap the engine display in **Panel** to see [N1 and starter air](docs/380-apu-start.jpg). The door [closes on taxi](docs/380-apu-closed.jpg) after cooldown and spool-down. On leaving 27R the APU restarts for the return to B3. The [night pushback](docs/380-apu-rain.jpg) shows the starboard inlet in rain.

Chromium ran the circuit in daylight and wet night conditions with the audio on, including docking, entering the terminal from the upper deck and returning. The daytime circuit was repeated after closing the edge of the inlet cap. The camera checks included 320 × 480, 390 × 844, 568 × 320, 768 × 1024 and 1366 × 768 emulation. A geometry sweep sampled 31 door positions at six stabilizer settings without finding a crossing against the duct, skin or tail. The production build and 977 tests passed. The previous exclusion of the tail cone from the shell closure check is gone.

### A380 wing seat and runway response

Compare the [forward upper deck](docs/380-seat-forward.jpg) with the new **Wing seat** [behind the wing on approach](docs/380-seat-spoilers.jpg). Tap the window to turn toward the aisle. The rear seat looks down the starboard wing [over the ridge](docs/380-seat-ridge.jpg) and shows [the spoilers lifting on rollout](docs/380-seat-touch.jpg). Watch the wing settle as the main trucks touch and listen for the wheels passing over the apron joints. The model uses estimated loads. See PERFORMANCE.md for a comparison against the previous motion.

A sound-enabled Chromium run verified the upper bridge at B3, reboarding at the same seat, pushback, engine start, taxi, departure, banking, landing and exit. Manual runs checked roll input, switching seats and the [wet night view at 320 px](docs/380-seat-night.jpg). Day and rain checks used emulated viewports of 320 × 480, 390 × 844, 568 × 320, 768 × 1024 and 1366 × 768. The production build and 979 tests passed.

### A380 vertical tail and rudder

Compare the [old full-right view](docs/380-fin-pre.jpg) to [the same angle after the hinge change](docs/380-fin-turned.jpg). The two leaves now swing together on the swept pin, carrying the colours and static dischargers. The [systems page](docs/380-fin-ctl.jpg) shows left rudder separately from nosewheel steering. The [wet night approach](docs/380-fin-night.jpg) shows the illuminated fin with full left pedal. The [parked stand model](docs/380-fin-park.jpg) uses the same closed seams.

A triangle sweep found intersections at large rudder angles in the first rounded profile. After tapering the blade shoulders and adjusting the seals, all 121 positions from −30° to +30° cleared the fin. The door and tail check passed 186 combinations. Sound-enabled Chromium checks covered both pedals on 27R and on approach, with 320 × 480, 390 × 844, 568 × 320, 768 × 1024 and 1366 × 768 emulation. The production build and 980 tests passed.

### A380 cabin airflow and engine vibration

Compare the [earlier cabin](docs/380-air-before.mp3) with the [revised mix](docs/380-air-after.mp3) at the same volume. The first 12 seconds are from the [upper window after pushback](docs/380-air-start.jpg). At three seconds, engine two takes starter air. Listen for the recirculation fans during the lull and the ignition rumble at seven seconds. The last six seconds are from that same seat over Gannet Bay. Both clips use the same 14 dB listening gain. The [aft seat](docs/380-air-aft.jpg) has a stronger low exhaust sound on that leg.

The flight with sound in Chromium covered B3, the upper deck during engine start, the main deck at rotation, the upper deck in climb, the aft window over the bay, cockpit approach, touchdown, rollout, shutdown and ground air reconnection. After APU spin-down, the audio source count at the gate matched the start of the trip. The production build and 981 tests passed.

The first gate return after optimizing idle filters left two silent strut sources running. The nose and main impact envelopes now finish at −120 dB. A second complete flight ended with 38 active sources in the cabin, matching the starting count. The revised landing recording differed by at most one step of the 16-bit output.

With audio enabled, the rainy night manual approach covered the main deck, upper deck, wing seat, cockpit and exterior. The wing seat fit the controls at 320 × 480, 390 × 844, 568 × 320, 768 × 1024 and 1366 × 768 in Chromium emulation.

### A380 Flyby engine timing

Compare the [earlier recording](docs/380-flyby-before.mp3) and the [new recording](docs/380-flyby-after.mp3) in stereo. In the first eight seconds, the aircraft holds on the runway and the thrust lever moves at 0.6 s. Listen for the extra time at idle before the fan note rises. At eight seconds, a pass begins from Final 27R with full flaps and gear down. The same lever command sends the engines up through the approach roar. Both versions use +17 dB for the run-up and +8 dB for the pass.

The production build and 982 tests passed. A guided flight with audio enabled covered pushback, engine starts, takeoff, the waterfront, flare, touchdown, reverse thrust and runway exit. Manual passes and cockpit switches ran in Chromium at 320 × 480 and 568 × 320 in night rain, and at 390 × 844, 768 × 1024 and 1366 × 768 in daylight. These are browser viewports.

### A380 moving wingtips and ailerons

Compare the same right tip [before](docs/380-fence-before.jpg) and [after](docs/380-fence-after.jpg). The rib no longer cuts across the fence. The [parked aircraft](docs/380-fence-parked.jpg) also carries the two-part profile and new lamp housing. These three close-ups use the models in isolation.

In **Final 27R**, choose **Ailerons** and hold right for a moment, then reverse the stick. The inboard blade starts first, the centre blade follows and the smaller outer command keeps the tip moving. Both the [daytime roll](docs/380-aileron-right.jpg) and the [rainy night roll](docs/380-fence-rain.jpg) show the wing under load. The camera now includes the fence and follows part of the bend. The production build and 983 tests passed. Chromium checks covered 320 × 480, 390 × 844, 568 × 320, 768 × 1024 and 1366 × 768 with sound, using browser emulation.

### A380 touchdown on 27R

Compare the [previous touchdown](docs/380-touch-before.jpg) with [tire spin-up](docs/380-touch-after.jpg), [spray at wheel level](docs/380-touch-wet.jpg) and the [wet rollout from Chase](docs/380-touch-chase.jpg). In a 100 Hz guided arrival the aft body trucks touched 0.11 s before the wing trucks. Spoilers and all six ailerons now begin partial deployment at that first contact. On an uneven manual landing the first and last main trucks touched 0.24 s apart. The same control order worked in the dry and wet runs.

Listen in stereo [before](docs/380-touch-before.mp3) and [after](docs/380-touch-after.mp3) at the same gain. The first eight seconds are dry. The next eight repeat the pass in rain. Listen for the brief tire chirp and the longer wet hiss. These procedural recordings use the same +10 dB listening gain. The production build and 985 tests passed. In Chromium with sound on, a guided flight returned to B3, shut down and docked both bridges. The night rain check followed landing through reverse thrust and camera switches.

### A380 night operations

The [nose gear before](docs/380-nose-light-before.jpg) shows the landing beam striking its own door. In the [new taxi view](docs/380-nose-light-after.jpg) the light clears the doors. Compare the left seat [before](docs/380-beam-before.jpg) and [after](docs/380-beam-after.jpg). The centreline and surface ahead are visible in the rain. From [directly ahead](docs/380-wing-lamps.jpg) both wing-root clusters are visible. A [low angle](docs/380-nose-lamps.jpg) shows the takeoff row and two angled turnoff lamps on the leg.

The production build and 986 tests passed. A night rain run covered taxi power, advancing the thrust lever, the cockpit and nose views, a roll to 31 kt and retraction from Final 27R. Chromium viewport checks covered 320 × 480, 390 × 844, 568 × 320, 768 × 1024 and 1366 × 768. Additional daylight checks covered the powered strut at 568 × 320. These checks used browser emulation.

After sharing the pavement projection calculation, the 738 rendered the wet Port Alder runway from Cockpit and Chase with no browser errors.

### A380 wing twist and wheel-well clearance

In Controls on final, a black triangle showed through the upper wing next to the fuselage. Compare the [old wing root](docs/380-root-before.jpg) with the [reshaped fairing](docs/380-root-after.jpg). A downward ray grid on the affected corner found 179 exposed points before and zero afterwards. The new wing also pitches down at the leading edge as the spar rises. Full flaps, ailerons, spoiler drives, lamps and all four engines move with the section.

The production build and 987 tests passed. In Chromium, Final 27R with opposite roll inputs covered both window seats, both aisles, [Wing seat on a 320 px screen](docs/380-flex-phone.jpg), Wing and Controls. The five viewport checks ran at 320 × 480, 390 × 844, 568 × 320, 768 × 1024 and 1366 × 768. A separate night rain run used 568 × 320.

### A380 thrust changes from both decks

Compare the main deck [before](docs/380-runup-before.mp3) and [after](docs/380-runup-after.mp3), then [listen outside by the wing](docs/380-runup-wing.mp3). These 12-second stereo renders use the same noise seed and gain. The throttle moves from idle to full at 0.60 s and returns to idle at 8.44 s. Listen for the rising fan note, the rougher chord under power and the delay as the fans slow. The fan speeds now separate during acceleration as well as at steady power.

The production build and 988 tests passed. A Chromium night rain flight at 10× simulation speed went from B3 through the start sequence, taxi, takeoff, approach, touchdown, reverse, E2 exit, parking, shutdown and bridge docking. The upper deck and terminal remained accessible after return. Independent tests covered a step in thrust, delayed Flyby sound and both inboard engines settling after partial reverse.

### A380 turns on a wet approach

Compare [before](docs/380-vortices-before.jpg) and [after](docs/380-vortices-after.jpg) on Final 27R. In a [right roll](docs/380-vortices-roll.jpg), the raised right spoilers unload that wing and its flap trail fades. In three simulated wet circuits with 1/60, 0.04 and 0.05 s steps, the main wheels took the load before the height readout reached zero. The last trails disappeared within a second of zero height.

The production build and 989 tests passed. Chromium checks covered dry daylight, daylight rain and night rain, including both banks and an audible 568 × 320 approach. Window views in rain ran at 320 × 480, 390 × 844, 568 × 320, 768 × 1024 and 1366 × 768 in browser emulation.

### A380 condensation above the leading edge

In the Wing view, compare the [earlier approach](docs/380-strakes-before.jpg) with the [four moving strake vortices](docs/380-strakes-after.jpg). The [upper deck window](docs/380-strakes-upper.jpg) looks down across the port engines. The streaks are strongest on the loaded wing in rain and disappear when the pilot pushes the nose down. Ray checks across three slat positions and three flex settings kept all four paths clear of the wing in the sampled poses.

The build and 990 tests passed. Chromium checks covered both decks, the Wing view at 320 × 480, 390 × 844, 568 × 320, 768 × 1024 and 1366 × 768, a daylight approach with pitch and roll inputs, and rain at night at 568 × 320.

### A380 rain from both sides of the glass

Compare the flight deck [before](docs/380-windshield-before.jpg) and [after](docs/380-windshield-after.jpg), the [outside of the nose](docs/380-windshield-front.jpg) and the [left blade moving with the right parked](docs/380-windshield-split.jpg). Listen to the captain’s seat [before](docs/380-rain-before.mp3) and [after](docs/380-rain-after.mp3). Both clips start at 138 kt on Final 27R. Rain stops 5.8 seconds in.

The production build and 991 tests passed. Chromium touch emulation exercised both selectors at 320 × 480 and 568 × 320, a change back to clear weather and a night approach at 320 × 480, 390 × 844, 568 × 320, 768 × 1024 and 1366 × 768. No physical phone was involved.

The unmuted guided night circuit in rain ran at 10× from B3 through takeoff, touchdown at 130 kt, spoiler deployment, return to stand, shutdown, terminal entry and upper deck reboarding.

### Steady A380 approach sound

Compare the wing [before](docs/380-approach-wing-before.mp3) and [after](docs/380-approach-wing-after.mp3), then the close frontal position [before](docs/380-approach-front-before.mp3) and [after](docs/380-approach-front-after.mp3). Listen for the once-prominent pulse at 138 kt. The engine trims now vary slightly at part power. Forward airflow softens the pure fan tones without shifting them away from the simulated fans.

The production build and 992 tests passed. Chromium touch emulation covered manual full thrust at 320 × 480, wing and nose gear views, the split windshield at 568 × 320 and a rainy night touchdown at 130 kt. The shared 738 window check passed across eight viewports. A separate night rain check exercised left and forward views in the 738. The audio review also covered a full-power run-up at the wing and on the upper deck.

### A380 engine mounts and reverser clearance

[Prior pylon](docs/380-pylon-before.jpg) · [Fitted fairing](docs/380-pylon-after.jpg) · [Main deck](docs/380-pylon-seat.jpg) · [Wet reverse](docs/380-pylon-open.jpg)

A full-power simulator run lifted the four inlet rims roughly 50–55 mm relative to the wing. A triangle sweep found zero fairing intersections across 41 sleeve positions and 240 combinations of slat travel, bend, support pitch and engine station. The production build and 61 widebody tests passed. Chromium ran manual thrust, attitude changes, both passenger decks and wet touchdown into reverse. Emulated wet night views covered 320 × 480, 390 × 844, 568 × 320, 768 × 1024 and 1366 × 768.

### A380 engine 3 start through airborne power

[Earlier idle](docs/380-inlet-before.jpg) · [New idle](docs/380-inlet-idle.jpg) · [Power](docs/380-inlet-power.jpg) · [Paused at the same shaft angle](docs/380-inlet-paused.jpg)

The simulator started engine 3 on the stand after pushback, then the other three engines. On final, full throttle raised speed from 138 to 149 kt. Pause restored the 24 blades and silenced the mix. Resume restored the running fan. The build and 61 widebody tests passed. Chromium touch emulation checked the intake from 320 × 480 through 1366 × 768.

### A380 touchdown and wet night circuit

[Touchdown at 130 kt](docs/380-trucks-wet.jpg) · [Ground spoilers](docs/380-trucks-dump.jpg)

The production build and 993 tests passed. A guided night and rain run at 10× left B3, started all four engines, used 27R and returned to B3. After shutdown both bridges connected and the passenger entered the terminal and returned to the upper deck. The browser recorded no errors. Matched 44.1 kHz stereo comparisons covered flared and firmer arrivals, from the main deck, flight deck and outside.

### A380 outlet sound, manual landing and parking

[Outlet before](docs/380-outlet-before.mp3) · [Outlet after](docs/380-outlet-after.mp3) · [Main deck before](docs/380-landing-before.mp3) · [Main deck after](docs/380-landing-after.mp3) · [Gear at touchdown](docs/380-wet-gear.jpg) · [Parked](docs/380-wet-stop.jpg)

The build and 993 tests passed. The first manual script requested reverse with one foot remaining and the control stayed unavailable. A fresh 1024 × 600 Chromium desktop run took thrust to idle, flared, touched down at 413 ft/min and selected reverse on the runway. Brake pressure and reverse brought the aircraft to 0 kt. The pilot stowed reverse and set the parking brake. The touch run checked the engine close-ups, full power, pause, resume, 568 × 320 wing, 320 × 480 engine and deck, and 1280 × 720 wing views. No physical device was used.

### A380 spoiler and flap access detail

[Previous landing](docs/380-spoilers-before.jpg) · [Fitted drives](docs/380-spoilers-fitted.jpg) · [Flap tracks on a phone](docs/380-track-access.jpg)

Replayed manual flap retraction, extension, roll reversals and runway lift dump. A triangle sweep caught straight hinge supports crossing the raised blades. After tapering the supports it found zero crossings in 2,016 spoiler hardware and 1,452 flap linkage comparisons across two bend loads. The build and 61 widebody tests passed. Chromium emulation checked the two detail views and button centres at 320 × 480, 390 × 844, 568 × 320, 768 × 1024 and 1366 × 768.

### A380 independent spoiler travel

[Right roll](docs/380-bank-hold.jpg) · [Landing from the window](docs/380-bank-seat.jpg) · [Original at idle](docs/380-valve-before.mp3) · [Hydraulic movement at idle](docs/380-valve-motion.mp3)

The earlier geometry gave 157–213 mm of travel. A pin-distance test now measures 116 mm on all 16 units and checks reversals at both rates. The widebody suite passed 63 tests and TypeScript passed. A Chromium run held right roll, paused and resumed on return, reversed the roll in flight, and landed on 27R. The paused analyser buffer was silent. Both triangle sweeps remained clear after moving the lower pins.

### A380 fan harmonics and wet rollout

[Run-up before](docs/380-fan-ramp-before.mp3) · [Run-up after](docs/380-fan-ramp-after.mp3) · [Wet lift dump](docs/380-lift-dump.jpg) · [Parking brake](docs/380-park-brake.jpg)

The production build and 995 tests passed. A 1024 × 600 desktop Chromium flight flared to a 416 ft/min touchdown in rain. The pilot selected reverse, used the wheel brakes, stopped, stowed reverse and engaged the parking brake. A separate rainy night touch run checked the flap and spoiler views at five sizes from 320 to 1366 px.

### A380 night inspection and gear cycle

[Before](docs/380-inspection-before.jpg) · [After](docs/380-inspection-after.jpg) · [Flap tracks at 320 px](docs/380-inspection-phone.jpg) · [Gear folding](docs/380-inspection-bay.jpg)

The production build and all 995 tests passed. Checked night rain, wing lighting, in-flight gear retraction and extension, roll, flap travel and landing spoilers in Chromium. The wing views were checked at 320 × 480, 390 × 844, 568 × 320, 768 × 1024 and 1366 × 768. A separate accelerated guided circuit ran from B3 via 27R back to B3 in night rain, including shutdown, the upper bridge, terminal walkway and reboarding.

### A380 fore and aft flap covers

[Before](docs/380-flap-cover-before.jpg) · [After](docs/380-flap-cover-after.jpg) · [Full extension](docs/380-flap-cover-extended.jpg) · [Flap drive on a phone](docs/380-flap-cover-mobile.jpg)

Rendered a 0–33° ground extension in one-degree increments from a low inspection camera. An 83 × 44 px patch of the fixed cover stayed identical through all 34 frames. The aft section moved through every step. Reversed the drive partway through retraction and checked full extension again. At full flaps, the lowest points on the external covers were 2.13, 2.82, 3.03, 3.45 and 3.84 m above a level runway, inboard to outboard.

The build and all 996 tests passed, including the new clearance check on all ten moving covers. In the normal simulator, emulated touch runs covered the flap tracks and landing spoilers at five sizes from 320 to 1366 px. Checked both directions of roll, passenger view and touchdown on 27R.

### A380 inner flap supports and four doors per wing gear

Enclosed the two inner flap tracks, fitted the wing gear fairings to the legs and hinged the auxiliary leaves to the main doors. The lowest point of the moving inboard door assembly changed from 1.91 m below the wheel contact plane to 0.55 m below it during retraction in flight. Ran intersection checks through 41 flap positions and 101 gear positions. No track cover crossed a moving flap or drive, and the wing doors cleared the sampled tires and the new shoulder. Contacts remain at hinge pins, stay mounts and cylinder feet.

The production build and 997 tests passed. Rendered a complete flap stroke, retracted and extended the gear on manual 27R final by day and in night rain, and inspected the parked B3 mesh separately. Checked the normal Gear view on five emulated sizes from 320 × 480 to 1366 × 768. Close inspection shots used additional camera positions.

### A380 gear sounds on 27R

Compared the same 16-second retraction from a low camera and a passenger seat. The closing catch is shorter and higher than the leg stop. Checked the wing, a mid-stroke reversal, Flyby and an exterior sequence with camera changes in offline Web Audio. A separate 1024 × 600 Chromium run landed manually at 416 ft/min on the wet runway, used reverse and brakes and stopped with the parking brake on. Verified the previous model release e1dfa6e separately at the public URL with 22 matched resources, mobile roll, pause and resume, flap travel, landing spoilers and reverse thrust.

### A380 leading edge on 27R

[Before](docs/380-rail-before.jpg) · [After](docs/380-rail-after.jpg) · [320 px phone](docs/380-rail-mobile.jpg) · [Night approach in rain](docs/380-rail-rain.jpg)

The twelve slats now carry sealed panel edges and access covers. The 24 tracks run through cutouts as the wing flexes. Captured the same views stowed, partway out and fully extended, then rolled on manual final. Checked button bounds and centres in Chromium emulation at 320 × 480, 390 × 844, 568 × 320, 768 × 1024 and 1366 × 768. Repeated travel and roll in rain at night at 568 × 320. The build and 998 tests passed.

### A380 slat movement and sound

Compared 1+F, a mid-stroke reversal, approach airflow and a flyby. The trailing flaps stop about 7.3 s into a runway extension and the leading edge keeps moving for about 7.4 s more. In the stereo comparisons the drive note continues until the slats stop. Captured 31 leading-edge frames at half-second intervals with the normal Slats camera.

The production build and all 999 tests passed. In emulated Chromium, a 320 × 480 roll and pause went silent and resumed, followed by a wet 568 × 320 manual touchdown on 27R with spoiler deployment and reverse thrust. A separate daytime guided circuit at 10× ran from B3 through pushback, start, takeoff, approach, landing and taxi back to the stand. Checked the slats in the climb and the upper deck on right base. Physical phone performance and sound remain unverified.

### A380 inboard hinge clearance

[Before](docs/380-droop-before.jpg) · [After](docs/380-droop-after.jpg) · [Bank in night rain](docs/380-droop-turn.jpg)

The previous cover passed through the moving end ribs in all 336 sampled configurations. Replaced it with a sleeve whose ends share the actual hinge motion. In a repeat sweep through 21 settings at −0.45, 0, 1.85 and 3.8 m wingtip displacement, none of 1,008 comparisons between the cover, panel and wing found crossings. The separate slat and rail sweep also passed all 1,512 comparisons.

Inspected the top and underside from additional close cameras, including full travel, a right turn on 27R and a rainy night pass. Repeated the normal Slats view at five emulated sizes from 320 × 480 to 1366 × 768. The production build and all 1,000 tests passed.

### A380 steering axle inspection

Replaced block beams with axle housings, brake hardware and linked rear steering cylinders. Gear bay now follows the steering axle through the aft swing. Compared the previous and new views on the runway, in flight, at both steering limits and during a gear reversal. Checked 320 × 480, 390 × 844, 568 × 320, 768 × 1024 and 1366 × 768 in Chromium emulation. The night rain run landed and selected reverse with sound active. A triangle sweep of the starboard body beam across 101 gear positions and 10 steering poses found no crossings of the wheels, doors or lining. The oleo attachment is checked separately.

### A380 raised journals and folding braces

Added cross pins, bearings, two-link stays and shorter lateral torque links on both six-wheel legs. Inspected the attachments in the browser and sampled the right-hand assembly through 101 positions plus ten steering cases. The new stays cleared the wheels, beams and doors. The scissor pin initially clipped a middle tire and now clears it. Chromium checks included manual gear reversals, five viewport sizes and a 568 × 320 night rain landing. The build and all 1,002 tests passed.

### A380 folding centre doors

Replaced the two body doors that stayed down with openings around the extended legs. The centre sections fold against the outer panels and the inner fairings tuck up while the wheels pass. Both new jacks move with their hinges. Listened to the exterior and upper deck mixes and compared the exterior against 5104fde.

Checked 301 gear positions and ten steering poses per side. A forced compression case found a rear tire crossing. Shaping the inner panel cleared it on the repeat sweep. Sampled 576 landing frames per side as well. No further panel-to-tire crossings appeared. Reversed the lever during travel in the browser and checked 320 × 480, 390 × 844, 568 × 320, 768 × 1024 and 1366 × 768. Completed a guided 27R circuit back to B3 and a manual approach through wet touchdown and reverse. The production build and 1,004 tests passed. These were Chromium emulation checks.

### A380 wing twist and six moving ailerons

Added recessed bearings, panel covers, fasteners, damped twist and separate hydraulic and electro-hydrostatic sounds. In the earlier model the pin ends touched the flat rib faces in all 200 samples per panel. With recessed sockets, no crossings appeared in 2,400 comparisons of the six panels against fixed and adjacent moving geometry. Repeated with opposing 0.033 rad tip twists at four bend heights, both flap extremes and 25 opposing roll commands.

Steered on 27R and flew a manual approach with keyboard controls in daylight. Reversed the touch stick in night rain at 320 × 480, 390 × 844, 568 × 320, 768 × 1024 and 1366 × 768. Checked the lift dump after touchdown in both runs. In the separate 20 Hz roll sequence the right and left tip displacements were 1.54 and 2.08 m at 1.6 s, then 2.08 and 1.53 m at 3.6 s. Compared synthesized stereo takes at the wing camera and listened from the tip and upstairs. Production build and all 1,006 tests passed. No physical devices were used.

### A380 passenger view of the trailing edge

Compared Wing seat and Flap tracks before and after the flap finish at takeoff and full landing flap. In Chromium touch emulation, checked the Controls camera at five sizes from 320 × 480 to 1366 × 768. Repeated the movement in night rain at 568 × 320. Used the flap buttons to move from 2 to clean and reverse a 1+F selection in transit. The red tips returned with the track covers. Production build and 1,006 tests passed. At 568 × 320 the rudder and brake controls still obscure the fence in the Controls view.

### A380 wingtip framing through a bank

Matched the 568 × 320 Controls view on 27R and on final against 29fcd02. The old camera lost the tip during both roll inputs. The revised view keeps the right fence above the pedals and shows the ailerons and red track tips on approach. Switched to the Ailerons close-up and back, checked the spoilers after touchdown, and compared the wing lights in Auto and Off during a rainy approach.

Reversed the touch stick in night rain at 320 × 480, 390 × 844, 568 × 320, 768 × 1024 and 1366 × 768. Audio was running on all ten captures. Also checked mouse and keyboard input in a desktop browser at 1366 × 768. These were Chromium tests using software WebGL. The production build and 1,006 tests passed.

### A380 flap drive on 27R

Use Fly 27R, then Camera views → Flap drive. Retract to 0 and advance to FULL. Watch the crank, polished pin shoulders, carriage, tread marks and aft link. Reverse partway through the stroke, then switch to Flap tracks or Wing seat to see the closed fairings.

All 1,007 tests and the production build passed. A separate triangle sweep first reproduced interference between each external aft fairing and its beam near clean on ac25bb7. The revised geometry passed 32,682 selected comparisons at 121 positions per support, including the inspection fittings. Chromium exercised the camera, flap reversals, wing and window views, and an airborne bank. Touch drags in night rain covered 320 × 480, 390 × 844, 568 × 320, 768 × 1024 and 1366 × 768 followed by a 27R touchdown. Captures cover the previous exterior and an instrumented opening on the old geometry as well as the new section.

### A380 flap gearbox and track recordings

The paired recordings use the same thrust, starting flap positions and noise seed. A step toward retraction at 0.80 seconds reverses at 5.36 seconds. Compared the run-up, take-up on reversal and stop from the open section and the upper deck. A separate Chromium touch run checked live audio through pause and resume at 320 × 480, then full extension, a reversal on final in rain and switching between Flap drive, Flap tracks and Wing seat. The production build and 1,008 tests passed.

### A380 Trent 900 fan and four-engine run-up

At B3, open Camera views → Intake to see the stopped fan. On 27R, compare idle with a throttle increase and pause to resolve the individual blades. The camera follows bridge retraction and leaves space for the brake and rotation cues. Each fan now has a bright metal centre cap, reworked spiral, blade-edge reflections and a broader intake sound through transonic tip speeds.

Recorded separate 17-second stereo comparisons in Engines, Intake, an upper-deck seat and near the nozzle. Verified the stopped rotor, run-up and return to idle in Chromium. A 10× guided circuit went from B3 through pushback, four starts and a climb to Gannet Ridge, then back via 27R, E2 and B3. Inspected the right wing at 597 ft on climb, the open drive at 2,531 ft, approach at 331 ft and lift dump at 120 kt. Shut down, docked, entered the terminal and reboarded. A second night rain run checked the intake on five emulated screens, including pause and resume during the roll.

All 1,008 tests passed for the engine update. The last change adjusted the intake camera to clear the Release park prompt. The production build and 103 flight and widebody tests passed on that revision.

### A380 upper-deck view of the moving fairings

On 27R, choose Wing seat, retract to zero and then extend to FULL. The tapered covers end in rounded red plates, with a dark open tube on the second one in from each tip. Compare the complete wing in Controls. Switch to Flap drive to look through the fourth cover, then back to Wing seat to see it closed again.

The new geometry passed the 103 flight and widebody tests and the production build. Compared the covers at zero and full flap using the same camera, then checked the revised passenger angle on the runway and on approach. In the 568 × 320 view the wingtip clears the selector and the three outer covers clear the gear control at 839 ft. Checked the passenger view with reversed roll commands in night rain at 320 × 480, 390 × 844, 568 × 320, 768 × 1024 and 1366 × 768 using Chromium touch emulation.

Switched to the aisle and back, opened and closed the fourth drive and reversed the flap selection in flight. A separate unflared wet approach touched down at 136 kt and 751 fpm. This run checks motion on contact and intentionally omits a landing flare.

### A380 wet wing on final

On the 138 kt manual 27R approach, vapour forms over both bent wings, thins on the spoiler side through a right roll and returns as the controls move left. The effect clears at touchdown while the wheels still throw spray. Compared the same positions from Controls, Wing and Wing seat in daytime rain. Used the [Heathrow A380 approach in low cloud and rain](https://www.alamy.com/stock-photo-january-3rd-2015-heathrow-airport-london-low-cloud-and-rain-provide-77070045.html) for visual context. No photograph ships in the simulator.

### A380 reverse from the upper deck

Reverse now builds at the two translating sleeves as their fans accelerate. The window passes more of the vane noise than the aisle, and the deck width controls a short stereo return. Compared six pairs of stereo recordings, including wet and dry touchdown, simultaneous flap travel and gear extension, and listening beside the exposed cascade. The closest reverse recording peaked at −1.0 dBFS.

The production build and 106 flight tests passed. Flew the manual final, changed seats, landed, selected full reverse, paused, resumed and stowed the sleeves in Chromium. Used a 320 × 480 to 568 × 320 rainy touch session and a dry 1366 × 768 desktop session. Both reached 96 kt with the sleeves shut and no page errors. Public checks of the preceding wing cloud build also passed on both phone orientations.

### A380 tip motion during reversal and landing

The panel beyond the outer pylon now bends independently under roll and ground loads. In a rainy manual reversal the added displacement peaked between 13.2 and 13.3 cm at 20, 60 and 120 simulation steps per second. In paired Ailerons captures the median row of the turquoise wingtip marking moved from 178 to 171 pixels at 900 × 460. In the upper deck touchdown sequence the difference was much smaller and settled with the rest of the wing. The production build and all 1,013 project tests passed, including spar length, inboard attachment and touchdown checks.

### A380 visible reverse drives and spray

Added six sliding actuators to each inboard reverser. Dry daytime checks showed the vanes and the polished rod appearing during opening and the sleeve covering them on closure. A 101-position geometry check found at least 13 mm between the sampled drive vertices and the channel walls, and 5 mm between the stationary grid vertices and the outer lip. These are model clearances.

In daytime rain the two inboard engines now throw water beyond the wheel tracks. Compared 12 matching frames at touchdown, opening, full reverse and stow, including the views from ahead and behind. Used the [A380 runway spray photograph](https://www.flightaware.com/photos/view/926135-ba349b1d3d0f44e3c55154a2785f061fa2bac1a1) for visual context. The outer engines stay at forward idle. The production build and all 1,014 tests passed, including 109 flight tests. The preceding wing response release also passed a public Chromium wet landing check using 320 × 480 and 568 × 320 touch emulation.

### A380 wing noise and wet paint

The high and low parts of the flap airflow now move with the end of the outer flap. Recorded both roll directions and a flap retraction from the Ailerons camera, upper deck, beside the flap and at distance. The change is clearest near the surface. The new film on the paint drains after rain and remains distinct from the cloud that disappears at lift dump.

Checked daytime rain at 138 kt from Controls, Wing seat and Slats. The wet night manual approach accepted roll input in both directions at 320 × 480, 390 × 844, 568 × 320, 768 × 1024 and 1366 × 768. The landing reached 136 kt on contact. Audio continued through deployment of the spoilers. These were Chromium emulations using software WebGL.

The preceding reverser build also completed the guided B3 circuit at 10× in night rain. Four-engine start, taxi, 27R departure, approach, spoiler deployment, E2 exit, docking, upper deck disembarkation and reboarding ran without page errors.

The production build and 1,016 tests passed. In a separate rainy touch run the pilot selected flaps 3 from FULL and raised the gear at 320 × 480. The bay doors opened, the wheels folded in and the doors closed. After rotation to 568 × 320, selecting FULL and extending the gear restored both positions. All three dry 900 × 460 images matched the preceding release byte for byte.

### A380 run-up and wet go-around

Reworked the running fan reflection, inlet condensation, ground vortices and four engine voices. Compared the same rainy departure from a standstill and a go-around from Final 27R against `c71fee8`. In the latter, the pilot selected full thrust, retracted one flap detent, climbed, raised the gear and continued to flaps 2. The Engines view showed the gear moving at 172 ft and up at 572 ft. A dry desktop run included a close inspection of the inlet and an orbit around both right engines.

Compared three pairs of 14 s stereo renders, with the same engine inputs and noise seed. Reduced a prominent fourth shaft order after listening to the first tuning pass. The production build and 1,018 tests passed. Chromium exercised roll in both directions with touch at 320 × 480, 390 × 844, 568 × 320, 768 × 1024 and 1366 × 768 in night rain.

### A380 runway loading and guided flight

The wing now rises with lift from the actual airfoil configuration as the pilot rotates. The guided takeoff builds climb over 600 m, rounds into level flight and eases into descent. The flare no longer produces a short nose-down flight path change. The gear retracts at the same height as before.

Checked the same wet 27R manual takeoff in Chromium before and after at 134, 142, 144, 145 and 146 kt from Controls, then from the wing window and above the inboard engine. The guided night flight in rain progressed from B3 to a four-engine start, 27R departure, 3,740 ft over Gannet Ridge, descent, flare, ground spoilers, E2 and docking at B3. The build and all 1,020 tests passed. The earlier blank paused capture came from skipping the first draw in a controlled browser clock. A separate Chromium run with ordinary animation frames showed rotating fans, individual blades on pause and running fans again after resume.

### A380 tire compression and steering

The 22 tires now flatten at the contact patch, spread at the sidewalls and unload through rotation. The two wheels on each axle rotate at different rates when turning. Bogie, Gear bay and Nose gear share the work light. Compared the same manual 27R landing before and after in Chromium. Checked the inspection view in night rain at 320 × 480, 390 × 844, 568 × 320, 768 × 1024 and 1366 × 768. Steered at ground speed, then reversed a retraction in flight across a change of orientation. The production build and 116 focused tests passed.

### A380 landing from the wing and the ground

Reproduced the low Gear camera entering an engine at 137 kt on 27R. Replayed the same drag in Chromium and kept the wheels in view through lift dump. The tires leave paired, tapered streaks while spinning up. The rolling sound follows how much weight they carry. Compared nine-second window, dry exterior and wet exterior recordings from the same manual approach.

The guided circuit in night rain ran at 10× from B3 through pushback, engine starts, 27R departure, Gannet Ridge, landing, spoiler deployment, E2, shutdown and bridge docking. The production build and all 1,023 tests passed.

### A380 passenger windows in rain

Checked the wing seat in Chromium at 320×480, 390×844, 568×320, 768×1024 and 1366×768. Compared rainy gate and approach views, looked along the wing, switched decks and aisle, banked and paused with sound on. Both sides keep the droplets on the glazing as the view turns. The focused flight suite passed 120 tests.

### A380 wing response and seated passengers

Verified manual banking, touchdown, spoiler deployment and reverse in rainy night conditions in Chromium. The wet daytime replay at 20 Hz took the simulated right tip from 1.89 m above its unloaded position to 0.23 m during rollout. The aft seat dipped 13 mm near contact. The automatic 10× circuit also deployed the spoilers after landing. Matched stereo listening checks covered dry and wet landings, the aisle, a window and an exterior control. All 122 focused flight tests passed.

### A380 exhaust and low-pressure turbine

Replaced the pointed exhaust with stepped nozzles, truncated plugs, stationary struts, bypass guide vanes and a rotating last turbine stage on all four engines. Checked the parked stage in night rain at B3 and orbited the running engine on 27R. Moved the blade roots clear of the centre housing and corrected unstable shading on the flat sleeve rim. Listened to matched stereo renders of a single start, run-up, reverse, intake and passenger cabin. The new turbine sound follows its own engine through thrust changes and reverse. A level orbit initially moved the camera behind the flaps. Replaying the same drag now keeps the exhaust centered. All 125 focused flight tests passed, including both close and normal zoom distances.

The full suite passed 1,030 tests at `809faa3`. The guided night circuit returned to B3, shut down and reopened both decks. A follow-up widened the Reverse view after touch emulation showed the end of the plug leaving the screen. The rebuilt camera passed the 125 flight tests and touch checks at 320 × 480, 390 × 844, 568 × 320, 768 × 1024 and 1366 × 768. At 320 × 480 the inboard sleeves deployed, reached full reverse and stowed with sound enabled.

### A380 bank response, wing skins and airflow

Choose **Final 27R** and then **Ailerons**. Hold right for about a second, move left for the same time and release. Watch the centre panel lag as the inner blade reverses. The aircraft now takes time to change direction. After a single input it holds a moderate bank. Apply opposite stick to level out. Try **Controls** for the walkway and new spar covers, or orbit under the ailerons to see the fasteners, access hatches and wing tank covers.

In a 60 Hz simulation on final, full right stick gave 0.17° of bank at 0.2 s, down from 3.21°. With a reversal at 0.9 s, bank peaked near 12.58° before the turn began to unwind. Equal 0.9 s inputs in opposite directions left under 0.1° of bank four seconds after release at 20, 60 and 120 Hz. The wider gap between the two large blades now makes a brief low rush. The hydraulic valves are still audible on a stationary wing.

The production build and 1,033 tests passed. Chromium ran left and right roll commands and release on the 320 × 480, 390 × 844, 568 × 320, 768 × 1024 and 1366 × 768 touch layouts in night rain. A separate manual final reached the runway at 751 fpm, deployed the spoilers and selected reverse. These were browser tests with software rendering. The landing test used a direct reduction to idle without a pilot flare.

### A380 spoiler drive batches

The public A380 page and 21 asset responses matched the build at `88e7e8c`. The five touch layouts also ran against that release. In a separate local night and rain circuit at 10×, the guided aircraft left B3, landed on 27R, took E2 and returned to B3. After shutdown the passenger could enter the terminal from the upper deck and board again.

The follow-up build skips covered pairs of spoiler actuators. All 1,033 tests passed. All 11 daytime frames and 15 of 18 night and rain frames matched the previous build pixel for pixel. The remaining three frames differed on fewer than 0.008% of pixels at a threshold of 10 on an 8-bit channel. The measured changes above that threshold were confined to the stick area. The night landing still raised the full set of spoilers.

Compare the [original wing](docs/380-spar-before.jpg) and [revised wing](docs/380-spar-after.jpg) from the same angle. The [roll reversal](docs/380-roll-reversal.jpg) shows how the three ailerons change direction at different rates.

### A380 elevators and pitch response

Compare the [previous tail](docs/380-stabilizer-before.jpg), [revised tail](docs/380-stabilizer-after.jpg) and [forward stick](docs/380-stabilizer-forward.jpg) on final. The paired inner and outer elevators now accelerate and brake separately. Their actual travel drives manual pitch and the sound of the hydraulic valves. The trim drive moves the whole stabilizer more slowly. Air keeps flowing over a deflected surface after the valves quiet down. The outer ailerons now use hydraulic valve sounds too.

In a 60 Hz simulation, full aft stick for 0.8 s followed by full forward stick previously reversed pitch rate in one step. The largest step in pitch rate fell from 10.89 to 0.83°/s. The nose reached 7.57° at 1.20 s, about 0.4 s after the reversal. With a 34% pull for 1.2 s and idle thrust from 41 ft, touchdown went from 408 to 470 fpm. Holding the same input for 2 s gave 310 fpm. These are simulator results with estimated damping and actuator speeds.

The production build and 1,035 tests passed. A geometry check sampled 51 elevator angles and 160 steps of reversals per side. It found no crossings between elevator panels or through the fixed tailplane. A separate sweep against the fuselage skin at −2°, 0° and +10° trim found no crossings. These checks exclude coplanar contact.

Chromium ran aft stick, forward stick and release in night rain at 320 × 480, 390 × 844, [568 × 320](docs/380-stabilizer-phone.jpg), 768 × 1024 and 1366 × 768. A [manual go-around](docs/380-stabilizer-go-around.jpg) from 57 ft reached 70 ft climbing at 1,502 fpm. An unflared landing at 746 fpm deployed the spoilers and accepted reverse thrust. A guided circuit at 10× pushed back from B3, took off and landed on 27R, cleared via E2 and returned to B3. After shutdown the passenger exited from the upper deck and boarded again. The tests used browser emulation and software rendering.

In another manual landing in the 568 × 320 browser, the pilot reduced thrust to idle at 41 ft and pulled the on-screen stick back to 34% for two seconds. The vertical speed changed from −727 fpm at 41 ft to −253 fpm at 7 ft. The [wing camera at touchdown](docs/380-stabilizer-touch.jpg) shows the spoilers rising and a landing rate of 299 fpm.

### A380 rudder response

The A380 page and 21 asset responses matched the production build of `66411f2`. Chromium ran the public elevator controls at 320 × 480 and 568 × 320 in night rain and landed with spoilers and reverse thrust.

The follow-up changes how the aircraft turns on final. At 60 Hz, a full right pedal input followed by full left at 0.8 s used to reverse the heading rate in one step, even though the rudders took another 0.4 s to reach centre. The new rudder model drives a damped yaw response. The largest step in heading rate in that run fell from 2.98 to 0.056°/s. At 0.2 s into the reversal the rudders were still 20.6° right and the aircraft was still turning right. A separate five-second taxi with pedal reversals from 5 m/s produced identical headings, steering angles, speeds and positions to the previous build at 20, 60 and 120 Hz.

Compare the [previous fin](docs/380-pedal-previous.jpg) and [revised fin](docs/380-pedal-current.jpg). The two blade sections share a swept spar and separate hydraulic and wind sounds. In a 320 × 480 emulated browser, [right pedal](docs/380-pedal-right.jpg) and [left pedal](docs/380-pedal-left.jpg) move both sections clear of the controls. An intersection check sampled the rudder every degree from −30° to +30° at −2°, 0° and +10° trim. It found no crossings with the fixed tail mesh among the 183 poses. This check excludes coplanar contact.

The production build and all 1,036 tests passed. On 320 × 480, 390 × 844, [568 × 320](docs/380-pedal-landscape.jpg), 768 × 1024 and 1366 × 768, a touch drag in night rain reached both pedal stops and returned to neutral. The Tail camera kept the rudders between the instruments and controls. A separate guided circuit in a 568 × 320 browser left B3, flew 27R at 10×, landed, deployed spoilers, cleared via E2 and shut down at B3. The browser checks used Chromium with software rendering.

### A380 exhaust and takeoff sound

Compare the runway markings visible between the inlets [before](docs/380-exhaust-before.jpg) and [after](docs/380-exhaust-after.jpg) at 26 kt. Hot air from the four separate nozzles now distorts the runway behind the aircraft. The refracted view follows the moving pylons. The two inboard engines keep a hot core stream even with the [reversers open](docs/380-exhaust-reverse.jpg).

The low roar now comes from farther aft than the turbine and responds to the speed difference between the jet and the surrounding air. Matched renders covered cold start, forward and reverse power, the intake, a passenger seat and a runway pass. The manual takeoff recording reached 151.7 kt and 0.95 m above the runway in 38 seconds. See [the level comparisons](PERFORMANCE.md#a380-exhaust).

The production build and all 1,037 tests passed. A browser touch test opened and closed the inboard sleeves and set 100% forward thrust. The exterior camera showed one scene copy per rendered frame at 320 × 480, 390 × 844, 568 × 320, 768 × 1024 and 1366 × 768. Cockpit and Wing seat used none. A separate 568 × 320 night circuit in rain ran from pushback through takeoff, approach, [touchdown](docs/380-exhaust-rain.jpg), spoiler deployment and the E2 exit. These checks used Chromium with software rendering and emulated touch.

### A380 startup and coast-down

The previous checkpoint `eb69927` reached production. The public A380 page and 21 assets matched the local build. The browser test in night rain opened and stowed reverse thrust and reached full forward thrust using touch.

The [previous paired view](docs/380-start-paired.jpg) hid engine 2 when the automatic sequence began. [Tour now shows all four](docs/380-start-tour.jpg) with the same controls. The selected Engines and Intake close-ups remain available. The [night start](docs/380-start-rain.jpg) shows 16%, 21%, 21% and 8% N1 as the outboard pair accelerates. The four initial blade positions differ. After shutdown each fan and its LP turbine coast to rest under decreasing drag, with the pitch of the sound following the changing shaft speed.

The new head-on view exposed a [thin line across the radome](docs/380-start-liner.jpg). The gear bay ceiling projected through the skin at particular camera heights. The revised depth interpolation kept the complete bay and removed the line at those angles. A second check used the actual [parked visitor and bridges](docs/380-start-visitor.jpg) in an isolated scene. See the [measurements](PERFORMANCE.md#a380-fan-speeds-at-the-gate).

The portrait camera also showed [turf under the wheels](docs/380-start-grass.jpg). Shorter pavement triangles keep the [taxiway visible after pushback](docs/380-start-portrait.jpg).

The production build passed. All 1,038 tests passed on the engine changes. After the taxiway and parked visitor fixes, the 160 flight and airport tests passed. Chromium with software WebGL showed the four starts at 320 × 480, 390 × 844, 568 × 320, 768 × 1024 and 1,366 × 768. The Engines and Intake cameras both worked after idle.

In a rainy night circuit at 568 × 320 with 10× playback, the [fans at B3](docs/380-start-coast.jpg) showed 4%, 4%, 3% and 4% N1 during shutdown. The dock command appeared once the engines stopped. Both bridges docked, then the passenger entered the upper pier and reboarded the upper deck. This run preceded the final pavement and parked visitor fixes. All phone sizes were emulated.

### A380 over the wing on final

Select **Final 27R** and **Wing seat**. Compare the [previous opening](docs/380-slot-before.jpg) with the [new upper deck view](docs/380-slot-window.jpg). The rounded front of each flap slides under the fixed skin during retraction. On extension the opening narrows toward the tip. See the [takeoff overlap](docs/380-slot-takeoff.jpg) and the [moving drive beneath it](docs/380-slot-drive.jpg).

Listen from the window or **Flap tracks** as the aircraft approaches Gannet Bay. The rush through each slot follows the width of the opening, airspeed and the spoiler above it. At rest moving the flaps plays the mechanical drive alone. The previous and current stereo mixes were compared from the tracks, upper deck and ground.

All 1,039 tests passed on the exterior and sound changes. After refitting the section rib and fasteners, the production build and focused A380 and Gannet Bay checks passed. In Chromium with software WebGL, touch extension and retraction worked at [320 × 480](docs/380-slot-phone.jpg), 390 × 844, 568 × 320, 768 × 1024 and 1,366 × 768. On [a rainy night approach](docs/380-slot-rain.jpg) the aircraft returned from Flaps 3 to FULL. These are browser measurements. Physical phone performance remains open.

### A380 high lift motors

Start **Fly 27R** and choose **Flap drive**. Select Flaps 3 and return to 2 before the carriage reaches the end. The crank and rollers decelerate, change direction and settle at the stop. Hear the gears fall in pitch as the brake takes hold. From Flaps 2, select 0 and then 2 again during travel to see the [slats](docs/380-drive-slats.jpg) change direction before the [flap carriage](docs/380-drive-reversal.jpg).

The production build and 114 widebody, B3 and Sound Landing tests passed. Chromium touch emulation at night in rain covered 320 × 480, 390 × 844, 568 × 320, 768 × 1024 and 1,366 × 768. At 320 px the meter moved from 2.417 to 2.435 after the reversal command, then dropped to 2.349 by 1.2 s and settled at 2. The 568 px approach reached 3 and FULL with sound running. The preceding wing build 072e931 also passed a public approach with asset verification in portrait and landscape.

### A380 slat profile and airflow

Open **Fly 27R**, choose **Slats** and press minus twice. Wait for the wing to close, then press plus three times. Watch the rails carry the leading edge down and forward. Select **Final 27R** to hear the wind after the motors stop. Compare the [previous geometry](docs/380-leading-slot-before.jpg) and [revised geometry](docs/380-leading-slot-after.jpg) from the same new camera position.

At full extension the lip gap at the 12 stations on either side changed from 6.37–13.71% of local chord to 2.35–2.72%. A triangle sweep at 97 positions and three bend and twist settings found no crossings in 24,444 checks of the slats and rails against the fixed nose and the rails against the outer skins. All 24 rails reached the inside surface of their panel at 25 sampled positions under each bend.

The production build and all 1,042 tests passed. In Chromium, Fly 27R and Final 27R covered clean, intermediate and fully extended positions and a bank. Night rain with touch emulation covered 320 × 480, 390 × 844, 568 × 320, 768 × 1024 and 1366 × 768. A reversal from Flaps 2 towards 0 and back completed on the 320 px screen. On final, the 568 px screen returned from partial retraction to FULL. Reviewed matched stereo recordings of extension, approach, the passenger window, flyby and a parked reversal.

### A380 wing height above the runway

On the public build at `bd7561f`, 11 daytime screenshots matched the corresponding local frames byte for byte. In a separate local run at 10× in daytime rain, the guided circuit went from B3 through pushback, engine start, taxi, 27R departure and landing, then returned to B3. Leaving through the upper deck bridge and boarding again worked.

The first six leading edge stations on each side sat below the minimum heights in [Airbus AC A380 §2-3-0, figure 004](https://www.aircraft.airbus.com/sites/default/files/2025-12/AC_A380_20251201.pdf#page=38). After reshaping the wing, the innermost clearance at full extension rose from 2.82 to 3.98 m. The mesh at all 11 stations on each side is now between the published extremes. Compare [before](docs/380-root-clearance-before.jpg) and [after](docs/380-root-clearance-after.jpg) from the same low inspection camera on 27R at Flaps 3. Flaps 3 and FULL both give full leading edge extension.

The first shape interfered with the hinge seal and folded gear doors. Preserving the pivot thickness and the underside over the wells resolved both checks. A repeat sweep through 49 poses at three bend and twist settings found no triangle crossings in 12,348 comparisons. All 1,800 sampled rail contacts remained inside the panels.

The production build and 1,043 tests passed. Chromium captured 12 daytime views on the runway and on approach, including the engine mounts, hinges and lamps. The wet night check used touch emulation from 320 × 480 through 1366 × 768, with audio running, flap extension and retraction on 27R and a 138 kt final approach. No physical phone was used.

### A380 takeoff from Gannet Bay

The guided roll now waits for four stable fans and accelerates under their actual thrust. The nose rises at up to 3°/s. The wings flex, the struts extend and the trucks leave the pavement in succession as the aircraft takes its own weight. Compare [the previous view](docs/380-departure-before.jpg) with [both engines and the wingtip at 142 kt](docs/380-departure-after.jpg) and [the last axle leaving the runway](docs/380-departure-release.jpg).

The production build and 1,044 tests passed, including a delayed inboard engine at both step rates. In Chromium the rainy B3 circuit included startup, departure, landing on 27R, E2, docking, a walk into the terminal and reboarding. A manual departure at night in rain rotated at 146 kt, raised the gear and retracted the flaps. Final approach used full flaps. Checks covered 320 × 480 through 1366 × 768 using browser emulation. Five stereo comparisons covered the run-up and rotation inside and outside.

### A380 cabin during takeoff

The floor now carries a rolling rumble from each loaded axle. Listen from the cockpit as the nose pair lifts and from the passenger decks as the main trucks unload. Matched recordings confirmed a stronger change near the pilot than at the upper wing seat. The new voices fade out while the tires are still spinning.

The production build and all 118 focused tests passed. An unmuted Chromium departure used the cockpit at 320 × 480 and the main deck, wing seat, Engines and upper deck at 568 × 320. The run reached 629 ft with gear up and audio active after both interior and exterior camera changes. These checks used touch emulation and keyboard input.

### A380 flare, spoilers and braking

The two pilots now share the same thrust, drag and rolling forces through touchdown. Main gear spin-up, spoiler positions and the two inboard reversers affect wheel braking. The wheel display tracks the pressure and temperature of four trucks. Listen beside the main gear late in the landing roll for vibration under brake load. Compare the [previous display](docs/380-landing-before.jpg) with the [updated one](docs/380-landing-brakes.jpg) and [wet reverse thrust](docs/380-landing-wet.jpg).

The production build and all 1,047 tests passed. A Chromium keyboard landing on 27R reached a full stop with reverse and pedal braking. A separate night circuit in rain used touch inputs at 320 × 480, 390 × 844, 568 × 320, 768 × 1024 and 1366 × 768 through approach and rollout. It continued through E2, B3 shutdown, docking, entry into the terminal and reboarding. These are emulated sizes. The dry WHEEL / F CTL check at 70 kt showed all sixteen spoiler bars raised with the rudder indication clear of them.

### A380 wheel assemblies and inspection cameras

The deep wheel bowls, projecting hub covers, hex fasteners, valves and tethers turn with the tires. The brake carriers and their lines stay on the beams. The nose fork now has a steering axle and a tow fitting. The parked B3 model carries the same sidewall sizes and valve orientations. Compare the [previous hubs](docs/380-hub-before.jpg) and [revised hubs](docs/380-hub-after.jpg) with the Bogie view on 27R.

Bogie and Nose gear now follow the leg movement and finish on the doors. At 568 × 320 in a rainy night departure, compare the [earlier framing](docs/380-bay-view-before.jpg) and [new framing](docs/380-bay-view-after.jpg) at 658 ft. The [nose view at 395 ft](docs/380-nose-view-travel.jpg) keeps the wheel and the forward opening clear of the controls.

The production build and 121 focused tests passed. Chromium checked dry motion from rest to 54 kt and parked wheel meshes under test lighting. A touch departure at night in rain started at 320 × 480, lifted off at 390 × 844 and retracted the gear at 568 × 320. The lever was reversed twice during extension. The wheels returned to the down position at 1,469 ft. Screen sizes were emulated.

### A380 preflight control check

From B3, retract the bridges, push back and start the engines. Leave **Tour** at **1×**. When the takeoff flaps and slats finish travelling, the crew checks pitch, roll and yaw in both directions. Watch the [right wing](docs/380-after-start-new-right.jpg) and compare the [previous spoiler view](docs/380-after-start-old-raise.jpg) with [the six raised outer panels](docs/380-after-start-new-raise.jpg). In **Cockpit**, drag right and down to look at the [captain's grip](docs/380-after-start-checkpoint-pilot-grip.jpg). In **Panel**, tap the lower centre display for [actual surface positions](docs/380-after-start-checkpoint-pilot-read.jpg).

In simulation at 20, 60 and 120 Hz, all nine stops were reached with the nosewheel straight. A 20 Hz run needed about 15½ seconds after configuration 2. Chromium checks included a stationary check in night rain, a dry taxi with sound, and a 320 × 480 takeover during full left roll followed by an opposite input and release. The wing returned to neutral roll with takeoff droop retained. Captures also covered 390 × 844, 568 × 320, 768 × 1024, 900 × 460 and 1366 × 768. The production build and 123 focused tests passed.

### A380 wing roots and engine-driven pumps

Verified the public control check build `db24283` against the production assets. In Chromium with a 900 × 460 touch viewport, the aircraft left B3 in night rain, exercised the controls, flew the guided circuit, landed, cleared at E2 and returned to [B3 after shutdown and docking](docs/380-check-return-b3.jpg). The browser reported no page or WebGL errors.

The [previous light panel](docs/380-root-cluster-before.jpg) cut through the leading edge. The [right](docs/380-root-cluster-right.jpg) and [left](docs/380-root-cluster-left.jpg) housings now fit into the parked wing. The [approach view](docs/380-root-cluster-final.jpg) shows the landing pair lit with the taxi lamp off. Listen near the right inboard engine as the crew reverses roll after start. Demand peaks as the controls move and falls during the hold. At 20, 25 and 120 Hz both circuits settled to zero demand after the final check.

In night rain, the upper [taxi lamp](docs/380-root-cluster-taxi.jpg) lit at idle on 27R. The two lower lamps joined it [under takeoff power](docs/380-root-cluster-departure.jpg). The simulator still groups the landing pair for runway illumination.

The production build and all 1,051 tests passed. Local Chromium runs covered daylight and rainy night at 900 × 460 with sound. The wet approach included the Wing view at 320 × 480, Engines at 390 × 844, Wing seat at 568 × 320, Controls at 768 × 1024 and Cockpit at 1366 × 768. No page or WebGL errors were reported. Mobile sizes used browser emulation.

### A380 runway excursions

The [old edge check](docs/380-grass-before.jpg) stopped a takeoff at 54 kt with the nose wheels still inside the line. Now you can [keep rolling](docs/380-grass-now.jpg), [steer back](docs/380-grass-turn.jpg), brake and [take off again](docs/380-grass-climb.jpg). The [flight menu](docs/380-grass-return.jpg) also offers Back to runway. Tap Park to release the brake after returning.

The production build and 137 focused tests passed. In local Chromium the manual return and departure reached 152 kt and 70 ft. In night rain at 320 × 480, Back to runway retained Flaps 3 and the running engines. The aircraft reached 32 kt after releasing Park. A separate run recovered from the water at 568 × 320.

### A380 grass feedback

The wheels now kick up [low dry dust](docs/380-grass-dust.jpg) or water spray. Only the wheels on pavement produce rubber smoke and squeal. Compare the [earlier touchdown](docs/380-grass-field-before.mp3) with the [new exterior](docs/380-grass-field-ground.mp3) and [upper cabin](docs/380-grass-seat-ground.mp3) at the same 54 m offset. The first few seconds capture the flare.

The production build and 138 focused tests passed. In Chromium with touch emulation the pilot used thrust and rudder at 390 × 844, crossed grass at 768 × 1024, braked from 83 kt to a stop at 568 × 320 and selected Back to runway. The aircraft reached 28 kt after releasing Park and adding thrust at 1366 × 768. Separate runs covered manual steering back to the runway at 900 × 460 and a night return in rain at 320 × 480.

### A380 manual speed brakes

The A380 now shares Gear and Spoilers controls with the 738. In flight tap Spoilers or press Z to extend or retract, or hold Brake for temporary drag. Choose Arm or Disarm speed brake in the flight menu or use Shift+Z. In Pedestal, tap the lever or select a position along its slot. Compare the [previous quadrant](docs/380-speed-before.jpg) with [half travel](docs/380-speed-half.jpg). The wing camera is called Spoiler panels.

The aircraft pitches to compensate as the panels move, gives roll priority, and retracts the speed brakes at high power or when lift reserve runs low. The production build and 189 focused tests passed. Chromium captured [flight extension in night rain](docs/380-speed-rain.jpg) and [full lift dump on touchdown](docs/380-speed-rollout.jpg). The 320 × 480 manual replay landed at 463 ft/min. Reverse and wheel braking stopped the aircraft and the parking brake held at 568 × 320. Checked both control rows for fit and touch access across five emulated sizes.

Holding the speed brakes out after a brief pedal input triggered [automatic retraction](docs/380-speed-protection.jpg) on the 320 × 480 approach. Both panel indicators returned to zero at 130 kt with 737 ft/min of descent remaining.

### A380 flap and speed brake handles

In manual flight open Pedestal. Drag the black grip for the speed brake and the white grip for flaps, or tap the markings beside each lever. The [touch view](docs/380-pedestal-drag.jpg) and [night view](docs/380-pedestal-night.jpg) show Flaps 2 with the speed brake near halfway. The slat and flap drives keep moving after the handle reaches a notch.

Compare the [previous cockpit mix](docs/380-pedestal-before.mp3) and [new latch sounds](docs/380-pedestal-hand.mp3) at the same playback level. Arm and disarm sounds come first, followed by the speed brake moving out and back, then the flap selector at about five seconds. Both listening copies have 12 dB of gain.

The production build and 190 focused tests passed. Chromium recorded the same selections by mouse at 900 × 460 in night rain and by touch at 320 × 480 in daylight. Tapped every flap setting in both directions at 320 × 480 and 568 × 320. Also inspected the pedestal at 390 × 844, 768 × 1024 and 1366 × 768. These were browser checks with emulated input.

### A380 manual landing to B3

After landing on 27R or 09L, slow to taxi speed, set idle thrust and stow reverse. **Taxi via E2** (or another available exit) hands the current aircraft to guidance. Use **Take controls** to fly or steer manually again while leaving the runway. Once clear, select **Taxi to B3**, then **Shut down**, **Dock bridges** and **Enter terminal**. The same taxi offer is in the flight menu after a runway tow.

The island mesh could hide the runway from the cockpit. Compare the [previous runway view](docs/380-taxi-turf.jpg) with the [same manual stop](docs/380-taxi-deck.jpg). The airport now has cutouts for both runways. Guidance follows the [lit exit](docs/380-taxi-wet.jpg) and can approach the B3 stop from either end of the parallel taxiway.

A 320 × 480 Chromium touch replay left the runway, crossed [grass at 67 kt](docs/380-taxi-grass.jpg), used Back to runway with Flaps 3 and took E3 to [stand B3](docs/380-taxi-stand.jpg). After shutdown and bridge docking, the pilot entered the main-deck gallery. Six additional simulations checked all 22 tire paths across all four exits. The largest speed step at a 50 ms update fell from 0.362 to 0.024 m/s in those runs.

Daylight touch emulation at 320 × 480 and a 900 × 460 mouse replay in night rain both landed at 463 ft/min. After reverse and pedal braking, each pilot selected E2, stopped beyond the holding bars, continued to [the B3 stop](docs/380-taxi-docking.jpg), shut down the four engines, docked both bridges, entered the terminal and reboarded. Also checked the taxi offer at 390 × 844, 568 × 320, 768 × 1024 and 1366 × 768. The menu uses a shorter label after an overflow at 320 px. These were browser checks.

### A380 manual taxi and parking at B3

After taking control at [E3](docs/380-b3-resume.jpg) or along the parallel taxiway, use **Taxi to B3** to resume from the current position. On the final straight, choose **Park at B3** or steer and brake by the docking board. The [previous board](docs/380-b3-board-before.jpg) went dark on takeover. The [same approach](docs/380-b3-board-after.jpg) now shows 23 metres remaining.

A 320 × 480 Chromium touch replay handed control back at the hold, at 19 kt on the parallel and at 6 kt on the stand. A 900 × 460 mouse replay in night rain continued from [25 metres out](docs/380-b3-manual.jpg) to a [manual stop](docs/380-b3-secure.jpg) and used **Secure B3**. Both continued through shutdown, docking and terminal entry.

The full suite passed 1,061 tests for f8adce1. On that public build a 320 × 480 night rain replay ran onto grass at 67 kt, returned to the runway with Flaps 3, took E3 to B3 and entered the terminal. The subsequent manual taxi changes passed the production build and 194 focused tests. Input and screen sizes were emulated.

### A380 fuel, wing flex and takeoff

Open **Flight menu → Fuel** at B3 or at idle before a manual departure. Tap 20, 80 or 180 t on the first officer’s display. With the same passengers and cargo, the three gross masses are 335, 395 and 495 t. **Fly 27R** keeps the selected load. **Final 27R** starts at the reference landing mass. For a local flight choose 20 or 80 t. The heaviest load shows **ABOVE MLW** and permits an overweight practice return.

Compare the [previous stance](docs/380-fuel-ground-before.jpg), [light aircraft](docs/380-fuel-light.jpg) and [heavy aircraft](docs/380-fuel-heavy.jpg). The bottom of the wingtip fence sits at 5.87, 5.70 or 5.42 m across the three new loads. Strut and tire compression, engine clearance and [wing bending after rotation](docs/380-fuel-wing.jpg) all respond to weight. At 24.4 seconds of the same keyboard throttle input in Chromium, the light and heavy aircraft showed [124 kt](docs/380-fuel-124.jpg) and [86 kt](docs/380-fuel-86.jpg). Both departed manually. In a separate 50 ms simulation replay with immediate full thrust and a pull at the cue, rotation cues of 134, 145 and 162 kt gave ground rolls of 984, 1,384 and 2,270 m.

Listen to the [previous mix](docs/380-fuel-before.mp3) and [fuel-driven mix](docs/380-fuel-mix.mp3) at the same position near the right engines. Combustion and exhaust now follow each engine’s own fuel flow while the fan sound follows rotor speed. Both clips use Chromium’s offline audio renderer with identical controls and a fixed random seed.

A 320 × 480 touch replay on a rainy night traced the [inboard pair lighting](docs/380-fuel-start.jpg), all four at idle, the 27R circuit, about 9 kt at E2, parking at B3, shutdown, docking and upper-deck entry into the terminal. The display ended at 177,470 kg with all five flows at zero. The Fuel camera leaves the start buttons and the [rotation cue](docs/380-fuel-cue.jpg) clear of the numbers. Load selection was exercised at [320 × 480](docs/380-fuel-320.jpg), [568 × 320](docs/380-fuel-568.jpg), 390 × 844, 768 × 1024 and 1366 × 768 in Chromium. The production build and 197 focused tests passed. All screen and touch checks used browser emulation.

### A380 crosswind practice on 27R

Open Flight menu → Flight control settings → Practice wind and choose N 10 kt or S 10 kt before starting Final 27R. Watch [heading 274° and track 270°](docs/380-wind-map.jpg) in a northerly. Reduce thrust and pull back gently near 40 ft. The aircraft helps straighten the nose and lower the upwind wing. A bank or pedal input hands lateral control back to the pilot.

Compare the previous [calm flare](docs/380-wind-before.jpg) with [10 kt from the north](docs/380-wind-flare.jpg) and the opposite bank [in a southerly](docs/380-wind-south.jpg). The [upwind wheels](docs/380-wind-wheels.jpg) touch first. In separate 20 Hz wet physics runs, holding the pedals centered left 4.16° of crab and 5.13 m/s of lateral tire slip at touchdown. The same inputs with assistance left 0.64° and 1.30 m/s. The aircraft touched down 0.11 m from the centerline and tracked within 0.24 m five seconds later. The opposite wind mirrored those offsets.

The dry [calm](docs/380-wind-calm.mp3), [assisted](docs/380-wind-assisted.mp3) and [pedals centered](docs/380-wind-pedals.mp3) recordings include the spinning tires, landing struts and lateral scrub in the exterior mix. Wheel noise begins around six seconds. These are offline Chromium audio renders.

Chromium landed at 492 fpm and stopped under reverse and braking on both the wet 900 × 460 and [dry 320 × 480](docs/380-wind-end.jpg) runs. In a separate rainy run at 568 × 320, [26% right rudder](docs/380-wind-pedal.jpg) ended assistance at 23 ft and the pilot [climbed away](docs/380-wind-climb.jpg) at 142 kt. With larger controls selected, 68.5% of the phone portrait canvas, 69.1% of short landscape, 83.2% at 390 × 844, 86.7% at 768 × 1024 and 90.1% at 1366 × 768 remained clear. The production build, 206 focused tests and both other aircraft’s manual wind checks passed. Touch and screen sizes were emulated.

### Seeing wind from the A380

At a stop on the grass north of 27R, a 10 kt northerly used to show [7 kt on the HUD](docs/380-sock-before.jpg). The aircraft was facing 318° and stationary. The HUD now [shows ground speed zero](docs/380-sock-north.jpg). The [flight instruments](docs/380-sock-panel.jpg) show both speeds and the direction the wind blows. On a manual windy taxi, the HUD changes back to airspeed at 25 kt.

Four lighted windsocks turn and fill with the same wind that carries the aircraft and rain. Compare [10 kt from the south](docs/380-sock-south.jpg), [calm](docs/380-sock-calm.jpg) and [the northerly in night rain](docs/380-sock-rain.jpg).

The final 320 × 480 test kept Flaps 2 and the northerly through Back to runway. After releasing Park the A380 [moved at 20 kt](docs/380-sock-resume.jpg). A separate night arrival from Final 27R in a southerly reached a [full stop](docs/380-sock-stop.jpg) after touchdown at 492 fpm. The stationary view was also checked at 568 × 320, 390 × 844, 768 × 1024 and 1366 × 768. The production build and 225 focused tests passed. A 738 wet-turn regression held 4° after braking and applying right rudder for two seconds from 59 kt. All browser runs used Chromium with software rendering and emulated viewport sizes.

The public a200dd1 build was separately flown off the runway on a 320 × 480 viewport. It reached 67 kt on the grass, rejoined at 63 kt, stopped under braking and took off again at 152 kt without a tow or restart. The f3cc585 push reached both Git branches. Vercel reported a production build rate limit for that push.

### A380 rewind during manual flight

The old [hard landing prompt](docs/380-retry-before.jpg) offered two restarts. [Rewind flight](docs/380-retry-after.jpg) now returns to the same approach, and it is available from the flight menu before an accident. No intervention is required for a simple excursion. The quick restart choices are still in the menu.

In night rain on a simulated 320 × 480 phone, the retry [restored the approach](docs/380-retry-approach.jpg) at 138 kt with full flaps, 42% thrust and a northerly, then [climbed to 448 ft](docs/380-retry-climb.jpg) after raising the gear. A daylight retry with the crosswind set before final [landed at 488 fpm](docs/380-retry-roll.jpg) and braked to zero. [Airbus Safety First on landing flare](https://safetyfirst.airbus.com/a-focus-on-the-landing-flare/) informed the go-around scenario. The rewind is a simulator convenience.

### 738 recovery at Port Alder and Gannet Bay

At 75 kt in the [earlier runway 36 test](docs/738-grass-before.jpg) the HUD removed steering and offered Try again. The same left turn now [keeps the controls on grass](docs/738-grass-free.jpg). A pilot can [steer across the edge](docs/738-grass-return.jpg), [rejoin the runway](docs/738-grass-back.jpg) and [brake to zero](docs/738-grass-stop.jpg) in one flight. Both broad Gannet shoulders support the wheels outside the runway edge lines. Ordinary ground handling and the pushback tractor no longer treat pavement departure as a crash.

The public A380 release at 38e09d4 also passed the 320 × 480 hard landing and rewind scenario. Chromium verified the public files, tapped Rewind flight, held full power and climbed through 448 ft. The gear was selected up and sound was active. Both phone tests used browser emulation and software WebGL.

### A380 off-pavement braking and lighting

In a manual departure from 27R the A380 crossed the shoulder at 67 kt, [turned across the grass](docs/380-turf-turn.jpg), regained the runway at 63 kt, braked to a stop and climbed through 71 ft at 152 kt in the same flight. The individual braked axles now respond to grass and rain. The [old surface](docs/380-turf-before.jpg) and [revised wheel view](docs/380-turf-wheels.jpg) show the same aircraft at 73 kt. Compare five seconds by the bogie [before](docs/380-turf-before.mp3) and [during the revised stop](docs/380-turf-braking.mp3).

In night rain the [previously dark infield](docs/380-turf-dark.jpg) now [receives the left and right beams](docs/380-turf-beams.jpg). A separate rain test used touch thrust, rudder and brakes, stopped off pavement and selected Back to runway. It resumed rolling under power. Chromium emulated 320 × 480, 390 × 844, 768 × 1024 and 568 × 320 screens and checked desktop layouts at 900 × 460 and 1366 × 768. The production build and 243 focused tests passed.

### Finding 27R from the grass

On the same 320 × 480 rain crossing, the [old advisory](docs/380-bearing-before.jpg) now [locates the runway to the left](docs/380-bearing-grass320.jpg) at 65 kt. It occupies the same space. A [Back to runway shortcut](docs/380-bearing-park320.jpg) appears only when stopped at low power on grass. The flight menu retains its existing tow and rewind options while rolling.

In Chromium touch emulation, the pilot braked from 82 kt in landscape, paused, resumed and tapped the shortcut in portrait. The same aircraft [returned to 27R with Flaps 2](docs/380-bearing-resume320.jpg) and accelerated to 28 kt after releasing park. The shortcut passed touch hit checks at five screen sizes.

### A380 struts and tires on the infield

Compare the [previous bogie](docs/380-suspension-before.jpg) with the [same close view at 73 kt](docs/380-suspension-grass.jpg). The five assemblies now move over the pavement lip as each axle arrives. The tires compress separately and collect soil only while rolling under load on grass. In a dry test the pilot [stopped on grass](docs/380-suspension-stopped.jpg), took the optional tow with Flaps 2 and released Park. The soil carried over and [cleared as the aircraft accelerated to 90 kt](docs/380-suspension-clean.jpg).

In a separate 320 × 480 night rain flight, the pilot crossed the edge at 67 kt, [steered back across the line at 60 kt](docs/380-suspension-return.jpg), braked to zero and took off through 71 ft at 152 kt without a reset or tow. Chromium ran the standalone build offline with keyboard flight inputs and camera taps.

At 20 and 60 simulation updates per second the greatest difference between the wheel transform with tire compression and the computed contact height was under 0.04 mm on the dry excursion. Peak bogie tilt was 2.1° and airframe roll reached 0.62°. Enabling the signed height input produced up to 1.6 cm of additional estimated wingtip movement at the shoulder. From about 73 kt, full braking on pavement took an unchanged 196 m dry and 274 m wet. Grass took 259 m dry and 337 m wet.

The production build and 246 focused tests passed. A separate daytime rain test used touch sliders for thrust, rudder and braking. The optional tow passed hit checks at 320 × 480, 390 × 844, 568 × 320, 400 × 320 and 768 × 1024. After towing and releasing Park the pilot accelerated to 28 kt in a 1366 × 768 viewport. These checks used browser emulation.

### Hearing the A380 cross the runway edge

Listen from the lower deck [before](docs/380-shoulder-cabin-before.mp3) and [after](docs/380-shoulder-cabin.mp3), then [from beside the bogie](docs/380-shoulder-exterior.mp3). Around seconds two to four, the nose and four main assemblies take the step in succession. The tire drops more softly onto grass and gives a sharper knock climbing back onto the shoulder. The same turns and noise seed drove six-second stereo renders in Chromium OfflineAudioContext. The clips use the aircraft mixer and fixed listening positions.

In the final 320 × 480 night rain run, Chromium observed 16 starts of the short edge sound on the way out and 16 while returning. Each of the five strut playback rates was present. Braking to zero and rewinding the flight added no extra starts. The same aircraft resumed at 60 kt.

### Staying in the same flight on grass

Compare the [old forced retry](docs/738-grass-before.jpg) with [the runway bearing at 75 kt](docs/738-return-side.jpg). The 738 and A380 now share a nose-relative cue while rolling. On the 738, keep steering or choose Back to runway in the flight menu. At idle with Park and reverse off, a [shortcut at rest](docs/738-return-tow.jpg) fits in the same space. The tow keeps the flight clock, fuel, engine state, trim and flaps. The parking brake holds even during spool-down on wet pavement.

The production build and 1,084 tests passed. The suite includes high-speed steering back onto pavement, a wet tow after water contact and onward taxi to J1 and B2 after missing the exit. In a 320 × 480 night rain replay the A380 showed the runway to the left at 67 kt, stopped on grass, took the tow and accelerated to 28 kt on 27R with Flaps 2.

A daytime 738 replay used touch thrust, rudder and brakes. The shortcut returned the jet to 36 with Flaps 5 and it [accelerated to 27 kt](docs/738-return-release.jpg). Button centre hit tests passed at 320 × 480, 390 × 844, 400 × 320, 568 × 320, 768 × 1024 and 1366 × 768. A separate [95 kt night rain run](docs/738-return-night.jpg) kept full thrust until a deliberate menu tow. Release park and thrust took the same jet to 53 kt. These are local Chromium touch emulations. Physical devices and the public deployment need separate verification.

### Choosing an A380 exit before touchdown

On Final 27R, open the flight menu and [choose Brake to E2 or Brake to E1](docs/380-btv-choice.jpg). Leave the gear down and the spoilers armed. Bring thrust to idle in the flare, watch the selected turn on the [primary and navigation displays](docs/380-btv-plan.jpg) and keep steering. Brake manually to take over. With no selection the pilot controls the wheel brakes as before.

The original idle rollout with no pedal input, help or reverse [continued onto grass at 39 kt](docs/380-btv-coasting.jpg). With E2 selected the aircraft slowed to [10 kt before the turn](docs/380-btv-turn.jpg). Taxi guidance remained optional. The daylight arrival continued to B3, shutdown, docking and a walk onto the bridge. Night rain testing included reverse thrust and stow. These runs used Chromium with touch emulation.

The final build passed 1,087 tests. E1 by day and [E2 in night rain](docs/380-btv-reverse.jpg) both continued from manual touchdown to a guided exit, B3, engine shutdown, bridge docking and [walking towards baggage claim](docs/380-btv-walk.jpg). In each run the recorded cockpit display text included the selected exit, DECEL and the matching B3 flight plan leg. Both exit buttons passed hit and text fit checks at 320 × 480, 390 × 844, 400 × 320, 568 × 320, 768 × 1024 and 1366 × 768.

### More room to land by touch

Compare the A380 at 568 × 320 [before](docs/flight-touch-before-568.jpg) and [after](docs/flight-touch-568.jpg), or at 320 × 480 [before](docs/flight-touch-before-320.jpg) and [after](docs/flight-touch-320.jpg). The larger yoke, pedals and clear control backgrounds are the mobile defaults across all three aircraft. Flight menu → Flight control settings still lets pilots change Larger flight controls and Translucent controls separately.

Chromium touch replays covered [an A380 flare in night rain](docs/flight-touch-rain.jpg) with three fingers on yoke, rudder and thrust, [a 738 landing](docs/flight-touch-738.jpg) at 211 ft/min with flare assist selected and [a Skyhawk flare](docs/flight-touch-skyhawk.jpg) at 9 ft. Brake to E2 released at 10 kt on the A380. Manual braking brought the A380 and Skyhawk to rest. The browser checks also covered dragging, releasing, swapping sides and restoring the touch defaults.

With Raise flight controls set to maximum, the 320 × 480 yoke marker used to reach into the central sightline. Compare the same A380 approach [before](docs/flight-raised-before.jpg) and [after the height limit changed](docs/flight-raised-after.jpg). The 400 × 320 layout can also lift the controls by 9 px. The default position stays put.

### Separate A380 reverser drives

See the [inboard sleeve opening](docs/380-electric-drive.jpg) during rollout. Listen to the same idle selection [before](docs/380-drive-before.mp3) and [after](docs/380-drive-after.mp3). The motor starts at 1 s and stow is selected at 4.4 s. The new drive noise changes with speed, with a short impact at the end of each stroke. The production build succeeded and 1,089 automated tests passed.

### A380 manual landing by touch

Unmute and select Cockpit or Nose on Final 27R to hear the height above the runway. Both jets now offer **Flight menu → Flight control settings → Flare assist**. Leave it off to fly the flare yourself. With the option on, reduce thrust to idle at the forty-foot call and center the yoke on a stable A380 final. The elevators ease the nose up. You can take over immediately by moving the yoke or adding power.

In matched 568 × 320 touch replays with idle selected at 44 ft and no yoke input, touchdown went from [749 ft/min](docs/380-flare-before.jpg) to [244 ft/min](docs/380-flare-after.jpg). Both continued to a stop with manual reverse and wheel braking. Listen to the cockpit [before](docs/380-flare-before.mp3), [with spoken heights](docs/380-flare-after.mp3) and [with thrust held past 20 ft](docs/380-flare-reminder.mp3). In the last recording the thrust reminder replaces twenty around 7.2 seconds.

A [320 × 480 night arrival in rain](docs/380-flare-rain.jpg) used a 10 kt northerly. The [panel showed the height, assist and E2 target together](docs/380-flare-panel.jpg). After touchdown the pilot selected reverse, stowed it and accepted taxi guidance at 10 kt. The run continued to B3, engine shutdown, bridge docking and walking toward baggage claim. A 1366 × 768 desktop replay confirmed manual pitch takeover at 28 ft and renewed assistance at 26 ft. Both jets saved the setting by touch at 320 × 480, 390 × 844, 400 × 320, 568 × 320, 768 × 1024 and 1366 × 768. These are Chromium emulation results.

In a second 320 × 480 touch replay the pilot moved thrust to full and pulled back together at about 30 ft. The A380 was [climbing at 350 ft/min at 20 ft](docs/380-flare-climb.jpg) and reached 141 ft at 866 ft/min. Initially the thrust reminder played while the aircraft was still sinking with full power selected. With the correction, the reminder stayed silent during the go-around. The Skyhawk retained its own settings without the jet checkbox.

### Gannet Bay final approach

Final 27R now places the A380 on the guided circuit's three-degree glide path. The small pink diamonds use the same scales as the 738. The primary display shows both deviations, and the navigation display shows the selected course and distance to threshold. The approach leaves thrust, pitch, bank and rudder with the pilot.

Compare the daytime cockpit at 280 ft [before](docs/380-ils-day-before.jpg) and [after](docs/380-ils-day-after.jpg), and the night approach in rain at 117 ft [before](docs/380-ils-wet-before.jpg) and [after](docs/380-ils-wet-after.jpg). The aircraft starts about 100 m farther out at the same height and speed. Terminal lights, the parallel strip and blue taxiway lamps no longer merge with the intended approach in these captures.

In a separate night run we banked left and raised the nose. The [captain's display](docs/380-ils-panel.jpg) indicated a correction to the right and down. Selecting full thrust cleared the approach scales. In a wet 320 × 480 replay with a 10 kt northerly, we idled the engines at 37 ft, used flare assistance, selected reverse and stowed it at 39 kt. We requested [taxi guidance at E2](docs/380-ils-e2.jpg) at 10 kt, docked at B3, entered the terminal and started walking toward baggage claim. These were Chromium browser replays with SwiftShader.

On the A380 and 738, the yoke size and the horizontal bounds of the guide, trim and flap controls matched at 320 × 480, 390 × 844, 400 × 320, 568 × 320, 768 × 1024 and 1366 × 768 with simulated touch. The smallest portrait layout gave the yoke 156.5 × 220.8 CSS pixels and left just over 8 pixels between the guide and each adjacent control. Both jets removed the guide when adjusting trim, looking around in Orbit or switching to a passenger view. It returned in Nose, Chase and Cockpit. A 320 × 480 A380 touch drag moved the yoke indicator immediately and release centered it. After a left bank and pitch change, the receiver indicated 0.7 dots right and 0.3 dots down.

### Another approach to Gannet Bay in the A380

Choose Final 27R and open Flight menu. Go around sits beside Full panel in both jets. The A380 can also start the return on a guided arrival or from the second approach. Press O for the same command from the keyboard. Take controls returns to hand flight at normal speed without replacing the aircraft or moving the chosen camera.

In the 568 × 320 daytime replay, both attempts began at 353 ft and 138 kt. After 13 seconds, [full thrust with the stick centered](docs/380-go-around-before.jpg) left the aircraft descending at 681 ft/min. [Go around](docs/380-go-around-after.jpg) had the aircraft climbing at 1,941 ft/min with the gear retracting. The cockpit display changed from GO AROUND to NAV, then ILS 27R. The second approach played the seven spoken height cues, followed by reverse thrust, the E2 exit and a return to B3.

In the [320 × 480 crosswind replay](docs/380-go-around-pilot.jpg), the pilot took over at 507 ft, selected another go-around and resumed manual flying during gear retraction. In a separate desktop flight in [night rain](docs/380-go-around-night.jpg), the A380 left B3, flew the guided circuit, went around at 359 ft, landed and taxied back. After shutdown the bridges reconnected and Enter terminal appeared. These are Chromium captures with browser emulation for the phones.

Go around and Take controls measured 44 CSS pixels high in both jets with default touch controls at 320 × 480, 390 × 844, 400 × 320, 568 × 320, 768 × 1024 and 1366 × 768. The transparent yoke measured about 157 × 221 at 320 × 480 and 187 × 157 at 568 × 320. After taking control of the A380 we [moved the yoke and held right rudder together](docs/380-go-around-pads.jpg). At 320 pixels wide we also switched the right wiper to Slow and started the climb with the 256 × 44 button inside Full panel without scrolling sideways.

### Wind through the A380 circuit and takeover

The selected wind now affects the guided flight from B3 and continues through Take controls. Previously, a north wind first took effect when the pilot took over. The [568 × 320 view at 41 ft](docs/380-handoff-before.jpg) showed grass ahead and the runway off to the right. With the same settings [at 40 ft](docs/380-handoff-after.jpg), the A380 has 138 kt and a 274° heading on the 270° runway track. Taking over preserves the approach thrust, trim and planned E2 braking. Gear and flaps also come down earlier in calm air.

In a separate 60 Hz comparison against 89eddb9, both runs used 80 t block fuel, dry pavement, N 10 kt, a 350 ft takeover, no steering, flare assist and idle at 40 ft. Handoff thrust went from 25% to 42%. The touchdown moved from 142.76 m off the centerline to 0.75 m, and the sink rate fell from 777 to 276 ft/min.

In Chromium, the [night rain flight](docs/380-handoff-rain.jpg) with S 10 kt at 320 × 480 took the E2 exit and [returned to B3](docs/380-handoff-return.jpg) for shutdown and docking. At 1366 × 768 with W 6 kt, the pilot requested a go-around at 352 ft, checked [the wing during the climb](docs/380-handoff-wing.jpg), took over on the next final and landed. Six touch viewports from 320 × 480 to 1366 × 768 kept the 44 px high Take controls target and transparent stick, brake, rudder, trim and flap controls in reach. [Simultaneous stick and rudder](docs/380-handoff-takeover.jpg) registered and released independently of the flight guide. These were browser emulations. The production build and 1,103 tests passed.

### A380 from B3 to 09L and back

Before pushback, open **Flight menu → Controls → Circuit runway** and [select 09L](docs/380-09l-choice.jpg). The tug points the aircraft west for [E1](docs/380-09l-entry.jpg). Compare the [previous 27R lineup](docs/380-09l-before.jpg) with [09L facing east](docs/380-09l-runway.jpg). Fly the left circuit over the ridge or choose **Final 09L** for the last 5 km. The original 27R route remains the default.

In Chromium, the 812 × 375 north wind circuit and [320 × 480 night rain circuit](docs/380-09l-rain.jpg) both reached [the terminal at B3](docs/380-09l-terminal.jpg). On a 568 × 320 manual final with S 10 kt, the pilot armed Brake to E3 and tapped idle at [the 40 ft call](docs/380-09l-manual.jpg). Flare assist engaged, the aircraft turned off at [E3](docs/380-09l-exit.jpg) after the pilot accepted taxi guidance, and both bridges reconnected. With a 6 kt headwind on desktop, pressing O at 352 ft led to a climb and a second 09L approach, with manual takeover at 353 ft.

Touch tests covered 320 × 480, 390 × 844, 400 × 320, 568 × 320, 768 × 1024 and 1366 × 768. The guide returned to 09L after a go-around. On the 320 px layout the yoke and rudder responded to simultaneous touches and centered at release. These tests used browser emulation. The production build and 1,105 tests passed.

### More room to land in Full panel

The A380 Full panel was missing the touch settings used by Flight view. At 812 × 375 the [previous yoke](docs/full-panel-a380-old.jpg) was 100 × 100 pixels. The [larger yoke](docs/full-panel-a380.jpg) is 233 × 179 with transparent pads. On a 320 px phone the control settings button is back on screen and the pilot can [swap the yoke to the right](docs/full-panel-swapped.jpg). The 738 also has larger pads in Full panel. Compare the [old](docs/full-panel-jet-old.jpg) and [new](docs/full-panel-jet.jpg) cockpit at 568 × 320.

In night rain with a 10 kt north wind, the A380 kept the 09L approach lights [between the two buttons](docs/full-panel-narrow.jpg) on a 400 × 320 display. At 568 × 320 the pilot tapped idle at 39 ft, flare assist engaged, and the aircraft touched down at 288 ft/min. Holding the brake brought it to [a complete stop](docs/full-panel-stop.jpg). Simultaneous yoke and rudder input worked on all three aircraft in portrait and landscape. The 738 camera controls remained reachable at eight sizes from 320 × 480 to 1024 × 768. Tests used Chromium touch emulation. The production build and 138 flight and input tests passed.

### From hand flying back to the A380 guide

Guide landing is available in Flight menu and in Full panel settings. H uses the same checks. It joins final from the current position and can hand back to the pilot, fly a go-around or continue through the selected exit. Stable approaches from 200 to 1,000 ft on 09L and 27R qualify. The option starts off and uses no extra space over the windshield.

In an 812 × 375 touch replay, a one-second right and aft input in a 10 kt north wind put the aircraft into a shallow bank. With no further steering it missed 09L and rolled onto the grass. Guide landing at ten seconds recovered the centreline, flared, exited E3 and returned to B3. The run ended with engine shutdown, both bridges docked and entry into the terminal. In a separate 20 Hz replay the lateral errors at 30 seconds were 99.04 m without further steering and 0.54 m with the guide.

Chromium touch emulation in night rain checked Guide landing, Go around, rejoining, Take controls and simultaneous rudder and yoke input. Guide landing and Take controls were each at least 44 CSS pixels high at 320 × 480, 390 × 844, 400 × 320, 568 × 320, 768 × 1024 and 1366 × 768. The production build and 1,107 tests passed. Physical phones remain untested.

At 1366 × 768 with rain at night and a 10 kt south wind, the pilot chose Brake to E1 on 27R, handed over by keyboard, took control at about 600 ft and handed back again. The guide stopped clear at E1. On the 568 × 320 touch layout the selected brake exit survived a round trip through the Full panel landing action and Take controls.

### Longer manual flight controls

The A380, 738 and Skyhawk now share a longer throw when large transparent touch controls are enabled in Flight view. The first layout brought a portrait outline across the approach lights and a raised landscape marker into the central view near an asymmetric cutout. The revised limits move both clear in the tested positions. The controls still reach full deflection. Passive flight advice uses shadowed text, leaving the view clear behind it. Warnings and tappable actions keep their contrasting panels.

On the A380 in Chromium touch emulation, a third finger retracted and extended the flaps and adjusted trim while the first two held the yoke and rudder. Both readings held steady at 320 × 480, 568 × 320 and 812 × 375. A manual night approach in rain used 09L, a 10 kt north wind, idle thrust near 40 ft and optional flare assistance. The rollout reached the E3 taxi offer. The landing guide from `2e022fc` was also checked with the public production files, including the 09L landing through E3, B3, shutdown, docking and entry to the terminal.

The production build passed, followed by 114 tests covering analog controls, flight, gamepads, tilt, input and the A380 wind and handoff cases. Chromium checked 19 viewport and safe area combinations with both default and raised, swapped controls on each aircraft. All 114 layout checks passed for target centres, display bounds and the central view. Physical devices remain unverified.

### Gannet Bay approach lights on a phone

At 64 ft on manual final and 52 ft in a guided crosswind landing in rain, the A380 used to see four white lights beside 09L. Repeating both approaches showed two white and two red. The instruments and visual cues now agree there. The new glare spacing also separates the colors in 320 × 480 and 568 × 320 cockpit captures.

The 738 uses the same fixed lights from its lower cockpit. In the dry simulator run it touched down 500 m from the threshold and stopped at 1,131 m. After a missed approach on wet pavement, it stopped at 1,267 m with 261 m remaining before the E2 bend. The 738 progress test now checks the crossing against each runway’s glide path at the measured position. Its fuel and time tolerances are unchanged.

The production build passed. In a separate 568 × 320 manual cockpit run with a 10 kt crosswind and rain, touch thrust went to idle at 40 ft. Flare assist engaged, the aircraft landed, and the pilot reached the E3 taxi offer. The yoke and rudder stayed held while a third touch adjusted flaps and trim at widths of 320, 568 and 812 pixels. A separate WebGL check read all four lights correctly in 600 combinations of runway end, angle, distance, screen and lighting.

In Chromium the 738 crossed from Port Alder in rain at night, landed, followed E2 and the parallel taxiway to B2 and shut down. The full suite passed all 1,108 tests. The phone and tablet checks used emulation.

### Landing on runway 36 at Port Alder

From the 738 cockpit, taking control at the start of Final used to leave the jet high with the glide pointer near its limit on short final. Final now starts in trim on the three-degree path. With the guide disconnected after 0.3 s in calm air and no further corrections, the 738 passed 500 m from the threshold just 0.13 ft above the commanded wheel path, down from 23.39 ft. It crossed the threshold 1.90 ft above the line, down from 18.29 ft. A pilot who has already set trim keeps that setting on takeover.

The Skyhawk and 738 use the same four approach lights. Both cockpits showed two white and two red on short final in Chromium. The Skyhawk touched down after closing the throttle and pulling back with touch at 11 ft. The 738 still needs a flare. At 34% thrust with the yoke left centered, it touched down at 696 ft/min in the manual test. The 812 × 375 touch run with flare assist off closed thrust at 40 ft and pulled 31 CSS pixels below the center of the 225 px yoke. The jet floated briefly with the height tape rounding to zero. The subsequent wheel contact registered 47 ft/min after release. The input is specific to this simulated flight.

The guided 738 touched down 368 m into the runway at 175 ft/min and stopped at 1,000 m on dry pavement or 1,136 m at 0.74 grip. Both simulations reached J1. The taxi tests allow for the extra distance to C while keeping the stand and wheel checks.

Chromium followed the guided 738 past C onto the parallel and stopped on the J1 mark with the docking sign showing OK. The production build passed. The lighting tests now check both ends at the new station, the lateral offsets and all five color combinations. The browser checks used phone emulation.

### 2026-12-30 · Gannet Bay after rain

From the A380 cockpit on a wet night, the turn into E3 used to appear as a thin yellow line. Green and yellow lights now mark the bend in both directions on E2 and E3 and at the runway ends on E1 and E4. Look down the parallel taxiway to see blue reflections stop at the edge of the pavement.

In Chromium touch emulation, two guided flights in rain and a 10 kt northerly wind reached B3, one via E3 from 09L and one via E2 from 27R. Captures include the cockpit, wing seat, chase view and exits from 320 × 480 to 1366 × 768. A manual daylight 09L run with flare assist reached touchdown at 210 ft/min. The production build and 1,110 tests passed. A separate software WebGL check sampled 46,599 reflected pixels in 74 views. Every sampled pixel intersected pavement. All 600 approach-light colour checks passed.

### 2026-12-30 · A380 views for landing and parking

At the bend onto the parallel taxiway the cockpit loses the pavement below the nose. **Camera views → Tail cam** now looks forward over the fuselage and wings. **Taxi cam** looks along the keel at the moving nose wheels. Both keep the same manual controls. The pilot still chooses when to change views. On a short portrait phone the lower camera looks a little farther down to clear the touch outlines.

In rainy night touch emulation with a 10 kt crosswind, the A380 guide took 09L, turned at E3 and parked with its nose tires either side of the line on the B3 crossbar. The 320 × 480 run returned to Cockpit on the mark. A separate manual run on 568 × 320 used idle thrust at 40 feet, Flare assist and automatic braking to E3. It reached 10 kt with taxi guidance available. The 738 completed a wet crossing from Port Alder, touched down at 176 ft/min, taxied via E2 and shut down at B2.

The production build passed. There were 1,111 passing tests before the portrait framing adjustment and 157 passing Gannet and widebody tests after it. All three aircraft passed 38 layout checks apiece. The A380 held yoke and rudder through third-finger flap and trim changes at 320 × 480, 568 × 320 and 812 × 375. Physical-device handling and GPU timings remain open.

The desktop run at 1366 × 768 retracted the bridges, pushed back from B3 and started all four engines. During a separate final, a Web Audio analyser measured nonzero output in both exterior views and the cockpit. This confirms signal continuity during the changes. It does not establish engine sound accuracy.

## Pine Avenue at Central · 2026-12-30

Harbor drive now starts on a street with individual driveway entrances, parking bays and low planted islands at the crossings. The Pine Hills taxi stand moved 6.5 m along the curb to clear the driveway at 1544 Pine. The curb line follows the visible concrete. The street survey found 176 open garage approaches, 541 marked bays and 46 islands. The level part of each driveway crossing lines up with the sidewalk on either side.

The Integra drove from the Pine Hills start into the bay before Central Avenue with a simulated gamepad. It stopped 0.10 m from the bay’s lateral center and 0.26 m from its longitudinal center. The game reported no blocked travel. The driver got out, followed the sidewalk to the ramp, crossed on Walk and reached the opposite sidewalk. **Back to car** returned the driver to the exact parked position. The engine restarted. This checks entry into an open space. Parking between two vehicles still needs a separate check.

All 1,113 tests passed before the last two triangles closed the ends of each hedge. The production build, 23 focused tests and both scenery benchmark modes passed after that change. The tests include garage heights sampled against the visible ramp mesh and crossing clearances at Central. The full Harbor drive round trip remains open.

## Clearing the right turn at Pine and Central · 2026-12-30

On a drive from Pine Hills, the controller saw a nominal green phase while the actual light stayed red for more than 170 seconds at the line. A car turning right from Central projected a straight path into the opposing queue on Pine. It stopped on the arc and kept the intersection reserved. The driver now checks the swept outer corner against the full player vehicle. No timeout releases the junction while a car is in it.

The production build and all 1,115 tests passed. The new cases cover a waiting Integra, a waiting Sierra in rain and a Sierra with its rear across the exit. In the last case the approaching car stopped and continued only after the obstruction cleared.

In Chromium, a simulated gamepad took the Harbor drive right turn out of Pine Hills with traffic active. The Integra drove 105.1 m in daylight and the Sierra drove 105.5 m at night in rain. Both stopped at red, started on a green checked against the actual rendered signal and stopped on Central without contact or a reset. A separate Integra run repeated the parking, crossing and restart check after the traffic change. The browser stepped the simulation clock and drew selected frames in full. Touch and desktop checks included 320 × 480, 844 × 390, 768 × 1024, 1024 × 660 and 1366 × 768. These runs do not establish performance on physical devices.

## Central Avenue greenways · 2026-12-30

Between Pine and Birch, 16 planted islands separate 36 marked spaces. Ten road lamps alternate between the tree crowns. At each of the four greenway entrances, timber rafters and paired lanterns frame a sign for Union Sq or Admiral Ave. The reverse face points back to Central. Walkers can sit beside the path and stand up where they left off.

In Chromium the Sierra steered 27 m from the travel lane into the middle bay on the Union Sq side. It stopped 0.26 m from the target lateral position without a collision event. The driver got out, faced the path, sat on the bench, stood up and walked under the sign. Returning to the car preserved its position and the engine restarted. Survey checks covered both sidewalks, bay clearances, all four seats and three walking lines along each path. The playthrough used emulated touch, keyboard walking and gamepad inputs on a software renderer.

## Residents’ cars on Central Avenue

The 36 marked spaces now include eight parked cars, with three consecutive open spaces next to every path. The closest body to the curb is a pickup with 303 mm clearance. The 320 × 480 and 844 × 390 Integra views show the cars in their bays and both travel lanes open.

Two continuous browser drives used active traffic and gamepad inputs. In daylight the Integra started at Pine Hills, waited for green, turned right onto Central, passed Vista and stopped on the Birch approach after 305.1 m. On a separate rainy night run the Sierra started near Birch, passed Vista, queued behind traffic at Pine, turned left on green and stopped across from the original start after 314.2 m. Neither drive reported a collision or used a reset. Both used Chromium and Mesa software rendering. The production build and 1,117 automated tests passed. These runs cover the first section of Harbor drive.

## Cross Central at Vista

A daylight drive showed a taxi crossing Central at a corner with flat orange tiles and no stripes across the through road. The four corners now have two ramps each. Parallel markings still cross the stop-controlled side streets. Drivers on Central approach reflective pedestrian warnings and crosswalks with longitudinal bars. Traffic yields to a person on the marked part of the road, including a pedestrian still on the other side of the centerline.

The Integra repeated its continuous 305.1 m drive to the Birch approach using Harbor drive directions and active traffic. It passed through Vista and stopped without a contact event. The new traffic checks put a pedestrian on both the entry and exit crossings for each of the four approaches. Cars held behind the crossing and proceeded after the person stepped up to the sidewalk. The geometry checks followed both ramp slopes and flares at every corner.

A separate rainy night run on the Vista build took the Sierra 314.3 m from Birch to Pine. The truck queued at red, took the left turn on green and stopped across from the start without a contact event.

In the parked-car build the Integra stopped within 0.14 m of the target center in the bay beside the path. The driver got out, sat on the bench, stood up, returned to the car and restarted the engine. On the Vista build the driver walked 18.45 m across Central in daylight, turned around on the far sidewalk, switched to night and rain on the map, crossed back and returned to the parked car. Both sidewalk landings registered 60 mm above the road datum. The production build and 1,118 tests passed. These runs used emulated controls in Chromium.

### Deployment record

GitHub received `f959a9c` on both branches. Its development preview succeeded. Vercel reported a production build rate limit at 03:46 UTC on 30 December 2026 with a 24-hour retry window. The public city entry and world script still matched `3d8bfbb` after the preview finished. The subsequent Vista changes were built and tested locally. Verify the production assets again after the next permitted release.

## Birch Lane and the Runway Overlook · 2026-12-30

From the stop at the end of Central the Integra faced the airport fence. A reflective two-way arrow now marks the end of the street, beside a guide for the left turn into Birch Lane. Seven full-size parking spaces, two low planted islands and an open shelter with timber seats line the airfield side of the road. Each bench faces the runway. The canopy stops falling rain beneath it.

In the previous build, parking near the middle of the viewing area and choosing **Walk** placed the Integra driver 15.89 m away, across both travel lanes. The Sierra repeated the problem in rain at night. The field has no building lots, so the old curb search skipped its sidewalk. The walkable edge now uses the same lengths as the rendered sidewalk, including the entrance gap on Airport Road.

The production build and 1,119 tests passed. The geometry and interaction checks cover parking, obstacles, access to both benches, the clear pedestrian route and open drains alongside the planters. The downloadable build was extracted, served over HTTP and checked against all 75 original resources.

In Chromium a single Integra session used **Harbor drive**, waited for the light on Pine, drove through Vista and stopped on Central behind the bar. It waited for cross traffic, turned left at Birch and braked beside the overlook after 359.9 m. The gamepad then guided it another 23.6 m along the street and into the center space. The simulator reported no contact events. **Walk** placed the driver 2.65 m away on the airfield sidewalk. The player sat on the northern bench, stood up, returned to the Integra and restarted with directions to Crown Center still active. No map relocation or reset was used after the Pine Hills start.

A separate Sierra session began on Birch Lane at night in rain. The pickup traveled 31.8 m along the street into the center space without a contact event. The driver got out 2.53 m away on the field side, reached the southern bench, sat, stood, returned and restarted. Both tests used simulated gamepad, touch and keyboard controls in a software-rendered Chromium browser. They establish access to the shelter. The complete drive to Crown Center and back remains open.

The first seated view put a warning sign in the middle of the sight line. The sign now sits two fence panels farther north. The concrete under the benches uses paving without the corner crossing tiles.

The final local build passed all 1,119 tests. The Integra repeated the parking and walking check. From the northern seat the airfield and tower were visible through the fence, with the warning sign clear of the center of the view. Both the Vista and Birch checkpoints remain local during the production build cooldown recorded above.

### On foot to the airfield and by road to Airport Road

Central Avenue now has two marked crossings over Birch. There are four sloping entries at the two residential corners and two at the fence. Signs face both approaches. In the lane simulation all six legal through and turning movements at Birch waited for a walker at either end of the movement, then continued once the player reached the sidewalk. All 1,119 tests passed before the final scenery batching adjustment.

In Chromium, the Integra driver left the car on Central, crossed to the airfield in daylight, followed the fence, crossed back in rain at night and crossed the mouth of Central. The driver returned to the same car and restarted. The separate Sierra drive started at Pine Hills. It waited for green, turned right at Central, stopped behind the line at Birch, yielded to cross traffic, turned left and followed the three residential blocks to Depot Road. It turned right, queued behind traffic at Airport Road, stopped and turned right again. Total travel was 1,339.3 m without a contact event, reset or change of vehicle. These were two local browser runs with simulated input. The Sierra passed the overlook without parking.

The public site still returned the entry and world bundles from 3d8bfbb on the separate read-only check. The production build cooldown remains in effect.

### Pavement through the junction

The Integra walk at Birch exposed a blurry square in the middle of the crossing. The asphalt grain now continues through the same space as the lane and turn markings. The crossings and stop bars lie flat and reflect the vehicle lights. The walk repeated with the new finish from Central to the airfield in daylight and back in night rain. The player re-entered and started the same car. The approach, both walking directions, the 320 px layout and the 1024 × 660 driver view were captured in Chromium. The road suite passed all 25 checks including a comparison of each rendered crossing location against its incoming lane. TypeScript and the site build passed.

### Depot Road

The route around the end of the airfield now has a 308 m sidewalk, returning fences, streetlights and a striped shoulder. Both junctions have ramped corners and crossings. Reflective arrows on Birch Lane and Depot Road point toward Crown Center and the airport.

On a separate run starting on Depot Road in the Integra, the driver selected night and rain, stopped, shut off the engine and chose **Walk**. The player appeared on the field side, walked 262.0 m east toward Airport Road, returned with **Back to car** and restarted at the same location. The corner photo showed the stop sign still standing inside the sidewalk. The tests measured the walkway on its own, without that sign. Check the assembled corner as well.

The production build, TypeScript and all 1,120 tests passed for this local checkpoint. The spot checks used Chromium with emulated input and software WebGL.

### Lane visibility and the walk to Airport Road

The double yellow lines blurred together from the driver's seat. Two 1280 × 720 runs at the same point on Depot Road compared the revised local stripes in daylight. The lanes remain distinct farther ahead. A separate 844 × 390 check used the headlights in night rain. The browser also drew the new stripes at 320 × 480 and 768 × 1024.

At the corner the stop sign now stands on the verge. In the rain the player walked from 26 m before Airport Road to the ramp landing 10 m before the junction. The height stayed at 60 mm from the first pedestrian update. The driver then returned to the Integra and restarted. A clearance test now includes the signs, lamps and fence. All 1,121 tests passed before the final UV adjustment.

The first version of the STOP word left black streaks on the unmarked asphalt in the 932 × 430 chase view. The later frame at the same location and time showed the plain crossing surface without streaks. The 40 focused checks passed, including a new check for zero-area texture coordinates.

### Crown Green on Airport Road

Five garden paths now have sloping entrances, trees, signs with the adjoining streets and a place to sit. On the block between Laurel and Grove, the same 932 × 430 Chromium capture showed grass where the bench now stands. With the update the driver left a parked Integra, walked to the seat, sat facing the airfield, stood up and followed the path toward Willow. The measured walking height went from 60 mm at the seat to 75 mm on the slope and 149 mm on the path. The driver returned and restarted the same car.

The 40 focused checks, TypeScript, production build and all 1,122 tests passed locally. The separate public check still returned the assets from 3d8bfbb. Publishing remains on hold during the hosting cooldown.

### From Pine Hills to Crown Center

On fc92c67 an Integra followed **Harbor drive** from the Pine Hills starting position. The driver stopped for the signal at Pine, waited at Birch, turned left, pulled into the center bay at the Runway Overlook and walked to the north bench. After sitting down and standing up, the driver returned to the parked car and reconnected the gamepad. The car pulled out into a gap, followed Birch, turned onto Depot, stopped at Airport Road and yielded to cross traffic.

The driver turned right past Crown Green, queued before Union Square and turned left. After following a van through Market Street the car turned right onto Crown Avenue. The last 1,782.8 m from the parking bay ended beside the taxi stands. Directions advanced to **3/5 · Alder Fuel · 290 m**. There were no contact events, relocations or resets.

This was one daylight Chromium session at 844 × 390 using emulated touch, a virtual gamepad and keyboard input on foot. The browser advanced the simulator clock in steps, with software WebGL presenting selected frames. The run checks travel and interactions. Wall time for this run cannot measure frame rate.

The isolated Depot Road comparison kept all 554 draws and added 0.19% more triangles. Both builds used 429.7 MB of JavaScript heap. The lane marking slowdown observed during the concurrent runs did not repeat. See PERFORMANCE.md for all measurements.

### Keeping the gamepad across a walk

A second daylight drive repeated the stop at the Runway Overlook. After standing up, the driver held the accelerator at 90%, steering at 71% and the ignition button down. On **Back to car** the wheel showed **Center pad**. The car stayed at 0 mph and 0 RPM. Centering the stick and releasing the accelerator still left ignition held, so no input was accepted. Once all three were released the pad was active again. The driver restarted in the same place and steered out of the bay without reopening the settings.

TypeScript, the production build, all 40 controller checks and all 1,123 tests passed for this change. This used a simulated standard gamepad in Chromium. Physical controller reconnection still needs a device test.

### From Crown Center to the pump in rain

A separate night drive started in the Sierra on Crown Avenue. The truck followed directions to Alder Fuel, stopped before Library Street and turned right. It waited at Market, continued past Willow and entered the signed driveway. The trip to the first dispenser covered 302.4 m. The pump was disabled until the engine stopped. The stored level increased from 72.61 to 75.65 L. Dispensing stopped when the driver tapped the amount. The driver got out, opened and closed the door, returned to the truck, centered the same pad and restarted. It drove another 3.13 m along the lane. No contact was reported.

### Pine Hills to Alder Fuel in one daylight drive

On 7d22a34 the Integra drove 359.9 m from Pine Hills to the airfield, pulled into the Runway Overlook and stopped for a walk. After sitting on the bench the driver returned and centered the same gamepad. The next 1,782.8 m took the car around the airfield and through the Market Street queue to Crown Center. From Crown Avenue the car continued another 301.5 m via Library Street to the dispenser. Directions advanced to **4/5 · Harbor Pier** inside the station. These three distances exclude the parking maneuver at the overlook.

The pump required the engine to be off. The fuel level rose from 37.40 to 40.43 L. The driver stopped dispensing, walked, opened and closed the door, returned and restarted. The car moved another 3.25 m. The entire session used live traffic without a reset, a relocation or recorded contact. The test used a stepped clock, a simulated gamepad, touch and keyboard input and selected rendered frames in an 844 × 390 Chromium viewport. The rest of the trip to the pier and the highway still needs a continuous drive.

### Connecting the pier on foot

Union Square and Library Street now have marked crossings of Harbor Drive and a pair of straight ramps each on the water side. The project replaces 579.5 m of the old waterfront slab, keeping a continuous level path behind the ramps. A tree and a bench moved out of the crossing paths. The stone apron in front of the pier climbs 19 cm over 3.88 m to the boards.

On 7d22a34, choosing **Walk** while stopped beside the pier on the inland travel lane placed the driver 12.84 m from the car across Harbor Drive. Repeating the same stop now places the driver 7.44 m away, on the inland sidewalk. At the parking strip the driver stepped out 2.64 m from the center of the car. On the other side of the street a geometry check outside the width of the pier found a clear position on the promenade 2.98 m from a parked car.

TypeScript and the production build passed. The full test run passed all 1,124 checks. The assembled scene was also sampled across all four paths to the water with a 40 cm clearance radius.

A separate 844 × 390 browser trip began on Union Square 39 m from Harbor Drive. The Integra followed the pier directions, stopped and waited for traffic, turned right and pulled into a marked space beyond the taxi stand. The driver walked from the bay to Library Street and crossed to the promenade. The first sidewalk and the landing measured 60 mm above the road. The next 60 m led to Harbor Pier. Height reached 237 mm near the top of the new slope and 250 mm on the timber. At Salt & Fin, **Try the chowder** returned the vendor’s reply. The driver came back across the Union Square crossing, followed the sidewalk to the same parking space and restarted without reconnecting the controller. No contact was recorded. This trip checks the waterfront separately from the fuel stop.

### Three stops on Harbor Pier

The walk from the promenade showed the same blank wall and row of jars at each vendor. Salt & Fin now has two kettles, ladles and stacks of bowls. Alder Coffee has a two-group espresso machine, grinder, takeaway cups and the Bay Blend tasting notes. The wheel booth has a printer, a ticket slot, brass grilles and directions to the right-hand boarding rails. Its board reads the ride model, currently one minute and 52 seconds per circuit with a cabin every four seconds.

Two matched daylight walks began in an Integra parked along the water. **Walk** placed the driver on the promenade 2.98 m from the center of the car. The driver walked to Salt & Fin and tried the chowder, crossed the deck to order a Bay Blend, waited for the cup and sipped it. The tasting note matched the board. At the wheel, **Ask about boarding** returned directions to the red rails. Each new view used one extra draw. See PERFORMANCE.md for the geometry counts.

The first night visit in rain revealed an open umbrella under the Salt & Fin awning. Harbor Pier and Sound Pier now use their actual stall roofs to shelter the staff. At Harbor Pier the fixtures light the menus, counters and attendants. A second rainy walk at 844 × 390 covered all three conversations and the coffee handoff. No umbrella obscured a vendor.

Four approach lamps light the Harbor Drive crossings at Union Square and Library Street. The assembled scene check found a clear 40 cm radius down the four paths to the water and both sidewalk routes. The Sierra returned to the Union Square approach in rain for chase views at 1280 × 720 and 320 × 480, and a 768 × 1024 view through the windshield. The stripes on the far side of the stop sign are visible in each view. A through drive in each lane remains to be checked.

A desktop walk at 1280 × 720 used F to leave the Integra, then the keyboard to approach the espresso machine and kettles. The two prompts and service windows were reachable. These checks ran in Chromium with software WebGL and a stepped clock. They cover desktop and emulated touch layouts. Physical phone testing, the continuous trip from the fuel stop to the pier and the return via Ridge Highway are still open.

TypeScript, the production build and all 1,125 tests passed. The downloadable archive served all 75 build files through a local web server. At 06:09 UTC on 30 December 2026 the public city entry point and world script still matched 3d8bfbb. The Vercel retry window runs until 03:46 UTC on 31 December.

### Alder Fuel to Willow Street

Selecting Harbor Pier directly at pump 3 used to point across the dispensers with “Rejoin road 28 m”. With the same saved Integra it now says “Turn right 59 m”. Checked the new sign, exit lane and sidewalk in chase and driver views while leaving for Union Square in moving traffic. The cut in the paint leaves the full 14 m driveway free. Both ends of Willow Street beside the station now have zebra crossings with lowered landings.

All 67 focused tests passed, including direct and tour guidance and the Library Street left turn. The assembled city survey found clear paths through eight marked crossings and both driveways. The sampled walking surface steps down from 60 to 30 to 0 mm on each approach. Chromium used an emulated touch viewport.

### Union Square from Willow to Harbor Drive

A Sierra drive from pump 3 exposed a dark route with the shop windows and signals as the main landmarks. The baseline run covered 1,239 m to the pier turn and parking approach, pulled into a shop-side space, crossed at Library Street, visited Salt & Fin and returned over Union Square. The truck restarted in place.

The updated street has 37 overhead fixtures and six more marked intersections along that approach. A scene survey checked the 40 crosswalk paths at Willow and the next nine intersections. All reached road height. Before the change, signal poles at Grand and Ferry obstructed the same walking line on both sidewalks. A 0.39 m radius now clears both sides at 1.46 m and 1.80 m from the curb. The assembled-scene test also checks the 1.46 m path with a 0.40 m radius. The scene tests and TypeScript build passed.

All 1,128 tests passed on the build with Union Square lighting and the station exits. Chromium at 844 × 390 showed the new station route in the Sierra in rain. It also showed the daytime Integra coming back from Crown Center toward the ramped Library Street crossing on the way to refuel. At 06:41 UTC on 30 December the public entry and world files still matched 3d8bfbb.

### Linden Street and the Union Square lobbies

On foot at 1653 Linden Street, the original Union Square wall filled the frame. The entrance said “The Meridian” and the directory identified Tamarack Point. The updated block has a street-facing window wall and takes its entrance lettering from the directory. Fifteen lobbies face Union Square. They include ten 29 m rooms, three 41 m rooms and two 46 m rooms. The Willow corner now has Good Earth across from Pedal House. The Bindery replaces the second adjacent branch of The Heron by Market Street.

The daylight Integra covered 3.68 km in four driving legs from Pine Hills to the pier in one browser, plus the parking manoeuvres. The driver stopped at the overlook, continued to Crown Center, pulled in at Alder Fuel, switched off, dispensed 3.03 L, operated the door on foot, restarted and parked beyond the pier taxi stand. The GPS advanced to Ridge Highway. The drive used the station build before the lighting and lobby changes. A second Sierra drive in night rain started at the station with the new crossings and lights.

At Crown Avenue the Sierra’s wet windscreen, crossing sign and road markings are visible through the wiper sweeps. From the seat, the headlamps and the new street lighting are visible in the scene and the mirrors. The rain drive and the daylight drive to the pier used live traffic, a simulated gamepad and emulated touch input at 844 × 390.

In both runs the driver walked from the parked vehicle across Library Street, went to Salt & Fin, tried the chowder, crossed back at Union Square and restarted in the original bay. The Integra continued to show stage 5 of 5 and the 4.2 km route to Ridge Highway. Neither run used a reset or a position change along the way. The Sierra started at pump 3 and the Integra started in Pine Hills.

A separate stop on Union Square tested the walk around the corner into Tamarack Point in the rain. The Sierra was still in its bay after the return walk. Looking up from the sidewalk showed that the original wall mounting hid the building name behind the canopy. The lower boards passed the checks for clearance, correct orientation and directory names at all 25 corners. TypeScript, Vite and 101 focused tests passed. At 07:12 UTC on 30 December, the public entry point and world script still matched 3d8bfbb.

After lowering the sign, the 1024 × 540 sidewalk view showed “Tamarack Point” and the matching seven-level directory entry simultaneously. The driver walked straight under the board into the furnished lobby. From inside, people and vehicles on Union Square were visible beside the original landscape print.

A second daylight Integra session started in the shop-side bay on Harbor Drive. It waited for a gap, turned right onto Library Street and followed Airport Road, Depot Road, Birch Lane and the other end of Library Street. After 4,188.2 m in traffic it stopped 0.17 m beyond the Ridge Highway map target with zero blocked travel events or browser errors. This run used the new window walls before the entrance plate correction. The target at the foot of the hill is 20 m short of Westview Drive. Reaching that target still leaves the highway transition and the return journey to check.

### Marina Way speed limits

The Library Street traffic already slowed for the pier. On Union Square, the same stretch beside the park had no speed panels. Both routes now share the 25 mph limit from Airport Road and the 20 mph approach to Harbor Drive. Ten additional signs face traffic on Union Square. The player retains full control of the pedals.

Before installation, an assembled-scene survey checked each proposed support for existing solids out to 2 m. The closest same-side lamp was 17.88 m away. After installation each support registered a collision, while a pedestrian with a 0.40 m radius cleared it at 1.46 m and 1.80 m from the curb. Simulated traffic reached 20 mph by the sign heading east and waited to accelerate past the higher limit on the return. Both directions passed in clear weather and rain, with rain reducing the target speed. The build and all 81 focused tests passed.

The next Integra session started 110 m before the map target on Library Street. It continued across Westview Drive, followed the 92 m median taper and climbed to the approach to Alder Heights. The 450.05 m run recorded zero blocked travel events and zero browser errors. The controller used the gamepad interface and steered toward the lane center as the painted median narrowed. The current entrance is a continuous through lane. This exercise did not test merging across an occupied lane or a complete out-and-back drive.

The browser repeated two 113 m drives on Union Square before and after the change. In the Sierra at night in rain, the eastbound driver saw 20 mph at the park. In the Integra in daylight, the westbound driver saw 25 mph outside the storefronts. Both pairs began from the same saved positions, crossed Marina Way in traffic and stopped clear of the junction with no blocked travel or browser errors. The tests used Chromium, simulated gamepad input, a stepped clock and an emulated 844 × 390 touchscreen. The downloadable build served all 75 assets locally.

### Across Harbor Drive from the pier

The two buildings between Union Square and Library Street had blank walls at street level. A visitor could select an address but could not follow the view through the windows into the room. Maple Place now has a green canopy above the public reading room and Larch Court has a brass marquee over the hotel lounge. The signs give both the address and the use of the building. Lit bookshelves, lamps and the first row of seats are visible from the curb.

The sidewalk rises to a flat landing at each recessed entrance. The glass doors, handles and frame move together. The lift has its own doors beside the entrance. The visitor can step in and back out under walking control and the front doors stay open around a person in the threshold. Rain continues on the exposed sidewalk outside an open door. The covers over the doors keep the landings dry. The street lamps and the interior light switches work independently.

A 320 × 480 close view showed the shelves appearing behind the door when the visitor opened it. The walker now gets the full room on approach, even with the doors shut. The two addresses have checks for the closed glass, the safety beam, the path to the lift, the light switch and unloading after departure. The door label and street number fit inside the touch target in the narrow viewport.

The yellow curb markings used to float above the taxi bays. A survey of both ends and the middle of each of the 20 bays returned the same 60 mm sidewalk height at three distances from the curb. The paint now follows that height. The sign names the stop on the sidewalk side, on the street side and on both faces of the projecting panel. A walk from Maple Place had revealed the blank back of the first sign design.

In Chromium, the Integra driver got out in a marked bay, walked through the reading room doors, switched the lights off and back on, walked back out and continued past the taxi stand. At the hotel the driver entered from the street, used the lounge lights, took the lift to Guest suites, returned to the lounge, walked to the car and restarted. A separate Sierra visit in night rain used the floor list at each door and ended back at the parked truck with its engine running. Neither session reported a browser error. They used emulated viewports and a stepped clock.

The first city build exceeded the static mesh limit by two. The shared glazing and planter batches brought it under the limit and all 1,130 tests passed. After the close view through the glass changed, 92 related tests passed. The taxi sign survey found four distinct face directions at each of the 20 bays.

### Downhill to Pine Hills

On the way down Ridge Highway the map drew a line to the uphill marker. In one metre of travel the distance to Pine Hills jumped from 32 m to 1,045 m. It now counts down from 1,046 m to 1,045 m at that point. The left turn onto Meadow Road stays visible, counting down from 198 m to 197 m. The same check for Alder Fuel, Crown Center and Harbor Pier keeps the left turn onto Birch Lane.

### Westview Drive at the foot of Ridge Highway

The matched descent in Chromium confirmed a misleading distance 19 m before the junction. In the old build the display showed 42 m to Pine Hills and **Continue 39 m**. At the same position, the new build showed **Pine Hills · 1.1 km** and **Turn left 209 m**. All 1,131 tests passed on the build with the guidance change.

The comparison also revealed that the tactile rectangles beside Westview sat on flat slabs. Both forest benches now have paved approaches with two sloping ramps per corner, as do the two corners by the houses. Nine bars span the highway just beyond the painted median and nine span Library Street on the far side. The minor approaches keep their transverse lines and stops. The two priority approaches have pedestrian warning signs and lights facing the roadway. The hillside and city crossings were both visible to the Integra driver approaching from above in daylight.

Adding the fitted corners initially raised the static mesh count to 650. The sleeves now share their four lamp posts' batch in the small Westview area. All 134 focused tests passed. They include ramp heights, walking clearance in front of the benches, traffic yielding on the city arms, the priority of a driver coming down the hill and wet lighting at the change of grade. The archive served all 75 build files over local HTTP.

The separate Harbor Drive runs covered 158.15 m eastbound in the Sierra in night rain, 158.08 m westbound in the Integra by day and 158.13 m westbound in the Integra after dark. All three finished without blocked travel or browser errors. At the wheel the pedestrian approaches and the lit windows were visible. A pedestrian walking directly across the player's lane still needs a matched check in both vehicles.

### On foot at Westview

Parked the Sierra downhill from Westview Drive in night rain. Walked the four sides of the intersection, crossed between the two forest benches and returned to the truck on Library Street. The driver got back in and restarted without a page error. A second run kept the companion tab active between short batches of walking steps. Across the four legs it recorded 142, 146, 145 and 147 positions inside the road edges. All four walks covered both lanes. Each landing returned to 60 mm and all recorded ramp heights matched the slope within 1 mm. The shared pose uses 20 mm for a remote walker on the flat road.

The daylight Integra run from the hill to Pine Hills covered 1,186 m. The car waited at the last signal on Union Square, turned onto Pine Avenue and reached the destination with no blocked travel. That run began below the highway turnaround.

### Holding the car on the return grade

The first continuous Integra drive reached the pier and climbed Ridge Highway. It turned around above the city. The gamepad brake trigger was still depressed when the driver selected Pine Hills. The map had rearmed every control, so the car coasted past Meadow Road with no response to steering or pedal input. The run was stopped before it reached home.

In a focused Chromium drive from the same grade, selecting Pine Hills with the brake held now leaves the controller active. The car stayed at the same coordinates with the engine on, 83% brake and 0 mph. All 41 controller tests passed, including changing pressure under the map and rejecting a simultaneous accelerator input.

A matched control run on the earlier build showed **Center pad** and 0% brake. The car had travelled 2.14 m and reached 1.69 m/s by the next sample with the same trigger held. With the handoff change, the driver released the brake, turned onto Meadow Road, stopped and turned right at Union Square. Directions showed **Arrived** on Pine Avenue after 1,345.72 m. The ignition was switched off with no blocked travel or browser errors.

### From the hotel and library to the pier

Both waterfront visitors follow the new paths through the centres of the ramps. One approaches from the hotel side and the other from the promenade. The crossing tests cover traffic in both directions, passing the player on foot, delaying entry for an approaching car and restoring a walk from the shared city snapshot.

A traffic test initially expected the car to leave as soon as the player stepped up. The second walker could still be crossing. The test now requires a car to keep waiting for a second person and still gives it eight seconds of clear road to leave. A person standing on the landing beyond the curb no longer holds traffic behind them.

On a rainy approach to Union Square in Chromium, the Sierra displayed the first warning 16.65 m from the crossing visitor and requested full braking at 15.31 m. The previous 11 m population radius could not cover either distance. The first test also exposed a loss of automatic pressure while the visitor was still in the lane. The truck was travelling at 3.21 m/s with 8.57 m remaining. The controller now retains the untravelled portion of the original path when checking for someone still crossing. Both vehicles passed the wet deceleration and release tests.

Two separate 844 × 390 browser approaches from the west in night rain used the same saved start in the through lane. Each controller applied the accelerator as the pedestrian stepped down toward the pier. The brake assist cut power and asked for full braking until the vehicle came to rest. The gamepad brake was applied only after the automatic stop to wait for the pedestrian to reach the opposite sidewalk. Both cars pulled away on fresh accelerator input with no blocked travel. The distances below run along the lane from the simulation origin to the pedestrian’s line of travel. They include the part of the vehicle ahead of the simulation origin.

| Vehicle | First visible warning | Brake request | Speed at request | Gap at rest |
| --- | ---: | ---: | ---: | ---: |
| Integra | 15.42 m | 14.11 m | 19.37 mph | 7.68 m |
| Sierra | 16.65 m | 15.31 m | 19.86 mph | 8.07 m |

The first return walks found two different problems. The Integra driver walked into the roadside taxi pole after drifting toward the curb. The Sierra driver met someone with an umbrella waiting directly over the inland ramp. Visitors now take a wider turn onto the sidewalk and step aside even when waiting on the level landing. The landing check starts at the blocked position and follows the player to the top. The second check keeps approaching and turning vehicles at the stop line until everyone has left their path.

### Let the sidewalk clear at Alder Fuel

During an 844 × 390 night rain drive, the Sierra turned from Library Street and stopped for a runner. The bumper was already across part of the jogging route. The driver yielded, the runner stood still and a queue grew behind them. After 235 simulated seconds the pickup still showed BRAKE with both pedals released. The contact counter stayed at zero.

The detour uses the lot side of a stationary nose. It checks for clear paving and passing pedestrians, keeps the normal stride budget and returns to the original route. At the recorded position a 48 s check with the actual forecourt geometry and both streams of walkers saw at least three different runners get past the truck. Their steps stayed below 28 cm per 100 ms. The check required the full 1.6 m clearance from the front contact centre and a supporting surface at every step. The vehicle brake thresholds are unchanged.

### A receipt you can read from the pump island

The previous amount on the drive control restarted from zero when the player chose Resume. A daylight Integra test at pump 3 delivered $2.21 worth of fuel before the first screenshot. At the same point in the second part the old control read $1.38 and the corrected control read $3.65. The simulation advanced during both screenshots. Tapping Stop immediately after the last screenshot left 3.79724 L in total added to the tank. The pump face read $3.70, 3.80 L and 1.003 US gal at $3.69 per gallon.

A separate night rain visit in the Sierra used the same timing and reached the same total. The indicator under 3 lit green during delivery while the adjacent dispenser stayed ready. Walking up to the face after stopping showed the total in amber. Checking the result at 320 × 480 left all three numeric rows and the unit price visible. The pointer controls overlapped part of the fixed octane badge in that close view. The Integra and Sierra both returned to the car with the added fuel still in the tank. These were Chromium touch emulations using a saved parking position and stepped frames.

### Daylight round trip

In a continuous 844 × 390 Chromium run at `9a9da09`, the Integra left Pine Hills on Pine Avenue and followed Harbor drive in live city traffic. The engine stopped at the dispenser and the tank went from 37.407 L to 40.441 L. The driver opened and closed the door, drove to the marked bay beyond the taxi stand, crossed at Library Street and used Try the chowder at Salt & Fin. The return walk crossed at Union Square. After leaving the bay the car followed Library Street, Airport Road, Depot Road and Birch Lane and climbed through Westview onto Ridge Highway.

The map held the gamepad brake after a 136 m turnaround above the city. The first turn for Pine Hills appeared 506 m ahead. The driver followed Meadow Road to Union Square and turned left on Pine Avenue. The car stopped with Arrived showing, then shut down. The five driving legs measured 2165.41 m, 301.46 m, 1237.95 m, 4524.25 m and 1345.99 m. That is 9575.07 m excluding the curbside parking manoeuvre, the turnaround and walking. The browser and vehicle contact logs were clear. This run predated the dispenser and driveway changes.

The starting position was loaded once. An emulated gamepad supplied steering, throttle and brake inputs from lane geometry, observed traffic and signal states. Touch operated the map, refueling and street actions. Keyboard input handled walking. Time advanced in steps and the simulator rendered selected frames. At Westview this follows a continuous through lane as the median narrows. It does not establish gap acceptance against another car in a highway merge lane.

### Separating a reload contact from rollback

A saved Sierra position on the driveway reproduced one contact when an outer runner appeared inside the bumper on the first frame. Giving the overlapping runner a short delay on first placement removed that contact. In both runs the engine was off and the parking brake was released. In the first 13 seconds both trucks rolled backward about 2.1 m. The unbraked movement came from the grade. The corrected version kept normal gravity and brake behaviour.

The rainy Sierra drive stopped earlier for a different runner, released the brakes after the runner was clear and reached pump 3 without contact. The tank increased from 72.328 L to 75.361 L. This run used the detour build before first-placement handling and the display change.

### With the parking brake set

The matching daylight replay at the Alder Fuel driveway used the in-game parking brake right after loading the saved Sierra. In the older build the first runner produced a contact before the brake was set. After about a minute several people stood in line at the same bumper. In `00b9ec2` the recorded position stayed fixed after brake application, the queue cleared and the contact count was zero. The final positions were about 2 mm apart between builds. With the parking brake released both versions rolled about 2.28 m before coming to rest.

The production build completed, and all 1,142 tests passed with none skipped. The packaged build served all 75 output files through a local HTTP server. A desktop and a 320 px browser check exercised the offline comparison slider, image viewer and links from the drive log.

### Night rain round trip

The Sierra reached all five stops and returned to Pine Hills in one browser session with the same controls as the daylight Integra run. The driver stopped for the runner at Alder Fuel, refueled, used the driver's door and parked beside the library at (−1036.33, −1433.42). After the visit to Salt & Fin and the return via Union Square the engine restarted at those same coordinates. The pickup passed Westview, made a 138.31 m turnaround above town and held position while selecting Pine Hills. It waited for traffic at the last left, turned onto Pine Avenue and stopped with Arrived showing. Engine shutdown left the speed at zero. There were no vehicle contact events, browser errors, resets or position changes by the controller.

| Measured leg | Daylight Integra | Sierra in night rain |
| --- | ---: | ---: |
| Pine Hills to Crown Center | 2165.41 m | 2167.67 m |
| Downtown to the pump | 301.46 m | 302.03 m |
| Pump to Harbor Pier | 1237.95 m | 1238.56 m |
| Leaving the waterfront to the hill stop | 4524.25 m | 4526.24 m |
| Hill stop to Pine Hills | 1345.99 m | 1347.09 m |
| Sum before rounding | 9575.07 m | 9581.60 m |

These legs exclude parking, walking and the hill turns. The Sierra drive used the first pedestrian detour build. The later combined build has separate evidence for first placement and the dispensers. A repeat of both entire trips on that combined build, occupied-lane merging and physical phone performance remain open.

At 11:21 UTC on 30 December, GitHub still showed both branches at `f959a9c`. Vercel's production status there requested a 24-hour wait from 03:46:04 UTC. Both entry and world assets on the public city URL still matched `3d8bfbbd`. The subsequent work is local.

### Westview Drive to Cedar Pass

Cars from Library Street and Westview now take Highway 8 up to Cedar Pass, round a marked island and drive back into Port Alder. The gravel road remains open beyond the turnaround. The revised guide follows the corresponding lane around the island. A vehicle retains its identity along the full route. Bus lines, dispatched taxis, couriers and response routes stay on the street grid.

A 20-minute simulation with transit counted 47 cars joining the grade, 52 rounding the island and 59 entering town. The initial 36 highway cars account for the different totals. Thirteen were climbing and eleven descending at the end. A separate test followed one Library Street vehicle for more than 6.9 km through both lanes. Wet-curve braking, crosswalk clearance, left and right entries, and traffic handoff passed. The production build and all 1,147 tests passed.

In local Chromium, an Integra drove 165.39 m downhill through Westview by day. A Sierra came from Westview in night rain, stopped behind the marked line, waited through a 6.42 s gap and took a 13.77 s gap to turn left. The truck reached the grade after crossing behind a teal car and finished the 205.73 m run without a contact. The estimated times came from the scripted gamepad driver's reading of the live traffic packet. These were separate approaches using saved starts, with no mid-drive repositioning. The sign and arrow at Cedar Pass were checked from the shoulder after the drive tests.

At 11:51 UTC on 30 December, both GitHub branches were at `f959a9c`. The public city entry and world assets still matched `3d8bfbb`. Production requested a 24-hour wait from 03:46:04 UTC. These local changes are outside that deployment.

### Returning drivers and night traffic

Selecting Pine Hills on the climb now gives a distance to the opening at Cedar Pass before the first city instruction. At 1280 × 720 an Integra followed the marked turn for 102.72 m without contact. The first instruction was “Turn around 40 m”. As the car entered the downhill lane the guide called for the left turn at Meadow Road in 3.6 km. A prior attempt lost controller input when resizing. The completed gamepad check used a fixed desktop viewport.

A repeated 205.73 m Sierra drive in night rain showed the oncoming pair of lights and the car behind in the overhead mirror. The brake and tail highlights share the outer model lenses with the wet-road reflections. The focused navigation, vehicle and weather run passed 30 tests after moving the wet-pavement check into the weather fixture, which supplies the canvas used by the shading code.

The same 40 m approach now shows the complete Highway 8 turn notice. The forest retains all 5,250 firs. The clearances also cover the smaller warnings and destination signs. The response of the new reflective boards in physical headlights has not been measured.

### Supper at Salt & Fin

A night drive from Pine Hills reached the pier and gave the player a recipe when they tried the chowder. That action now brings a hot bowl and two slices of sourdough to the counter. The [Pike Place Chowder market menu](https://www.pikeplacechowder.com/pike-place-market-menu) provided a reference for walk-up service with bread. Salt & Fin keeps its own cod and smoked salt recipe.

A separate night walk started beside the Integra on the waterfront. In touch-emulated Chromium the driver tried the chowder, took a spoonful, finished the bowl and returned it. A second order disappeared when the driver backed away. The engine restarted without a contact event. At 320 × 568 the first camera angle put the cook's eyes behind Back to car. The new angle places the tray lower in the frame.

### Library Street at Crown Avenue

The night drive showed two opposing walls of the same fruit racks. The corners now have flower buckets on one side and a juice counter on the other. Eight projecting signs mark the route toward Alder Fuel. Repeating the same 844 × 390 rain scene in the Integra showed the differences in both chase and driver view. Tests checked both faces, case collisions and the walking clearance under each sign.

### Crown Avenue market entrances

At Bay Produce the street view stopped at a solid wall with painted handles. Both corner shops now open onto the furnished produce halls. The walk up from the sidewalk rises 94 mm over 2.35 m. A 1.56 m level landing ends at a 6 mm sill. The [Access Board walking surface and doorway dimensions](https://www.access-board.gov/ada/chapter/ch04/) and [changes in level](https://www.access-board.gov/ada/chapter/ch03/) informed those dimensions.

The first pass exceeded the city mesh budget. Four market door leaves now share a glass batch with the pier. The 98 city, interior and parking tests passed with the original budget, including doorway motion, occupied room state, lift access and rain cover.

An 844 × 390 touch-emulated walk started beside a parked Integra on Crown Avenue. The driver opened Bay Produce at 320 × 480, stepped inside, used the lights and walked back through the opening. The walk continued across Library Street to Lemon Grove. Its own door opened and the light switch dimmed the second room. Both exits led back to the ramps.

### From Pine Hills to Cedar Pass and back

On the highway checkpoint e99af43 a single Chromium session drove the Integra through Crown Center at night. The driver stopped at Alder Fuel, added 3.034 L, parked at Harbor Pier, crossed to Salt & Fin and walked back via Union Square. The trip continued to Ridge Highway, rounded the Cedar Pass island and followed directions to Pine Hills. The engine stopped 0.17 m from the selected endpoint.

The street legs totalled 9,574.96 m. The extra climb and descent covered 6,306.08 m. Traffic stayed active and there were no recorded contacts, resets or fast travel after the saved start. The test used gamepad inputs in an 844 × 390 touch viewport. It predates the paired traffic lamps, serving animation, market entrances and subsequent light changes.

### Two distinct market halls

The first walk through the doors revealed matching purple counters, windows against solid masonry and a blank wall across the main aisle. Both interiors now have timber wall panels, individual crop displays and signs that face both directions. Bay Produce uses green and cream with six orchard displays. Lemon Grove has warm ochre, citrus artwork and six varieties of citrus.

A separate Chromium scene loaded each actual floor and door state from the city, with the same camera for each revision. The comparison covered the entrance, aisle, stock, rear wall, a 320 × 480 view and the lights off. The camera could see the contents of the stockroom through an open door and again from inside with the door closed.

The Crown Avenue walk subsequently returned across Library Street, reached the original car and started the engine with no recorded vehicle contact or browser error. The combined interior and driving build passed 58 focused tests, including the sign layout and both light switches.

### Night on Ridge Highway

Two sharply outlined red patches followed the Integra around Cedar Pass. Three beam settings were compared on a dry surface, wet pavement and a wall, with both the Integra and Sierra. A shallower, feathered beam with inverse-square falloff softened the edge. The stronger reverse contribution keeps a nearby wall visible when backing up.

The stop light still projects about 5.86 times the red of the running light at full night brightness. The reference for keeping those functions distinct was [FMVSS 108, S7.3.12](https://www.law.cornell.edu/cfr/text/49/571.108). The effects are visual estimates.

The full-scene check repeated the same ignition and brake sequence on Ridge Highway. Both cars in the comparison were Integras. The two red patches behind the car softened where they meet, and the white lane line stayed visible through the light.

### Yielding from the promenade side

In the first rainy night pass, the Integra at 19 mph reached the stripes just after the pedestrian had cleared its path. There was no contact and no warning. The [Washington crosswalk rule](https://app.leg.wa.gov/RCW/default.aspx?cite=46.61.235) informed the decision to give the driver an earlier opportunity to stop. The timing values are simulator estimates.

Repeating the same approach from 44.08 m away, the amber cue appeared 20.06 m from the crossing with zero brake input. A gamepad brake command stopped the car 11.85 m short. After the person reached the far sidewalk the driver continued and stopped 22.37 m beyond the crossing. There were no recorded contacts.

The separate closer arrivals started 30.07 m away on the preceding build. Automatic braking applied at 13.70 m in the Integra and 14.25 m in the Sierra. Both stopped, waited and pulled away after the pedestrian cleared the street. The stopped distances were 7.69 m and 7.74 m respectively. All distances run from the vehicle reference point to the crossing centerline. Chromium emulated gamepad inputs at 844 × 390.

### Picking fruit on Crown Avenue

Bay Produce and Lemon Grove now have six working bins each, a bag the shopper carries, and counter stations that scan a piece of fruit, display its price and print a receipt after payment. The earlier counters stood 1.05 m high. The new ones have a 0.90 m work surface, using [the U.S. Access Board's checkout counter guidance](https://www.access-board.gov/ada/chapter/ch09/#90432-counter) as a reference. The initial render exposed part of the receipt inside the bag. It now feeds from the printer on the left after the sale.

The first walk into the furnished market started inside a parked car and registered two contacts. Repeating it from the open space eight metres away, the player stepped through the glass door, switched the lights off and back on, walked down the centre aisle, returned to the Integra and restarted with zero contacts. The checkout check used that same space.

In the full city at 844 × 390 the walker picked an apple at Bay Produce, carried it across the aisle, scanned it and paid the fictional $0.85. The walker collected the bag at 320 × 568 and checked the empty station at 390 × 844. A separate WebGL room check showed the $0.95 orange sale at Lemon Grove. All five tills and both sets of bins passed the room interaction checks. The checkout build passed 1,155 tests. These runs used Chromium with software rendering and emulated input.

After collection, the shopper walked out through the same doors and returned to the original curb space. The engine restarted with no recorded contacts or browser errors.

### Which way the cars face on Central Avenue

The night return through Vista showed the silver car's grille in the right parking strip. Eight parked cars between Birch and Pine used the opposite heading from their adjacent lanes. The old regression repeated the same sign error. Their heading is now checked against the actual travel lanes. For parking position the reference was [Washington RCW 46.61.575](https://app.leg.wa.gov/RCW/default.aspx?cite=46.61.575). The 16 curbside wheel meshes were 31.3 to 54.5 cm from the curb. With individual body widths and the same eight spaces, the measured gaps are 22.2 to 27.5 cm.

A separate simulation sent a runner across the road just beyond the parked pickup near Pine. With the real city solids, the Integra and Sierra detected the runner as the line of sight cleared, 12.69 m ahead at 8.7 m/s. Without the obstruction the forecast identified the conflict at 18.35 m. This was a controlled trajectory in the street simulation. The browser drive had ordinary live traffic.

The first replay tool still read the earlier street table and could not decode highway lane indices. After updating its input, the Sierra drove 314.29 m from Birch through Vista, stopped in the queue and turned onto Pine on green with zero contacts. The night rain views at 23 mph show the tail of the silver car on the right and the grille of the red car across the road. The production build, 19 focused street tests and all 1,156 combined tests passed.

### Harbor drive through Cedar Pass in both cars

The dry night Integra trip on the earlier highway build covered 15.88 km. The daylight Sierra trip on `1c085b7` covered 15.89 km with rain on the last approach to Pine Hills. Both used the shared city with live traffic, the fuel stop, parking at the waterfront, a walk to Salt & Fin, a return to the original car, the highway and a turn at Cedar Pass. The night drive predates the new chowder service, approach warning and lamp changes.

The first daylight parking attempt made contact with queued traffic. The test driver had switched from following traffic to a fixed pull-in without checking the queue. A second attempt stopped at the parking approach when the test runner could not call its new headway check. Neither run counts as a completed trip. The next run started again in Pine Hills. The test driver required a clear approach and continued watching for traffic during the manoeuvre. In that run the first measured opening was 28.16 m.

| Sierra section | Measured distance |
| --- | ---: |
| Pine Hills to Crown Center | 2,167.65 m |
| Crown Center to Alder Fuel | 302.25 m |
| Alder Fuel to Harbor Pier | 1,238.67 m |
| Harbor Pier to the uphill lane above Westview | 4,526.27 m |
| Cedar Pass turnaround and descent | 6,306.93 m |
| Westview to Pine Hills in rain | 1,347.10 m |

The leg counters omit the short pull into the parking bay and all walking. The Sierra's tank rose from 72.39 to 75.42 litres. After cycling the door at the station and restarting, the driver parked at the pier, crossed at Library Street, ate the chowder, returned the bowl and walked back via Union Square. The truck restarted in the same space. On the return grade, the driver stopped, selected Rain from the city map, requested directions to Pine Hills and drove home. The final navigation cue said Arrived. The vehicle stopped at 0 mph and the engine shut down. Each completed run recorded zero contacts and no browser errors, resets or teleports after the saved start.

These are Playwright runs at 844 × 390 in Chromium with software WebGL, an emulated touch viewport, generated gamepad input and a stepped simulation clock. They exercise the route and interactions. They do not establish physical-device performance.

## From Bay Produce to the fountain terrace

The Crown Avenue and Library Street corner now has separate ramps and tactile strips for each crossing. One pedestrian walks from the storefronts to the tower, waits behind the curb for committed traffic and takes the return trip. On the Crown approach, drivers stop at the existing line. On Library, drivers yield to people on the stripes.

In Chromium I left a parked Integra on the market side, inspected the pools from across the street, walked up to the bronze rings and sat on the timber bench. The camera returned to the same position on standing. The lift prompt was still available from the approach. I also walked the new crossing in night rain. The four seats, eight clear spaces beside them, paths along the pools and slope to the lift passed geometry checks.

## Market picnic and Crown Center lift

An Integra trip in Chromium covered the apple bin at Bay Produce, the $0.85 scanner total, checkout, the crossing at Library Street and a seat at the fountain. The 320 × 568 touch viewport exposed the eat action. After the snack, the shopper returned on foot to the curb and restarted the same car.

In night rain the Sierra remained parked outside Crown Center during both lift rides. The new entrance has a timber ceiling, lights, a level entrance mat and two landmark posters. The car reached the 210 m deck and returned to its starting point. The player resumed driving without a recorded collision. The landscape capture framed the interior panel too high, so both rides now start with a slightly upward gaze. The camera remains steerable.

## Port Alder runway 36 and South Inlet

- The aircraft picker in the driving world now puts the four-engine Alder Air 380 on runway 36. The flight menu switches airports and offers a separate short final over South Inlet. The Gannet Bay circuit keeps its own stand and guided procedures.
- The existing runway stays 1,600 m long. The simulator starts a light departure with 20 t of fuel. Practice final starts on the three-degree approach at the reference landing weight. Wind, localizer, glide, pavement sampling, grass and the return to the strip follow the local runway.
- Replaced the flat farm surface with rolling ground and raised the working yards, tree lines and lanes together. The eight homes have covered porches, steps, posts, shutters, masonry chimneys, bench seats, gardens and fenced approaches. Barn doors, roof vents, hay and work trucks now read from the lane. Orchard Walk leads out from Southport Road. Water crossings use the three existing bridge locations.
- A real browser walk reached the first porch but showed Market Street and no seat action. The sidewalk height test was rejecting hillside benches. Corrected the map district and the walking interaction. The test now queries the live encounter system at all eight deck elevations and rejects a vehicle or someone below the deck.
- The full suite passed 1,160 checks before the final porch correction. A separate check of the updated field and encounter logic passed. Captures compare the same terrain cameras before and after, then follow the ground-level walk and A380 from the cockpit and chase view.

## Offline Android game

Built and signed two local Android packages. Verified the package contents, alignment, v2 and v3 signatures, manifest, matching signing certificate and increasing version code. The game starts in Port Alder and includes the simulator assets. The standalone Gannet Bay entry opened at B3 and showed Port Alder · 36 alongside both existing finals. An offline browser walk with the corrected assets reached the porch, sat down and stood up with the South Inlet district visible. Physical installation and performance remain open.

## South Inlet at walking distance

Rebuilt the farmyard surfaces, planted orchard rows and wheat, and detailed the house, garden and working barns. The porch camera looks past the post. The first walk exposed a plain strip at the Southport end of the lane. The city and farm now share matching cutouts for the full gravel path.

Compared fixed views of the yards and hillside in WebGL, then inspected the house with daylight, sunset, night and wet-night lighting. Walked from Marina Way to the red house in Chromium using game files extracted from the signed Android package. Climbed the steps, sat in landscape and portrait, and stood up. A terrain regression checks the texture coordinates and single surface on either side of the gate. All 99 focused city, fields, parking, Crown Center, aviation and A380 tests passed.

## A map stop for Orchard Farm

The City category now lists South Inlet. Directions calculated a 1.8 km drive from Market Street in a 320 × 568 Chromium touch viewport. Fast travel placed the Integra on the southbound curb of Marina Way and Walk put the player on the adjoining sidewalk. The route continues on foot across Southport Road. A braced timber fence and a green Orchard Farm sign mark the first right. The first close look revealed a fence brace touching the lettering. The sign now occupies its own bay.

The browser runs used the content of the signed APK. The walk from the opposite curb reached the porch, returned to the Integra and restarted the engine. The navigation checks cover arrival in each travel lane. The final terrain, navigation and Port Alder widebody tests passed. Android installation and phone frame rates still need physical device verification.

### Inside Orchard Farm

The old walk stopped at the solid front of a farmhouse. All eight homes now open onto a hall with a switch and a staircase. The kitchen occupies the actual rear wing, with a working coffee machine under the window. The dining room seats face the table. In the parlor, light the fireplace and sit on the sofa. The return landing leads to a furnished bedroom and a window desk overlooking the porch. The light switch, door and fire belong to the individual address.

The layout draws on the [National Park Service description of the Eisenhower home](https://www.nps.gov/places/eisenhower-home.htm), particularly its separate kitchen wing. The 17 equal rises, 285 mm treads, contrasting edges and rails use the [U.S. Access Board stairway guide](https://www.access-board.gov/ada/guides/chapter-5-stairways/) for proportion and visibility. The house is an original game design. The upper floor has stair access only.

A first render exposed intermittent bands across the rugs and missing segments in the fire. Rounding the interpolated material number fixed both. A second inspection exposed exterior trim across two ceilings. The eaves now end at the outside walls. The bed moved from the middle of the room to the space between the gable windows.

### The Orchard Farm directory stop

Park the car, choose **Walk → Buildings**, search for **Orchard Farm** and select **Orchard Farm / South Inlet**. The shortcut goes to the garden walk. The longer route out of Marina Way still works. A 320 × 568 search from the Sierra reached the gate at the yard's actual elevation.

The Integra walkthrough from the curb tested opening and closing the door, the lamps, brewing and drinking coffee, eating-area seating, lighting the fire and sitting on the sofa. The player climbed to the bedroom and desk, went back down, returned to the car and restarted it. Switching to night and rain in a second pass showed the hall lighting and fire working independently. The first narrow-screen desk capture showed plaster between two windows. The desk, books, chair, cup position and seat action moved together to the window.

The revised 320 × 568 desk view showed flowers, fields and hills through the glass. The Sierra walk went back downstairs, closed the door and used **Back to car** before restarting. The complete suite passed 1,161 tests at the first checkpoint. Another 46 tests passed against the revised layout, directory and visibility changes. The walkthroughs used Chromium touch emulation and assets extracted from the signed APK. No physical phone was available.

## Drive to Orchard Farm

Added a graded two-way road out of Port Alder, a visitor parking loop, turn guidance, driveway signs and an apple stand beside the garden. The old release stopped an Integra at x = 768.29 when the road continued in plain view. In a mobile Chromium drive, the Integra left Marina Way under gamepad control, stopped before Southport and drove up to the garden without a collision or reset. The arrival cue appeared as the car rolled into the bay. The 34 checks covering fields, maps, routes, city generation and wheel contact passed after the new stand and ground transition were added.

## Orchard Farm garden path

The first walk from the cider barrel stopped 95 cm short of the garden path. A parking marker occupied the crossing. The bay now has one sign at the arrival end, with a stone walk from the counter to the gate. The field test samples the centre and both sides of that walk. All 28 focused checks passed, covering the farm, city, beverage service and navigation.

The daylight Integra returned to South Inlet and the Sierra reached the bay in night rain. Both runs used a simulated controller in Chromium from the same start on Marina Way and both reached the parking target within 5 cm. The Android package retained its signing identity. The browser ran the packaged web assets with the network disabled.

### Connecting the walk to the apple stand

A close inspection showed an 82 cm gap in the paving and fuzzy parking lines. Both halves of the garden walk now extend through the joint and turn into the apron. New ray samples check for missing flags across the two rows. All 24 farm, navigation and city checks passed. The stripes are drawn at the signed visitor bay only.

The Vite production build passed. A Chromium walk from the bay used the tap, drank the cider, crossed the new stones and opened the front door at porch level. Back to car returned to the parked Integra with no browser errors. This walking test used the map shortcut for arrival.

### Through the apple rows

The road test exposed a stretch of mown ground with little depth between the turn and the wheat. The entrance now passes low apple trees and a verge of short grass, taller clumps and wildflowers. An early close-up showed black speckles in the forks of the trees. Giving the trunks and branches continuous bark coordinates cleared the marks on the repeat render. The main orchard road, visitor bay and stand now have shade that fades as the sky darkens.

All 72 focused tests passed across the city, navigation, fields and aviation suites. The production build passed and the signed APK contained all 75 web assets including 20 GLBs. The package requested no Android permissions. The signing certificate matched the prior installable build and the version code increased to 1798657332.

The road tests started on Marina Way at the same location as the previous drive. With no map shortcut on the way to the garden, both vehicles passed Southport and stopped within 5 cm of the visitor target. The Integra used the driveway at 10 mph in daylight and the pickup arrived in rain at night. The camera captures include a 320 × 568 walk beside the Sierra, the driver's seat with working mirrors and the 768 × 1024 view beside the Integra.

### Returning to South Inlet

A Sierra drive in rain exposed a conflict at Southport. In a controlled replay with the pickup leaving one or two seconds after the start of the scenario, a car turning left across the private road made contact at 4.4 and 5.0 seconds. The new check cleared both cases. The same test covers a moving pickup before the turn is reserved and a stationary pickup that stays behind the bar. All 124 selected road, navigation, city, farm and flight tests passed.

### Drawing the South Inlet trees

The entrance became more expensive to draw after planting. Orchard rows and windbreaks now skip whole groups outside the main and mirror views. On foot the selection waits for the new camera pose. The drive into the orchard in the isolated farm scene fell from 213,501 to 163,495 triangles at the same 19 draws. Ten camera positions and the return to the first view passed the image comparison. The 131 selected visibility, road, city, farm, navigation and flight tests passed.

The signed Android build (version code 1798659445) contains the traffic check and tree filtering. All 75 game files matched the web build, including the 20 GLBs. APK v2 and v3 verification passed with the previous signing identity. The local server returned every file in the ZIP. Physical phone testing is still open.

The Sierra completed the trip in night rain on the build with the Southport sight check. It stopped at the visitor sign, switched to walking, restarted and drove around the bales. The return included a 27 s wait at the stop bar before crossing. South Inlet registered arrival with no contacts or browser errors. The daytime Integra run on the preceding orchard build included the cider tap, front steps and front door.

On the filtered build extracted from the APK, an Integra started on the gravel approach with 179 m of driving directions remaining. The daylight check included the driver and chase cameras. The driver's side mirror showed the orchard behind the car. The car turned between the fruit rows, followed the gravel track to the visitor sign and parked within 4 cm of the bay target. The turn now submits fewer triangles than the original open field. Software timing remains higher for that isolated view.

## Pine Hills from the road and sidewalk

The first part of Harbor drive now passes layered maples and firs, porch boxes, flowering beds and clipped hedges. The 176 homes on Pine Avenue use their directory numbers on the front and sides of each mailbox. The post and cart have real footprints set back from the public walkway. At 1566 Pine the test driver stepped out of an Integra, turned toward the mailbox and walked up the path. Touch-enabled Chromium showed the front walk at 320 × 568, 568 × 320, 390 × 844, 768 × 1024 and 1366 × 768. No horizontal page overflow or browser error was recorded.

An Integra in daylight and a Sierra in night rain followed the first segment past the signal on Pine and through Vista on Central with active traffic. Both stopped, switched to walking and turned to inspect the fence planting. The first planting build passed all 1,165 tests. The follow-up camera selection passed 176 focused checks. Eight fixed residential views were byte-identical after excluding trees outside both the main view and the mirrors. The driving and walking checks used stepped browser time with selected frames submitted to WebGL.

## Orchard Farm visitor loop

A desktop fast-travel visit showed bare, angular hay cylinders outside the bend. The replacement uses wound straw, twine, distinct cut ends and a flat base set into the actual field surface. Each of the eight house lots keeps the original seven positions and collision envelopes. The shorter growth and narrower shadows at Orchard Farm leave the gravel loop clear. All 66 focused checks passed, including the surface and collision check at each of the 56 rolls.

The signed Android build uses version code 1798662497 and the preceding certificate. All 75 packaged game files, including the 20 vehicle models, matched the web build. A 1366 × 768 desktop Chromium session loaded the unpacked files, started the Integra and used City fast travel to park at Orchard Farm. The visitor stopped the engine, walked to the hay, poured and drank cider, climbed the front steps, opened the farmhouse and returned to the car. The session registered no vehicle contacts or browser errors. The browser used a stepped clock and software WebGL. Android installation, touch response on a device and hardware frame rates remain unverified.

## Central Avenue on foot

The four Pine Hills gateways now have paved approaches, shaded seats, planted beds and drinking fountains. The visitor can reach either landing at sidewalk height and take the 4% ramp to the path. The 16 gated paths along Central and Library share the stone finish. Alternating lights mark the four Central routes.

Using an emulated gamepad, the Integra in daylight and the Sierra in night rain left Pine Hills, stopped for the signal, turned right onto Central and parked by the gate with active traffic. The first runs stopped close to the stripe. Starting the turn earlier let the Integra settle within 1° of parallel. The pickup met the curb on that maneuver. A shallower approach brought it into the bay at about 4° to the curb. Both final runs reached zero speed within 0.33 m of the bay center along the street and recorded zero blocked movements. The game’s curb dimensions and collisions were unchanged. These checks cover the first stop, with the remaining Harbor drive legs still to verify together.

Separate visits started in a parked car beside the Union Sq gateway. In daylight and night rain, the visitor sat down, stood up, walked through the arch, returned to the fountain, opened and stopped the low outlet, used the higher bowl until automatic shutoff and returned to the car. On the daylight walk the active controls fit 320 × 568, 390 × 844, 568 × 320, 844 × 390, 768 × 1024 and 1366 × 768. The splash and valve were rendered twice in Web Audio. Turning the listener reversed the stronger channel. The final six-second isolated render peaked at 0.095 and the remaining signal fell below 0.0001 RMS on both channels.

The Android build uses version code 1798664344. Its signing certificate matches the previous build and all 75 bundled game files match the web build. In a separate desktop visit, City fast travel led to the visitor space at Orchard Farm. The driver walked to the hay, poured and drank cider and opened the farmhouse door. The walking height changed from 2.93 m at parking to 3.57 m on the porch. The full suite passed 1,167 tests. The 43 focused city, crossing and visibility checks passed again after the last changes. All gameplay runs used Chromium, software WebGL and a stepped clock. Phone dimensions, touch and gamepad inputs were emulated. Physical Android performance remains unverified.

### Orchard Farm and Sunflower Walk

The view beyond the hay rolls now includes two beds of sunflowers, a cross path, a timber fence, wheat and a staggered windbreak. The gate stands at 2.93 m in the terrain grid. The sampled high side of the wheat field reaches 6.96 m. A ray cast into the slope agreed with the shared road and walking height after accounting for the recessed soil mesh.

The first build passed 1,167 automated tests. The new field checks cover plant placement, the clear cross path, terrain height, gate travel, the Sierra’s rear overhang and an interrupted close. The field tests passed again after the lighting update. With the desktop Integra, a visitor used the map to arrive at the farm, walked to the field, passed through and closed the gate from either side, walked between the rows, drank cider and opened the house. Separate comparisons isolated the farm at fixed camera positions near the bales, on the porch and over the wheat.

A night walk revealed that the two lanterns lit their own lenses while the sign and gravel stayed dark. A second pass lights the sign, breaks up reflections across wet gravel and adds eight low lamps on the field side of the fence. Both builds passed signature verification against the previous package. All 75 web files in Android build 1798667983 matched the production build output. These checks used Chromium with software WebGL and emulated controls. Installing and running the APK on a physical phone remains unverified.

On the separate gamepad runs, both cars drove in from the South Inlet side of Southport Road and parked beside the garden. The drivers of the Integra in daylight and the Sierra in night rain both walked the cross path and operated the gate from each side. The Sierra's return included a 31.45 second wait for a traffic gap before reaching South Inlet with zero recorded contacts. The final lighting build repeated the wet night approach on foot. The gate opened by touch at 320 × 568 and remained open at 568 × 320. Other checked viewports included 390 × 844, 844 × 390, 768 × 1024 and 1366 × 768.

### Crown Avenue and the farm market

The trees on the blocks around Crown Center now have forked trunks and individual sprays of leaves. Recessed planting beds replace the rows of raised bars. Bay Produce sells the first three orchard crops at cedar sidewalk racks. The cider stand at Orchard Farm uses the same shaped apples.

In the desktop daylight visit the Integra started on Crown Avenue. Its driver switched between chase and driver views, stopped the engine and walked to Bay Produce. After buying an apple for $0.85, the visitor crossed Crown Avenue by Library Street, walked around to the fountain side of a bench, sat down and ate the apple. The bag emptied. A duplicate entrance shortcut visible while choosing fruit prompted a follow-up fix.

### An operating packing house at Orchard Farm

The visitor lane now leads to a timber barn. Six open windows, a ribbed roof with vented cupolas, a loading light, steel tracks and braced doors surround the original footprint. The flatbed beside the door gained a loaded deck, dual rear axles, mirrors, wipers and headlight and wheel details.

The Integra visitor chose Orchard Farm in the City map, stopped the engine and walked down the lane. In desktop Chromium the visitor opened the barn, started and stopped the rollers, took a sample, closed and reopened the doors from inside, walked out with the bag and poured cider. The shadow of each moving apple now follows the roller phase. The night check used the farm model in isolation. It caught glowing cab glass and a dark belt, prompting another lighting pass. It also showed the fixed lamps lighting the doors in their open and closed positions.

The first full test run found one obstruction on the Crown Avenue market pass. Six pedestrian trajectories overlapped planting rims. Moving the beds and their trunks 32 cm away from the curb cleared the paths. All 47 focused tests passed, including the complete simulated crossings and barn obstruction checks. In Chromium with touch emulation, the Sierra visitor bought an apple on a 320 × 568 screen in night rain, then opened the actual store door after moving over to the ramp.

The rainy phone view showed bright prices over nearly black fruit. Bay Produce now lights the cedar and the three racks under the awning. The final approval pass used the files unpacked from version code 1798671334 in Chromium. In a 320 × 568 viewport the visitor used the apple action. At the door the visitor could open the shop again. The earlier mobile pass also covered 390 × 844, 568 × 320, 844 × 390 and 768 × 1024 and reached the terrace in the rain.

All 75 packaged files matched the web build byte for byte. The APK passed alignment and signature checks, and its certificate matched the earlier Sunflowers build. APK verification covered the archive, Android manifest, signing identity and the web game under browser emulation. Physical installation and sustained phone performance remain open.

### Packing house visibility

The full rerun passed all 1,170 tests after correcting the planting setbacks. The subsequent lighting pass passed all 10 farm and market checks. The production entry and world assets for that pass matched the APK. The next visibility pass removed 59,292 triangles from the closed barn approach. Ten focused farm and camera tests passed, including a new test for the first gap between the doors, the side windows, a second camera and a delayed walking camera update.

Android version code 1798671891 includes the camera filter. The web build, TypeScript check, package verification and signing certificate comparison passed. The 75 bundled web files total 46,302,474 bytes, including the 20 vehicle models.

### Orchard Walk from Marina Way

Updated both sides of Southport Road, including a tapered approach, reflective crossing paint, tactile ramps, a stop line on the farm side, night lighting, new plantings, street signs and two working benches. The sign on the private road shows Orchard Farm on the way out and Port Alder on the way home. The crossing layout draws on the [FHWA guide to crosswalk visibility](https://highways.dot.gov/safety/proven-safety-countermeasures/crosswalk-visibility-enhancements), especially the approach lighting.

A Chromium touch run left the car at South Inlet, crossed to the farm, used both benches, returned via the other crossing and got back in. The run included 320 × 568, 568 × 320, 390 × 844, 844 × 390, 768 × 1024 and 1024 × 648 viewports. The road, navigation, crossing and ground checks passed in the 58-test focused run.

Reworked the grass, daisies and wheat from the gravel loop to the ridge. The flag leaves and paired spikelets follow the [University of Minnesota's wheat development illustrations](https://extension.umn.edu/growing-small-grains/spring-wheat-growth-and-development-guide). In four 960 × 540 WebGL views of the isolated farm layer, changing the clock with wind produced motion at the lane, the field edge and the ridge. The same views were pixel-identical with zero wind or a stationary clock. These were browser checks using software rendering.

### A light over the farmhouse steps

Replaced the three block lanterns with shielded metal caps, reeded glass, bronze frames and brass fittings. The two sconces wash the siding and the pendant lights the timber floor. The design follows [DarkSky and IES guidance](https://darksky.org/resources/guides-and-how-tos/lighting-principles/) on warm, downward light. In matched day and night views, the previous sconces went dull at night and the new panes lit up. A second rendering pass caught a break in the light between the wall and the trim. Moving the door casing into the facade and using the door's hinge transform for lighting brought them together.

### Southport round trips and the Android build

The Integra reached the visitor bay in daylight, stopped, and the driver got out, poured and drank cider, opened and closed the front door and came back to the car. The Integra returned to the South Inlet arrival cue. The first rainy Sierra return encountered a turning car after the automated driver interpreted a stopped queue as a gap. The follow-up driver checked every car in the queue and allowed for vehicles that could start moving again. The repeat on the signed build reached both arrival cues and the Sierra stopped near x = 719.54 m on Marina Way. Both completed trips used gamepad input with surrounding traffic and collisions active, without a reset or a change of position through the map. The sample started on Marina Way. It covers the farm connection only.

A separate visit from the porch build's Android bundle started at the visitor bay at night. The driver walked inside, turned the indoor lights off and on and saw the outside pendant remain on from the hall. The driver walked out, shut the door and returned to the car. TypeScript, the web build and all 1,172 tests passed. All 75 bundled files matched the web output, including 20 vehicle models. The signing certificate matched Packing House and the version code increased. The browser used the extracted files. Physical Android installation and frame pacing are still unverified.

### Ridge above the sunflowers

Trial layouts with fewer cross stalks exposed bare soil from the path and broke the rows from above. Kept the crossed rows and spaced 48 smaller groups evenly along each row with slight offsets. Five samples across the base of each of 4,060 groups stayed below the soil, including on the steepest slope. All 12 focused field and visibility tests passed after this change. The wind check passed in all four views. With the clock paused, the rendered ridge matched pixel for pixel.

TypeScript and Vite passed again. Android version code 1798676077 contains all 75 files from this build, including 20 vehicle models. The package checksum is `b0b82da4f4d47ab42f8986c7ab349c6009c467fab0f613a535f97898d29413fc`. The certificate matches the earlier Sunflowers release.

### Walking beyond the gate and finding the visitor loop

The browser walk on `93d8bc8` reached the end of the sunflowers and stopped against a tree at x = 1219.32 m. The tree now stands 5.5 m farther along the row. Its crown, collision, roots and shade all moved together. The path bends from the sunflower aisle to the third pair of wheel marks on the ridge. The field check now follows the middle and both sides of a 1.2 m walking strip every 20 cm from the flowers to the crest.

The Integra used to show a blank dashboard map at visitor parking. The Sierra and Integra now use the same chart of the lane, cross streets, farm driveways, canal and barn. The district covers both sides of the Southport crossing. Chromium displayed South Inlet and Orchard Farm at the house in the Integra, and South Inlet and Orchard Walk in an 844 × 390 Sierra driver view at night in rain. These checks used the files in Android build 1798676569. All 78 focused tests passed, along with TypeScript, Vite and package verification. This build contains 75 files totalling 46,315,795 bytes. The previous signing certificate matches.

In the repeat on the extracted APK the player left the Integra in visitor parking, opened the gate, closed it from inside, crossed between the flowers and walked past the former obstruction to the top of the wheat field. The last 59 m gained 3.80 m in elevation. The continuous walk used no reset or fast travel. In a separate Sierra visit in night rain, choosing Orchard Farm through Directions placed the turquoise route over the gravel approach. The in-car display and the turn prompt agreed on a right turn in 395 m. Both final runs finished without a browser error.

### From the wheat field to the ridge bench

The path at Orchard Farm now ends in a gravel clearing with wildflowers, cedar rails, a timber seat and two lamps. The shade of the trees extends to the end of the path. At the first checkpoint, Chromium walked from visitor parking, used both sides of the field gate, crossed the sunflower beds and climbed the final 59 m of the trail. The rise was 3.80 m. The player sat and stood up in daylight and again after switching to night and rain. A first staged check had approached the fence to the side of the seat. The continuous walk followed the track and reached the seat without any position changes outside normal walking.

The mobile views at 320 × 480, 390 × 844 and 844 × 390 and the tablet at 1,024 × 768 used browser emulation with the files extracted from the signed Android package. These checks used touch for prompts and keyboard movement. The seated daytime view looked back along the track toward the farm and town.

Fixed camera comparisons at the gate then showed large oval marks instead of distinct leaves and a trunk that stopped below the centre of the crown. The apple trees now have forked branches and finer shoots. The tall shelter trees have a different profile without fruit. The first revision showed dark spokes in each crown. Painting the main branches before the outer leaves cleared that repetition. All four wind checks passed after repacking the plant textures.

### Taking a break at Alder Fuel

The Integra drove into the pump lane, stopped at x = −1,048.73 m, turned the engine off and paused a fuel sale. The player then walked through the automatic market doors, took an orange soda, scanned it and paid $2.25. The first attempt to sit down with the drink missed the interaction from a normal walking approach. The repeat visit reached the same spot, sat, drank the soda, stood up and reached the 6 cm park sidewalk through the middle of the pergola.

The full suite passed 1,174 tests before the seating reach adjustment and the foliage pass. The final sources passed 105 focused tests covering the city, fields, crossings, pump driveways, visibility, lighting, highway traffic and Harbor Drive. The test output directory was on temporary storage. The two new garden aisles and all eight sitting positions have collision and approach checks.

The player returned through the garden to the same car and restarted the engine. Android version code 1798679149 passed signature and manifest verification. Its 75 files total 46,327,334 bytes and match the final web build, including all 20 GLB files. The signing certificate matches the earlier Sunflowers build. SHA-256 for the APK is `a7caa01f29b75052d067f3c55c918b047032c47e4a4e1f608c85ff211a4dc819`.

With the gamepad connected, a Sierra on Crown Avenue used directions to Alder Fuel in night rain. It stopped for the junction, turned onto Library Street and then into the pump aisle. The 302.24 m run recorded no collisions and needed no reset. The truck reached x = −1,049.13 m, z = −297.80 m. The pump required engine shutdown. Fuel rose from 72.62 to 75.65 L and stayed there after pausing the sale. This drive used the previous signed package, before the final change to the orchard trees. The two station runs check the Crown Center and Alder Fuel section of Harbor Drive.

After refuelling, the driver got out, operated the Sierra door, sat down in the garden, returned and restarted at the same pump. The emulated gamepad returned to centre and resumed driving input. The driver view refreshed the mirrors in the rain. The run ended with no browser or contact errors.

### Final orchard check

With the game files extracted from version 1798679149 and networking disabled, Chromium left the Integra in the farm visitor bay, walked beside the new tree rows, opened and closed the gate, took the path between the sunflowers and climbed to the ridge. The walk used the same four emulated phone and tablet sizes as the first check. The player sat on the bench, stood up, switched to night rain through the map, sat again and returned to the path. The same vehicle remained at the house. No browser errors were recorded. Physical Android graphics, installation and frame pacing still need a device check.

### From Alder Market to Airport Road

The walk from the Integra at the pump used to end on bare turf beyond the pergola. Both paths now meet the opposite sidewalk, with branches to Library Street, Union Square and a covered seating area. The walking test found the bench from the centre of the pavilion, sat down and stood up at the original position. At the Union Square drinking fountain the player turned on the lower outlet and stopped the stream. The first browser run caught an invalid GLSL overload in the filter for the masonry joints. The corrected shader rendered the same approach in daylight.

After the first fountain stop the player followed the sidewalk beside Airport Road, crossed the park under the pavilion, used the other fountain, went back through the pergola and restarted the same Integra. The browser reported no errors. The walk also exposed a narrow seam in the grass beyond the fountain and a label for a distant café. The grass cuts now land on the same float coordinates as the path. Local walking directions identify the pavilion or the mill brake.

### Testing the windmill from the visitor bay

In touch-emulated Chromium the visitor left the Integra, walked along the gravel and operated the brake. The first walk showed wheat where the new footings would sit. The new field has a clearing beneath the tower and a gap to reach the lever. The remaining farms keep their crop rows.

With the wheel turned aside for braking, the red collar on the rod stayed at pixel row 284.21 between two captures 1.65 simulated seconds apart. After releasing the brake, the same measurement moved from 291.63 to 294.01 over 0.55 simulated seconds. These values measure the vertical centre of the red pixels in the rod area at 844 × 390. The simulation test also follows the wheel and rod angles through braking, restart and strong wind.

The visitor then walked back around the hay rolls, opened the field gate, walked through and closed it. The camera at the sunflower fence can see the tower against the sky, the gap through the wheat, the barn and the house. The Integra was still in the visitor bay.

### Android build 1798681401

The full test run passed 1,178 cases. After the grass and location changes, all 87 focused tests passed. The signed APK is 13,146,979 bytes. Its SHA-256 is `254edb6d29b1d36952d1ae403238e5d5e750143f39d4890635199adeae3b34e1`. The v2 and v3 signatures verified with the same certificate as the Sunflowers release. All 75 game files matched the production build byte for byte, including all 20 GLBs. The Android manifest requests no permissions. Device installation, graphics and frame pacing still need a physical phone.

Chromium loaded the files from this APK offline. In night rain the player left the Sierra at Alder Fuel and followed a garden path to the pavilion. The test tapped the bench, stood up, started and stopped a fountain, then walked to Airport Road at 844 × 390. It returned through the pavilion at 390 × 844, operated the second fountain at 320 × 568, walked back through the garden at 768 × 1024 and restarted the Sierra in landscape. All four sizes used touch emulation. No browser errors were reported.

The separate daylight gamepad run started at the same pump. The Sierra stopped before the sidewalk, turned onto Union Square, followed traffic and stopped again before the right turn onto Harbor Drive. It reached the Harbor Pier route marker after 1,238.66 m without a collision, reset or teleport. The preceding build took 1,238.60 m on the same leg. The test finished in the travel lane. Parking and the subsequent walk were outside this check.

### Checking the gravel loop at desktop size

The first 1280 × 720 walk showed rectangular ends to some of the grass on bare gravel. The blades now fan out from narrower roots. A shorter, irregular band of plants borders the worn tracks. The same positions mark out their contact shadows and patches of soil. After the adjustment, 88 focused tests passed, including a walker's clearance from the turning circle to the brake.

The camera beside the packing house also revealed an older strip of plants over the new border. The mill yard now omits the indices for that strip while the other seven houses retain it. TypeScript, the production build and the same 88 tests passed with the overlapping strip removed.

The resulting Android version is 1798682392. The APK is 13,146,979 bytes with SHA-256 `c494e3555ba594ef8183aa296046261365ac7b7e097e75841b27b81c4f924a1b`. Its v2 and v3 signatures verified, and it uses the existing certificate. The 75 game files total 46,345,965 bytes. All matched the web build. The earlier drive and Market Green walk used version 1798681401.

Offline Chromium loaded the final Android files, walked from the Integra in the visitor bay to the gravel loop and repeated all four daylight camera positions. The new verge leaves a clear gap between the gravel and the lever. The player used the map to change to night rain, approached the tower, stopped the mill and released the brake. No browser errors were recorded. The same brake actions worked with touch emulation on the preceding grass pass.

### Orchard Farm after dark and a walk through Market Green

The return lane rises over 27 cm above the nearest grass channel. Small gravel chips fade at distance. Grass and daisies follow the hollows between the wheel tracks. The new survey covers the turning loop while the farmhouse, packing house and parking pad stay level. At 42 points the sampled road and the rendered triangles agreed within 1 mm after accounting for the existing 90 mm turf offset.

Three shaded lanterns lead from visitor parking toward the field gate and wind pump. The fourth lamp lights the lever and the tower feet. The red handle swings down to set the brake and back up to release it. On the way back, the lamps pick out the straw and the bend in the wet road.

The farm checks used the offline Android game files in Chromium before the final Market Green path adjustment. The Integra walk at 1280 × 720 compared four viewpoints against `f46c46c`, then switched to night rain. A separate touch run at 844 × 390 set and released the brake twice, checked the tower at 390 × 844 and 320 × 568, returned to the bales, opened the sliding field gate, walked through it and closed it. Neither run logged browser errors. These are emulated viewports on software WebGL. See PERFORMANCE.md for matched costs and load times.

Walkers from Airport Road now take a break beside the pavilion compass. They follow both paved approaches and put their umbrellas away under the roof. During the first walk from the Integra, Juno blocked the turn to the drinking fountain. Moving the turns toward the inside of each path leaves the centreline and the walk to each basin clear. A sweep of the full dog walking circuit checks both approaches.

The full suite passed 1,181 tests before the last path adjustment. After adjusting it, TypeScript, the production build and 97 tests covering roads, farm terrain, weather, walking and traffic passed. Android build 1798684105 uses the same signing certificate, verified with v2 and v3 signatures. Its 75 game files, including 20 GLBs, match the web build byte for byte. The APK is 13,151,075 bytes with SHA-256 `03dba001311b4b5c1bd9830be610d8ffff8eaee4a5898588d8dc992a2346fac9`.

### Driving and walking with the files from Android build 1798684105

In offline Chromium, the Sierra started in the farm visitor bay and followed South Inlet directions using an emulated gamepad. It drove between the two lamp posts, climbed onto the return lane, switched from chase to the driver view and back, then followed Orchard Walk down to a full stop at Southport Road. The ride registered no blocked movement. The truck remained within 52 cm of the intended rear axle path. Captures covered 844 × 390, 1024 × 622 and 768 × 1024.

In the separate 960 × 540 daylight walk from the parked Integra, a walker and dog passed the pavilion compass. The player sat on a bench, stood, used both drinking stations, returned through the garden to the same car and started the engine. Both runs finished without browser errors or resets. Each began at a saved parking position. Physical Android performance remains unverified.

## Apple harvest at Orchard Farm

At the visitor bay, the old apples were flat marks in the canopy. The first six trees beside the sunflower gate now have 36 individual apples on lower branches. An illustrated sign and lantern mark the row. There is a worn path from the cider stand, with strips of grass between the roots. The two shade trees by the house have solid trunks and spreading limbs. The mailbox has a carrier flag, handle, hinge and rolled edges. Across the valley, the distant ridges show forest clearings, rock faces and patches of snow.

Offline Chromium ran the game files extracted from Android build 1798686357. In daylight, the player got out of the parked Integra, walked to the first tree, picked an apple, carried it through the garden, sat on the porch, ate the apple, stood and returned to the car. In night rain, the player left the Sierra, picked from the first tree at 320 × 568, continued to the next tree, picked again and returned to the truck. Both visits began with a saved visitor parking position. The runs included 390 × 844, 844 × 390, 768 × 1024, 960 × 540 and 1064 × 638 views. Neither produced a browser error.

TypeScript, the production build and all 1,183 project tests passed. The 13,155,171 byte APK passed alignment and v2 and v3 signature checks with the existing signing identity. All 75 game files, including 20 GLBs, matched the web build. The manifest requests no permissions. These checks cover the package and browser emulation. Physical Android installation, thermal behaviour and frame rates remain unverified.

A second daylight walk tested the visitor gate, the porch, the hall switch in both positions and the front door in both directions. The 1280 × 720 desktop flight check used the same APK files. Starting on final for Port Alder runway 36 with calm wind, the A380 crossed South Inlet at 138 kt, landed with flare assist and stopped at 0 kt. The flight display reported 268 ft/min at touchdown. The five captured frames reported no WebGL or browser errors. The comparison gallery also passed at 320 and 1280 pixels with six pairs and eight individual views.

After those runs, a one-line shader change skipped work beyond each lamp's existing reflection radius. The final build passed TypeScript, Vite, 53 focused tests and a comparison of six renders against the first harvest build. All six PNGs matched byte for byte. Android build 1798687595 passed alignment and v2 and v3 signature checks. The 75 embedded files matched all 46,367,307 bytes of the final web build. Its signing certificate matches the previous release. The field of view and lighting controls are unchanged.

A separate Sierra drive used the earlier production build 607df75, active traffic and a virtual gamepad. In clear daylight it left Pine Hills, passed Crown Center, stopped at Alder Fuel and took on 3.03 L. The driver parked on Harbor Drive, crossed at Library Street, walked to Salt & Fin, spoke to the vendor and crossed back at Union Square. The same truck restarted, merged and climbed to the lodge on Ridge Highway without a reset. The four outward legs measured 8.23 km combined, excluding the walk. The return drive followed Pine Hills directions. This evidence covers daylight on that build. The full route still needs equivalent wet and night passes in both reference vehicles.

## Harbor Drive promenade

The walk from Sailmakers Hall to the river now has sloped stone paving, a blue wave border, street trees and illustrated signs to Harbor Pier. The 27 cedar benches face the water. A visitor can approach a seat, sit down and stand back up on the same side. A planting bed originally blocked one approach at Union Square. Moving that seat across its lamp cleared the route. The pier lanterns on both sides of each passenger pier now throw moving streaks of light onto the bay.

In the first promenade build, a daytime visit started from the library-side parking bay in the Sierra. After checking the driver view, the player stopped the engine, left the truck, crossed Library Street, sat down using a 320 × 568 touch viewport and checked the view at 768 × 1024 and 1064 × 638. After standing up, the player walked under the pier sign to Salt & Fin, ordered chowder and used **Back to car** to restart the Sierra.

The final code passed TypeScript, the production build and all 1,186 tests. Android build 1798689622 passed alignment and v2 and v3 signature verification with the same signing identity as Apple Harvest. All 75 bundled game files matched the web build, including 20 GLBs. The 13,159,267 byte APK requests no permissions. Phone sizes and touch used Chromium emulation. Installation on a physical device remains untested.

In an offline Chromium run using the extracted APK, the Integra started at the same bay in night rain. The driver switched cameras, stopped the engine, walked to the Library Street crossing and took the first seat toward Harbor Pier. The 320 × 568 touch interaction, seated tablet view, return to the approach and lantern reflections in rain, clear darkness and fog all worked. The player walked to the pier, used **Back to car** and restarted the Integra. The separate route drive starts at Pine Hills on the prior release.

## Harbor Drive return and rain

An earlier Sierra drive in daylight on 607df75 and a night drive in rain with the Integra on a76a18c completed the route before the promenade changes. The Integra followed the game’s navigation from Pine Hills through Crown Center, took on 3.03 litres at Alder Fuel and parked by the library. The player crossed Library Street, ordered chowder, walked back across Union Square, restarted the same car, drove up Ridge Highway, turned in the lodge entrance and returned to Pine Hills. The five tracked driving legs totalled 9.57 km. The local parking and lodge manoeuvres fall outside that sum. There were no resets, changes of location or blocked movement events on the driving legs. Chromium used a virtual gamepad with live traffic and normal collision handling. Intermediate frames between captures ran without GPU presentation.

The 1280 × 720 desktop pass on Android build 1798689622 used Chromium with touch disabled. One run captured both driving cameras in the Sierra. A separate run used F to get out, keyboard movement to cross Library Street and mouse clicks to sit down and stand up. The player returned to the truck with F and restarted it.

### Ridge Highway in rain

The overnight Integra run exposed two white patches beside the wheels on unlit pavement. The mist now takes its color from the sky, local streetlights and the car’s own lamps. A repeat run in Chromium covered rolling, braking, daytime rain and coming to rest. The type check and 49 focused tests passed. Signed Android build 1798690739 includes the promenade and this correction. All 75 bundled files matched the web build and the signing certificate matched Apple Harvest. Physical Android testing remains open.

### Ridge Highway from Westview

Rebuilt the shoulders, pavement, firs, undergrowth and granite between Port Alder and the pass. The forest keeps 5,250 trees in 48 stands. The terrain now receives contact shading at the base of trunks and rocks and soft, directional daylight shade across the road.

Captured matching chase, driver and walking views in Chromium at the Westview end of the highway. The daytime Integra comparison starts from the same saved pose on b548192 and build 1798692099. Starting, changing cameras, exiting and walking used the game controls. Portrait and landscape phone sizes used touch emulation. Android package verification covered the signature, alignment, manifest and all 75 game files including 20 GLBs.

The Sierra repeated the Westview camera and walking checks after dark. The Integra repeated them in night rain. Matched shots show the wipers mid-sweep, two red reflections behind the car and the boundary of the painted median in the headlights. The forest checkpoint passed all 1,188 tests. The public entry, world and rain files at 92e7afe matched the local production build byte for byte.

### Stopping before Forest Road 8

Added a pull-off past the Cedar Pass island with reflective parking signage, a framed trail map, a slatted bench, a split rail and wildflowers. The guide traces the gravel route to Eagle Lookout via Alder Creek and Pine Camp. It lights up at night. Loose gravel breaks up the straight transition from pavement to the ruts.

In Chromium, the Sierra started on the apron at road station 4499, advanced under engine power and braked inside the new bay. The saved starting position was identical on builds 1798692099 and 1798693091. The driver shut down, walked around the tailgate, used the guide, sat down at 320 × 568, looked uphill at 768 × 1024, stood up, walked back to the truck and restarted. There were no blocked travel events. A 390 × 844 capture showed the sides of the map outside the portrait frame.

Build 1798693816 repeated the walk from the parked Sierra. The guide now fits at both 320 × 568 and 390 × 844 when viewed from the same point, about 1.8 m from the map. The reply gives the one-vehicle bridge restriction. The player looked back toward the trail, sat and stood at the bench, returned to the car and restarted. Checks used touch emulation and keyboard movement with a controlled clock. The browser rendered selected frames on llvmpipe. The signed 13,167,459 byte Android package retained the previous certificate and passed alignment, v2 and v3 verification. Its 75 bundled game files matched the web build. Installation and sustained play on physical Android hardware remain untested.

A separate daytime run used the Sierra and an emulated gamepad in build 1798693091 with live traffic. An early attempt held an input during connection and left the pad waiting for neutral. A second attempt missed the connect button. The completed run verified active input before setting off. It followed Library Street for 426 m through Westview and up Ridge Highway, covered 138 m in the turn near Alder Heights, then followed directions for 1,347 m via Meadow Road and Union Square. It reached Pine Hills at zero speed and shut down with no blocked travel, reset, teleport or browser error. This covers the 1.91 km highway and return segment. The Pine Hills arrival cue appeared in the travel lane beside an occupied taxi bay.

TypeScript, the production build and all 1,189 tests passed on the portrait correction. The test suite includes the bay clearance, on-foot access, lamp response, both road approaches and lens coverage at four aspect ratios.

### Returning to Pine Hills

A standalone Pine Hills trip now ends in a signed space upstream of a taxi stand. Both rows remain accessible from the right travel lane. Harbor drive keeps the through route. A gabled shelter, lamps, cedar seat and flower beds frame the waiting area. The sidewalk circuit check found that the first planter ends crowded a dog on its inside path. Shortening the beds kept the path clear at full lead extension.

Restored the same starting positions in 74596a3 and Android build 1798695141. At the Sierra's first matched chase view the instruction changed from **Arrive 46 m** to **Park right 31 m**. An intentional stop beside the taxi ranks no longer completed the route in the through lane. The Integra repeated the approach in night rain. Matching driver and walking frames cover the lane, the new waiting area and the light under the canopy.

A separate daytime run started the Sierra on Union Square at (−1108.15, 468). Using an emulated gamepad with active traffic, the truck waited on red, turned left and stopped at (−1163.22, 393.39). The body centre was within 9 cm of the middle of the stall. Shut down, stepped onto the adjacent sidewalk, used the bench, stood, returned to the cab and restarted Harbor drive toward Crown Center. The run had no blocked travel or browser errors. Captures included 320 × 568 at the bench, 390 × 844 on foot, 844 × 390 driving, 768 × 1024 seated and wider views up to 1280 × 720.

### Orchard Farm workshop

Compared the closed equipment shed on 74596a3 with the working bay on Android build 1798695982. The test started with the Sierra at (1156, −1029.189) in the yard, switched between chase and driver, walked to the shutter, opened it and walked to the tool wall. Both switch positions changed the light on the vise and wall. Looking back through the opening showed the farmhouse and truck.

Started the engine and pulled forward to x = 1136.49, leaving the tail in the opening. Shut down, stepped out and tried to close the shutter. It stayed up and the prompt read **Move clear of the shutter first.** Restarted and drove in with no blocked travel or browser errors. The first run released the brake before changing cameras and missed the stationary threshold because the idling Sierra crept at 0.080 m/s. The driver image shows the farmyard in the mirrors and **FARM WORKSHOP** on the dash.

### Pine Avenue in the dark

The Integra repeated the Sierra's Union Square approach in night rain. It waited at the signal, turned left, pulled into the visitor row and stopped at (−1162.62, 393.41). After the walk and the bench stop, Harbor drive resumed at 2/5 toward Crown Center. The opposite approach used the final Android build in clear night weather. A second Integra run started at (−1203, 401.85), stopped in the southbound space at (−1178.65, 406.59), shut down, walked, returned to the car and restarted toward Crown Center. Neither run recorded blocked travel or browser errors. These are individual return legs. The full fuel, pier, highway and home trip in one session with each car remains open.

The Android 1798696358 build passed TypeScript, the Vite production build and all 1,192 tests. The signed APK is 13,179,747 bytes. Its signing certificate matches Harbor Walk. Alignment, v2 and v3 signatures, the permission-free manifest and all 75 bundled files, including 20 GLBs, passed verification. Browser runs used the files extracted from the APK with the network disabled. These checks used Chromium software WebGL, touch emulation, a controlled clock and rendered checkpoints. Installation, frame rates and thermal behaviour on an Android phone remain unverified.

At night in rain, repeated the workshop visit with the Sierra on this build, including both light settings and another rejected close over the tailgate. The truck stopped inside at (1128.263, −1029.189). Set the parking brake and changed to Driver. Speed stayed at zero and the position held through shutdown with no blocked travel or browser errors. The yard comparison shows the two graphics settings at the same position, in the same weather, using the same APK.

### Deployment status · 2026-12-31 UTC

Both branches received 4e9d500. The Vercel production status at 06:08:14 UTC on December 31 reported a deployment rate limit and requested a retry in 24 hours. The public city still served `index-Bwo4NNex.js` during verification. The tested 4e9d500 build uses `index-JdBJR1-i.js`. Keep subsequent work on the development branch during the hosting cooldown. Check the hosting status before the next production promotion, no earlier than January 1 at 06:08:14 UTC. Compare the live entry and world, navigation and rain files against that release.

### Workshop rendering follow-up

Enabled back-face culling on the workshop's closed parts, added the inner gable faces and moved the shell ahead of the workbench in the opaque pass. A matched comparison covered 14 views, including both windows, the tool wall and the underside of the roof. Build 1798697387 repeated the daylight approach from the yard, both switch actions, the blocked close over the Sierra's tailgate and the drive inside. It held at x = 1128.317 through the camera change and shutdown with zero speed, zero blocked travel events and no browser errors. The signed update has the same certificate, 75 verified game files and no Android permissions. Its APK SHA-256 is `0ac4cd8084be62c1350159ea29ac8cc0c97381ffd7782d2f843613c44cdb1679`.

TypeScript, the production build and all 1,192 tests passed again on the culling update.

### Parking at Harbor Pier

After the last taxi box on Harbor Drive the Sierra requested a 646 m loop, even with open curb space ahead. From the same position, the first Android candidate showed **Park right 20 m** and the dash traced the short approach. At x = −1036.36, z = −1433.42 the old route still showed 624 m. The new route showed **Arrived**.

The player stepped out on the shop sidewalk, read the guide beside Maple Place, used the bench, stood and walked to the library door. At 320 × 568, standing a little over a metre from the chart cropped the edges. Extended the reading distance to 3.35 m for people facing the panel while keeping the sidewalk free of prompts for passersby.

### Over the rise at Orchard Farm

Compared the bare ground beyond the workshop on df62c30 with the new hay meadow. A cedar fence now frames the opening to a pair of worn tractor tracks. The driver can see the ground fall away behind the hay rolls, cross through the shelterbelt and climb out of the hollow. The folded shutter keeps its individual ribs close up. Twelve moving-camera samples of the work bay showed no bright horizontal steps above 16 in the measured patch.

The first offline Sierra drive used the game files bundled in Android build 1798699256. Started at (1151, −1032.19) with the engine off. Switched to the driver's seat, returned to chase, started the engine and followed the tracks. The truck crossed the first crest at 3.76 m above datum, up from 2.93 m at the apron. It passed between the trees and reached z = −988.55 with zero blocked movement events or browser errors. It crept at 0.09 m/s on the far slope after releasing the pedal. The first attempt ended before walking.

All 1,195 tests passed before terrain culling. With culling enabled, TypeScript, the production build and the 76 field, highland and geometry checks passed. The eleven isolated farm views matched pixel for pixel before and after culling. Android build 1798700055 passed signature, signing identity, alignment, manifest and offline payload checks, including all 20 GLB models. No physical Android results yet.

### Service tracks and lights on Harbor Drive

The Sierra's in-cab map showed a gap between the workshop and packing house, even with the pickup pointing down the tractor lane. Captured the navigation canvas at the apron, visitor parking, workshop door and both sides of the shelterbelt in the Sierra and Integra. A narrower service road now separates it from the visitor loop. The field side shows the break in each fence and hedge, the last row of hay and the way back to both doors.

The night rain drive at Harbor Pier used an Integra in offline Chromium. With the same start as the earlier build, the suggested 646 m loop was replaced with **Park right 19 m**. The Integra reached **Arrived** at (−1036.35, −1433.46), stopped beside Maple Place and stepped out onto the shop sidewalk.

The parked Integra driver walked to the lit guide, read it on an emulated 320 × 568 phone, used the bench at 768 × 1024, reached the library entrance and returned to restart the car. The chart's landmarks fit the narrow view. The interaction panel still overlaps part of its lower caption. The run ended with zero blocked movements and no reported browser errors.

A second daylight Sierra run used the files from build 1798700055. The pickup started at the workshop, crossed both openings and stopped on the far bank at (1151, −988.54). Held the service brake, set the parking brake, released the pedal and shut down. The pickup held at zero speed on a 13.8° incline. Walked back through the windbreak in landscape and portrait. The complete run logged no blocked travel or browser errors. All 1,195 tests passed at 715b8a9.

At the fence, a shallow sightline over the crest produced dark pixels on a distant ridge. Testing one texture at a time isolated the contribution of the close yard material outside its coverage. Repeating with the surrounding airfield grass gave the same result. The fix leaves the aerial colour untouched outside the yard.

### Android build 1798701294

The package includes the updated cab chart and walking location, plus the distant terrain fix. Verified the archive alignment and v2 and v3 signatures. The signing identity matches the earlier Harbor Walk APK. The manifest requests no permissions. All 75 packaged game files match the production build, including the 20 GLBs. The 13,183,843-byte APK has SHA-256 `bfccb8b4dba01cbc20bb8d40d75927fc24b7e1688bbdc2cde9d9e1d299a9937e`.

Loaded the bundled game offline at the workshop apron. The rendered Sierra dash shows the tractor track in line with the gate. On foot, walked up the track through the fence and saw **Orchard Farm · Hay meadow**. Turned back toward the service buildings in the desktop view, then returned to the same parked truck. The cab and walking checks logged no page errors.

### Continuous daylight circuit in the Sierra

A separate Chromium run used the earlier df62c30 game files throughout with traffic enabled. Started from one saved position on Pine Avenue, selected Harbor drive and used an emulated gamepad, a controlled clock and sampled WebGL frames. The five measured legs totalled 9,538 m, excluding the individual parking maneuvers and the turn at the lodge. No fast travel, resets, blocked-travel events or reported collisions occurred after the start.

- Reached Crown Center and continued to Alder Fuel. The pump required engine shutdown. Fuel rose from 72.35 to 75.38 L before stopping delivery. Stepped out, opened and closed the vehicle door, got back in and restarted.
- Parked by Harbor Pier, crossed Library Street, tried the chowder at Salt & Fin and returned across Union Square. Walked back to the vehicle to resume the route.
- Joined Ridge Highway, stopped at z = 1576.08 and turned around by the lodge. Selected Pine Hills for the return trip. The route changed to **Park right 48 m** after the final turn and **Arrived** at (−1163.22, 393.39). Stopped the engine.

The full return is evidence for the daylight Sierra run. The Integra rain arrival and the two newer APK field checks above cover separate portions of the route.

TypeScript, Vite and all 1,195 simulator tests passed on the source for build 1798701294. Verified the 50-view comparison gallery, including its 19 paired views, on 320 px and 1280 px emulated screens.

## Alder Heights · 2026-12-31

The last wooded stretch of Ridge Highway now runs up to the residential entrances. Two uneven banks carry firs, rock and flowering ground cover. A stone and timber sign marks the neighborhood. The entrance and the driveway signs remain visible from the uphill lane. A walker can read the distance to Juniper Lodge at the sign. See the WSDOT reference in ARCHITECTURE.md.

Checked the approach from the cab, in chase view and at 320 px in Chromium, then walked to the sign. The first return test kept the brake axis engaged after getting back into the truck. The game required a neutral controller before resuming. That run verifies the walk only. All 63 farm and highland tests passed together, including sight lines, collision clearance, mirrored visibility and camera reversal. Six matched renders confirmed that skipping hidden terrain retained the image.

## Orchard Farm hay cut · 2026-12-31

Ten windrows follow the bend in the cut. The gate, grass centre, alternating tread, raised hay and in-car map share dimensions. A second pass adds pressure and folded stems where the player actually drives. The rear axle leaves a different track on cars with a narrower rear track.

The first build passed 1,196 tests and a Sierra drive to the far slope. The second passed TypeScript, 63 focused tests and Android verification. With the second bundle opened in offline Chromium, the Sierra drove from the yard through the fence and shelterbelt to the far rise. It covered 57.50 m, rose from 2.93 to 5.91 m and stopped with the parking brake set. The travel monitor recorded zero blocked moves. The field and controls were emulated at 844 × 390.

## Kitchen garden · 2026-12-31

The blank extension at the back of the house now has two climbing gardens, framed ends, vents, shutters, window boxes, drain hardware and a rain barrel. The corner board covers the full joint at the end of the siding. A second close view caught a gap where the base of a raised bed met the grass. The timber now meets the ground along its full length.

In offline Chromium an Integra driver walked around the end of the house, turned toward the barrel and opened the tap. Closing it manually stopped the stream. After the next full cycle the display read 86 L, down from 96 L across both uses. The portrait and landscape prompts stayed reachable. The farm checks passed for all eight houses, including both orientations, a dry pour and replenishment by rain.

### Drive and walk beyond the tractor lane

The first integrated pass showed a difference between the test camera and a real drive. Traffic consumed the frame interval in 50 ms steps, leaving zero for the grass. Keeping its own time budget for traffic lets the wheels update once over the full frame. Replayed in the signed 1798704549 bundle from the workshop gate, using the Sierra with keyboard input. The truck travelled 57.66 m from the gravel apron, stopped at 5.91 m on the far slope and parked without a blocked move. After shutdown the player walked back over both tracks. The rows remained folded where the tires had passed.

The control test at Alder Heights also passed on a second drive. Walked to the sign, returned to the truck, centred the controller before restarting, then drove 139.12 m through the turnaround and stopped facing downhill. The drive reported no blocked movement. The result covers this section of Highway 8.

### The left turn at Runway Overlook

A rainy Integra drive stopped 328 m into the trip. A driver turning left from Birch Lane risked cutting across the nose of the waiting Integra, and both drivers waited indefinitely. Replaying the recorded position with the previous arc kept the turning car on lane 563. With the later, tighter arc it reached lane 1278 without touching either the Integra or the Sierra in the same position. All 28 road surface checks passed.

Started a new continuous drive in Chromium using the packaged game from build 1798704841. In rain at night the Integra stopped on Central, turned left and passed Runway Overlook under its own power. The game reported 4.1 m/s after the turn and continued giving directions toward Crown Center.

The full suite found an old assumption in the steering check. Seven metres before the junction the first car was now correctly going straight. The old test failed before it examined the wheels. It now places the car at 45 degrees of its turn, using the actual lead and radius. The same curvature, front steering, rear tracking and distant silhouette assertions passed at that position.

### Red alders beside the tractor lane

At walking height the several metres of trunk under the nearest tree resolved into three flat strips. The new tree has a solid trunk, a root flare, forks and separate shoots. The first set of roots looked oversized. Reduced the flare, carried the bark continuously up the trunk and brought the unmown fringe up around the roots. Gave the uneven hedge its own clumps of grass and added a matching ground shadow for each shrub.

Matched the views across the field, along the house, through the gate, at the base of the tree and from above. The tractor path still runs between the same two trunks. The collision centres, driveable ground and approach to the workshop are unchanged.

Replayed the Sierra drive in the game packaged for Android 1798706107 using Chromium and keyboard input. The truck cleared the gate and the trees, covered 57.63 m and rose from 2.93 to 5.91 m with no blocked travel. Parked, turned off the engine and walked back. The pressure and fold maps retained 4,942 and 8,662 affected texels respectively through the walk and the following screen rotations. Checked the walk at 844 × 390, 390 × 844, 320 × 568, 1152 × 693 and 1024 × 768 in the browser. TypeScript and all 1,200 tests passed.

### Continuous night circuit in the Integra in rain

The run that cleared Birch in Android bundle 1798704841 continued all the way home. Chromium used the packaged game files, live traffic, emulated controls and sampled WebGL frames. The five driving legs totalled 9,531 m, excluding parking and the turnaround. After the initial position on Pine Avenue the driver used no fast travel or resets. The run reported no blocked moves, vehicle contacts or browser errors.

- Drove 2,165 m to Crown Center and 302 m to the pump. Shut down at Alder Fuel and raised the fuel level from 37.37 L to 40.41 L. The metered difference was 3.03 L before rounding.
- Drove 1,238 m to the pier approach. Parked beside Maple Place, crossed the street and ordered chowder at Salt & Fin. Walked back via Union Square and restarted in the same space.
- Followed the route for 4,524 m to the incline at Alder Heights. Made a 136 m turnaround, selected Pine Hills and drove the last 1,302 m. Parked in the visitor bay near the taxi stand. The directions showed Arrived and the engine shut down.

The daylight Sierra and rainy Integra comparison covers two combinations of vehicle and weather. Both used browser emulation. The subsequent farm tree revision was checked separately in build 1798706107.

### From the workshop to the kitchen garden

The daylight walk from the Integra showed a flat strip of lawn with no visible approach to the barrel. The new path runs from the workshop side of the house around the trellis to the tap. The stones share a bed of gravel, a low flower border and four hooded lights. The top of each stone follows the terrain. A collision and height check found a 78 mm rise near the barrel at Orchard Farm. The corrected mesh passed a ray check on all 30 courses. Both sides of the walk stay open at all eight houses.

On the return from Ridge Highway, the fronts of 24 homes along Meadow Road now have branched trees, numbered mailboxes and planted borders. Sixteen have stone iris beds. The others have clipped hedges. The first close inspection showed dark streaks where the camera saw a leaf spray edge-on. The revised foliage cutout removed the streaks in the comparison from the first walk past Library. The update retains the nearby doors, driveways, garages and parking positions.

Build 1798708778 contains the farm path and gardens. It predates the new road crossings and driveway ramps.

All 1,200 tests passed for this checkpoint. The packaged walk from the parked Integra reached the herb bed at 3.008 m from the 2.926 m yard. Started a pour, closed the tap, then opened it again. Chromium rendered 320 × 568 portrait, 844 × 390 landscape, 1024 × 768 tablet and 1280 × 720 desktop-sized views. The Sierra comparison on Meadow includes the cab and rear camera. These were emulated viewports.

## Meadow Road at Library Street

In daylight the Sierra parked beside the blue door. At night in rain the Integra stopped at the same curb. Both visits included walking under the maple, reaching the front walk, returning to the car, starting the engine, driving another 12–13 m, parking and shutting down. Neither recorded blocked travel. The walk turned up two problems on the opposite side of the street. The curbs ran across the driveways and several stop signs stood in front of the garage doors.

Build 1798709713 lowers the curb at 24 garages. The first 60 cm of the entrance climbs 6 cm, the next 1.23 m stays level for people walking along the block and the last 67 cm rises to meet the driveway. The three affected signs now stand upstream. The junctions at Central, Union and Library have paired curb ramps, zebra crossings on the priority streets, warning signs and lights on the approach side.

All 1,201 tests passed, including comparisons of the rendered driveway triangles with the ground sampled by the tires. The obstruction check covered both sides of every entrance. The daylight walk started at the parked Sierra on the Library approach.

The first chase view showed a lamp pole partly hiding the stop sign from the curb lane. The six Meadow stop signs and street blades now clamp to their approach lights. All 70 checks for crossings, neighborhood streets and road surfaces passed after this change, including the shared mounting and driveway clearances.

## Flower borders at Orchard Farm

The grass beside the white pickets used to form a straight green wall at walking height. The blades now fan out from a narrow root with individual seed heads and pale or violet flowers. The same roots determine where the soil darkens. The porch, fence, field and garden path were checked from the same cameras, with an additional wet night view at the lanterns.

All 1,202 tests passed on the planting build before the lamp mounting change. In Chromium using the files from Android build 1798710603, the walker left the Integra, followed the path up to the kitchen, started watering, closed the tap early, then reopened it for a full pour. The action returned to **Water herbs** and the player returned to the same parked car. No blocked travel or browser errors were recorded.

## Orchard Farm and Meadow Road verification · 973a36a

The package from the final lamp change is Android build 1798711280. Signature checks passed for v2 and v3. The certificate matched the previous build, all 75 files matched the web build and the manifest requested no permissions. Chromium ran the game files offline with touch emulation and selected WebGL frames. No physical phone was used.

On the phone-sized screen, opening **Driving controls**, choosing **High** and then walking back to the trellis doubled the width and height of the 3D buffer. The two settings drew identical triangle counts. See the matched measurements in [Performance](PERFORMANCE.md#phone-resolution-at-the-trellis).

The final Sierra chase and cab views showed the complete octagon. The player walked across the first driveway, down a ramp, across Meadow Road in active traffic and up the other ramp. Recorded heights were 6 cm on both sidewalks, 3.0 cm partway down the first ramp and 3.6 cm partway up the other. The road feed gives a pedestrian standing on level asphalt a 2 cm display offset. The player returned to the Sierra, drove 6.7 m, parked, selected **Night** and **Rain** on the map and walked back to the lit crossing. No blocked travel or browser errors were recorded.

## From the garden gate to the first apple · 2026-12-31

A stationary phone walker in Auto can regain finer detail after the display has fallen to one pixel per CSS pixel. In the 320 × 568 touch test, the trellis gained 2.25 times the rendered pixels, relinquished them on the first turn and backed off under sustained slow frames. The test used a controlled clock. See [Performance](PERFORMANCE.md#auto-while-looking-at-the-trellis) for the limits.

At Orchard Farm the visitor can now follow a flower border through a lantern-lit arbor from the stone apron to the first apple. The two counter lights illuminate labeled Orin and Honeycrisp crates. A lever on the oak barrel opens and closes as cider runs from the nozzle to the rising surface in the cup.

Android build 1798713564 passed v2 and v3 signature checks with the same certificate as the earlier releases. All 75 web files matched, including 20 vehicle models. The manifest requests no permissions. Offline touch Chromium ran the extracted game starting with the Integra in the visitor space. The walker reached the counter, poured and drank cider, walked through the arbor and picked an apple. The run included landscape at 844 × 390, tablet at 1024 × 768, desktop at 1280 × 720 and portrait at 320 × 568. Physical Android installation, frame pacing and thermal behavior remain unverified.

The full suite passed 1,205 tests. After removing the hidden hoop caps, 30 tests covering the fields, navigation and display resolution passed along with the type check and production build.

## Camera visibility at the orchard · 2026-12-31

In build 1798713564 the Sierra visit began at night in the rain. The driver watched the wipers and mirrors, got out at the visitor space, ordered and drank cider, picked the first apple and returned to the truck. The offline Chromium run ended with no blocked moves or browser errors.

In build 1798714876 the farm skips unseen parts of the stand, walls and furnishings, planting and trim. Pixel comparisons of 24 fixed views against `c754f13` showed identical RGB output on the test renderer. See [the camera measurements](PERFORMANCE.md#orchard-farm-camera-visibility). With the complete game in the same parked Integra view, triangles went from 1,376,982 to 1,329,431 at 338 draws. Type checking, the web build, 21 field and resolution tests and the package checks passed. The original and updated captures ran with touch emulation on Linux. The new package uses the same signing certificate and includes all 75 files offline.

### Walking back to the Sierra · build 1798714876

All 1,205 tests passed on the committed visibility changes. Replayed the Integra visit in daylight, beginning at the parked car, using the counter and picking the first apple. That run used **Back to car** from the tree. A separate run selected **High** in the driving controls at 320 × 568 in night rain. The walker left the Sierra, passed the gate, poured and sipped cider, picked an apple, turned around and walked back through the arbor and along the flagstones. The **Driver door** prompt appeared within 14 cm of the spot where the walker started. Only then did the test use **Back to car**. Neither run reported a blocked move or browser error. These checks used the offline Android game files in Chromium.

### Sierra in clear darkness · Harbor Drive

The first night run reached the pier and then stopped partway into a left turn with a turning car beside the Sierra. The browser controller had a time limit on its cross-traffic check. For the repeat the test driver kept yielding on that left turn until the junction was clear and checked both ends of an approaching lane. The game retained its ordinary traffic and collision behavior. A successful repeat does not prove that every queue can clear itself.

Chromium ran build 1798714876 offline in one session from a saved start in Pine Hills. Traffic stayed active. Emulated gamepad, touch and walking controls drove the game with a stepped clock and sampled WebGL frames. The measured driving legs totaled 9,538 m, excluding parking and the turnaround.

- Reached Crown Center in 2,168 m and Alder Fuel after another 302 m. Shut down and took on 3.03 L, from 72.370 to 75.404 L.
- Continued 1,239 m to the pier approach. Parked, walked across Library Street, ordered chowder at Salt & Fin and returned via Union Square. Restarted in the same space.
- Traveled 4,526 m to the stop uphill from the merge. Made the 138 m turnaround and chose Pine Hills on the map. After another 1,303 m the parking cue appeared. The Sierra stopped in the visitor space at (−1163.22, 393.39) with **Arrived** showing, then the engine was switched off.

No reset, fast travel, blocked movement or reported collision occurred after starting the successful drive. No browser errors were reported. Earlier daylight Sierra and rainy Integra drives used different builds. Each vehicle still needs the remaining combinations of light and weather, plus checks on physical Android hardware.

## Orchard picnic · 2026-12-31

The picking row now has leafy fruiting spurs. The individual low apples keep their colour and size as the walker gathers them into a wooden basket. A new picnic spot between the path and pickets faces the packing house on one side and the trees on the other. Both benches use the usual seat and picnic controls.

In Chromium, a walk in daylight from the parked Integra in the intermediate build 1798719314 reached the cider tap, the picking row and both benches. The walker picked two apples, ate one, stood at both original approach points and walked back to the car. No blocked movement or browser error was reported. The run covered 844 × 390, 1024 × 768 and 1280 × 720 CSS pixels using touch emulation and keyboard movement.

Build 1798720288 adds shelter under the parasol, striped awning and farmhouse porch, falling drops and splashes from the fabric edges, and a quieter rain mix under cover. A comparison of the static barn and workshop equipment is recorded in [Windows at Orchard Farm](PERFORMANCE.md#windows-at-orchard-farm). The Vite build and type check passed. Android signature schemes v2 and v3 verified against the existing signing certificate, and all 75 bundled files including 20 GLBs matched the web build. The manifest requests no permissions.

### Sitting under the parasol

All 1,205 tests passed for the first picnic build. Two offline walks then completed with the packaged game in 1798720288. The Integra visitor picked three apples, sat on both sides of the table, ate an apple and walked back to the driver’s door. A Sierra visitor at 320 × 568 in night rain picked an apple, ate it under the parasol and returned within 0.16 m of the starting point. Both returned to the vehicle without blocked moves or browser errors. The portrait test selected High and measured a 640 × 1,048 drawing buffer.

The portrait screenshot exposed two problems. The action covered much of the fruit, and the under-canopy light missed the basket. Build 1798721428 sets the basket on the boards, changes the initial viewing angle, lights the basket and food with the canopy bulbs, and leaves the empty basket in view during the last bite. A small render of the table checked both sides, night, daylight and looking away. The new cut face follows the shoulders of the apple and has a stem, core and two seed chambers.

Both walks passed again in 1798721428. In portrait the whole basket now clears **Eat apple**. The night walk ended 0.15 m from where it began. See [A walk from the visitor bay](PERFORMANCE.md#a-walk-from-the-visitor-bay) for measurements.

Build 1798722372 also handles camera updates when city lighting is absent. All 1,205 tests, TypeScript and the Vite build passed. The Android archive passed v2 and v3 signature checks with the existing signing certificate and requests no permissions. All 75 game files matched the build byte for byte, including the 20 vehicle and aircraft models. Phone tests use Chromium emulation. Physical installation and frame pacing still need a device.

### Harbor Drive in daylight

The separate daylight Integra circuit in build 1798714876 visited Pine Hills, Crown Center, Alder Fuel, Harbor Pier and Ridge Highway. After 8.23 km the scripted driver turned across an oncoming sedan near the lodge. This run counts as an outbound drive only. A replacement run follows the highway to the marked return loop at the pass.

## Climbing roses and farmhouse siding · 2026-12-31

The orchard visits both passed in build 1798722372. The daylight visitor picked three apples and used both benches. The visitor in night rain could see the fruit above the prompt at 320 × 568 and returned to the Sierra within 0.16 m of the starting position. The two runs used game files from the APK in offline Chromium with touch emulation and keyboard movement.

The next inspection found soft circular marks in the rose-covered trellises. The new plants have distinct leaflets, folded highlights and pairs of five-petalled blooms on the same texture sheet. All twelve pairs of fixed farm cameras kept their draw and triangle counts. See [the garden measurements](PERFORMANCE.md#roses-on-the-arbor-and-kitchen-trellis).

At the side of the house a pale stripe appeared and broke up as the camera moved. The plaster end was flush with the red siding. At the front, rear and kitchen corners, flush depth readings fell from 80 of 120 to zero. The smallest measured separation is now 179 mm. All 2,700 sightlines from 0.8 m inside those corners still met the lining before the cladding. A separate set of nine camera pairs checked the corners from the path, the kitchen and both floors of the house. The trim stayed visible and the stray stripe disappeared.

Build 1798723246 includes the planting and wall changes. TypeScript, Vite and the 12 field tests passed. The v2 and v3 signatures verified against the same Android certificate. All 75 game files matched the build, including 20 GLBs. The package requests no permissions.

The daylight walk with the packaged game in 1798723246 started at the parked Integra near the kitchen path. In the 320 × 568 touch viewport the walker followed the stones past the gable to the trellis and retraced the route to within 0.07 m of the starting point. The visitor got back into the Integra without a blocked move or a browser error. This was an offline Chromium test with touch actions and keyboard movement. The Android WebView and physical phone remain unverified.

All 1,206 tests passed. An offline comparison gallery combined the farm captures with a six-second rain sample. Chromium decoded all 39 views and checked the 26 matching pairs, zoom, navigation and audio metadata at 320 × 480 and 1280 × 720.

## Harbor Drive crossing clearances · 2026-12-31

A daylight trip in the Integra left Pine Hills, reached Crown Center, added 3.0 L at Alder Fuel and parked by Harbor Pier. The driver walked to Salt & Fin and back. On the way to Ridge Highway, the car and a pedestrian stopped each other at Library Street. The walker checked only the path straight ahead, with room left on the stripes. A regression test at the recorded position now passes in both directions. The walker waits if the car moves or covers the remaining space.

The warning signs on both sides of Harbor Drive at Union Square and Library Street now share pedestrian detectors. In an offline Chromium replay at Library Street the detector first recorded an approaching pedestrian around 10.56 s. The pedestrian waited behind the curb until about 21.6 s. The amber lamps stayed active through that delay. On this pass the car crossed before the pedestrian reached its lane. This run covers the warning and clearance timing. The stationary encounter is a separate check.

TypeScript and Vite passed along with 38 crossing and harbor tests. Build 1798724878 kept the previous signing certificate and matched all 75 packaged game files. No Android hardware was connected.

## Orchard Farm entrance · 2026-12-31

From the gate, the gaps between the porch pickets were conspicuous. Closer to the house, the walking surface sat 49 mm below the visible step tops. Three new stone treads meet the deck at four uniform 160 mm rises. Twelve ray checks across the width and up the steps agree with the walking heights to within 1 mm.

The front door has a ring pull, kick plate and keyhole. The stiles now meet the rails at the glass without overlapping at the corners. Handrails follow the stairs up to the landing. A woven mat, a shaded wall, narrower picket spacing, terracotta rims, soil and trailing plants complete the approach. The initial plant placement put 80 vertices inside the left stair post. After correcting the direction of the shoots, a triangle check of both detailed planters found zero intersections with the two post shafts.

TypeScript, Vite and all 12 field tests passed. The 13,212,515 byte APK, build 1798726316, passed v2 and v3 signature checks using the previous signing certificate. Its 75 game files, including 20 GLBs, matched the Vite output. It requests no Android permissions.

In the playable city I left the Integra at the farm, walked in from the gate, went up the steps, opened the front door, entered the hall and came back onto the porch to close the door. The browser walk switched between 844 × 390 and 320 × 568 touch emulation. It used the preceding porch build before the final planter adjustments. Seventeen matched views of the finished entrance kept the previous draw counts.

## Farmhouse roof and round vent · 2026-12-31

Looking up from the porch steps on a 320 px wide touchscreen layout exposed two corners of the roof sticking through the trim. A higher viewpoint revealed a strip of fascia above the main roof on both sides of the house. The new porch gable and two dormer caps have fitted valleys and joined peaks. The front gable has a turned casing and five recessed slats. The first version had visible slat ends on the casing, so I reduced their depth. The main trim still starts at 5.96 m and now ends at 6.21 m, safely below the roof at its outer edge.

Seven camera pairs covered the entrance from near and far, underneath both eaves and looking down over the roof. TypeScript and 12 field tests passed, including new checks that the roof covers the fascia on both sides of the house. Android build 1798727442 passed signature and asset checks.

## A queue on Library Street · 2026-12-31

On the daylight drive with the pedestrian clearance change, the Integra covered 3.70 km from Pine Hills through Crown Center and Alder Fuel to the pier. The driver parked by Maple Place, crossed at Library, got chowder at Salt & Fin, returned via Union Square and drove through the right turn at Library Street toward Ridge Highway. This run started before the warning lamps and farmhouse changes.

A separate rainy approach exposed a second issue. A car stopped 23.86 m from the intersection center, behind the stationary Integra, held an early reservation. At 55 simulated seconds the pedestrian was still waiting. In a repeat with the same traffic seed, rain and vehicle positions, the following car gave up its claim and the person left the landing by 13 seconds. The regression test also checks that the following car waits when the Integra leaves and can continue once the visitor is clear.

TypeScript, Vite and all 82 crossing, braking, road surface and street tests passed. Android build 1798727592 includes the farmhouse and the traffic changes. It retained the signing certificate and verified all 75 bundled game files against the web build.

## Integra back at Pine Hills · 2026-12-31

The daylight journey above continued from the Ridge Highway approach to the summit, around the painted median, back down and through the neighborhood. The recorded driving legs totalled 15.84 km, including 6.31 km on the mountain loop. That distance excludes the final parking maneuvers and the walk to the pier. The map showed **Arrived** in the Pine Hills visitor bay. The car stopped 4 cm from the bay centerline and the driver switched off the engine. The automated run recorded no blocked travel events, browser errors, resets or fast travel. This was one uninterrupted Chromium session with emulated touch and gamepad input, using the earlier build with the pedestrian sidestep.

For a separate night test in rain I loaded the game files from signed build 1798727592 in offline Chromium. A pair of frames 50 simulated milliseconds apart showed both warning signs flash together and go dark. On approach the visitor left the curb by 13 s. The Integra stopped at x = −1013.07 m. The visitor stepped 0.55 m to the side around the nose, returned to the middle of the crossing and reached the sidewalk. The driver released the brake and pulled away at 5 mph. A long simulation step had let the first recorder lose its live position feed. Repeating the test in shorter intervals confirmed the full crossing and departure with no blocked travel events or browser errors.

## Ridge Highway from both lanes

Replayed ignition, braking, mirror and chase views and a short acceleration in offline Chromium. The daylight Integra looking down toward downtown and the Sierra climbing in night rain each submitted about 19% fewer driver-view triangles. Compared 844 × 390, 320 × 568, 1024 × 768 and 1280 × 720 frames. No browser errors or blocked travel. This comparison predates the next apple-tree changes.

## Through the orchard on foot · 2026-12-31

Reshaped 91 apple trees along the drive and around the visitor gate. Branches cast shadows over mulch, long grass and mown lanes. Under the picking sign the lantern now catches three slatted wooden boxes, including a full one. The box runners meet the ground within 2 mm and leave over 1.5 m to the center of the path. The crates are scenery. Pick apples from the low branches.

In offline Chromium I opened the game files from Android build 1798730460, starting at a saved visitor space. I left the Integra in daylight, walked through the gate, picked an apple into the basket, continued to the next tree, walked back to the same door and got in. I repeated that walk with the Sierra at night in rain. Both runs ended with the car stationary, no blocked travel and no browser errors. Captures include a 320 px portrait view down the aisle, phone landscape, tablet and desktop sizes. These were emulated browser checks.

TypeScript, Vite and 117 targeted tests passed. The signed APK retained the prior certificate. The v2 and v3 signatures passed verification, and all 75 packaged game files matched the build, including 20 GLB models. Installation, frame pacing and heat on an Android handset still need testing.

## Looking back through the gate · 2026-12-31

On a turn at the sign, the camera used to keep the whole well tower and groups of trees up to 32 m across. Apple trees now use 8 m cells, and individual parts of the fixed tower can leave the view while its lamps still light the path. The turning wheel, brake and rod keep moving independently. All 18 isolated farm images matched the first harvest build exactly. The renderer skipped a median of 5,632 triangles in those views.

Replayed both walks using the game files in Android build 1798731270. The Integra driver and Sierra driver each picked an apple, reached the next tree and walked back to the car without resets, blocked travel or browser errors. Compared full-game shots at 844 × 390 and 320 × 568, plus 1024 × 768 and 1280 × 720 at night. These Chromium runs used emulated touch. TypeScript, Vite, both APK signature checks and the same 117 tests passed, including a tighter turn between two nearby apple trees. The 75 bundled files matched the build and the signing certificate was unchanged.

## From Orchard Farm back to Port Alder · 2026-12-31

The gravel now follows a continuous bend through the first fork. Open shoulders connect the drive and cross lane to the through road. Sloping timber fences, hedges, cut fields, 18 hay rolls and a new ridge replace the buried fence ends and flat horizon. Drivers see a warning from each direction, a stop sign on each side approach and arrows toward town.

At both junctions a separate 564-point probe of tire paths hit a single ground surface throughout. The largest difference from the driving sample was 7.9 mm. The Integra drove down the hill in daylight and the Sierra approached the exit at night in rain. The browser runs had no blocked travel or errors. Matched views cover driver, chase and moving cameras at 320 × 568, 844 × 390, 1024 × 768 and 1280 × 720. A separate comparison covers the field layer from above.

TypeScript, Vite and 145 targeted tests passed. Android build 1798732721 kept the original signing certificate and passed v2 and v3 verification. All 75 game files matched the web build. Tests ran offline in Chromium on the packaged files, with touch emulation and software rendering.

### Two trips through the farm junctions

Drove on the packaged files from build 1798732721 using analog gamepad inputs in Chromium. The Integra approached from the cross lane in daylight, stopped, turned right, followed the bend and turned right again to reach the yard. The Sierra started in the driveway in night rain, stopped, turned left and drove down to the Port Alder sign. The Integra covered about 280 m and the Sierra about 470 m. Both started from saved poses. Each driver came to a full stop, shut off the engine and got out to walk. The controller followed the route without pose changes, collisions flagged by the game or browser errors.

### Looking toward town · 2026-12-31

Buildings now leave the draw in smaller groups when the distant city clips one of the two driving views. Compared ten full-game frames from Android builds 1798732721 and 1798733436. The biggest change came in the rainy Sierra cab, where the combined windshield and mirror count fell by 91,324 triangles. The road, fencing and signs remained visible. Replayed the short moving approaches on the final package without blocked travel or browser errors.

TypeScript, Vite and 155 targeted tests passed. Verified Android v2 and v3 signatures, the existing certificate and all 75 packaged web files. Browser tests covered 320 × 568, 844 × 390, 1024 × 768 and 1280 × 720. The longer two-turn drive and return trip used the previous package. Physical Android testing is still open.

### A lantern at each post · 2026-12-31

Rebuilt the visitor turn off Orchard Walk. The new two-sided boards show the farm on arrival and the way to town on departure. Cedar piers on coursed stone, rose beds and a rural mailbox frame the opening. Warm light falls on the foliage, timber and gravel after dark.

Checked the mailbox opening height against the [USPS installation guide](https://www.usps.com/manage/mailboxes.htm). The 1.09 m shelf is beside a private drive. The hoods and localized warm light follow [DarkSky’s outdoor lighting principles](https://darksky.org/resources/guides-and-how-tos/lighting-principles/).

TypeScript, Vite and all 155 focused tests passed. Verified 75 packaged files, the existing certificate and Android v2 and v3 signatures on build 1798735071. The two browser runs used the packaged web files with an emulated touchscreen. The Integra and Sierra started and accelerated in daylight and night rain respectively. The 320 px portrait, 844 px landscape, tablet and desktop-width views rendered without console or WebGL errors.

With the same build, an emulated gamepad took the Integra from the southbound approach through the bends to the farm drive in daylight. The Sierra left through the gate, stopped at the junction and drove back toward Southport in night rain. Both drivers stopped at the end of the route, shut the engine off and walked. Neither run recorded blocked travel or browser errors. The simulator advanced at controlled intervals with selected frames rendered.

### From the garden to the kitchen · 2026-12-31

The first view through the farmhouse windows now shows the furnished room. A regression test moves between two addresses with opposite orientations and checks the draw on arrival. The kitchen side of the dining room wall now has plaster, paneling and a trimmed doorway where exterior siding was visible. Two oak shelves hold sixteen jars. The clock across the doorway runs on simulation time. A red enamel kettle sits on the range beneath the hood lamp. The [Daltile 3 × 6 in wall tile](https://www.daltile.com/products/wall/retrospace-remix/succulent-green-rectangle-3x6-undulated-glossy) informed the spacing of the original procedural backsplash.

TypeScript, Vite and all 155 focused tests passed. Verified the matching signing certificate, v2 and v3 signatures, 75 bundled files and zero requested Android permissions on build 1798735702.

In a separate offline Chromium run using the bundled game from 1798735702, the driver left the Integra in the visitor bay, walked through the garden, climbed 0.64 m to the porch and opened the door. From the dining room the player entered the kitchen, brewed the house roast, took a sip and looked back at the shelves in 320 × 568 portrait. On the way out the player shut the door and walked back within 6 cm of the starting point before choosing **Back to car**. The same parked Integra returned with the engine off. No browser errors or blocked travel events were recorded. Physical phone testing is still open.

### Seaport Garden · 2026-12-31

The empty corner opposite Maple Place now has paths from both streets, a seat facing the harbor, a planted edge and a sculpture called Salmon Run. The slats, armrests and clear area beside the seat use the [US Access Board bench dimensions](https://www.access-board.gov/ada/chapter/ch09/#903-benches) as a scale reference. [NOAA's Chinook guide](https://www.fisheries.noaa.gov/species/chinook-salmon) informed the body and dark spots on the upper flank and both tail lobes. The planting setbacks draw on [Seattle's street tree guidance](https://streetsillustrated.seattle.gov/design-standards/street-trees/).

The three public parking terraces now use branching, height-adjusted trees and individual flowers in capped planters. Initial renders showed unrelated furniture shadows across the Seaport path. The updated paving places them under the actual bench.

TypeScript, Vite and 83 focused tests passed. In offline Chromium using the game from signed build 1798737621, the Integra drove into the Maple Place visitor bay and stopped. The player crossed Library Street in live traffic, read the plaque, sat down, changed to 320 × 568 portrait and stood up. The return used the other path and the same crossing. After walking back to within 12 cm of the starting point, the player returned to the same parked car and restarted its engine. No browser errors or blocked travel events were recorded. This used emulated controls and timed simulation steps. Physical device testing remains open.

### Street geometry in both cameras · 2026-12-31

A single pavement batch submitted 4,174 sidewalk slabs. The city now checks consecutive runs of large static batches against both lenses. All 1,213 tests, TypeScript, the production build and the Android signing and asset checks passed. In ten camera comparisons on the two garden approaches, total triangles submitted across all passes fell by 4.3% to 10.5%. The detailed planting added one to three draw calls to the totals.

Replayed the Integra in daylight and the Sierra in night rain with the offline game files in Chromium. Both engines started and both cars accelerated without blocked travel or browser errors. Captures include the driver and chase cameras, a 320 × 568 phone, 844 × 390 landscape, 1024 × 768 tablet and 1280 × 720 rolling shots. These use fixed starting positions for repeatable camera measurements. The Library Street pose straddles a painted median. The short comparisons do not count as a complete street drive.

### The bend past Orchard Farm

The gravel shader used to start fading 16 m past the drive. It now keeps the wheel paths visible around the bend and fades before the next farm. The two beds occupy the space behind the fence where the original verge stopped. Their 0.762 m row spacing follows the [NDSU sunflower guide](https://www.ndsu.edu/agriculture/extension/publications/sunflower-production-guide). Mature heads face generally east, informed by [UC Davis observations](https://biology.ucdavis.edu/news/why-sunflowers-face-east).

TypeScript, Vite and 26 targeted field and visibility tests passed after planting. Checked the signing certificate, v2 and v3 signatures, 75 bundled files, 20 vehicle assets and zero requested permissions on Android build 1798738995. In offline Chromium the Integra followed the bend using analog steering, braking and throttle. After stops at the gate and alongside the first bed, the car stopped by the gap between the beds, the driver shut off the engine and got out. The two runs ended 0.1 cm apart. No blocked travel events or browser errors were recorded. These browser runs used a saved start, emulated input, controlled simulation steps and selected WebGL frames. Physical handset testing remains open.

### Orchard Walk visibility and release · 2026-12-31

The field beside the bend now keeps its detail when it appears in the mirror, while the renderer skips sections outside both views. Alpha testing precedes shading on the backs of the flowers. Close flower heads keep their original shape. All 26 focused tests, TypeScript, Vite and the signed APK checks passed for 1798739943. Chromium drove the packaged Integra through the same three stops, switched between chase and driver views, shut down the engine and got out at the opening. There were no blocked travel events or browser errors. The 17 views in the comparison cover 10 isolated scenery pairs and seven pairs from the two packaged games.

GitHub accepted the garden, visibility and roadside planting through `e30ba5b` on dev/mobile-simulator. Vercel reported a 24-hour deployment limit for that preview at 17:54:42 UTC on December 31. The next release window starts January 1, 2027 at 17:54:42 UTC. Four public JavaScript files, including the city entry `index-BwhhaOob.js`, still matched the earlier `d2b3197` release during the check. The optimized Android package has `index-BlMGJpjW.js` and `world-DD_wiJus.js`. Keep the production rollout and site verification pending until the window reopens.

### Hay ridge · 2026-12-31

The field across from the sunflowers had a faint pattern from the air and little depth from the truck. The roadside parcels now have different cuts, stems left by the baler, uncut margins, wheel ruts and a shaded seat. [Penn State Extension](https://extension.psu.edu/timing-second-cutting-grass-hay) informed the roughly 10 cm low cuts. The larger piles are loose straw. The short, spreading form of the oak follows [Oregon State University’s description](https://owic.oregonstate.edu/oregon-white-oak-quercus-garryana) of open-grown Oregon white oak.

Checked 21 field and visibility tests, TypeScript, Vite, the signing certificate, Android manifest and all 75 embedded files on build 1798741211. Replayed the same Sierra climb in the two packaged games using Chromium with analog input. The earlier build stopped on a tree at the far side of the loop. The new planting clears both wheel paths. From the same stop, less than a millimetre apart, the truck rounded the far side with no contact. Initial views of the new crown showed gaps in the trunk. Each section now uses the bark tile along its full length.

### From the sunflower gap to the oak · 2026-12-31

The Sierra and Integra now show the two bends, bales and tree on their moving maps. Cross the gravel opposite the sunflowers, watch the display change from Orchard Walk to Hay Ridge, and follow the ruts to the left as they curve round the crest. The route from the saved sunflower start to the parking spot on the way back measures 143.4 m along the track. It rises 2.84 m above the road, with the steepest short section at about 11%.

Using assets extracted from signed APK 1798741779, replayed the route in Chromium with analog steering, throttle and brake inputs. The Sierra drove in clear daylight and the Integra at night in rain. Both completed all six legs without a contact or reset. Their final parking positions were 4.3 cm apart. Checked low and high beams from the same stop, the farm entrance in the mirrors and the dashboard at the turn. An independent browser canvas check sampled the mapped turn against 3,084 points on the track centre and 345,930 outside it.

Shut the Sierra down, walked the 40 m from the door to the bench, sat, stood, walked back down alongside the pickup and restarted it. A first test walk had led straight into the parked body on the way back. The second walk approached the door from the side and returned within 4 cm of the original walking position. The engine ran at 650 rpm with the brake held. The same run covered 320 × 568, 844 × 390, 1024 × 768 and 1280 × 720. The signed build has the same certificate as Harbor Walk and contains all 75 expected files. Hardware testing remains open.

All 84 focused tests and the full 1,213 tests passed. TypeScript and Vite passed. The offline gallery opened all 33 scenes and 15 matched pairs at widths of 320 and 1280 px. The APK contains the city entry `index-dyyHMdhw.js` and shared world `world-ByiMZ0vz.js`. Check both on the public site after the hosting limit clears.

### The trees around the hay turn · 2026-12-31

At the outside of the bend the Sierra chase camera could see the crossed planes at the bottom of each trunk. The replacement alders have flared roots, pale bark with scars and lichen, and forked limbs. Young cedars occupy the shorter planting sites. Bushes, moss, fallen leaves and sword ferns cover the strip beneath the trees. The roots and the undergrowth follow the slope and the existing tractor paths stay open.

The bark and branch forms draw on Oregon State's [red alder](https://landscapeplants.oregonstate.edu/plants/alnus-rubra) and [western red cedar](https://landscapeplants.oregonstate.edu/plants/thuja-plicata) descriptions. Its [sword fern](https://landscapeplants.oregonstate.edu/plants/polystichum-munitum) guide informed the shape of the fronds. The [US Forest Service species review](https://research.fs.usda.gov/feis/species-reviews/polmun) describes the fern's association with red alder. All textures and geometry are generated locally.

Chromium replayed the 143.4 m trip from the sunflowers to the loop and back in both signed builds, 1798741779 and 1798744003. In the new build the Sierra in daylight and Integra in night rain both completed the six legs without a contact or reset. Each of the twelve stops was within 7 mm of its counterpart in the earlier run. At the turn, the brighter trunks and the vegetation at their bases are visible under high beams. The Sierra's side mirror shows the outside row on the way downhill.

After parking and shutting down the Sierra, walked to the seat, sat, stood and continued across the tracks to the trees. Walked back to within 4.1 cm of the original spot at the truck door and restarted the Sierra at 650 rpm under the brake. Checked 320 × 568, 844 × 390, 1024 × 768 and 1280 × 720 with emulated touch, gamepad inputs and controlled simulation time. Physical Android performance remains unverified.

TypeScript, Vite and all 1,213 tests passed. The South Inlet test checks the ground height, clearances and return of the ferns in a mirror after both views leave the farm. The APK carries the same certificate as Harbor Walk, uses v2 and v3 signatures and requests no Android permissions. All 75 game files match the production build, including 20 GLBs, `index-DfJNmSRk.js` and `world-zu8S3Pag.js`.

The standalone gallery opened all 22 views at 320 and 1280 px offline. Its 19 comparisons include driving, walking, seated and fixed scenery views. Checked matching dimensions, the before and after controls, scrolling at full resolution and the return from the last view to the first.

### Hay Ridge in the mirrors · 2026-12-31

Kept the trees, bark, roots, meadow and hill from the previous release. The windshield and mirror now draw separate parts of each grove and the ground beneath it. Hidden parts of the coast below the farm can also drop out at ground level. The implementation uses Three.js [frustum tests](https://threejs.org/docs/pages/Frustum.html), [instanced attributes](https://threejs.org/docs/pages/InstancedMesh.html) and [buffer update ranges](https://threejs.org/docs/pages/BufferAttribute.html).

In Chromium the daylight Sierra and the Integra in night rain each completed the 143.4 m return drive from the sunflower gap without contact or a reset. The twelve stops matched the previous build to within 4 mm. The Sierra's left mirror showed the alders on the way down and the centre mirror showed the bench. The Integra ran on both low and high beams and stopped with the engine off.

Walked uphill from the parked Sierra, used the oak seat, stood up and approached the trees at the outside turn. Returned to within 4.8 cm of the starting spot by the truck and restarted the engine under the brake at 650 rpm. Checked 320 × 568, 844 × 390, 1024 × 768 and 1280 × 720 using emulated touch and gamepad input with controlled simulation time. No physical handset was available.

TypeScript, Vite and all 1,214 tests passed. The additional coverage checks the two visible ranges, including the overlap, the tree colours and the return of terrain on leaving the valley. Verified the Android v2 and v3 signatures and the same signing certificate as Harbor Walk. Build 1798746266 requests no permissions. Its 75 game files, including 20 GLBs, `index-DS_D691P.js` and `world-Dzllc7YU.js`, match the local production build.

The offline Hay Ridge field guide passed at 320 and 1280 px with thirteen views and eleven interactive comparisons. The images compare the earlier field with the new windbreak. The measurements use the two builds with identical planting so that the counts isolate the renderer change.

### Blueberries beyond the alders · 2026-12-31

Follow Orchard Walk past the sunflowers. The eighteen rows on the left begin just beyond the alders. Their number plates face the trees. The ground climbs 2.45 m from the first marker to the last and 1.62 m on the crossing in the middle of the beds. The 900 plants leave at least 1.94 m clear on either side of the crossing's centre line.

Oregon State University's [blueberry growing guide](https://extension.oregonstate.edu/catalog/em-9179-growing-blueberries) informed the spacing and mulch. Its [northern highbush description](https://landscapeplants.oregonstate.edu/plants/vaccinium-corymbosum) informed the spreading canes, alternate leaves and waxy blue fruit. These are procedural models. Each marker, plant and patch of shade uses the same terrain as the walking and suspension simulation.

Verified both APK signatures, the signing certificate and the absence of Android permissions in build 1798747773. Compared all 75 game files, including 20 GLBs, `index-B7kIQL8Q.js` and `world-B02DAIfS.js`, byte for byte with the local production build.

TypeScript, the Vite build and all 1,214 tests passed. Tests cover placement, paths, solid marker posts and the near and far views. Replayed the drive to the field with the Sierra on a clear day and the Integra at night in rain. Used offline Chromium with the signed game assets, a controlled clock, gamepad inputs and touch emulation. Checked the driver's seat, chase camera and walking views at 320 × 568, 844 × 390, 1024 × 768 and 1280 × 720 across the two runs.

Both cars stopped at all three waypoints. No blocked travel events occurred. End positions at all six stops were within 3 mm of the previous build. Stopped both engines, walked uphill past the row markers, followed the aisle beside 08, returned and restarted each car. In daylight continued to the crossing and up the hill before returning. In the parked views the roadside hedge reaches the rear bumper. A separate gravel pull-off is under evaluation.

The first Sierra run completed the gameplay checks and saved the restart frame before a subsequent profiling script lost access to its frame counter. Verified the 14 saved daylight captures and reran the shadow measurement separately at rest beside the field, including a fresh stop and restart. Tested the 14 comparisons in the offline field viewer at 320 and 1280 px, including both ends of the slider and the native resolution control. These were browser tests. Physical Android verification remains open.

### A place to stop by the blueberry rows · 2026-12-31

The Sierra and Integra were parking through a low hedge. The brake lamps made the overlap particularly clear in rain. Cleared a gap 36 m long in the vegetation. The gravel shoulder widens over 10 m at each end, with 16 m at full width and an extra 5.97 m across the bank. Worn tyre paths curve back into Orchard Walk. There is room to park parallel to the road, step out on the driver’s side and walk to the row markers.

[Oregon State University Extension](https://extension.oregonstate.edu/catalog/pnw-204-farm-direct-marketing-location-facilities-farm-sales) recommends wide, smooth approaches and gives 22 by 10 ft as a reference for a parallel parking space. The farm has one continuous strip of gravel. The entrance sign is 2.44 m wide, with a painted sprig of berries and an arrow toward the rows. Two lamp hoods direct the light onto the board and ground in front of it, following [DarkSky’s guidance](https://darksky.org/what-we-do/advancing-responsible-outdoor-lighting/) on aiming and colour.

Build 1798749193 passed the v2 and v3 signature checks and retained the Harbor Walk signing certificate. Its 75 bundled game files match the local production build, including 20 GLBs, `index-D1STVDDM.js` and `world-Ct6XMy9n.js`. The APK requests no Android permissions.

The TypeScript build and all 1,214 tests passed. Checked parking clearance in both directions, along the bank and around the sign supports. In offline Chromium, the daytime Sierra and the Integra in night rain reached the same shoulder as in 1798747773. At the matched stops, the hedge cleared the rear bumper and brake light fell on gravel.

The first walking path cut across the angled front of each vehicle. Both collision boundaries stopped the walker. Repeated both drives with a step out toward the field first. Walked past the front of each car, read the sign, visited the row markers, returned to the driver’s side, restarted and drove another 28 m along Orchard Walk. Both runs ended at rest without a reset or blocked travel event.

Compared Performance and High at the truck, the sign and the plants on a 320 × 568 emulated touch screen with device pixel ratio 2. The graphics choice persisted when switching between walking and driving. See PERFORMANCE.md for the measured drawing buffer sizes. Physical device testing remains open.

Drove the Sierra the other way at night in rain. Started at x = 1275 m, stopped beside the sign at x = 1226 m and rejoined the lane toward the farm. Stopped again at x = 1198 m. All four stops were clear and there were no blocked travel events. Tested the eleven parking comparisons and three graphics comparisons offline at 320 and 1280 px. Checked navigation, original image sizes and the comparison sliders.

### Dairy pasture across from the blueberries · 2026-12-31

The approach from the farmhouse ended in a bare yellow field on the right. Added a pull-off, a 90 m fenced pasture, nine alders, clover, a lit entrance, eighteen Holsteins and a water trough. The first terrain pass missed the intended crest between samples. Widening it brought the surface at the centre to 2.10 m above the ground by the front fence. The first lamp render also showed daylight under the post. Extended the stem into the post and moved the water outlet so the pipe no longer hides the stream from the path.

Sampled 497 cross sections at 25 cm intervals from x = 1217 to 1341 m. The surface from 8 m left of the centre line through 8.5 m on the right matched the previous build at every sample. The largest change in the field was 3.00 m. Across the full herd, the bottom vertices of the hooves on the visible terrain ranged from 1.9 cm below the grass to 0.9 cm above it.

The production build and all 1,214 tests passed. The field checks cover both traffic lanes, walking beside the fence, post and span collisions, the two animal meshes in and out of range, stop and restart at the valve, and automatic shutoff at 1,080 L after walking away.

Signed Android build 1798751328 with the existing local certificate. APK v2 and v3 verification passed. All 75 game files including 20 GLBs matched the production output, with entry `index-BHUzhsIf.js` and world `world-B9eulVBl.js`. The Android manifest requests no permissions.

Drove the same 64 m stretch in the previous and new game files in offline Chromium. Used the Sierra in clear daylight with a driver view at the bend and the Integra in rain at night. In each new run, stopped the engine, walked around the rear bumper to the pasture, opened the trough valve, closed it, restarted the flow, walked to the gate, returned to the vehicle, restarted the engine and drove back into the lane. No blocked travel or page errors occurred. The eight vehicle stop positions were within 3.4 mm of their earlier positions. These are local drive checks in browser emulation.

Captured the 320 × 568 phone walk in Performance and High at DPR 2, including the closest cow, water surface and gate sign. Also captured the road, fence and valve at 844 × 390, the herd at 1024 × 768 and the approach to the gate at 1280 × 720. The high setting resolves the lettering and leaves more clearly at a higher pixel cost. See PERFORMANCE.md for the counts.

Checked the site again at 21:20 UTC on December 31. Production still served `index-BwhhaOob.js` and `world-CjKXq6E0.js`, with GitHub main at `d2b3197` and the failed preview at `e30ba5b`. The signed package includes the dairy pasture ahead of the pending web rollout.

The offline comparison viewer passed the slider, original-size and image checks for all 16 pairs at 320 and 1280 px. The desktop timing run also finished. In a fixed Sierra chase view on the bend, median submission increased by seven draw calls and 30,939 triangles.

### Beyond the dairy, 2026-12-31

In the Sierra's chase view the tyre paths faded into a blurred wash as the old Orchard Walk detail ended. The next grower had closed grey arches and a coarse painted driveway. Extended the surface detail along the three through roads, two cross lanes and the property approaches. Added a gravel loop around the houses, signs, timber rails, trees and wildflowers at the growers. The existing Orchard Farm entrance retains its own ground treatment.

Replaced the twenty closed arches at the five grower yards with framed walk-through greenhouses. Each has six beds of trained tomato plants, rolled side curtains, lamps above both doors, a lit centre aisle and rain shelter. The sign and location hint identify the property. Individual ripe tomatoes can be picked from the two beds facing the main aisle. The basket handles mixed fruit and the picnic system serves a seeded tomato half.

The production build and all 1,215 tests passed. The new test checks both ends, bed boundaries, floor and rain shelter in every house, then picking and the basket. Signed Android build 1798753575 passed APK v2 and v3 verification with the existing local certificate. Compared all 75 game files, including 20 GLB models, byte for byte with the web build. The package requests no permissions. SHA-256 is `810997a7b8821ab258375f85d936c9bac76e5a2a9438bbd72dc73fee5fd93f0b`.

Offline Chromium replayed the previous and new APK game files on a 645 m route from the rise on Orchard Walk into the grower yard. The Sierra ran in daylight and the Integra in rain at night. Both stopped near the red truck, shut down, continued on foot, returned to the car, restarted, rounded the four houses and turned back towards the dairy. Nine driving legs per run completed with zero blocked-travel events. The new walk entered the first house. In both lighting conditions tapping **Pick tomato** reduced the visible ripe count from 18 to 17 and added one to the basket. The original house was closed, so only the new build has those interior views.

The game captures include 320 × 568 and 390 × 844 portrait, 844 × 390 landscape, 1024 × 768 and 1280 × 720. These are emulated views. Physical Android frame pacing and sustained temperature still need measurement.

Checked Performance and High in a 320 px DPR 2 viewport at the entrance, beside the first plants and at the ripe fruit. The offline comparison viewer loaded all 19 pairs, including controls and original-size views, at 320 and 1280 px. The parked 1280 × 720 Sierra comparison added three median draw calls. See PERFORMANCE.md for the paired timings and limitations.

At 22:04 UTC on December 31, the public site still served `index-BwhhaOob.js` and `world-CjKXq6E0.js`. GitHub main remained at `d2b3197` and the development preview at `e30ba5b` still showed a deployment failure. The new APK includes `index-71b818YL.js` and `world-DY4Gzq9G.js`. The web release remains pending during the existing Vercel cooldown.

### Alder Canal · 2026-12-31

The old farm crossing had an opaque parapet and a water texture with the same repeating furrows as the fields. The three spans now have open railings, a graded approach at each end, side and centre markings, joints, drain covers, shoulder signs and paired lamps. The paved road and short aprons use the asphalt grip and tyre sound. A 1.38 m cut carries animated water between the two planted banks. The camera can look along it on foot.

TypeScript and Vite built successfully. All 1,215 tests passed, including the three road tangents, pickup clearance, grade and waterline raycasts. Verified all 75 game files in signed APK 1798755615, including 20 GLBs. It uses the existing Android certificate and requests no permissions. SHA-256 is `c8593529da7dad4df271a509e8662fa1916e87d1ec5ee721ea5c7d7c1547685c`.

Offline Chromium ran the previous and updated packages on Orchard Bridge in daylight with the Sierra and Valley Bridge in night rain with the Integra. A further sunset drive in the Integra crossed Meadow Bridge using both Performance and High at device pixel ratio 2. Each drive started from a saved approach position. Gamepad input covered about 205 m with stops, engine shutdown, a walk along the rail, a return to the car, restart and departure. No blocked travel events or browser errors occurred. A separate drive followed Orchard Walk from the visitor area past the blueberries, dairy pasture, greenhouses and dairy yard to the hill beyond the canal. It covered 1.30 km with seven stops and no reset.

The comparison viewer passed at 320 and 1280 px with 29 pairs. Fourteen compare gameplay, five use fixed scenery cameras, five show phone resolution settings and five follow the Sierra through the valley in chase and driver views. The browser runs included 320 × 568, 390 × 844, 844 × 390, 1024 × 768 and 1280 × 720. Physical Android testing remains open.

Two alternating desktop frame comparisons measured a 13.1% increase in median time on the bridge. Keep the new deck and landscape visible and investigate the cost of shading ground beneath the road. At 22:21 UTC on December 31 the public city still served `index-BwhhaOob.js` and `world-CjKXq6E0.js`. GitHub main remained at `d2b3197`, and the preview at `e30ba5b` still showed a Vercel failure. The canal APK uses `index-DjmnXLdu.js` and `world-xWaFZ0be.js`. Respect the active deployment cooldown.

### Canal banks in the mirrors · 2026-12-31

The renderer now checks the reeds and stones on either side of the water in 9 m sections. The main camera and mirrors share the geometry and skip different sections. The wind can still move the blade tips into view. In 31 fixed views, this saved 47.8% of the triangles submitted for the two banks. All but one pixel across those comparisons matched.

TypeScript, Vite, 14 field tests and the full 1,215-test suite passed. The signed APK (1798757457, 13,265,763 bytes) matches all 75 bundled files including 20 GLBs. It uses the previous certificate and requests no permissions. Its SHA-256 is `7a22f4e533ca70b64ea420bd03e7f0c4297e64cc1d320d6c9022c33bcdec0e95`.

Using the packaged files in offline Chromium, the Sierra drove 206.0 m across Orchard Bridge in daylight and the Integra drove 204.4 m across Valley Bridge in night rain. Both runs started at saved positions, stopped on the bridge for a walk, returned to the vehicle, restarted and drove off. Neither recorded blocked travel or browser errors. The full 29-pair comparison passed at 320 and 1280 px. The four-pair phone version passed at widths of 320, 390, 844 and 1280 px. The sunset pairs and 1.30 km drive still come from 1798755615. Android hardware performance remains unverified.

With the Sierra parked at the same point on Orchard Bridge, the detailed crossing took 18% longer per median frame than the old flat crossing in a desktop software WebGL run. The number of triangles submitted for the entire frame rose 2.1%. See PERFORMANCE.md for the spread and test conditions.

At 23:03 UTC on December 31 the public city still served `index-BwhhaOob.js` and `world-CjKXq6E0.js`. GitHub main was at `d2b3197` and the preview on `e30ba5b` still showed the Vercel failure. The Android build uses `index-D59Fc8dm.js` and `world-Btt8VP7N.js`. The web release remains pending for the next available deployment window.

### From Orchard Bridge to Alder Ridge · 2026-12-31

The climb beyond the bridge had two bare fields and a sharp uphill break. The route now passes yellow mustard, an alder windbreak and two blocks of table grapes. A split rail fence follows the left shoulder. The right shoulder flares into a gravel pull-off beside a lit U-pick sign. Across the road, white rails, lanterns and a mailbox mark the farmhouse entrance.

Sampling every 0.5 m on seven tracks across the lane between stations 2359 and 2610 gave a maximum grade of 9.83%, down from 26.76%. The maximum cross slope across the inner 5 m fell from 11.53% to 1.80%. Ray checks along the climb matched the visible ground to within 2 mm of the intended tyre clearance. All four corners of the house pad stayed level.

Chromium drove the Sierra 416 m uphill in daylight and the Integra 490 m downhill in rain after dark in both the previous and new builds. Each car stopped eight times, changed between the driver and chase cameras and continued without blocked travel. Both runs included 844 × 390, 320 × 568, 390 × 844 and 1024 × 768 views. Each started at its own saved road position near the hill.

On a separate 157 m drive, the Sierra pulled into the bay. The driver stopped the engine, walked to row 56, picked a bunch and took a second one from row 55. Both were visible together in the small phone view. The driver returned on foot, restarted the truck and rejoined the road. At sunset the Sierra drove another 200 m with Performance and High captures on an emulated double-density screen. In row 55 the camera tilted down to see one bunch on the cane before the tap and in the basket afterwards. The sunset run shows slight rollback on the grade when closing settings with the emulated brake released.

All 1,215 tests passed. TypeScript, Vite, alignment, APK v2 and v3 signatures and comparison with the previous signing certificate passed. The signed package `Engine-Sandbox-Alder-Ridge-1798759471.apk` contains the 75 verified web files including all 20 GLBs. SHA-256 `325a9ae32ec6bb6afd5d2b195c51ddbee876af8f669ef2c3db4e5fbecaac2365`. The game checks used Chromium and software WebGL against the packaged files with controlled frame steps. Physical Android installation and frame rate remain unverified.

The 21 comparisons in `Alder-Ridge.html` passed offline checks at widths of 320 and 1280 pixels, including the slider and actual-size view. At 23:43 UTC on December 31 the public site still served `index-BwhhaOob.js` and `world-CjKXq6E0.js`. GitHub main remained at `d2b3197` and the preview for `e30ba5b` still showed the Vercel failure. Build 1798759471 uses `index-hqyjrnag.js` and `world-iezj9Krx.js`. The next release check remains scheduled after the hosting cooldown.

### Alder Ridge visibility and driving

On the optimized build, the Sierra covered 381 m from the bridge approach to the turnout and back onto the road beyond the gate. The truck stopped out of the travel lane, the dashboard read Vineyard and the player walked to rows 56 and 55. The 320 × 568 basket view showed both bunches. The player walked back to the pickup, restarted and drove on. The Integra completed the 490 m rainy return. There were no blocked-travel events or browser errors. The two runs used the updated package locally, gamepad steering and emulated touch input.

The second run of all 1,215 tests passed. Build 1798760956 passed alignment, v2 and v3 signatures, certificate continuity and matching all 75 packaged web files. The APK is 13,273,956 bytes with SHA-256 `aee796edd2d6e5eb88bdb38d1e5943229b19c6fe6a01629518548319af1b735a`. The optimized build uses `index-Cl31Q0KD.js` and `world-6120ftwP.js`. Physical Android testing remains open.

All 22 pairs in `Alder-Ridge-Drive.html` passed the offline slider and zoom checks at 320 and 1280 pixels. The first eight pairs show the two drives and the next six isolate scenery. The three pairs at the stop use the updated package. The five sunset pairs use 1798759471 and compare the resolution settings and picking up close.

At 00:02 UTC on January 1, 2027 the site still served `index-BwhhaOob.js` and `world-CjKXq6E0.js`. GitHub main remained at `d2b3197`. The preview of `e30ba5b` still showed a deployment failure. The January 1 release check continues to target the earlier canal checkpoint pending investigation of the measured frame cost on Alder Ridge.

The follow-up used 13 paired chase frames per selection after warmup and 14 paired scenery frames per selection. The median chase time increased by 8.7% in this session. Scenery took longer in 12 of 14 pairs at the fixed overlook and 11 of 14 at road height. PERFORMANCE.md records the camera positions, exclusions and timings. At 00:15 UTC on January 1, the public city still served the previous entry and world files. The scheduled release check retains the canal checkpoint.

### Alder Ridge leaves and fruit · January 1, 2027

The earlier close view showed flat star shapes over the grapes. The replacement has branching veins, irregular teeth and varied colour across the folds. The berries have pale shoulders above the shaded part of the bunch. The reference for leaf shape was [Vitis from the University of Wisconsin](https://store.botany.wisc.edu/botany_130/trees/Vitis.html). The open area below the leaves follows [Penn State's notes on fruit exposure](https://extension.psu.edu/grapevine-fruit-zone-leaf-removal).

At the same isolated picking camera the change kept 44 draws and 14 textures and reduced the triangle count from 296,865 to 294,049. The slope test checks all 59,458 ground triangles and verifies that the close shoots and the distant rows use the same texture.

All 1,215 automated tests, TypeScript and the production build passed on the vineyard changes in `b316b0e`. Build 1798763495 includes `index-iMRTA2s1.js` and `world-BtSsuDAM.js`. The APK passed alignment, v2 and v3 verification, a signing certificate comparison with 1798760956, and a byte comparison of the 75 packaged files including 20 vehicle models. The 13,278,052-byte package has SHA-256 `39a76b924762c09197960e3ddbce04184d9fa1fa791cbb0719459f9ca2896db8`.

In offline Chromium the Sierra travelled approximately 381 m uphill from the bridge, parked at the sign, and stopped its engine. The player walked to rows 56 and 55, picked a bunch from each, returned, restarted and continued past the gate. The Integra covered about 490 m downhill in rain at night. Neither run reported blocked travel or browser errors. Each began at a saved approach pose. Stops used 844 × 390, 390 × 844, 320 × 568 and 1024 × 768 emulated viewports. A separate desktop run used 1280 × 720.

The offline comparison gallery `Alder-Vineyard.html` passed all 16 slider, zoom and image-pair checks at both 320 and 1280 px. Its first pair compares the original hill and today's vineyard. The close-up and harvest pairs compare the previous vineyard with today's leaves. The westbound night and uphill day drives use the same starting positions as their respective earlier runs.

The desktop median remained 24.5% above the original hill. Keep the website rollout on the verified canal snapshot until the full driving view recovers. GitHub's main tip remained `d2b3197` and its development tip remained `e30ba5b` during this check. The public city still returned `index-BwhhaOob.js` and `world-CjKXq6E0.js`.

### The barns at Alder Ridge · 2027-01-01

At the head of the gravel drive the old barn had a flush roof, flat wall lighting and an orange truck made of a few boxes. The new overhangs shelter six-pane windows. Rainwater has a path from roof to gutter and downpipe. The wall colour darkens under the eaves and at the foundation. The design takes cues from the [National Park Service survey of valley barns in Washington](https://npgallery.nps.gov/NRHP/GetAsset/NRHP/64500783_text#page=28), particularly the vertical siding, glazed sash windows and timber gables.

The green orchard flatbed faces the gate and carries six harvest boxes. I checked the front bumper collision, the near and distant truck models, and a second camera close to the truck while the first camera was high above it. All 1,215 tests, TypeScript and the production build passed for `bf04a25`. The Android package contains `index-DlFei1vf.js` and `world-B1Aoee1-.js`. Build 1798764958 passed alignment and v2 and v3 signature checks. It has the same signing certificate as 1798763495 and no requested permissions. All 75 bundled files, including the 20 GLBs, matched the production build.

The Sierra started at the stop from the vineyard picking trip. From there I turned left through the gate, drove up the gravel lane, stopped by the porch and walked around the red barn. A first attempt to walk straight from the path to the barn hit the parked Sierra. Both complete replays went between the truck and the pickets instead. The driver returned to the truck, restarted it and followed the turning loop back to the road. Each drive covered about 229 m, including eight stops without vehicle contact or a reset. The return mirror showed the barn and farmhouse behind the truck.

The farmyard comparison includes four isolated views in daylight and at night, then eleven gameplay views from the two APKs. The complete loop used clear daylight with mobile and tablet emulation. The overnight rain drive in the previous entry covered the road outside. Physical Android installation and frame rate are unverified. At 00:58 UTC on January 1, main still pointed at `d2b3197`, the site still served `index-BwhhaOob.js` and `world-CjKXq6E0.js`, and the earlier deployment limit was still in effect.

### Seeing the farmhouse in the mirrors · 2027-01-01

I traced the retained garden and porch draws from the cab. The house was ahead of the Sierra while the mirror looked back at wheat, the entrance and Orchard Walk. The camera pass in `7a3001c` uses separate ranges of a single index buffer per site. The update leaves the interiors alone. The fixed scenery comparison matched all seventeen RGB captures. A regression check puts two lenses over opposite sides of the garden and verifies that a house across the valley can share vertices without sharing the visible triangles.

TypeScript, the production build and all 1,215 tests passed. APK 1798766243 contains `index-DDEhJR4f.js` and `world-DhtKICn8.js`. Signature verification passed for v2 and v3 and the signer matched 1798764958. All 75 packaged files matched, including 20 GLBs. The manifest requests no permissions.

The signed web files completed the 229 m drive again from the turnout, with the stop at the porch, the walk past the flatbed, engine restart, turning loop and all eight recorded stops. No blocked vehicle travel or simulation errors were recorded. The 320 px walking view submitted 32,845 fewer triangles than the first farmyard version. The driver view at the barn turn submitted 37,273 fewer. These measurements are for emulated viewports on software WebGL.

The January 1 check at 01:22 UTC found `d2b3197` on main and `e30ba5b` on the remote development branch. The public city still served `index-BwhhaOob.js` and `world-CjKXq6E0.js`. The hosting limit and the unresolved vineyard timing still apply. The scheduled release check covers the earlier canal checkpoint.

The offline Alder Ridge tour contains 16 pairs. It starts with the approach and harvest views from the earlier vineyard work, follows the latest Sierra replay into the farmyard and ends with the older Integra rain comparison. The route notes identify each stage. I checked that both images of every pair decoded at matching dimensions, that the gallery fit at 320 px and 1280 px, and that the divider controls and actual-size toggle worked offline.

### Walking among the grapes · 2027-01-01

At the first row 56 stop the old prompt offered grapes while the screen showed a wall of leaves. The new view opens below the foliage and eases toward the selected bunch when the walker stops. The new growth includes veined leaves, raised tips, side shoots and tendrils. Numbered timber posts correspond to all 56 planted rows. The numbers continue on the other side of the service aisle. A separate shader change in `6546a3d` skips work from the original orchard beyond the end of the road blend.

I drove the Sierra over Orchard Bridge and up to the gravel turnout. I stopped the engine, walked to the number plate and picked the first bunch. At row 55 I dragged down on the touchscreen to look up past the leaves. The camera stayed up and I could still pick the second bunch. I returned to the truck, restarted and drove out past the gate. No travel blocks, resets or browser errors were recorded. The seven stops ran from X = 2287 m to 2662.9 m on the same loaded road. The script used gamepad input for driving, keys to walk and touch to interact. The clock advanced in controlled steps and frames were captured at stops.

At 320 × 568, 390 × 844, 844 × 390 and 1024 × 768 the first bunch projected at 50% of the width and 54.2% of the height of the 3D canvas. The controls cleared it in every capture. A second walk on an emulated 320 px phone compared High and Performance by the sign, on the turnout and when facing the fruit. The native APK has not been run on a phone.

The TypeScript build, production bundle and 1,215 tests passed. Android build 1798767962 contains `index-BDOsgvml.js` and `world-BCH0JMWo.js`. The same certificate signed both this build and 1798766243. The v2 and v3 signatures verified. All 75 web files, including 20 GLBs, matched the build output. The manifest requests no permissions. The SHA-256 of the 13,278,052-byte APK is `7add1a82dd3848721f64452536af1233611f7a19b620c6e1da14b70e7fb11e98`.

At 01:59 UTC the GitHub branches still pointed to `d2b3197` on main and `e30ba5b` on dev/mobile-simulator. The public city still loaded `index-BwhhaOob.js` and `world-CjKXq6E0.js`. The scheduled check after the hosting limit expires covers the earlier canal checkpoint only.

The Integra completed the rainy descent from the top of the hill toward Orchard Bridge. All eight stops from X = 2792 m to 2306.1 m matched the previous drive within 2.2 mm. There were no recorded contacts, resets or browser errors. The route included the wet gate and the view through the wipers, the tablet and narrow phone views on the ridge and the downward view between mustard and vines.

The offline Alder Ridge Walk gallery includes 17 pairs. The opening frames use the same stop before the vineyard was planted and in 1798767962. Five fixed scenery pairs isolate the new vegetation and fittings. The other comparisons cover driving, picking, manual look, the basket and three resolution tests. At 320 and 1280 px I checked that every pair decoded, fit the page and responded to the comparison buttons and the actual-size control.

In a separate three-build comparison, median frame time at the uphill stop remained 18.2% above the original hill on software WebGL. The latest build also recorded a higher median than 1798766243 with large variation between rounds. PERFORMANCE.md records all three results. The uphill work remains local.

### A rainy visit across Orchard Walk · 2027-01-01

A separate Sierra run started at the vineyard turnout with the engine off. I drove through the gate past the barn and parked near the porch. On foot the steps raised the walker from 20.296 m to 20.936 m. I opened the door, turned the lamps off and back on and walked through to the rear windows. The hedge and garden flowers were visible under both sills. I brewed and sipped coffee, closed the front door from the porch, descended to 20.296 m again and returned to the truck. After restarting, I drove around the turning loop and out to the gate. The eight driving stops recorded no blocked travel and stayed within 0.70 m of the path. The night trip used the same controlled Chromium replay system as the day drive. The slow first hall capture remains open in KNOWN_ISSUES.md.

### Through the roses at Alder Ridge · 2027-01-01

The hillside house opposite the grape rows now has a stone walk from the rain barrel to a bench. Sunlight falls between the timber rafters, and a lantern marks each side of the entrance at night. All seven level yards have room for the walk. The original Orchard Farm keeps the sloping hayfield behind its fence. Rain continues outside each of the eight houses and runs down exposed windows. The veranda shelters the front door.

In two Sierra drives from Orchard Walk, I turned into the farm, parked past the barn, climbed the 0.64 m porch steps, opened the front door, used the light switch twice and brewed and drank coffee. From the kitchen I could see the roses beyond the window boxes. I walked back outside, watered the herbs, crossed the garden, sat facing the kitchen and stood up at the original spot. I returned to the truck, restarted and drove the loop to the gate. Both the clear daylight trip and the night rain trip finished all eight driving legs with zero contacts and less than 0.73 m of lateral error.

In the Integra I drove eight legs downhill from above the vineyard to Orchard Bridge in night rain without contact. From the bridge, I switched the weather to fog, clear and back to rain on the map. Both chase and driver views showed the hill return in clear weather. The side mirror remained active through the changes.

These were local Chromium replays of the signed package at /?city with saved road starts, a controlled clock, a simulated gamepad, taps and walking keys. They rendered selected frames at 320 × 568, 390 × 844, 844 × 390, 1024 × 768 and 1280 × 720. The 11 offline comparisons in Rose-Walk-1798771025.html passed navigation, slider and actual-size checks at widths 320 and 1280. Phone hardware and the full Harbor Drive round trip remain separate checks.

TypeScript, the production build and all 1,218 tests passed. Android build 1798771025 retained the signing certificate of 1798767962. Alignment and the v3 signature passed verification. All 75 web files, including 20 GLB models, matched the build byte for byte. The APK is 13,282,148 bytes with SHA-256 `520c4f9fb643dd61c1dc37b67c1fb8ceb8a66ed103bcacccf03aca60a6c0e2c6`.

At 02:50 UTC on January 1 the production site still served `index-BwhhaOob.js` and `world-CjKXq6E0.js`. GitHub main remained at `d2b3197` and the development preview at `e30ba5b` still showed the Vercel failure. The signed build contains `index-Bcf9Hibi.js` and `world-xt7grijF.js`. The garden changes are local during the deployment cooldown.

### Find the garden on a phone · 1798772577

On foot, the original Orchard Farm entrance is 1,465 m from the new rose path. The city directory now offers **Alder Ridge Farm / Rose Walk** as a separate destination. At 320 × 568 both results fit. Searching for **Rose Walk** and tapping the result placed the walker on the flagstones behind the kitchen at 20.296 m elevation. The barrel offered **Water herbs** and the view looked straight under the pergola. I turned the viewport to landscape, walked forward 7.99 m, tapped **Sit in garden**, viewed the seat in portrait and tapped **Stand up**. I was back at my previous position on the path. **Back to car** returned me to the Sierra at its original coordinates at Orchard Farm. I started the engine and moved away.

This replay used the files checked against Android build 1798772577 in offline Chromium. The new APK includes the full garden checkpoint plus the directory change in `2ab74d0`. The package retained the signing certificate. Alignment, v2 and v3 signatures, the manifest and all 75 web files passed verification. The APK is 13,282,148 bytes and its SHA-256 is `675a25389b2db02d497ac8e92301747fab1ecba408ff6d127f7243d4a48a746e`. Its city scripts are `index-CqSGeE1Y.js` and `world-DTf6Vcbs.js`. At 03:05 UTC on January 1 the public site and GitHub branches were unchanged.

TypeScript, the Vite production build and all 1,219 tests passed on this revision, including the straight walk from the directory stop to the bench. The release check for the earlier canal work remains separate from this local Android build.

### Driving past the packing house · January 1, 2027

A replay of 1798772577 put the entire chase view inside the packing-house wall 19 m before the parking space, in both the Sierra by day and the Integra in night rain. With the shed walls, sliding leaves and shutter in the camera grid, the same positions show the approach. The gate, flower box and red apple on the visitor sign are visible from the cab. Walk to the parking side of the sign to read the farm map. Both faces share one texture.

The service track crossed the white pickets and ran under the parked flatbed. The track now rounds the flower wagon. Shortening the fence wing and moving the tree and lawn edge reopened the house side. The Sierra passed through the original fence line, rounded the workshop bend and drove back between the loaded truck and the wagon. Five successive gamepad legs in the road checkpoint recorded no contacts. The return ended at rest at (1153.22, −1068.12) without changing the spawn or resetting the vehicle.

The signed build is 1798774557. APK Signature Schemes v2 and v3 verified with the same certificate as the previous update. All 75 web files, including 20 GLBs, matched the production build. Its entry and city assets are `index-Cao9hG49.js` and `world-Die9eKQD.js`. The Vercel retry window recorded above remains in effect.

Repeating the same service turn in the previous APK stopped the Sierra at the fence with two recorded contacts. The two starting lines differed by under 7 mm at the stop before the fence. In separate visits using the final game assets, the Sierra in clear daylight and Integra in night rain drove to the visitor space, parked, shut down, walked to both sides of the sign and poured and tasted cider. Both returned to the vehicle, restarted and drove past the gate. All six driving legs recorded zero contacts. The checks used offline Chromium with an emulated gamepad and touch, including 320 × 568, 390 × 844, 844 × 390, 1024 × 768 and 1280 × 720.

TypeScript, the production build and all 1,219 tests passed. The offline comparison includes 18 pairs of captures and passed the slider, zoom and layout checks at 320 and 1280 pixels. The public city still returned `index-BwhhaOob.js` and `world-CjKXq6E0.js` at 03:44 UTC.

### Orchard Farm in headlights · January 1, 2027

The gravel looked smoothest and least distinct directly in front of the car. The rebuilt material separates the compressed tracks from the stones and grass between them, including around the bends. In rain, water catches each lamp separately. The same lane now shows a drier, less reflective surface in clear daylight. The four curved optics in each Integra headlight sit clear of their chrome cups. The Sierra and Integra carry light on the actual lamp faces after dark.

I compared Android builds 1798774557 and 1798776713 using the bundled game files in offline Chromium. The Sierra approached the visitor bay in daylight and the Integra approached it in night rain. On each run I parked, shut down, walked around the visitor board to the garden gate and apple stand, poured and tasted cider, returned to the car, restarted and drove on. The six driving legs finished with zero recorded contacts. Emulated screen sizes included 320 × 568, 390 × 844, 844 × 390, 1024 × 768 and 1280 × 720. The comparison gallery passed 23 scene checks at 320 and 1280 pixels, including native image size and the before and after controls.

At Southport the Integra drove from x = 756.40 m to 763.69 m, across the seam at 760 m, then reversed to 758.40 m. The brake and reverse highlights crossed the join and changed texture there. These were sampled chase frames. The driver also switched from automatic to high beams, enabled fog lamps with low beams and switched high beams on and back off at 320 px. The blue high beam symbol changed back to the green fog symbol. A separate clear night pass checked the Sierra on dry Pine Hills asphalt.

All 1,220 tests passed, including ten focused beam checks. The final change to the size and shadow handling of the lens glow was checked by TypeScript, a production build and the browser runs. Android build 1798776713 retains the previous signing certificate. Its alignment, v2 and v3 signatures, manifest and 75 bundled files passed verification. It requests no Android permissions. The APK is 13,290,340 bytes with SHA-256 `12756b75e04d9dd8859767e92e9a07357704b3ca2ade061114613cc02e499bbc`. The entry and city assets are `index-BG12gJN6.js` and `world-CBWJAlff.js`. Physical Android testing remains open.

At 04:34 UTC GitHub main was still at `d2b3197`, the development preview of `e30ba5b` still showed Vercel failure and the public site returned `index-BwhhaOob.js` and `world-CjKXq6E0.js`. The web rollout is pending the existing hosting window.

### Between the gate and the porch · January 1, 2027

At night it was easy to see the lit front door from the cider stand but hard to tell where the path started. Two hooded lanterns now pick out the flower borders and the opening by the mailbox. The solid pickets have finished back faces. Staggered sandstone with brick edges leads up to the first step. Each lantern catches the rain on the walk separately.

Compared builds 1798776713 and 1798779300 in offline Chromium at /?city. The Integra arrived in night rain and the Sierra in sunshine. Each drive started at x = 1155 m in the farm lane. Both cars parked near x = 1173.9 m, shut down and stayed there during the walk. In each run the visitor went through the opening, climbed from 2.926 m to 3.566 m, opened the front door, turned the hall lamps off and on, went back outside and closed the door. Both cars restarted and drove past x = 1181.8 m with zero contacts or browser errors.

The replays used a controlled clock, an emulated gamepad, walking keys, screen taps and selected renders. Screen sizes included 320 × 568, 390 × 844, 844 × 390, 1024 × 690, 1024 × 768 and 1280 × 720. The 16 comparisons in Garden-Gate-1798779300.html passed offline layout, slider and actual-size checks at 320 and 1280 px. This was browser emulation. Physical phone testing is outstanding.

TypeScript, the production build and 1,220 tests passed. Geometry checks cover both posts and the walking surface up to the stairs. The Android package keeps the prior signing certificate, passed alignment and v2 and v3 signature verification and requests no permissions. All 75 web files including 20 GLBs matched the build. Its entry is `index-BUjgVaQX.js` and the city is `world--5hZ7sFz.js`.

At 05:09 UTC GitHub main still pointed at `d2b3197` and the Vercel preview for `e30ba5b` showed failure. The public city still served `index-BwhhaOob.js` and `world-CjKXq6E0.js`. The next rollout check is scheduled for January 1 at 18:03 UTC after the recorded hosting limit.

The six daylight views in Orchard-Website-and-APK-1798779300.html compare a walk in archived build 1798735702 with this release. The archived entry and world files matched those served by the public site byte for byte on January 1. Both replays used local files. The earlier run began in the parked Sierra at the same position reached in the new drive and followed the same walking inputs. All six comparisons passed offline checks at 320 and 1280 px.

In a separate run with an emulated device pixel ratio of two, the driver used Driving controls to select High, walked to the gate, turned the phone to landscape and walked back to the truck. Repeating that sequence with Performance reached the same position and angle. The two settings gave visibly different results on the narrow railings, foliage, stone edges and porch windows. Orchard-Phone-Detail-1798779300.html contains all three matched pairs. Its controls and actual-size view passed at 320 and 1280 px.

### Harbor Drive in the Sierra · build 1798776713

A separate replay of the preceding signed build finished the daylight circuit with active traffic. It used one Chromium session with gamepad inputs, walking keys and taps. The clock advanced in controlled steps. The recorded legs covered 9.538 km, excluding parking, the 138 m lodge turnaround and walking.

The Sierra drove from Pine Hills through Crown Center, stopped the engine at Alder Fuel and took on 3.034 L. The visitor parked by the library, crossed to the pier, ordered chowder at Salt & Fin and returned via the other crossing. After the restart the driver joined Ridge Highway, turned at the lodge and selected directions back to Pine Hills. The navigation read Arrived at (−1163.22, 393.39) and the final engine state was off. No contacts, resets, relocations or browser errors were recorded. Harbor-Drive-Sierra-1798776713.html shows 16 selected frames. This run does not cover the newer garden build or other weather.

### A sharper approach to Orchard Farm · January 1, 2027

- Reproduced a blurred drive in Auto with a controlled slowdown followed by steady 33.33 ms intervals. A phone capped at 30 FPS could never qualify for the old moving recovery. The road renderer now tries a limited increase and watches for late frames. Flight and the manual quality settings keep their existing behavior.
- At the garden gate, stop in front of the green mailbox on the right as you face the farmhouse. Open its hinged door and leave an illustrated card. Reopening the box brings the card onto the tray. Picking it up lowers the flag. The registered positions and door clearance follow the house on both sides of the road. A High graphics replay on foot left a card, retrieved it at 320 px, left it again, walked away and returned to take it back. The player then walked back to the Sierra.
- Offline Chromium drove the Sierra during the day and the Integra in night rain on both the earlier build and build 1798782099. Each replay started on the service lane, used chase and driver views, parked in the visitor bay, walked through the gate and opened the front door. The visitor switched the hall lights off and on, closed the door, walked back to the vehicle, restarted and drove on. All four replays ended without contacts or browser errors. These are short farm drives with gamepad inputs, touch emulation and walking keys.
- After recovery the driver view rose from 844 × 390 to 1,223 × 565. On the return drive, feeding in 15 intervals of 55 ms brought it back to 844 × 390. The comparison in Farm-Auto-1798782099.html includes 12 matched views with the still-view tradeoff. Orchard-Postcard-1798782099.html contains 10 images. Both files opened offline at widths of 320 and 1,280 px.
- TypeScript, the production build and all 1,223 tests passed. Android build 1798782099 uses the existing signing certificate, requests no permissions and contains 75 game files byte-matched to the production output, including 20 GLBs. The APK is 13,294,436 bytes. SHA-256 is `af4f6a9f52b1253c4f8e4d3eb7ebee336f534debe3d96be30ade6871ea44dd83`. Physical Android performance and installation remain unverified.

At 06:04 UTC GitHub main was at `d2b3197` and dev/mobile-simulator was at `e30ba5b` with a failed Vercel preview. The public city still served `index-BwhhaOob.js` and `world-CjKXq6E0.js`. The new files are `index-pFZZw4k2.js` and `world-WAVL5LnN.js`. The scheduled rollout check follows the recorded hosting limit at 18:03 UTC.

### Across the garden at Orchard Farm · January 1, 2027

The visitor drive had isolated clumps of grass beside the gravel. From the truck, the windbreak beyond the wheat looked like a row of repeating round crowns. From the gate, loose tufts met a flat lawn. Changes in `4986110` plant the two shallow drains, shape the cottage beds in front of the pickets and replace 21 repeated crowns with nine red alders and twelve Douglas-firs. The lupines and poppies have individual petals, stems and leaves. The stones sit in a curved strip of soil that follows the path. A first pass put three leaders too high for the approach to runway 36. Height now depends on the local ground elevation and clearance at the near edge of the trees.

- Built and signed Android 1798784933 with the previous certificate. Verified signatures v2 and v3, 75 bundled files including 20 GLB models and the permission-free manifest. The APK is 13,294,436 bytes. Its SHA-256 is `2641df4199d6f644a62ba728d3ca433d46511c1f7c3c118ab46c8ab7d3f77bde`. TypeScript, production compilation and all 1,224 tests passed.
- Replayed the last section of the drive from a saved position on the visitor lane at x = 1,155 m in offline Chromium using the signed package's game files. The Sierra in daylight and the Integra in night rain started, drove to the bay, parked and stopped the engine. Both visitors walked to the porch, opened the door, went into the hall, toggled the light, came out, closed the door and returned to the car. Both cars restarted and drove out of the bay past x = 1,181 m. No blocked travel or browser errors were recorded.
- In another walk on High, opened the farmhouse mailbox, left a postcard, opened it again, took the card and walked back to the Sierra. Compared the same viewpoints with 1798782099. Tested 320 × 568, 390 × 844, 844 × 390, 1,024 × 768 and 1,280 × 720 by browser emulation. The APK has not been tested on a physical Android device.
- Also replayed a saved copy of the public city. At the same starting position a red barn door filled the earlier chase view. The APK showed the truck, lane and house. Both Sierra runs stopped at x = 1,173.86 m in the visitor bay. Auto kept the public file's 3D view at 844 × 390 after a simulated slowdown. The APK recovered to 1,223 × 565. See PERFORMANCE.md for the difference between the public version and the last APK.

### Harbor Drive in night rain · build 1798782099

A separate full circuit used the preceding signed package and a controlled clock in one Chromium session. In active traffic the Sierra drove from Pine Hills through Crown Center, stopped at Alder Fuel and added 3.034 L. At Harbor Pier the driver parked by the library, crossed on foot, ordered cod chowder and used the other crossing to return. The Sierra joined Ridge Highway, drove the 138 m turnaround by the lodge and followed map directions back to Pine Hills. Navigation read Arrived at (−1163.21, 393.39) and the engine was switched off. The five driving legs totalled 9.538 km excluding parking, the turnaround and walking. No contacts, resets, relocations or browser errors were recorded. The offline gallery Harbor-Rain-Sierra-1798782099.html passed both 320 and 1,280 px layout checks with 16 frames.

### Comparing the release with the public city

Farm-Phone-1798784933.html has five pairs from the current public build and the APK. The 320 px gate view went from 320 × 524 to 463 × 759 physical scene pixels under the controlled replay. Orchard-Garden-1798784933.html adds 15 matched pairs from the two consecutive APKs. Both offline viewers passed image decoding, navigation, zoom and layout checks at 320 and 1,280 px.

At 06:55 UTC on January 1, main still pointed at `d2b3197`, and the Vercel preview for dev/mobile-simulator at `e30ba5b` still showed failure. The public site returned `index-BwhhaOob.js` and `world-CjKXq6E0.js`. Build 1798784933 contains `index-BhoYrpdU.js` and `world-DG6tGt9e.js`. The scheduled release check at 18:03 UTC follows the recorded hosting limit.

### Orchard Farm through the windshield and on foot · build 1798787480

The flower beds now keep their full detail close to the viewer and use fewer faces in the distance. The same clump can appear in the main and rear views without two copies of its vertices. The gate walk from the Sierra reached the mailbox, left and retrieved a card and returned without a recorded contact. The rainy Integra test covered both chase and driver approaches. The TypeScript build and all 1,226 tests passed. The signed intermediate APK passed the certificate and 75-file asset checks.

A separate cost appeared when the player walked away. In the 320 px portrait view of the gate at night, the engine drew 492,020 triangles for the parked Integra in the shadow pass. The next comparison checks which of these can reach the visible path.

### A clearer walk to Orchard Farm · Android 1798788343

The road sun follows you on foot. Looking away from the parked car now skips the parts whose shadows cannot reach the screen, with a margin for the filter. The renderer checks each moving part in its current position. Looking back towards the Integra restores its visible shadows. In a 320 px portrait replay in rain, the entrance went from 177 draws and 708,241 total triangles in build 1798784933 to 47 draws and 215,243 triangles. In daylight the same view with the Sierra parked behind the player went from 412 draws and 479,051 triangles to 70 draws and 265,047 triangles. The camera remained at 463 × 759 scene pixels for both comparisons.

Replayed the files from the signed APK in offline Chromium with touch, simulated gamepad, keyboard and a controlled clock. From saved starts on the visitor lane, the Sierra in daylight and the Integra at night in rain started, drove, switched between chase and cab, parked and shut down. Both walks opened the farmhouse, toggled the hall lights, closed the door and returned to the car. Both cars restarted and drove out. The High walk used the garden gate and mailbox, left a postcard, retrieved it and returned to the truck. These three runs completed without recorded contacts or browser errors. Tested 320 × 568, 390 × 844, 844 × 390, 1,024 × 768 and 1,280 × 720. No physical Android device was available.

All 1,228 tests, TypeScript and Vite passed. APK v2 and v3 signatures passed with the previous signing certificate. All 75 files, including 20 GLBs, matched the web build. The manifest requests no permissions. Engine-Sandbox-Farm-1798788343.apk is 13,302,628 bytes with SHA-256 `e7f3722e13f949bd60280f82f05dabce6b1e05379c619a5e180fd95118d0254f`.

Farm-Phone-1798788343.html compares the public city saved earlier today with this APK using five pairs of raw frames. In the same chase view the barn blocked the public camera while the APK showed the entire Sierra and the lane ahead. Orchard-Detail-1798788343.html adds nine pairs against 1798784933. Offline image decoding, navigation, zoom and layout checks passed at 320 and 1,280 px for both galleries.

### Harbor Drive in rain · Integra 1798784933

The preceding signed garden build completed all five legs in active traffic at night in one Chromium session. The Integra started in Pine Hills, reached Crown Center, took on 3.034 L at Alder Fuel and parked at Harbor Pier. The player crossed on foot, ordered chowder at Salt & Fin, used the opposite crossing and returned to the same car. The drive continued to Ridge Highway, through the turnaround at the lodge and back via the map to the Pine Hills bay. Navigation reported Arrived at (−1162.62, 393.41). The car stopped and the ignition was switched off. The five road segments totalled 9.531 km, excluding the turnaround and parking manoeuvres. The run recorded zero contacts, resets or browser errors. Harbor-Rain-Integra-1798784933.html passed the 16-frame checks at both widths.

### Web release check · January 1, 2027 at 07:57 UTC

GitHub still showed main at `d2b3197` and the failed Vercel preview at `e30ba5b` on dev/mobile-simulator. The public URL served `index-BwhhaOob.js` and `world-CjKXq6E0.js`. Android 1798788343 contains `index-CrLJsieN.js` and `world-CKdRS6J_.js`. The recorded deployment limit runs to 17:54:42 UTC. The pending check at 18:03 UTC requires a successful preview before any production promotion.

### Orchard Farm paths and a clear night on Harbor Drive · January 1, 2027

The red spot on the visitor board locates the player on the parking side. Face the board and stop to read it. Find apples marks the route along the cider counter and under the arch. Find mill follows the end of the visitor stripes before crossing toward the wheat. All paths resets the board. Turning away releases the camera. The parking side retains the garden arrow and has a matching apple crest. The illustrations share the existing atlas. Larger lettering and more light along the lower edge help at night.

With 1798791064 a walk from the Sierra reached the arch, picked an apple, confirmed the basket message and returned to the car. A second walk from the Integra reached the mill and operated its brake. On the return the walker stopped at the corner of the parked car. The revised path goes 4.2 m beyond the bay centre. The tests now sweep the approach against both parked vehicles as well as static obstacles and check that the actual destination actions are in reach.

With 1798791914 the Sierra by day and Integra in night rain started, drove into the bay, parked with zero recorded vehicle contacts and shut down. Both walks entered the farmhouse, switched the lights off and on, closed the door and selected each path. They continued around the parked car, stopped and released the wind pump, returned to the reset guide, re-entered the vehicle and drove out. Auto held 1223 × 501 on the returning phone view at the house. The 568 × 320 check revealed that even the shorter directions could obscure the map, so 1798792853 stacks the directions above the action button on short landscape screens.

A separate continuous clear-night Integra trip on 1798788343 covered 9,530.9 m across five measured driving legs with live traffic. At Alder Fuel the tank went from 37.406 to 40.440 L. The driver parked at the waterfront, walked to Salt & Fin for chowder, crossed back, merged onto Ridge Highway, followed the 136 m turnaround and returned to Pine Hills. The car ended parked at rest with the engine off, no recorded vehicle contacts and no reset or relocation. The 16-frame album passed offline checks at 320 and 1280 px. All these runs used controlled input, a simulated clock and sampled frames in Chromium.

All 1,230 tests passed with the corrected path. TypeScript, the focused farm checks, the production build, signature and asset checks passed again with the final layout. Each of the 75 web files in 1798792853 matched the build. The package uses the existing signing certificate, includes all 20 GLBs and requests no Android permissions. On that build the Integra map walk verified a clear gap between the guide and the prompt at 320 × 568, 568 × 320, 667 × 375, 844 × 390 and 1024 × 768. The 20-pair offline gallery passed at widths of 320 and 1280. The device checks used emulation. No physical phone was tested.

At 08:53 UTC, GitHub still showed main at `d2b3197` and dev/mobile-simulator at `e30ba5b` with the failed Vercel preview. The public city still served `index-BwhhaOob.js` and `world-CjKXq6E0.js`. The new APK contains `index-CsEYJY5k.js` and `world-xm6V1o5Q.js`. The existing release check is scheduled for 18:03 UTC after the recorded hosting limit expires at 17:54:42 UTC.

### From the barn to Orchard Walk

The Sierra’s windshield and chase views in 1798792853 showed four straight stripes where the gravel opened out of the yard. From the ground the nearest trees had an empty verge and repeated foliage. The lane now has two wandering wheel paths, traces of older passes, patches of gravel, mixed grass and flowers and a feathered connection with the old surface. Two picking stations flank the drive. Each has a field bin, a flared tripod ladder and a hooded light. The first phone pass showed a ladder nearly edge-on. Turning it and moving the lamp opened the view of the rungs.

The first picking prototype showed painted fruit stretched across straight-edged leaf sheets at eye level. The close sprays now branch in three dimensions. Forty-five low apples are available on both sides of the drive in addition to the 36 in the visitor row. Ground checks covered all the bin bases and ladder feet, the open centre of the drive and a successful pick from each of the 15 new trees.

The signed scenery build 1798795575 passed TypeScript, the production build, all 1,232 tests, asset and signature verification. Chromium drove the Sierra about 252 metres through eight stops in daylight, turning from the barn to the fields, through the gate and west toward the fork. Maximum sampled rear axle distance from a route point was 0.83 m or less. There were no reported blocked travel events, browser errors, relocations or resets. An independent run parked the Sierra, walked from its door past the bin and ladder, picked a low apple into a basket, walked back, started the engine and drove to the pillars. That run used 320 × 568, 390 × 844, 844 × 390, 1024 × 768 and 1280 × 720 emulation. The narrowest walking controls overlap a small part of the bin. The selected apple could still sit partly below the landscape frame.

Runs used a controlled clock and the game’s driving and walking inputs with selected WebGL frames rendered. The first baseline walk captured the approach but its simulated controller held the brake when returning from walking. Releasing it before reactivation restored the return drive. The intermediate lighting prototype supplied visual checks only. Its two unfinished replays were retired when the updated foliage was ready.

### Keeping the apple in frame

In build 1798795575 the closest offered apple at the west row was cut off by the bottom edge of the 844 × 390 view. Both rows now report the selected apple’s height to the walking camera. Tests compare the target with the actual instance after placing the trees on the ground. The signed update 1798796423 repeated the Sierra drive to the trees, walk along the lane, pick and return drive. After the pause the whole apple was in frame at 844 × 390, 320 × 568 and again at 844 × 390. The basket contained the picked fruit and its branch stayed bare in the next view. The Sierra continued to the gate with no blocked travel. The same walk included 390 × 844, 1024 × 768 and 1280 × 720. The Integra covered 251 metres from the barn through eight stops in rain at night. The largest sampled distance from a route point was 0.62 m or less, with zero blocked travel, browser errors or resets.

TypeScript, Vite, all 1,232 tests, the Android manifest, the signing certificate and all 75 bundled files passed the final checks. The APK contains 20 GLBs and requests no permissions. APK SHA-256 is `12c6b68c5f66bf0d5f5d898ebe1a820acc92563394ba5d6e5b453b40e3161d0f`. Chromium tested the game from the extracted files, using controller and keyboard input and touch actions on a controlled clock. Only selected frames were rendered. There was no physical Android test. Both the four-comparison and 16-comparison viewers passed image load, layout, selection, slider and actual-size checks using offline HTTP responses at 320 and 1280 pixels wide. Direct file URLs were blocked by the cloud browser.

At 09:56 UTC on January 1, GitHub still showed main at `d2b3197` and dev/mobile-simulator at `e30ba5b` with the failed preview. The public site still served `index-BwhhaOob.js` and `world-CjKXq6E0.js`. The latest APK uses `index-BUxGjdNC.js` and `world-GAM9D6yh.js`. The existing 18:03 UTC release check follows the recorded Vercel deployment limit ending at 17:54:42 UTC. The new code is pending publication.

### The orchard floor and the walk back after dark

Android build 1798798499 adds wood chip beds, mown grass aisles, roots, clover, fallen leaves and individual leaves on the low branches. Twelve new path lights pick out the first grass aisle on each side of the drive. A geometry check found no intersections between the lanterns and nearby trees or shoots. The tests keep a clear width of 2.7 m on both sides.

I replayed the approach from a saved position on the gravel with the Sierra in daylight and the Integra in rain at night. In both runs I parked, stopped the engine, walked to the ladder, picked an apple, walked between the trunks with the basket, got back in, started the car and drove to the gateposts. Both ended with zero reported contacts and no browser errors. Chromium ran the files from the signed APK offline with touch, keyboard and simulated controller input. The checks used a controlled clock and rendered selected frames, including the Sierra at 320 × 568, 390 × 844, 844 × 390, 1024 × 768 and 1280 × 720. These are browser sizes. Physical phone performance and installation remain untested.

Twelve before and after pairs from 1798796423 and 1798798499 passed viewer checks at 320 and 1280 pixels. TypeScript, Vite and all 1,232 tests passed after correcting a new test that put its rear camera inside the crown during a one-sided visibility check. The build matched all 75 packaged assets, retained the signing certificate and requested no Android permissions. Its SHA-256 is `b5c76abae6cb02d94645ad79b17fa008346c1163e740e0c264c810cb46d3ab20`. The web release remains queued behind the Vercel deployment limit.

### Leaves in the mirror and the farm on small screens

The rendered Integra showed the same ten sets of close leaves in both cameras. Build 1798799344 tests the position of each spray in the windshield and mirror. At the same stop in rain, two trees in each lens needed individual leaves, with 29,952 fewer triangles submitted. The trunks, taller foliage and fruit stay in their own batches.

The Sierra drove out from the barn on desktop in 1798798499. It covered about 252 m along the drive and Orchard Walk. Seven views caught the truck in motion, from the first ladder at 18 mph to the fields beyond the turn. The route finished with no collision reports or browser errors. The new APK repeated the daylight Sierra and rainy night Integra visits. Both drivers parked, shut down, got out, picked an apple, carried the basket through the grass, walked back, restarted and drove on with zero reported contacts.

The public page, entry script and world script matched the archived site copy. The new game and public game recorded the same Sierra approach and stop. The 320 px view beside the barn went from a 320 × 524 render buffer on the site to 463 × 759 in the new game. I also checked 390 × 844, 844 × 390, 1024 × 768 and 1280 × 720 browser layouts. The four-pair viewer passed the slider, selection, actual size and layout checks at both 320 and 1280 px. The tests replay local game files using Chromium with simulated controls and a controlled clock. They render selected frames on a software GPU. There was no Android phone test.

TypeScript, Vite, all 1,232 tests, the package manifest, v2 and v3 signing checks and the original certificate passed. The APK has the same 75 files as the web build, including 20 GLBs, and requests no permissions. The package is 13,310,820 bytes. Its SHA-256 is `bef3939f1cf19858da697b4e749eb4f8bb3c3718560fffb4a158d80bc5d25487`.

The final Sierra run covered 251.7 m from the barn to the fork, with a full stop at the Orchard Walk exit before the turn. All four braking points recorded zero end speed. No collisions or browser errors were reported. The full comparison viewer passed all 16 pairs at 320 and 1280 pixels wide. The first four compare the website and new APK. The other twelve compare Android builds 1798796423 and 1798799344.

At 10:54 UTC on January 1, GitHub still showed main at `d2b3197` and dev/mobile-simulator at `e30ba5b` with the failed preview. The public city still used `index-BwhhaOob.js` and `world-CjKXq6E0.js`. The new files are `index-BMINOGvF.js` and `world-D0pmnYyf.js`. The release check is scheduled for 18:03 UTC, after the recorded Vercel limit ends at 17:54:42 UTC. Publication is still pending.

### Lavender Hill · January 1, 2027

The ground between the fork on Orchard Walk and Southport Road was a nearly unbroken lawn. The new turn through the split rails leads to a gravel loop and a timber drying shed, with 2,384 lavender plants on the surrounding land. The highest sampled ground is 4.33 m above the approach. The path climbs at up to 6.5% and crosses a level landing at 2.08 m. The change leaves the adjoining road at its existing height.

The first drive exposed an empty patch behind the loop, a hard-to-read sign, weeds on the driveway and light spilling across the tin roof. The walk revealed a gap under one lantern and a steep slope across the bench. The final build reverses the misplaced block of rows, moves and enlarges the sign, clears the gravel, shades the roof, seats the posts and grades the path. The cut flowers now have tapered tips, paired leaves and shadows beneath their vases.

In offline Chromium, the Sierra in clear daylight and the Integra in night rain completed eight driving legs each. Each car parked by the shed, shut down, and restarted after a walk to the rack and bench. Both returned through the gate, continued toward Port Alder and stopped with no blocked movements or browser errors. The eight stop positions per car were within 3 cm of their positions in build 1798799344. Both walkers lowered and raised the rack, sat down, stood up and walked back to the car. The rendering trace showed the rack and ropes move together and return to the original height.

Build 1798802810 passed TypeScript, Vite, 1,232 tests, the APK manifest and signature checks, and a byte comparison of all 75 game files including 20 GLBs. The Android signing certificate is unchanged. The 12-view offline comparison passed at 320 and 1280 px. Browser captures cover 320 × 568, 390 × 844, 844 × 390, 1024 × 768 and 1280 × 720 emulated viewports. Physical Android installation and sustained mobile performance remain unverified.

At 11:46 UTC, GitHub still showed main at `d2b3197` and dev/mobile-simulator at `e30ba5b`. The public site returned `index-BwhhaOob.js` and `world-CjKXq6E0.js`. This build has `index-DzD5CSEi.js` and `world-B06fOQV9.js`. The Vercel release window for this checkpoint opens at 17:54:42 UTC.

### Checking the lavender from the road · January 1, 2027

Build 1798804335 keeps all modeled leaves and cut stems. It joins distant whorls on the same spike and skips row calculations under the gravel. The Sierra in daylight and Integra in rain at night repeated the eight driving legs and the full walk from the signed APK’s game files. Each stop was within 3.3 cm of its original position in build 1798799344. No blocked travel, console errors or browser errors were recorded. At the counter, the rack’s height returned to the same value after each cycle. The screenshots cover the five emulated viewport sizes and the 12-view comparison passed at both widths.

The first rack detail test left the camera looking at the shed. A later ray missed road triangles removed by that camera. Restoring the full terrain index between the checks fixed the test setup. All 18 field tests and a fresh 1,232-test run passed, as did TypeScript, Vite, Android manifest, certificate, checksum and asset checks.

At 12:12 UTC the public city and GitHub branches still matched the previous check. The updated entry is `index-lZHlVSFn.js` and the world chunk is `world-DbYsIkGZ.js`. Production verification remains pending.

### Meadow Trail through the Orchard Walk fence · January 1, 2027

The farm edge facing the Southport crossing had two benches, a continuous fence and a view of a flat lawn. The western landing now runs through a lighted arch, with the hedge, fence, walkable surfaces and collisions cut to match. The 2.26 m concrete ramp drops 15 cm over 3.24 m. The gravel walk runs through mixed wildflowers, past seven painted hive boxes and an observation window, and up to the lavender beds. The dashboard shows the route and the apiary.

The sign distances come from the curve. From the top of the ramp the display is 34.87 m along the path, the bench 124.53 m and the drying shed 177.13 m. The graded climb reaches 2.08 m with a maximum longitudinal grade of 4.47%. On the first pass the right side of the trail looked empty. Fifteen alders and new swathes of flowering grass now follow a wooded rise. The first rise tilted one edge of the walk at x = 808.82. Moving its toe past the fourth row of the survey restored the cross slope. Ray checks cover the new surface at fifteen locations.

Chromium drove the Integra into the southbound parking bay, crossed on foot, used both benches, opened and closed the shutters and returned to the car in the first playable build. A baseline pull-out hit queued traffic. In the replay there were stopped cars at x = 716.44 and 724.29 in the same lane. A driver waiting for a gap cleared the intersection with the original traffic and collision rules. The later driver also makes a full stop before the crossing.

In build 1798807761 the view settles on the comb when a visitor faces it at close range. The shorter nameplate fits 320 px portrait. The entrance hint identifies Meadow Trail. The screen checks include 320 × 568, 390 × 844, 844 × 390, 1024 × 768 and 1280 × 720. The tablet walk uncovered a separate district label issue near the apiary. The boundary correction is being checked separately.

All 45 field and crossing checks and the complete 1,232-test run passed. TypeScript and the production build passed. The signed APK included all 75 game files and 20 GLBs, retained the local certificate and requested no Android permissions. These runs used a browser with the extracted game files. Installation and frame rate on Android hardware remain untested.

### Following the farm boundary · January 1, 2027

The tablet showed Market Street about 100 mm before the full valley terrain started. The old district lookup extended only 18 m from the centre of Marina Way. Build 1798808892 shares the actual entrance rectangle with the terrain. The original curb stop stays in South Inlet. A replay drove the Integra from town, parked, stopped at the bench and continued through the gate. The visible map label read South Inlet at all eight checks, including x = 772.90 m on the bend and x = 786.48 m at the viewing window. The shutters opened and closed. Automated checks also walk the entire bend at 22 cm intervals and keep the adjoining city outside the boundary.

In the scenery build, the Integra in daylight completed the walk to the seat, the return on foot and ten driving legs from town into the valley. The Sierra at night in rain also completed the walk and restarted. It cleared the parked lane and stopped at the line, then the test driver drove into a moving pickup on Southport. The driver had inspected only the 16 m list of vehicles used for nearby collisions. Two contact events occurred in that one manoeuvre. The separate rainy retry in the boundary build used the full traffic list to check the approaches up to 90 m away. The road was clear at the stop, and the pickup completed all seven driving legs from town to the farm with no contact. This was a fresh traffic sequence. No game traffic or collision code changed. In the other direction the Sierra by day and the Integra in nighttime rain both completed nine legs into Port Alder without blocked travel.

The final TypeScript check, production build and all 1,232 tests passed. The APK matched all 75 files, 20 GLBs and the previous certificate. Its SHA-256 is `acfc9d7f8fc8d8b0a9faf6ed636b3d18fa9e77d0693b1bd3150505fdedca3a71`. The self-contained gallery contains 18 pairs of gameplay frames. The single large browser response timed out, and Chromium blocked file URLs. Feeding the same HTML to an offline document in smaller chunks verified decoding, the slider and actual-size view, the measurement table and the help panel at widths of 320 and 1280 pixels. The HTML is about 60 MiB. Individual PNGs are available separately.

The two timing runs compared the signed game files at the same coordinates. Both used 1223 × 565 buffers. The median time increase within 48 matched pairs was 9.7% in software WebGL. See PERFORMANCE for the timing distribution and renderer counts. Android hardware timing remains open.

At 13:47 UTC on January 1, GitHub showed main at `d2b3197` and dev/mobile-simulator at `e30ba5b`. The public city still returned `index-BwhhaOob.js` and `world-CjKXq6E0.js`. The map build contains `index-D3Zz5VSv.js` and `world-CBkhzRs9.js`. The hosting window reopens at 17:54:42 UTC. The existing rollout job must verify a successful preview before advancing main and checking the public city.

### Stone on Orchard Walk and Meadow Trail · January 1, 2027

The two long tracks out of the orchard looked painted on, particularly under the pickup. Now each lane has a worn pair of tyre paths with loose grey aggregate around them. Lighting catches individual chips. Rain darkens the ruts and softens the relief. Meadow Trail uses finer gravel with a packed centre and a loose edge. A first version changed colour where the stones merged into the distance. Build 1798812427 uses the measured average of the stone texture there.

The Sierra drove into Port Alder in daylight and the Integra repeated the run in night rain. Both made all nine stops without blocked travel in the controlled browser replay. In a separate trip the Integra parked on Marina Way. The driver crossed Southport on foot, sat at the bench, walked through the arch and opened and closed the observation hive. I inspected driver, chase and walking frames. The walk included 320 × 568, 390 × 844, 844 × 390, 1024 × 768 and 1280 × 720 touch layouts in Chromium. The ten-pair offline gallery passed image decoding, size, slider, controls and layout checks at widths of 320 and 1280 pixels.

At the same buffer size, the mean difference between adjacent pixels on the gravel beside the Sierra rose from 3.83 to 5.58 on an 8-bit scale. In the same view, hiding scenery behind solid buildings saved 20 calls and 65,252 triangles. PERFORMANCE gives the sample locations, renderer counts and the limits of this comparison. The new material occupies about 1.33 MiB including mipmaps.

TypeScript, the production build and all 1,235 tests passed. The signed APK contains the same 75 files and 20 GLBs as the web build. It retained the certificate and requests no Android permissions. Its SHA-256 is `1954df3adbe18b49de171a6ed10eb0560f468de7b9a87d087646733be848d922`. The browser checks use the game files extracted from the APK. Installation, frame pacing and motion on physical Android hardware remain untested.

At 14:32 UTC on January 1, main remained at `d2b3197` with a successful Vercel deployment. The preview for `e30ba5b` on dev/mobile-simulator was still marked failed. The public city returned `index-BwhhaOob.js` and `world-CjKXq6E0.js`. The APK contains `index-DUD39bFg.js` and `world-BqmqWxHK.js`. The scheduled 18:03 UTC check follows the recorded 17:54:42 UTC hosting limit. Keep production on the successful release until a new preview passes.

I compared three builds in 30 groups from the parked Sierra. The new scene submitted fewer triangles in the same view. It finished faster than the previous build in 16 groups. The spread of the timings leaves the effect on frame rate uncertain. The controlled measurements and raw samples accompany the APK.

### Yielding at the Orchard Walk exit · January 1, 2027

A detour on foot through the large lawn beside Marina Way changed the arrival time at Southport. The visitor stepped out while the stripes were clear. A delivery van reached them a little later, stopped across the walk and held the visitor at x = 736.73 m. The approach check on its own could miss someone entering the exit crossing after traffic had already reserved the junction. Build 1798814745 also measures the distance along the remaining path to the exit stripes.

The two automated van scenarios check that a person crosses without touching the vehicle and that the van leaves again. A sweep of 411 starting positions found 40 prolonged blockages before the change and none afterward. Normal browser traffic also varies. One repeat with the previous APK passed with a different set of vehicles.

In Chromium the Integra in daylight and Sierra in night rain drove from Marina Way to the last parking bay without contact. In both sessions the driver switched off, walked through the park, returned to the sidewalk, crossed Southport, sat on the bench and reached the Meadow Trail gate. The new APK passed TypeScript, production packaging and all 1,236 tests. Its 75 bundled files, including all 20 GLBs, matched the web build. Signing verification passed with the same certificate and the manifest requested no permissions. The SHA-256 is `39d688625b79d5d2960c76a234423917a492761b9ec06a5fd42ba3746c90cc02`. Browser checks used the extracted assets. Installation and sustained phone performance remain open.

At 15:07 UTC the GitHub tips were still `d2b3197` on main and `e30ba5b` with a failed preview on dev/mobile-simulator. The live city still returned `index-BwhhaOob.js` and `world-CjKXq6E0.js`. The build to check after the Vercel limit uses `index-DDPFv4n5.js` and `world-Diw2nVuM.js`.

For a matched browser comparison I used the existing traffic snapshot reader at the curb. I exchanged the turning car with a through van so that only one vehicle started in that lane segment. Both runs started it at x = 738.15 m, z = −1159.80 m, travelling at 8.2 m/s. The two screenshots were captured at the same walking position (736.565, −1139.815). In 1798812427 the vehicle stood across the crossing for the remaining 26.27 simulated seconds. In 1798814745 the van waited before the stripes and the visitor reached x = 751.985 m. The van had resumed at 9.19 m/s by the last sample. The controlled case used live traffic and normal walking collisions throughout.

### From Marina Gardens to Orchard Farm · January 1, 2027

The view from the South Inlet parking bay was almost all grass as far as the next houses. A new 53 m walk now climbs into the park between beds of camas, Oregon sunshine and coastal strawberry. Two cedar arbors face the flowers, with lights on the path and a field guide at the green sign. The original Southport crossing and the route into the farm stay open. Choose South Inlet for the garden or Orchard Farm for the farmhouse.

The first garden build reached 650 instanced meshes, one above the tested budget. Build 1798818070 puts the sign faces on the plant texture, filters sections by camera and includes contact shadows beneath the trees, plants and light fixtures. Its TypeScript check, production build and all 1,238 tests passed. The APK uses the previous signing certificate, asks for no Android permissions and matched all 75 game files, including the 20 GLBs. SHA-256 is `0a84d0c04e5472eb0ba5d3815577ce5438b03db3bfd7940e26133c220424b39d`.

Chromium drove the Integra in daylight and the Sierra in rain at night. Both parked, switched off and continued on foot through the garden and across Southport to the bench and Meadow Trail gate. The Integra driver also sat under both arbors, walked to the end of the 53 m path and back, and opened the field guide. The two runs recorded no blocked driving events, resets or script errors. In a separate replay the visitor started in the parked Sierra beside the apple stand and walked through the farmhouse gate. These were software WebGL runs using a test clock, gamepad inputs, keyboard walking and emulated taps at 320 × 568, 390 × 844, 844 × 390, 1024 × 768 and 1280 × 720. Physical Android performance remains unverified.

The 14 comparisons in `Orchard-Compare-1798818070.html` passed offline checks at 320 and 1280 px widths. The first four show the farmhouse relative to archived build 1798735702. Its entry and world files matched the public city byte for byte at 15:42 UTC. The other ten compare the Marina Way approach with build 1798814745.

At 16:05 UTC GitHub still showed production at `d2b3197` and a failed preview at `e30ba5b` on dev/mobile-simulator. The public entry and world were `index-BwhhaOob.js` and `world-CjKXq6E0.js`. The new package contains `index-C4NQrUb0.js` and `world-9A_cXGIT.js`. The existing rollout check follows the recorded hosting limit at 17:54:42 UTC. Verify the preview before moving main.

### A clearer view at the gate and a lighter garden · January 1, 2027

At the end of the same walk, the archived public game rendered 320 × 524 scene pixels on a high-density portrait display and build 1798820595 rendered 640 × 1048. I replayed the same transition from slow frames to a steady 33.3 ms in both games. Both visitors finished at x = 1177.066 m and z = −1049.042 m. The landscape view immediately after rotation was 844 × 346 in the public game and 1298 × 532 in the new package. The measurements use emulated screens, a controlled clock and Auto quality. The eight comparisons in `Orchard-Sharpness-1798820595.html` passed offline checks at 320 and 1280 px.

The ground cover now draws in shorter sections, with lamp and shadow values interpolated across the plants and a separate opaque field guide. At the Sierra bay this saved 8,404 submitted triangles. The Integra in daylight and Sierra in night rain drove to the last parking bay on Marina Way, switched off and walked on to the gate of Meadow Trail across Southport. Neither drive reported a contact. The daylight visitor used the two garden seats, returned from the far end of the path and opened the field guide. On the other side of the road both visitors sat on the bench and stood up again. There were no resets or script errors.

Build 1798820595 passed TypeScript, production compilation and all 1,239 tests. The signed APK matched all 75 game files including 20 GLBs, requested no Android permissions and kept the same certificate. SHA-256 is `4027a950ac012e92fb05b7ff96b425083e54361f7688cc104e8fba9100f32188`. The comparison with the original lawn still showed extra rendering cost in the view towards the runway. See PERFORMANCE.md for the timing ranges.

### Marina Way and the farm turnoff · January 1, 2027

Build 1798822009 combines the parked companion’s fixed parts while preserving the visible geometry and leaving the interactive aircraft alone. In the 320 px view beside the garden sign, draw calls fell from 646 to 295 and both frames used 809,041 triangles. At the parked Sierra, the grouped model saved 351 calls and the frame took 15.8% less time in the median paired comparison. The software renderer still needed 12.1% more time than it took for the original empty lawn.

The Integra drove out to the garden and parked, with zero contacts. The visitor continued on foot across Southport to the bench and Meadow Trail gate. A separate Sierra replay reproduced the 640 × 1048 portrait scene at the farmhouse and 1298 × 532 immediately after rotation. At the airfield the parked companion was visible through the Integra windscreen and on foot close to the wing. Chromium ran these checks against the signed package with emulated input. The eight pairs in `Orchard-Compare-1798822009.html` passed offline at 320 and 1280 px. Physical Android testing remains open.

TypeScript, the web build and all 1,240 tests passed. The APK requested no permissions, used the previous signing certificate and matched all 76 web files, including 20 GLBs. Its SHA-256 is `3e4540cafa416aa9b9b3ef318818a8f5f89d60f742a3c83e2e31767924e04136`. At 17:24 UTC the public site still served `index-BwhhaOob.js` and `world-CjKXq6E0.js` from the release at `d2b3197`. The pending release contains `index-ClORVvd3.js` and `world-irx4gttI.js`. GitHub still showed the failed preview on `e30ba5b`. The recorded deployment window reopens at 17:54:42 UTC.

### Orchard Farm production check · January 1, 2027

After the deployment window reopened, the preview and production builds passed for `a463d6e`. Both branches reached that commit. The public site's entry and world scripts matched signed build 1798822009 byte for byte. Chromium walked from the parked Sierra to the gate on the live site, turned from portrait to landscape, returned to the truck, started it, moved off and braked to a stop. The live gate views reproduced 640 × 1048 and 1298 × 532 scene pixels on the two emulated screens.

In the packaged build the daylight Sierra completed 9.54 km across the five Harbor Drive legs including the trip back to Pine Hills. It refuelled at Alder Fuel, parked near the library and stopped at Salt & Fin for chowder on foot. The driver continued up Ridge Highway and returned to Pine Hills with no contact events or resets. The trip used emulated controls and a test clock.

### The windmill yard at Orchard Farm · January 1, 2027

The gravel between the two planted drains was empty. The red and gray Alder Utility 4 now faces the packing house. A visitor can see the steering linkage, engine, rear hitch, ribbed front tyres and individual rear tread blocks. Step up from either side to sit behind the steering wheel. The switch lights the three gauges, both front lenses and the red tail lamp. Leave it on, step down and walk around the front to see the two pools of light.

The first city render lost the printed faces when the city compacted the colour buffer. Keeping the small lens buffer writable restored them. The new regression test runs that compaction step, switches both ways, checks the four tyre contacts and approaches the seat from both sides. TypeScript, production packaging and all 1,241 tests passed.

The signed Android build is 1798827816. Its SHA-256 is `7fc553b0eb0bae081aae4b4f4f7f79befce023b2f4d9402958d70474397134ef`. The package kept the previous certificate, requests no permissions and contains all 76 build files including 20 vehicle models. Chromium used the extracted files offline, with a controlled clock, emulated touch, keyboard and gamepad input, and software WebGL. The checks covered 320 × 568, 390 × 844, 844 × 390, 1,024 × 768 and 1,280 × 720 viewports. Physical Android installation, motion and frame pacing remain unverified.

Both visits started with the vehicle parked in the visitor bay. I walked over, climbed on twice, switched the lamps on and off, and returned to the car on foot. I started the engine, drove around the yard in driver and chase views with an emulated gamepad, braked at the original bay and shut down. The Sierra in daylight stopped 2.1 cm from its initial position. The Integra in night rain stopped 3.7 cm away. Neither trip generated a blocked-travel event or needed a reset. The seven-pair offline comparison passed zoom, slider, image and layout checks at 320 and 1,280 px.

### From the farmhouse to Alder Heights · January 1, 2027

Both branches reached `05a745d`. The live city and the signed 1798827816 package served the same driving and world scripts. The public browser visit included walking to the tractor and driving away. In a separate run on the packaged files the Integra completed 9.531 km of Harbor Drive in night rain, refuelled by 3.03 L, parked and walked to Salt & Fin for chowder, crossed Westview, climbed Ridge Highway and returned to Pine Hills. There were no blocked-travel events or resets.

That drive exposed a stretch of wet asphalt where the paint was visible long after the lane surface disappeared. The LED beams in the Integra and Sierra now reach farther along the road. Each projector picks up the grain of the lane and the worn tracks at the orchard. Turning on high beams keeps the foreground and lights more of the distant shoulder.

The production build, TypeScript and 15 projector and obstruction tests passed. Chromium captured matched wet approaches on Ridge Highway and Orchard Walk. The Integra check covered 320 × 568, 390 × 844, 844 × 390, 1,024 × 768 and 1,280 × 720 views, dipped beams, high beams, fog, automatic lighting, driving, braking, engine cutoff and walking. The phone and tablet sizes used touch emulation.

### Walking beside the Glasshouse · January 1, 2027

After stepping out near Alder Heights, the scene was rendering distant South Inlet crops in full detail. The room's visibility flag was disabling the outdoor camera filter within 136 m of the house. The mirrors have their own layer and the room already retains reflected objects. Keeping the final walking camera for the outdoor scene removed 9,795,761 triangles in the matched view. A separate Chromium check rendered both mirrors in portrait and landscape, confirmed suite draws in the reflection target and turned away to check that the reflector switched off.

The development lighting checkpoint `28c8457` passed deployment. TypeScript, the production build and all 1,242 tests passed. The combined Android package is 1798832686. Its SHA-256 is `63b1f06003c7e36fd5f1ab7bd7e83fb1b8c11c8d5e831004c6dc0d7f126bffd2`. All 76 assets, including 20 vehicle model files, matched the build. Android signature schemes v2 and v3 passed with the previous certificate. The manifest requests no permissions. The checks used the extracted game in Chromium with software WebGL. Physical installation and device performance remain unverified.

### Orchard Farm packing house · January 1, 2027

The view across the visitor bay now shows a larger painted apple sign, raised red battens and two sliding doors with four lights each. From the yard look under the folded metal hood for the hanger wheels and rail. The moving panels cleared the wall and fixed trim in 27,540 ray samples over 17 positions, with 1.5 mm of clearance at the lower fasteners.

The control box was below the standing camera at 844 × 390. A pedestal now brings both buttons and the run lamp into view. Starting the line turns the gripped sleeves and the apples together. A gear housing, guard, finned motor, conduit and shaft ends are visible from the aisle. Daylight projects through the window frames and the hanging lamps light the inner walls after dark.

Chromium ran the signed game files in daylight with the Sierra and in night rain with the Integra. Both visits used the sliding doors, started the rollers, took an apple and stopped the machine. During a daylight visit at 844 × 390 the sampled apple advanced 35.45 cm between captures. The roller angle changed and the run lamp was lit. Two more captures after stopping had identical shaft angles and apple coordinates, and the lamp was off. The visit included 320 × 568, 390 × 844, 1024 × 768 and 1280 × 720 touch emulation.

TypeScript, the production build and all 1,243 tests passed. Android build 1798835934 has the previous signing certificate. Its 76 game files matched the web build byte for byte. The APK SHA-256 is `e25f350f323c1b13394b36dba94c3d7d398f471d436c9535fa4789d085c372b3`. Physical phone installation and frame pacing remain open.

### Orchard Farm from the driver's seat · January 1, 2027

The Sierra's chase camera showed the back of the road sign over the cab. At the other end of the drive the driver could see the visitor board only after beginning the turn. The double arrow now faces the exit lane across Orchard Walk. An advance arrow beside the packing house points into the parking lane. A shaded lamp lights the new apple panel on the barn. Roses and ground cover follow the sills and the low shoulders.

The visible gravel used to finish 90 mm below the suspension surface as the drive approached the yard. A comparison of 6,069 downward rays before and after the change found that the maximum difference fell below 0.01 mm. The centre of the drive crests 0.585 m above the yard. Checking the next bend separately exposed another gap at the inside wheel. The finished gravel now follows that curve into the chalk bay.

TypeScript and the web build passed. All 1,243 tests passed during development. After the junction sign moved, all 20 field tests passed again, including the exit sightline. Android build 1798839308 uses the previous signing certificate and requests no permissions. All 76 game files matched the web build, including 20 GLBs. The APK SHA-256 is `6221099c632b3f8f254b9d44034661b991daf3c6d62f69788bd1d3ad3a9a54c1`.

Chromium touch emulation drove the packaged Sierra in daylight and the Integra in night rain for 121 m from Orchard Walk through the gate to the visitor bay. They stopped within 14 cm of the target, with no blocked-travel events or resets. Both engines shut down and both drivers stepped out. The sign cleared the truck in chase view, and the parking arrow was visible before the bend through both windscreens. The on-foot check covered 320 × 568, 390 × 844, 844 × 390, 1024 × 768 and 1280 × 720 CSS pixels. Physical Android installation and frame pacing remain unverified.

### Walking up to Orchard Farm · January 1, 2027

In a side view the window bars ended in open air, about 29 cm from the pane. Each window now has two glazed sashes with their own divisions. The posts meet a continuous beam under a paneled porch ceiling. Orchard has an apple in leaded glass above the brass knocker. The opening looks through to the hall clock. Two slatted chairs share a switchable lantern opposite the bench.

Android build 1798842250 has the same signer as build 1798839308. All 76 files in its web payload matched the production build, including all 20 vehicle models. The Android manifest requested no permissions.

All 1,243 tests passed. In Chromium touch emulation a visitor walked from the parked Integra in night rain, opened the door, entered the hall, walked out and closed it. The first chair lit the lantern, the second put it out, and both returned the visitor to the original standing position. The walk continued down the steps to the path.

The daylight visitor walked from the Sierra through the hall and used both chairs. Both visits returned to the path without a reset. Chromium covered 320 × 568, 390 × 844, 844 × 390, 1,024 × 768 and 1,280 × 720 CSS pixels. The offline comparison has 14 before-and-after pairs and two more pairs at the lantern. Page controls and full-size image loading passed offline at 320 and 1,280 px. Android installation, battery use and sustained frame rate still need a physical device.

### Flower beds at the red farmhouse · 2027-01-01

A walk across the lawn showed the low flowers floating in front of the raised soil. Moved the roots back into the soil and rebuilt the edge with two staggered courses of stone. Ten bigleaf hydrangeas frame the steps. Each hooded lamp lights the flowers, the nearby wall and a patch of lawn after dark. The new checks cast rays down to the soil under the plants and sample both walls and the walking clearance.

Android build 1798844320 passed signature and alignment checks with the same signer as 1798842250. All 76 game files matched the web build, including the 20 model files. The manifest requests no permissions. The TypeScript build, 20 field checks and 15 visibility checks passed.

All 1,243 tests passed. The daylight walk from the Sierra and the rainy night walk from the Integra crossed the lawn, climbed the front steps, opened and closed the door and returned to the path. Each started at the visitor bay. No reset or move to a different location was needed. The daylight run covered 320 × 568, 390 × 844, 844 × 390, 1,024 × 768 and 1,280 × 720 CSS pixels. The rainy walk used 844 × 390. Both ran in Chromium with touch emulation. Installation, power and sustained frame rates still need a physical Android device.

Of the 30 pairs, 29 had matching view angles and buffer sizes. The final daylight view on the way out differed by one keyboard turn. The offline gallery uses 16 of the matched pairs. The slider, original pixel size, close view and measurements passed offline checks on all 16 comparisons at widths of 320 and 1,280 px.

### Grass and clover at Orchard Farm · 2027-01-01

From the white gate the garden wall hid a problem. Walking onto the lawn revealed a wide strip of brown soil extending beyond the stones, with little definition in the grass or the mulch below the flowers. Moved the soil back to the wall, added fine cut grass and split bark and planted 688 tufts and 16 patches of clover along the two sides of the lawn. The grass grows longer at the fence and wall. Follow the edge from the steps to see the planting under the lamps.

Checked the terrain beneath the corners of all 16 planting strips at each of the eight homes. Both sides clear the path and front steps. The shared index still fits in 16 bits. The web build, 20 field checks, two field edge checks and 15 visibility checks passed. Android build 1798847393 uses the same signing certificate as 1798844320 and passed signature and alignment checks. All 76 game files including the 20 models matched the production build. The manifest requests no permissions.

All 1,243 tests passed before the final ground shader optimization. Rechecked TypeScript and the field and visibility suites after the change. Captured the parked Sierra in chase and driver views, including its mirrors. The replay waited for the walking position after leaving the cab. Both the daylight walk from the Sierra and the rainy night walk from the Integra crossed the lawn, climbed the steps, opened and closed the front door and returned to the path. Neither walk needed a reset or a teleport.

The 26 pairs matched in viewing angle and image dimensions. The daylight run covered 320 × 568, 390 × 844, 844 × 390, 1,024 × 768 and 1,280 × 720 CSS pixels, and the wet run used 844 × 390. Chromium used a controlled clock, rendered selected frames in software and emulated touch. Installation, sustained frame rate and power consumption still need a physical Android phone.

The offline viewer passed at 320 and 1,280 px. The divider, closer look and original-size controls worked across all 16 selected pairs. The full file is 76.4 MB with the original screenshots embedded. The smaller 8.4 MB comparison includes just the view looking down below the wall, in daylight and in night rain. Its slider and zoom passed at both widths.

### From the visitor bay to the cider stand · 2027-01-02

The end facing the parking bay was blank and nearly disappeared in rain. The apples were fixed above the crate floor. Framed both ends, lit the side signs and set the two varieties on slatted, inclined inserts. Orin and Honeycrisp now have separate skins, printed labels and actions. The barrel at the centre keeps the original cider service.

The field and visibility suites passed 36 checks. The new check measures support against the slats, empties both trays, rejects duplicate claims and checks the six visible apple skins in the basket. Chromium replayed the approach from the parked Sierra in daylight and from the Integra in night rain. On the wet visit the tap filled a cup, **Sip cider** cleared it and both variety prompts appeared at their own trays.

The simulator suite passed all 1,244 checks at `10fa057`. On the first visit the test expected the second variety's name while the three-second message about the first bite was still on screen. Replayed with the full message interval and saw Honeycrisp then Orin. The basket emptied, standing restored the point of approach and **Back to car** returned to the stationary Sierra. On the 320 px Performance run the camera lowered toward the selected fruit without dragging. Text recognition on the game canvas could identify CIDER and both names.

Both cars drove the visitor circuit using emulated gamepad input in Chromium. The Sierra in daylight and Integra at night in rain both started their engines, passed the windmill and hay bales, rounded both bends and stopped in the marked space. Neither run reported a contact. The final positions were 35 and 37 mm from the initial parking positions. The lap used a controlled clock and selected render frames. This checks the path and input response. Phone frame rates remain unmeasured.

Matched 30 pairs of views between the signed builds. Both offline comparison files passed their 320 and 1,280 px checks. The Android wrapper kept the same signer. Verified the public entry script, world script and four stylesheets byte for byte against the files in APK 1798849186.

Promoted `10fa057` to main. The public page used the same 640 × 1,048 city buffer, 53 draws and 244,595 triangles as the 320 px APK replay at the side sign. Took a Honeycrisp and an Orin in that session without a page error. In the separate 320 px wet Performance lap, completed both bites at the table and returned to the parked Integra.

### Lunch under the orchard trees · 2027-01-02

Extended the short grass and worn soil past the cider stand to the picnic benches. Longer clover, fallen leaves and tufts follow the curve toward the first row of apples. The parasol lamps now illuminate the leaves as well as the ground. Each sunflower has a cut stem, folded leaves, two rows of rays and a raised seed head. The jug has painted rings and the cloth has woven borders.

TypeScript, Vite and 37 field and visibility checks passed. The new planting check covers the gap to the bench, the path and the patches beneath the seats. APK 1798850590 contains 76 verified files including 20 GLB models. It keeps the previous signing certificate.

Chromium walked from the parked Integra in night rain, collected both varieties, sat down, ate the Honeycrisp and Orin, stood up and walked back to the car. The seated view matched the previous camera angles in night rain and in daylight with the Sierra. These checks used emulated touch controls, a controlled clock and selected render frames.

The full suite passed all 1,245 checks at `7538918`. The daylight walks in both builds returned to the stationary Sierra. Twelve matched image pairs used identical camera angles and window sizes. Reviewed the approaches and table at 320 × 568, 390 × 844, 844 × 390, 1,024 × 768 and 1,280 × 720. The offline comparison passed at 320 and 1,280 px.

Promoted the farm update to main. The public URL first returned the previous build. Once the entry script, city script and four stylesheets matched the signed files, Chromium started at the visitor bay on the public site. The 320 px walk kept a 640 × 1,048 city buffer at the cider sign and approach to the bench. Picked both varieties, sat down, turned to landscape and ate both apples. The basket emptied without a page error.

### Looking back at the parked Sierra · 2027-01-02

The view past the white pickets submitted 356 draws for the truck. The main driving rig treated each spoke and lug separately. Grouped the metal pieces by finish at each corner, keeping the calipers, instanced tread and transparent cutaway layers separate.

TypeScript, Vite and all 65 checks in the nine vehicle, companion, weather and suspension suites passed. An initial test command also tried to load generated browser chunks in Node. The repeat used only the nine test entry points. The APK retains its signing certificate. Checked all 76 bundled files for 1798852329.

Opened and closed the V8 cutaway in the 844 × 390 touch studio in both builds. In the city the same emulated controller drove both laps past the windmill and barn. Both runs reached 3.79 m/s with no contacts and stopped within 36 mm of their original parking positions. The driver and chase cameras followed the two bends. The engine stopped and the player got out on the garden side in both runs.

### From Marina Gardens to Meadow Trail · 2027-01-02

Across Southport the farm entrance used to face a strip of empty lawn. In the rain it was easy to walk straight past the start of the path. Set an illustrated trail map between two beds of flowers beside the bench. Its route follows the gravel bends to the observation hive and Lavender Hill. Turn left at the map to find the same arch in the scene. Lanterns now light the reading surface, the planter ends and both sides of the gate.

A test walk found two places where an oncoming visitor could stop the player. Moved the visitor's reading position to the roadside end of the map, eased the garden path into the crossing and set the signpost back from the ramp. The amber lamps on the Southport approaches and the smaller confirmation lamps at the curb follow the same detector. Check traffic before stepping out. The warning does not give the pedestrian a protected interval.

The first full test run caught the rear camera drawing a hidden guide. Gave each board its own visibility bounds and index range while retaining the shared texture. Checked the TypeScript build, Vite output, 61 crossing, road and garden checks and the Android package. Build 1798855763 kept the signing certificate and passed the manifest and content checks for all 76 files.

All 1,248 tests passed on the final game code in `17df129`. In Chromium with the APK's web files and a controlled clock, drove the Integra in daylight and the Sierra in rain at night from x = 675 m. Both engines started and both cars reached the Marina Way parking bay without a contact. They stopped within 18 mm and 61 mm of the target respectively. Stopped the engine, walked into the gardens, crossed Southport, sat on the bench, read the guide and turned back to the bench to check clearance. Followed the gravel to the observation hive, opened and closed the shutters, walked back to the bay and returned to the same car in each run. The lamps at the crossing lit and went dark in both runs. Neither run logged a page error.

Checked the approach at 320 × 568, 390 × 844, 844 × 390, 1024 × 768 and 1280 × 720. The two offline comparisons passed the slider and zoom checks at widths of 320 and 1280 px. The full set has eight pairs. The smaller one keeps three. Rain, traffic and camera positions differ slightly, with up to one degree of yaw at the gate. Physical Android installation, reading distance and smoothness in motion still need a device.

### A clearer walk to Orchard Farm · 2027-01-02

From the bench, small labels and plain blocks made the guide hard to read. Enlarged the landmark names, distances and title in `7ebee79`. Added beveled cedar posts with grain and knots, courses of stone, covered brass fasteners, a pitched standing seam roof and trim on the lanterns. The garden guide uses the same material on the other side of Southport.

At reading distance the scene still submitted large parts of the city behind the board. In `7e73c39` each camera checks the solid backing of each board. In `7a2062b` smaller groups of scenery can leave the draw even on a nearby street with moving gates and garage doors. That first version raised memory use by about 60 MiB in the 320 px walk. Kept it off main and changed how the draw buffer stores hidden pieces. In `41a59d3` each object keeps one transform and colour, with two small indices to find its current slot.

TypeScript, Vite and all 1,251 tests passed. Verified the signing certificate, manifest and 76 bundled files including 20 models in Android build 1798860294. The game files were served to Chromium with touch emulation, a controlled clock, a simulated controller and a draw probe. The signed package needs no Android permissions.

Both emulated drives started at x = 675 m on Marina Way. The Integra in daylight and the Sierra in rain at night reached the parking bay with no recorded contact, within 18 mm and 62 mm of the target respectively. In both runs, stopped the engine, walked through the garden, saw both states of the crossing lights, crossed Southport, sat on the bench and read the map. Walked back from the guide past the other visitor, took the path through the gate and opened and closed the hive shutters. Both walks ended in the same car at rest without a page error.

Checked the walk at 320 × 568, 390 × 844, 844 × 390, 1024 × 768 and 1280 × 720. Compared the screenshots to 1798855763 at matching camera angles in daylight and within 0.05° in rain. The eight-view and three-view comparisons passed the slider, zoom and layout checks at 320 and 1280 px. Physical Android installation and sustained performance still need testing.

On a separate Sierra run, drove the loop past the windmill and barn and parked within 36 mm of the original spot with no recorded contact. Walked by the white fence and returned to the pickup. At 61 Airport Road the Integra driver got out and opened the garage. Captured the four moving panels during travel. Closed the garage while looking away, turned back and checked all four positions twice. For a separate Pine Hills check, used fast travel to reach the start, chose Harbor drive, drove in the driver view and stopped before turning. The Central Avenue cue changed from 50 to 27 m. This does not verify the whole route.

The next focus is consistency across the desktop browser and Android app. Refine existing places and interactions in Port Alder. The expansion queue is on hold.

## Shared controls at Pine Hills · 2027-01-02

Compared the same Integra, road and walking views on desktop and the packaged Android frontend. Previously, keyboard hints changed the name of Walk on desktop and the street actions occupied a tall column. The map and walking actions now share one row where space allows. The toolbar keeps tools and map on the left and the camera and ignition on the right. Text follows the action and narrow screens retain the icons. The road and the existing analog controls stay in the same places.

The first sweep caught a reverse warning that could push a four-digit RPM reading beyond the toolbar around 460 px. Reduced the gaps between readings at two width transitions and added cases to `scripts/check-road-rpm.py`. The repeat passed 76 layouts each with standard and enlarged controls. The driving and walking checks also passed at Pine Hills in six desktop windows and 30 emulated touch layouts per mode.

In both input modes, opened and closed the map, went into Vehicle tools and back to Road view, walked, toggled the panels and hid and restored the interface. Returned to the same car, switched to the driver view, started the engine, returned to chase and stopped the engine. Both runs finished without a browser error.

The full suite passed 1,251 tests. Verified the Android signature, manifest and 76 packaged files for build 1798863763. The app checks used those web assets in Chromium. Physical Android testing and the rest of the cross-platform screen review remain open.

## Finding Harbor drive from the map · 2027-01-02

At Pine Hills the landscape phone showed an empty column next to the chart. The bottom edge of the map cut off Harbor drive. Moved the route ahead of the destination list, kept the chart alongside filtered destinations on wide screens and placed the route above the chart on narrow phones. The map and driving settings now share a heading, brake indicator and a 44 px close button.

Kept the inactive street controls mounted so the game can release a held pedal or walking gesture correctly. With a thumb on the brake, the other thumb scrolled the list 128 px at 400 × 320. The same gesture worked after release. Selecting a route with the keyboard returns focus to Map.

The touch test also found that closing the aircraft chooser could leave focus on the document body. Focus now returns to the exact opener, even when that button is far down the list. Checked both entry buttons across eight layouts, the links for all three aircraft, the 737 in a second tab and the Skyhawk in the original tab.

Checked the map in ten window sizes and twelve layouts with safe insets. With the map open, holding Forward on foot produced no movement over 1.2 simulated seconds in each of eight sizes. On the signed build, tabbed through all 59 map actions at six sizes. The header covered none of them. The touch zoom check kept the car centered at 3×. Jumped between settings sections and saved the reverse camera setting on both desktop and emulated touch.

Drove the first approach from Pine Hills with both vehicles. The Integra's cue counted down from 60 to 37 m toward Union Square in daylight. The Sierra faced the other way in nighttime rain and went from 50 to 26 m before Central Avenue. Stopped, reopened the map and ended guidance in both cars. The rest of the round trip remains open.

The suite passed 1,251 tests. TypeScript and the production build passed. Verified the signing certificate, manifest and 76 packaged files in Android build 1798865827. Checked the packaged frontend in Chromium. Testing on a physical Android device is still pending.

### Reopening Parking · 2027-01-02

On the public site, scrolled to the aircraft selector from Parking, closed the selector and map, checked driving settings and switched to walking. Reopening the map and rotating to landscape hid half the chart. The browser had restored the old scroll position. The opening layout effect now resets the map scroll while retaining the filter. Dismissing only the aircraft selector still preserves the current position and focus. Added a check for both cases in `scripts/check-map-aircraft.py`.

The repeat passed on signed build 1798867195 with the same Sierra position. The list also opened at the top on returning to the car. On desktop, reopened Parking with both mouse and keyboard in the Integra, first in daylight and then at night in rain. Parking and Directions stayed selected.

### Vehicle tools and tuning · 2027-01-02

The model picker disappeared against bright sky. At 844 × 390 it was 26 px tall and Cutaway was 32 px tall. Both now have 44 px high controls in the existing row, and the camera uses the Road view icon and destination. On the engineering panel the Advanced settings target grew from 18 to 46 px high.

Both panels now use the same 13 native sliders in the same order. In build 1798867195 Back left the selected link offscreen in 12 of 13 emulated touch layouts. In 1798868467 the link was visible in all 13 and closing restored focus to Driving controls. Checked the full vehicle, cutaway and tuning layouts in 41 viewport and inset combinations each. A separate Chromium run changed the Sierra through both panels, reloaded, switched vehicles, changed paint and reset tuning without losing the touch preference. The controls follow the [WAI slider keyboard pattern](https://www.w3.org/WAI/ARIA/apg/patterns/slider/) and [dialog focus guidance](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/).

Verified both APK signature schemes against the previous signing certificate. Matched all 76 bundled files including 20 GLBs with the web build. The Android manifest requests no permissions. Tests used the extracted assets in Chromium and emulated touch. Physical Android WebView testing remains open.

On the packaged frontend, held a brake pedal through tuning at eight sizes from 320 × 480 to 1366 × 768. The second finger moved Brake force to 161–163%. The matching engineering input updated and reset to 100%. After Done the original contact could no longer apply the brake. Checked the Go to list including Headlights, keyboard changes, Back and footer controls with simulated insets.

On the A380, 738 and Skyhawk, visited each available setting before and after choosing the runway at 320 × 568, 568 × 320 and 844 × 390. The flap command changed from 2 to 3, 5 to 10 and 0 to 10 respectively and returned to its original setting. This exercise covered UI state with animation paused. It did not measure surface travel or flight dynamics.

From the Sierra seat in Pine Hills at night in rain, opened Vehicle tools, adjusted the panel position with Go to, returned through Back and closed the dialog. Started the engine, accelerated, coasted and braked before Central Avenue. The stop was 23.64 m from the start with no blocked travel events in either build. Changed cameras and stopped the engine. This is a short control check. The full two-car Harbor drive round trip remains open.

### Driving and flight controls · 2027-01-02

At 844 × 390 in the Sierra, the horn covered the lower part of the dashboard map. In wide landscape the horn now sits beside Driving controls over the indicators. The steering, brake and accelerator areas have the same size and position. Checked both the Driver view and Vehicle tools at Pine Hills on a rainy night.

The gamepad and tilt panels put connection status, the active controls and then help in the same order on the road and in flight. The sticky header keeps the title and close button in reach. A single native slider component also serves vehicle tuning and engineering. On 400 × 320 the previous gamepad panel placed both adjustments under or below the footer. Now both fit. On the A380 at 844 × 390 all five yoke and rudder adjustments fit with the title and footer.

Reproduced the loss of the gamepad after rejecting motion access. With simulated permissions and sensor data the gamepad stayed connected through rejection, waiting and cancellation. A usable tilt sample transferred control. Reconnecting the gamepad stopped tilt. Page focus loss still releases the controls for safety.

Used Chromium on the packaged frontend from signed APK 1798870682. Emulated touch, keyboard, sensors and a standard controller. Checked half and full trigger travel for road pedals and 738 rudder. Tested the settings destinations before and after runway selection on all three aircraft at 320 × 568, 568 × 320 and 844 × 390. Extended and retracted flaps on each. Checked the A380 cockpit separately with WebGL. The flap checks cover the command and readout. They do not measure surface travel.

All 1,252 tests passed. Verified APK v2 and v3 signatures with the existing certificate and compared all 76 assets including 20 GLBs with the web build. The manifest requested no Android permissions. A physical phone and hardware controllers remain untested.

Both cars completed automatic shifts with a held brake at 11 touch sizes. The Sierra retained full braking while both horn tones started and stopped. The Integra kept steering through the horn, signals and both cameras, and kept the clutch through upshifts and downshifts. The old multitouch check expected a click for the horn, which is a press-and-hold control. It now observes the two Web Audio oscillators through press and release. This check measures the sound graph, not the acoustic quality. Go to reached the expected items on eight touch layouts and with the desktop window narrowed and restored.

On the public /?city deployment of ab5d956, matched the main app, city, map, navigation and flight bundles against the signed package. Changed the gamepad trigger dead zone from 4% to 5%, rotated the phone and closed settings while holding the accelerator. The car waited for neutral with zero throttle. Started Harbor drive at Pine Hills, drove 23.80 m in the Sierra, stopped before Central Avenue, sounded the horn at full brake, parked, stopped the engine, walked and returned to the car. No blocked travel or browser errors occurred.

## Harbor drive directions · 2027-01-02

The driving display clipped the remaining distance at 320 px, hid the next street on desktop and let Walk overlap the directions with the radio on. Reserved a separate distance field and room for the close button, then made street actions wrap around the same panel width. Street names are visible from 360 px and remain available to screen readers at smaller widths.

Verified signed build 1798872606 in Chromium with the Sierra in daylight and the Integra in rain at night. Selected Harbor drive from the map, changed cameras, used the radio, started the engine, drove and braked before Central Ave, closed directions, parked, walked and returned. The Sierra covered 23.90 m and the Integra 23.04 m without contact. Checked the phone layout at 320, 360, 568 and 844 px and compared tablet and desktop views. All five stop names fit at 320 px in a separate layout check. No physical phone was used.

Type checking, the web build and 110 selected tests passed. Compared all 76 game files in the signed APK with the web output. The v2 and v3 signatures use the existing certificate.

## Port Alder airport · 2027-01-02

Kept the 36 threshold and approaches over the farms, extended the far end 140 m and widened the marked runway from 32 to 60 m. Added shoulders, reworked exits, threshold and aiming paint, lights, wet surfaces, signs, 738 hold points and the map. Moved visitor parking off the flight line. The new D turn leads to W1 on a separate flared apron. The first turn sweep caught an outboard engine crossing the grass and an earlier check caught a sign inside the wing buffer. Widened the taxiway shoulders and moved the signs before repeating both checks.

The A380 checks cover each truck, four engine envelopes and wing clearances. The 20 t fuel departure passed 5 m with about 559 m of runway left. Wet landings in calm air and with 6 kt of crosswind from either side stopped with at least 535 m left. The stand test takes over during the bend, rejoins, stops on the nose mark and checks the parking brake. Type checking, production build and 1,255 tests passed.

Chromium ran the signed Android build 1798874964 with touch emulation and a stepped clock. On departure the pilot rotated at 134 kt, raised the gear after lift-off and reached 121 ft at 150 kt. A separate rainy night final with Flare assist landed at 250 ft/min. Braking to a stop offered Taxi D to W1. Touch selection drove the turn, aligned on 090°, returned manual controls and displayed W1 with the parking brake set.

The preceding public Harbor drive release matched its signed APK. The Sierra completed all five legs, refuelled, parked, walked and drove back in traffic. The five measured legs totalled 9,538 m excluding manoeuvres. The first rainy Integra run reached Ridge Highway and the scripted driver failed to yield during the return turn. That run does not count as a completed return.

## Central Avenue, Exchange Street and Terminal Road · 2027-01-02

Converted the curb space between Airport Road and Harbor Drive to two travel lanes in each direction. All 33 blocks fit between the original sidewalks. The three 1,224 m corridors provide 7,344 m of additional lane length measured from intersection centre to centre. Preserved parking at homes and destinations, the Market Loop and the taxi ranks. The airport car park now has a break in the access line so it no longer cuts through a visitor space.

Traffic enters a receiving lane, signals and changes lanes for an upcoming turn, yields to a vehicle alongside and can drive past a stopped inner queue. The through lanes have individual stop words and full-width bars. At a T, separate arrows direct left and right traffic. The entrance across Airport Road stays open for the visitor drive. In the initial Sierra view the dashboard said Market Street throughout the district. The dashboard and close map now identify the occupied road from its actual endpoints and the vehicle heading. A route instruction still takes precedence on the dashboard.

Swept both curb lanes in half-metre steps with the Sierra's 1.2 m contact radius against city solids. A separate 180 s traffic run with 0.1 s steps recorded 106 vehicle IDs moving between lanes, 98 turning right and no vehicle body overlap in or near those corridors. The old test used 4.95 m spacing for everyone on the same routing edge. Changed that test to measure lateral clearance for adjacent lanes while retaining the same-lane minimum and the oriented body checks. All 15 street tests passed on rerun.

In Chromium with signed build 1798876261 the Sierra drove 15.88 m west toward the airport by day and the Integra drove 15.53 m east toward Harbor Drive in rain at night. Both runs used the ignition, brakes, driving and chase cameras, then selected Airfield via Fast travel and walked to the lookout and back. Both reported zero contacts on the short drives.

## Terminal Road to the airfield lookout · 2027-01-02

The city map placed the Airfield pin over the visitor lot while the route stopped at the taxi stand. Directions now continue through the gate, show the left turn into parking and check the car body in either bay. Fast travel and the flight start retain their existing positions. The return route goes back through the public gate.

Replaced the blank gate slab with an asphalt crossing and a marked outbound stop. The two lanes continue to the parking turn. Added signs, shoulder stripes, lighting, an apron boundary and a sidewalk around the parked cars. The first clearance sweep caught a sign corner inside the trainer envelope. Moved it 5.8 m toward town. The route, road and aircraft checks then passed, including both Terminal Road approaches and the sweep along taxiway A.

In a separate rainy night drive on signed build 1798872606, the Integra completed the five Harbor drive legs and parked at Pine Hills. The scripted driver waited for a gap at the highway turnaround after the initial attempt failed to yield. The five legs totalled 9,531 m excluding parking and the turnaround. The run included a 3.03 L fuel stop, walking across the waterfront and a return without contacts or resets. This was before the later airport and lane changes.

In Chromium using the signed build 1798878942 assets, the Integra selected Airfield at the Terminal Road stop line with 134 m to go. It drove through in rain at night, stopped in the first visitor bay without contact and received **Arrived**. The driver walked to the scope, followed an aircraft, returned to the car and chose Market Street. At 320 × 568, 390 × 844, 768 × 1024, 568 × 320 and 844 × 390 the new route cue cleared the other controls. The daytime web comparison used the Sierra and fast travel for matching parked views. Type checking and all 1,264 tests passed. The phone checks used emulation.

A second run on the same signed build started the Sierra in the bay by day. The driver reversed 20.38 m, turned in the aisle, drove out toward Airport Road and stopped without contact. With the pickup's body offset and heading applied, its front was 0.90 m short of the stop line and 2.60 m short of the crossing. This run ended at the exit and did not continue to Market Street.

## Airport Road from Northpoint Road to Southport Road · 2027-01-02

Converted the continuous parking strips into two 3.35 m travel lanes each way over 3.44 km. Set back the curbs at the six taxi stops, the four visitor bays at Paws Park and Alder Motors and three parked cars by Terminal Road. The corner crossings, taxi waiting spots, walking paths, parking guides, road names and ground height now follow those openings.

A first pass with the Sierra caught a parking sign with the front of the truck while the centre of the truck was clear. Moved the signs before the start of the openings and lengthened the approaches. Swept the full pickup body along all four paths, including both curbs. On signed build 1798880859 in Chromium the Sierra then pulled right into Paws Park from 45 m away. It stopped without contact, received **Arrived** and switched to walking with **Play fetch** available.

In a separate 180 s traffic simulation, moving vehicles used all 88 lane segments. Recorded 55 distinct vehicles changing lanes and 100 turning right. The body checks in the 32 m band along Airport Road found no overlaps in 33,501 nearby pairs, including parked cars and cabs. All six taxi trips finished in 103 to 264.3 s. Two journeys to the opposite side of Paws Park took over four minutes.

The southbound Integra used the right lane in rain at night. It parked at Alder Motors with **Arrived** and no contact, went to walking view, returned to the car and chose Market Street. The next instruction was a left on Exchange Street in 445 m. At 320 px the cue showed the manoeuvre, both distances and the destination. The street name remained available to assistive technology. Both cars also drove the inside lane from matching start positions before and after the change. These were separate local drives using Chromium with simulated touch and gamepad inputs. No physical phone was tested.

Type checking, the production build and all 1,267 tests passed. Signed build 1798880859 retained the previous signing certificate. All 76 files extracted from the APK matched the web build.

## Ground operation checks for the next pass

At the Northbank stop, a right turn into the outer lane waited for a car going straight on the far side even though their paths did not intersect. In a separate trial that allowed these two movements at once, the turn began 2.2 seconds sooner. The same trial still held the turn for a car in the near stream and a car turning across it. Five of the six simulated taxi trips improved. One took 10.4 seconds longer. The trial changes traffic flow across the city and remains separate from the released rules.

For W1, a geometry study reflected the inbound path across the centreline of taxiway D and checked the return sweep at 0.1 m intervals. The wheels and engine envelopes remained over pavement and the checked airframe points cleared the fixed obstacles. In a separate still-air simulation starting on 18 at x −1,546, the light 20 t fuel load crossed 10.7 m height with about 413 m to spare. With 80 t the height at the end was only 10.6 m. With 180 t the jet went off the end on its wheels. That first study used a separate departure and left the connected turnaround and tug clearance for the next pass.

## Port Alder · A380 turnaround at W1 · 2027-01-02

W1 now supports a return flight. After arriving on 36 and taxiing in via D the pilot can select **Prepare 18 · 20 t** with the parking brake set. The engines spool down, ground service changes the fuel load and a tow tractor connects. Pushback stops three metres short of the holding bar for the pilot to check traffic. The tug lines the aircraft up on 18 and returns to the equipment box. After engine start and extension to flaps 2, the pilot gets the controls with the parking brake still set. The 1,606 m intersection departure remains a light short-field exercise.

The apron is 128 m across, up from 108 m. The stand has marked service lanes, a clear area outside each wing, wet pavement lighting and four masts. The painted turn and inset lights on the runway now continue along both curves on D. Each taxiway shoulder grew from 15 m to 20 m. The changes add 2,590 m² of pavement including the two tapers.

An extra sweep sampled 4,001 positions on each 160.23 m path. At each station it projected a 2 m radius every 10 cm from the inlet to 5.4 m aft and measured distance to the paved boundary. The minimum spare pavement under that envelope grew from 0.20 m to 4.41 m. The wingtip checks left at least 21.49 m to the footings of the light masts. The regression tests cover both turns, all 22 wheels, six stations on each engine, the tug, and a full wet arrival and departure on the same airframe.

Three simulator runs with wet pavement reached 35 ft with 413 m left in still air and 416 m left with a 6 kt crosswind from either side. The 20 t load was set only after all four engines stopped. Approximately 19.97 t remained when the pilot took over on 18. These are game measurements.

A separate experiment used a longer virtual strip with the same aircraft dynamics to measure distance after applying full thrust. With 20, 80 and 180 t of fuel the aircraft crossed 35 ft after 1,193, 1,610 and 2,520 m. With immediate full brakes and reverse at rotation speed on wet pavement the stops took 1,624, 2,126 and 3,192 m respectively. The light wet stop exceeds the current distance from D by 18 m. This test omitted city obstacles and pilot reaction time. The extra runway was only in the test. Larger fuel loads remain unavailable at W1.

The signed build 1798883346 kept the previous certificate and matched the production build on all 76 extracted assets. All 1,269 tests, type checking, the production bundle and the Android manifest and signing checks passed. Chromium measured a 44 px high W1 action in the large touch layout at 320 × 568, 390 × 844, 568 × 320, 844 × 390 and 768 × 1,024. Each hit the correct button at its centre and cleared the other visible buttons. On desktop the pilot switched to Full panel at W1 and returned to Flight view. Physical Android input and frame rate remain untested.

Both browser flights started on final for 36. With flare assist, idle at 40 ft and braking after touchdown the daytime desktop and rainy touch runs both recorded 250 ft/min. Each took D, parked, prepared 18, pushed to the hold, confirmed entry and waited for the tug to clear before starting the engines. The pilot released the brake with flaps 2 and heading 180°, applied full thrust, rotated at 134 kt and raised the gear. Each departure capture showed 145 ft at 150 kt. Neither run reset the aircraft or changed airports.

## Port Alder · a ride along Airport Road · 2027-01-02

From the gap between a visitor stall and a taxi at Alder Motors, **Walk** could place the player 17.3 m away on the opposite sidewalk. The exit now uses the same recesses as the paving. In 16 parking and walking samples at the dealership and Paws Park, six previously selected the wrong side. All 16 now reached clear sidewalk by the correct stand. In the browser, starting on the airfield side by Alder Motors changed the journey to Paws Park from 1,162 to 845 m.

At a side stop a right turn into the curb lane can clear beside through traffic on the far half of Airport Road. Traffic still waits for a near-side vehicle, an opposing left, a person crossing or a blocked exit. A booked cab no longer brakes for a parallel car at a junction when it will keep its own lane. Drivers changing lanes still occupy both queues through the taper. The 145 movement checks, clearance sweep and ten trip times are in PERFORMANCE.md.

The shared taxi screen uses the walking map, action row, touch handling and panel header. The destination list scrolls separately from Close. The former 32 px chat choices are now two rows of at least 44 px. The passenger meter shows the street and names the next turn. The map temporarily hides the meter. Closing the picker with Escape returns focus to Taxi. Closing a chat by keyboard leaves the ride in progress.

The city checkpoint passed all 1,272 tests, type checking and the production build. Chromium ran the Sierra desktop build by day and the signed Android frontend (1798885023) with touch emulation at night in rain. Both cabs reached the Paws Park stand without a skip. The desktop ride spent part of the last block queued on Maple Street. The remaining waits vary with departure time.

## Port Alder · more runway for the A380 at W1 · 2027-01-02

The tug now backs the aligned aircraft another 74 m on 18. The flight view counts down to release. The full panel and flight plan show the 1,680 m available to the main gear after the tow. Runway length, engine thrust and braking are unchanged. The 20 t service remains a light departure. In the wet simulation, braking immediately from 134 kt stopped with about 20 m to spare at the nose. Delaying 0.20 s put the nose just past the end.

Both daylight desktop and rainy night touch browser flights landed on 36 at a recorded 250 ft/min with flare assist, took D, parked at W1, prepared 18, pushed back, held short and entered on command. Both waited for the tug, restarted, released the brake at flaps 2, rotated at 134 kt and climbed through 145 ft with gear up. The five phone and tablet sizes kept the preparation button visible at 44 px high. The 320 px taxi picker also passed a second check through rotation, seat, chat, exit and return to car.

Type checking, the production build and 199 flight tests passed for the combined checkpoint. All 76 assets in signed Android build 1798885737 matched the production bundle. The signing certificate was retained. The Android checks used the extracted frontend in Chromium with emulated touch and keyboard rotation during takeoff. Physical device checks remain open.

## Port Alder · driving both riverbanks · 2027-01-02

Northbank Drive and Riverwalk Drive now use the old parking strips for second travel lanes between Airport Road and Ferry Boulevard. On each bank the last bend to Harbor Drive retains local parking. Eastbound drivers in the curb lane turn right at the final bridge. Through drivers merge before the light. Two arrows and a wider dotted line mark the turn. The map, traffic, taxis and bike controls follow the same lane assignment. An early screenshot showed holes in the white dashes. Rounding the approach code restored the missing paint on a repeat capture.

A Sierra clearance sweep covered both directions of all 75 four-lane blocks. Three 180-second traffic runs found no body overlaps near either bank. Combined stopped time in the measured intervals fell 15.1%, with some longer waits in individual directions. See PERFORMANCE.md for the clock offsets and differences in traffic volume.

The full test run passed 1,273 of 1,274. The remaining assertion expected the earlier count of 110 directional blocks. After updating the count to 150 and checking clearance from the water, all 59 city and road surface tests passed together. Type checking and the production build passed. All 76 assets matched the signed Android package (1798887506), which retained its certificate and requested no permissions.

Chromium drove the Sierra west in daylight and the Integra east in rain on each bank, with a separate dry eastbound approach at Ferry Boulevard. These were short starts from saved positions followed by 15 to 16 m of driving, braking, parking brake engagement and shutdown. All finished without contact. Northbank's eastbound trip used the final signed frontend with touch pedals after five viewport checks. The Riverwalk rain comparison used the prior lane build (1798886978). The desktop checks and the Northbank phone check include the shader correction. No physical Android test was performed.

## Port Alder · braking beyond both thresholds · 2027-01-02

Runway 18 now has a 60 m stopway and 36 has 48 m. The extra 6,480 m² carries the A380, 738 and Skyhawk beyond the white stripes. The landing thresholds, ILS, 1,740 m runway, 1,680 m W1 takeoff roll and public streets stay in place. Yellow chevrons point back to the runway. Red lights face outbound traffic. The city circuit goes around when a car or walker occupies the emergency pavement.

In wet tests with a half-second delay after 134 kt, the nose stopped with 26.1 m left on 18 and 30.3 m on 36. Previously the nose wheels reached grass in both directions. With a longer delay the aircraft can still overrun. Manual control and the voluntary tow remain available.

The production build, type check and all 1,278 tests passed. Signed Android build 1798889030 retained the previous certificate and matched all 77 packaged files. Chromium flew the A380 down 36 in rain at night, taxied to W1, pushed back onto 18, started all four engines, rejected the takeoff and returned to the runway by choice. Back to runway cleared the other controls at 320 × 568, 568 × 320, 768 × 1,024 and 844 × 390. The test used a stepped clock with touch emulation, keyboard inputs and selected rendered frames. Physical Android testing remains open.

## Port Alder · roads to the airport · 2027-01-02

Replaced the curb parking guides on 22 downtown blocks of Depot Road and Alder Boulevard with a second 3.35 m travel lane each way. This adds 4,896 lane metres measured between junction centres. From downtown, use the right lane to turn right at Airport Road. The inside lane serves the left turn and the local street beyond the stop. Both approaches keep their crossings, stop bars and STOP markings. The two similar turns at Ferry Boulevard also received the advance sign and ONLY markings. The four visitor spaces, six taxi stops, local streets and airport access remain in place.

A pickup caught the adjacent queue at Central Avenue and had to stop in one step to merge. Through drivers now preserve the entry gap across the junction. The isolated replay kept the truck moving. Stopped time across all three trials fell from 18,100.8 to 14,071.9 vehicle-seconds. All four directions waited longer in one trial. The road comparisons and per-direction figures are in PERFORMANCE.md.

Type checking, the production build and all 1,280 tests passed. Android build 1798891452 retained the same signing certificate. All 77 bundled files matched. On both streets the Sierra drove west in daylight on desktop and the Integra drove east in rain at night with the signed Android assets in Chromium. Each test started at a saved position, accelerated, drove about 16 m in traffic, braked, parked and shut down with no reported contact. Both pedals remained reachable at five emulated viewport sizes. These were short drives with a stepped clock and selected rendered frames. A full Harbor drive and physical phone checks are separate.
