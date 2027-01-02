# Engine Sandbox architecture

Vite builds four HTML entries. Vehicle, piston aircraft and jet pages share the navigation, scene heading, camera bar, typography and instrument components in `src/components/SimulatorNav` and `SimulatorUI`. The fleet page browses the traffic garage. Each simulator owns its Three.js renderer, scene lifetime and camera.

## Vehicles

`CityMap.tsx` and `RoadPad.tsx` use the same `RoadPanelTitle`, close icon and button dimensions. Keep the map toggle mounted through opening and closing so focus can return to it when a destination disappears. The map temporarily hides the inactive road and walking controls. Their input handlers stay mounted to finish held gestures.

The browser can restore a scroll offset on the persistent map element when it becomes scrollable again. Reset it in the opening layout effect before the first paint. Closing the nested aircraft dialog leaves the map open and returns focus to its trigger without resetting scroll.

`city/city.css` switches to a chart beside the list at 540 CSS px of usable stage width. On narrow stages the All category shows the chart and filters give the space to the list. Keep one scroll container for native scrolling and `watchHeldScroll`. The header and scroll padding share one height to [keep keyboard focus visible](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html). On short screens the chart moves up enough to expose the time and weather controls.

Road view and walking share button colors, borders, corner radii and edge spacing on `.vehicle-scene` in `components/roadHud.css`. `DriveActions.tsx` derives camera and ignition labels from the action each button will perform. The stage container controls when the text fits. At 760 CSS px and above, each side reserves a 126 px button and an 88 px button to keep the gauges centered. The independently mounted map uses the same widths for its button and route cue. Short landscape screens keep their split gauges.

The collapsed map and the street action row share `--route-width` in Road view. The street row reserves that width only while directions are visible. Its transparent portion lets pointer input reach the scene. The distance has its own fixed space beside the destination. At less than 360 CSS px of stage width the street stays in the accessibility tree. Wider stages put it beside the maneuver. Run `scripts/check-harbor-drive.py` against a packaged build to verify the initial cue, its close target and Walk after rotation.

On foot, `city/street.css` reserves a column for the map and lets the other actions wrap in the remaining width. The walking buttons use the [44 CSS px target size guidance](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html). Keep keyboard hints separate from the accessible name with `aria-keyshortcuts` and a visually displayed, assistive-technology-hidden keycap. This lets a command such as **Walk** have the same name on desktop and touch.

`App.tsx` remounts the simulator when the model or paint changes. `engine.ts` owns the engine, transmission and longitudinal motion. The scene reads controls, sends requested levels through `engine:drive-input` and receives `engine:drivetrain` telemetry. The renderer in `components/powertrain/usePowertrainScene.ts` advances the chassis, places wheels and updates the city. The steering rack, speed-dependent lock, tire forces and springs live in `dynamics.ts`. Keep input response separate from this mechanical response.

`controls/vehicleTuning.ts` owns the numeric ranges, defaults, unit conversions and saved settings under `sim.tuning.v1.<model>`. One store belongs to each mounted simulator. The engine subscribes to changes in braking, launch, creep, engine braking and speed limit. The throttle integrator and steering rack sample the same cached values. The scene sends road grade, lateral motion and grip when they change. No tuning slider lookup is needed for an update. The final drive ratio remains in the separate gearbox panel.

`controls/TuningPanel.tsx` reads the store through React context. Only `TuningGroups` subscribes to tuning updates. Advanced settings and Vehicle tuning render the same groups, native ranges, labels, units and outputs. The dashboard keeps the original input and output IDs. The dialog prefixes its IDs with `tune-` and owns Reset tuning. Its section names also populate the Go to picker. Container queries in `controls/tuning.css` adapt each row to the actual panel width, including the narrow desktop drawer. Paint changes reload the same model's tuning. Touch preferences are shared across vehicles. Run `python scripts/check-tuning.py --port 4173` for a Chromium check of both panels, vehicle isolation, paint changes and reset.

Road view and the expanded Vehicle tools both render `RoadCamera`. The vehicle picker remains a native select. At narrow widths the toolbar first shows the model's short name, then a vehicle icon. The controls stay in one row above the map and street actions.

`controls/road.css` reserves the middle of a short landscape stage for the shifter and secondary actions. The two outer grid tracks share the remaining space up to their preferred width. Changing hands swaps the wheel and pedals. Run `python scripts/check-shifter.py --port 4173` on a served build for automatic and manual layouts, hit testing, gear changes and simultaneous clutch, throttle and steering input.

## Flight

`aircraft/useSimulator.ts` steps the piston model in `flight.ts` and exposes snapshots for the deck. The jet session in `aircraft/jet/session.ts` owns the flight state, camera and sound. Its flight model consumes pilot commands or the director in `guidance.ts`. Hangar inspection, manual flight and guided flight share the detailed airframes.

The jet session passes the preceding state to `jetFlight`. Only a transfer from the hangar to a manual runway start reads the old engine switches. Each enabled engine initializes at idle, each disabled one at rest. A parked start enables the switches and leaves light-off, RPM, fuel flow and thrust to `spool`. The prompt waits for both engines to light and reach 19% N1 before suggesting brake release. The individual switches are still available in Flight control settings.

Run `python scripts/check-jet-start.py --port 4173` for a touch-only cold start and manual departure with stepped time and rasterization disabled. Add `--sweep` for both single-engine cases and the layout check at 57 sizes. Use `--capture .cache/jet-start-layout` for software WebGL images of cutoff in the hangar and the parked aircraft.

For short views from 400 CSS pixels wide, the shared pedal block and both flight decks switch layouts together. The Skyhawk stacks each gauge label above its reading on the smallest widths. The compact grid reserves 112 pixels for the flaps and touch takeover. The jet places route and flight actions side by side above the yoke and pedals. The six cabin view buttons wrap into two rows when necessary.

In narrower portrait views, the Skyhawk keeps the three control columns. Below 559 CSS pixels of height it reduces spacing and lets the runway give up some height. The map shares the top row in the cockpit. Outside, engine inspection actions need that row, so the map shares the next row with the wrapping flight prompt. From 761 through 960 pixels wide the jet route strip follows the height-dependent position of the top toolbar.

Run `python scripts/check-flight-deck.py --port 4173` for the hangar, normal and swapped flight controls, compact gamepad mode, simultaneous yoke and rudder input and cancellation. The sweep checks hit targets, intersections and panel bounds. Add `--capture .cache/flight-deck` to render individual software WebGL frames instead. Use `--mode skyhawk` or `--mode jet` for one aircraft.

Both aircraft read the optional `large` flag from `sim.flight-controls.v1`. The flight deck and jet page supply dimensions through CSS, leaving input curves and sensor calibration alone. The Skyhawk enlarges the levers and pedals inside its grid. The jet keeps the two sides clear of the central camera controls. Add `--large` to the flight deck check to compare target sizes, exercise the setting by touch and test reset.

The Skyhawk map calls `shortFinal()` in `aircraft/flight.ts` through the same placement path as landmark flyovers. It starts 463 m before the runway 36 threshold, on a 3° descent towards a point 280 m beyond the threshold. The initial 3 m lateral offset and 002° heading compensate for propeller yaw at this speed. The next frame uses the normal engine, control surfaces, ground effect, collision checks and wheel physics. The `landingPractice` flag selects the prompts and retry action. Advancing the throttle to 75% or more clears the flag.

Run `python scripts/check-landing.py --port 4173 --sweep` to fly the approach, use the touch throttle and yoke to flare, stop, shut down and retry. The sweep checks map access, rotation and flight controls across the layout breakpoints. Use `--capture .cache/final-landing-layout` for software WebGL images of the flight, paused chart and touchdown sequence. Input playback advances the animation clock in 100 ms steps and rasterizes only the requested views.

## Port Alder

`city/world.ts` creates the common world on city entry. Vehicle layout units are converted to metres at the world boundary. The airframes operate in metres, with conversions for cockpit readings. The city shares live road and aircraft data through `city/traffic.ts` using BroadcastChannel when available. It also keeps last positions in browser storage. Avoid creating a second copy of the city for new activities.

`city/entry.ts` coordinates the first build on each simulator's existing animation loop. On the first requested frame it marks the live canvas busy and opens the Port Alder dialog with the current status. Following frames build the city in stages before vehicle motion or flight advances. Leaving at any stage cancels unfinished work. Later visits use the resident scene immediately. Audio activation remains inside the user's gesture.

Construction errors in the animation callback emit `engine:city-error` from the live canvas. The graphics guard removes the interrupted simulator and offers a reload, since a partial world may have allocated resources before returning its disposal function. This path is separate from WebGL context restoration. Run `python scripts/check-city-entry.py --port 4173` on a local build for the first frame, cancellation, an injected texture failure and restart. Add `--sweep` to check the first frame and Downtown in the default and expanded layouts at 16 sizes, including simulated safe areas.

`city/cityLayer.ts` groups the city and its outdoor scene. Hidden layers skip the recursive Three.js world transform pass. The outer layer sleeps in the studio and hangars. In an enclosed garage only the outdoor layer sleeps, leaving the interior, simulation and radio active. A hidden layer marks its matrix for refresh so its descendants receive the current parent transform on the first visible frame. Normal scene traversal can still reach every mesh during disposal.

Run `npm run bench:city` to compare transform traversal on the same resident city graph. Run `python scripts/check-city-cycle.py --port 4173` against a production build for three visits per simulator. It logs Chromium heap, backing storage, listeners, canvases, draw submissions and callback timing with draws suppressed. Add `--capture .cache/city-cycle` for full software WebGL screenshots of the return to the studio and re-entry into the city.

`city/CityMap.tsx` shares a street and highlands chart between driving and the Skyhawk. The current location and route determine the displayed region. Keep `.city-chart` out of toolbar icon sizing. In short landscape driving views the filter controls stay in the first column while the chart and destinations scroll alongside them. Run `python scripts/check-map.py --port 4173` for software WebGL screenshots, chart geometry and hit tests at the top and bottom of the directory. The driving check also follows two routes in touch emulation.

The Skyhawk passes a stable pause callback into `CityMap`. Opening the chart pauses the flight model and engine audio, clears captured commands and makes the deck inert. The chart can use the space over the deck. At 560 CSS pixels wide and above, it places destinations beside the map. Closing the map, hiding the interface, switching to the hangar and selecting a destination release the pause. Other tabs and city traffic remain independent.

`aircraft/flightKeys.ts` tracks physical keys separately from their control axes. Releasing one of two equivalent keys keeps its axis active. A pause or reset drops both sets, including any remaining virtual key travel. The deck remounts to discard captured fingers, the controller must pass through neutral and active tilt recenters on return. Run `python scripts/check-flight-map.py --port 4173` for touch interruption, key repeat, gamepad recovery and travel. Add `--capture .cache/sky-map-layout` to check the expanded chart, scroll position and hit targets with software WebGL.

## Tests

`scripts/test.mjs` builds separate ES module entry points for the TypeScript tests and shares their common code on disk. Node loads installed packages directly. Each run creates a unique temporary directory inside `.cache` and removes it on exit, including after a failed suite. This location keeps Node 24 test discovery outside `node_modules`. The compiler stops before Node runs up to two isolated suites at a time. Run `npm test -- --test-name-pattern="…"` for a focused check.

The traffic test still uses real BroadcastChannel messages. It separates the asynchronous delivery wait from the vehicle clocks, checking both sides of the 50 ms send interval and 3,000 ms occupant expiry.

## Touch input

`controls/AxisSlider.tsx` captures one pointer per surface. `controls/road.ts` holds a separate input snapshot for each road session. The pad subscribes for immediate feedback and the simulation reads the same snapshot without routing movement through the React scene. Brakes take precedence and clear latched throttle. A hard reset advances the generation so captured fingers cannot reapply a previous command. Only preferences persist. The keyboard, walking and driver touch states are independent.

One-thumb driving replaces the wheel with a two-axis stick. Each drag starts at neutral and clears latched throttle. The gas slider reports pointer contact separately from pressure, so a finger that remains on the pedal keeps control in either touch order. Horizontal motion uses the saved steering curve and dead zone. Vertical motion has a 16% dead zone on either side of neutral and a 1.2 response exponent. The stick always returns on lift. The separate pedals keep their own hold settings. While a thumb is down, direct pedal input takes over power until lift. The shared input snapshot includes `stickLocked` so the label and stick position update even when a change in control leaves the requested power unchanged. Either hand can brake and the stronger brake wins. A held brake survives lifting the stick. Opening a panel, losing focus or hitting an obstacle discards the entire drag.

Run `python scripts/check-joystick.py --port 4173` against a local build for the touch sequence with rasterization disabled. Add `--capture .cache/stick-layout` to render the settings and both manual layouts in software WebGL. The capture checks press targets, a diagonal input, pedal takeover and release after each resize.

`controls/FlightPad.tsx` supplies the shared yoke, wheel brake, rudder and settings dialog. The two aircraft use the same saved preferences. Roll and pitch have independent response curves and a common center dead zone. Positive pitch represents pulling back regardless of display inversion. Momentary pedal inputs range from 0 to 1 for brakes and −1 to 1 for yaw. Each aircraft applies its own control response, ground steering fallback and parking brake. A new flight invalidates captured pointers. Settings suspend the flight model until closed.

Absolute position is the default. With Center on first touch enabled, `useDrag` captures the first contact and measures the surface once. `centeredAxis` maps displacement to the same normalized range that the dead zone and curve already consume. Travel normally equals half the width or height minus the 12 px inset. In each direction it is limited to 75% of the space between the initial contact and the viewport edge. A resize releases the gesture. Pedals keep their original positions. Run `python scripts/check-centering.py --port 4173` against a local build with Playwright and Chromium to check both mappings, concurrent gestures, interruption and reset.

`roadPad.hold` tracks the map and driving settings separately. Mounting either panel invalidates captured pointers and releases the keyboard. While held, `createDriveControls` supplies full brake with neutral steering and throttle. The engine continues to model stopping distance, grade and grip. The map closes connected input devices as before. Settings keep them configurable and require neutral controller input on return. Panel cleanup covers dismissal by tap, Escape, fast travel and unmount. Run `python scripts/check-driving.py --port 4173` with Playwright and Chromium against the built site to test reverse, braking, controls, cameras and latched power.

`controls/haptics.ts` gives each touch drag its own stop and neutral thresholds. The wheel, pedals and yokes send their calibrated values. A yoke uses the larger of the two axis magnitudes. The first full deflection requests 20 ms and a deliberate return to center requests 12 ms. All fingers share a 100 ms minimum interval. The input path never waits for the motor. The setting starts off and uses the saved road or flight preferences. Run `python scripts/check-haptics.py --port 4173` to exercise consent, rejection, touch, mouse and reset with a simulated Vibration API.

## Motion input

Each road or flight session owns one `controls/tilt.ts` device. Access starts only from the settings button in a secure context. When required, the browser permission prompt runs directly in the button gesture. The device prefers fused orientation. If no valid reading arrives within 400 ms, it accepts gravity from the accelerometer. It keeps the same source until the player turns tilt off or a session ends. Browser gravity signs can differ, so the accelerometer fallback assumes an initially upward-facing screen.

The device projects gravity onto the current screen axes, centers on the first valid sample after activation or rotation, and applies user range, inversion and elapsed-time smoothing. The setup meters show travel before the wheel or yoke response curve. Touching the wheel or yoke stops tilt. Pedals and camera controls remain independent. The controller clears commands on focus loss, invalidation and sensor silence. It saves only tuning, with separate road and flight keys. All three aircraft share flight tuning. Both jets accept motion input in manual flight.

Run `python3 scripts/check-motion.py` with Python Playwright and Chromium after serving the build on loopback port 4173. Override the port with `--port`. This regression uses synthetic orientation, Gamepad API data and browser touch events. It suppresses GPU draws. Use full WebGL separately for visual checks.

## Standard gamepads

`controls/gamepad.ts` owns one controller per session. The player first wakes the device, then selects Connect in the driving or manual flight settings. No hardware identifier or authorization persists. The first standard mapped controller must return to neutral before it can issue commands. A disconnect, invalid sample, visibility loss, page exit or lost graphics context releases the axes and stops polling. Returning from settings or a collision requires neutral sticks and triggers. The road input checks the last raw sample so persistent contact cannot keep rearming a controller that is already neutral. The collision handler still stops the drivetrain on every blocked step.

Each simulator samples the device from its existing frame loop. Button actions fire once on the rising edge. The vehicle uses its existing direction interlock, transmission, steering curve and brake priority. `controls/pilotController.ts` maps the same flight settings for all three aircraft. The right stick changes the position of the throttle lever and releasing the stick leaves that position unchanged. Guided flight ignores manual gamepad commands.

A successful gamepad connection stops tilt. In the other direction, `tilt.start(onReady)` retains the controller until the first valid pose. It calls the disconnect handler once, immediately before publishing neutral tilt. Cancellation, permission denial and timeout discard the handler. Recalibrating after rotation cannot repeat it. The normal focus and visibility release rules still apply.

| Input | Vehicle | Aircraft |
| --- | --- | --- |
| Left stick | Steer | Roll and pitch |
| Left and right triggers | Brake and gas | Left and right rudder |
| Left and right bumpers | Reverse and drive, or shift down and up in manual | Retract and extend flaps |
| Right stick up and down | Unassigned | Increase and decrease power |
| Bottom and right face buttons | Unassigned | Wheel brake and parking brake |

### Compact gamepad layout

All three aircraft share one `compactGamepad` preference and driving has its own. The default keeps touch controls visible. A player can opt in after connecting a gamepad. Only an active, centered controller can hide the wheel or yoke and pedals. During initial connection, rearming or disconnection the pads stay available. The shared Use touch button disconnects the gamepad, returning steering and momentary axes to neutral. The aircraft throttle lever keeps its setting. Controller connections never persist.

On a locally served build run `python3 scripts/check-layout.py --port 4173` with Python Playwright and Chromium. The script steps real WebGL frames, measures the normal and compact layouts and checks control hit targets. It saves screenshots in `.cache/layout`. For a single simulator pass `--mode skyhawk`, `--mode jet` or `--mode drive`. Run `scripts/check-motion.py` separately for the live touch takeover and unplug sequences.

## Static city scenery

`city/scenery.ts` assigns scenery parts to spatial tiles by shape and detail range. `city/instanceBatch.ts` stores matrix and linear RGB data in blocks of 256 instances until the final count is known. Each tile produces an exact-sized Three.js instanced mesh. Doors and other movable fixtures retain sparse matrix updates at their original indices and the same bounds margin. The temporary blocks and shared color cache are released after finalization. Run `npm run bench:scenery` to compare construction time, memory and buffer contents.

Painted details use `city/harbor/model.ts`. Indexed shapes with normals keep their shared vertices. Shapes without normals get separate corners so creases stay flat. Each piece owns a consecutive range of colors, allowing a single garage lamp to change independently. The builder writes one 16- or 32-bit index buffer in triangle order for mixed batches. In the mansion, `highlands/interiors/visibility.ts` follows those triangle references before building the dynamic index for visible rooms. Use index count when measuring drawn detail and position count when measuring stored vertices.

`npm run bench:geometry` measures unique mesh attribute and index buffers in the same offline city fixture as the traversal benchmark. It also expands indexed geometry for a byte comparison of triangle positions, normals and colors. This comparison covers the static fixture at construction time. Exercise room changes, paint updates and interactive rendering separately.

Treat geometry passed to `model.add` as borrowed. The builder copies it before transforming or painting it, even for flat unindexed panels. Consecutive axis-aligned boxes share buffers. Spans and individual faces go directly to the private `append` function. Those shapes belong to the builder and are safe to modify in place.

## Sound and recovery

`engineAudio.ts` creates its Web Audio graph on demand, separately from the drivetrain. The engine can publish telemetry before a browser audio device is available. A vehicle swap releases the old graph. A missing or rejected audio context leaves the controls and physics usable.

Aircraft engines and Port Alder ambience use `audioOutput.ts` to start on a gesture, dispose incomplete graphs and guard against duplicate resume requests. An asynchronous rejection affects only its original session. Both aircraft expose Retry audio through the shared sound button. A blocked street soundscape stays off until the next scene mount. No output device is required to enter manual flight.

Serve the production build on loopback and run `python3 scripts/check-audio.py --port 4173` using Python Playwright and Chromium. It injects a refused constructor and a rejected resume, then retries using Chromium Web Audio. GPU draws are suppressed for these gesture and simulation checks.

## Graphics recovery

Each HTML entry wraps its React tree in `GraphicsGuard`. Failed scene initialization presents a retry button. The capture listeners in `components/graphics.ts` watch for non-bubbling WebGL events from the active canvas. Temporary loss keeps the scene mounted and suspends its physics and rendering. Controls release held commands, and the page resumes only after restoration of the same canvas. The shared `studioEnvironment` rebuilds prefiltered reflections, which are GPU render targets that Three.js cannot re-upload from source images.

For a browser regression run, build the site, then run `python3 scripts/check-graphics.py` with Python Playwright and Chromium available. It serves a loopback-only build, simulates a denied startup, retries and forces a context loss and restoration on each page. Review the before and after screenshots in `.cache/graphics`. Deliberately blocking WebGL produces expected Three.js context errors during the denied startup step. The test uses 390 × 844 CSS pixels at double density and reduced motion. It compares the full parked vehicle and unpowered Skyhawk screenshots byte for byte.

## City graphics

`city/quality.ts` stores the selection under `sim.city-graphics.v1`. The road and flight panels use the same `CityGraphics` component. Each renderer owns a `sceneResolution` controller with a single drawing buffer update on a size or scale change. High uses the native pixel ratio up to 2× and limits supersampling to a full HD pixel budget. Performance caps it at 1×. Studio and hangar rendering stays at up to 2×. The HTML interface stays at browser resolution.

Auto uses unscaled animation timestamps. It skips 12 intervals, then counts windows of 48. At least 30 intervals over 34 ms lower the scale by 0.5 down to 1×. Three successive windows with at least 42 intervals below 22 ms restore one step. Resizing, pausing, a long gap or a scale change restarts sampling. The feedback loop never increases the rendering density beyond the High limit.

Only the walking camera supplies a pose to `sceneResolution`. At 1× in Auto, an unchanged pose for 1.25 s with mean intervals of 22–51 ms can use up to 1.5× and 691,200 pixels. The override has its own buffer scale. A key, drag, changed pose, covered camera or return to driving drops it. Five accumulated late intervals above the larger of 34 ms and 110% of the previous mean trigger a 30 s cooldown. Each good interval removes one late interval. A faster device can still recover to native density using the ordinary windows. See [MDN on CSS and physical pixels](https://developer.mozilla.org/en-US/docs/Web/API/Window/devicePixelRatio) and [Android frame pacing](https://developer.android.com/games/sdk/frame-pacing).

With the built site on port 4173, run `python scripts/check-quality.py` for controlled slow and fast frames. Run it separately with `--preferences` for shared storage, `--capture .cache/graphics-layout` for WebGL screenshots or `--mode drive --timing` for a readback benchmark.

## Manual clutch

The manual shifter uses the same captured drag as the driving controls. A press disengages the clutch. Moving up by 88 CSS pixels releases it through the friction zone, moving back down depresses it again, and lifting returns to assist. Travel shortens near the top edge. The button reports pedal pressure. Space and Enter work when it has focus. Holding Q separately overrides touch until key release.

`stickShift` limits coupling using a smoothstep between 10% and 90% pedal travel. Full pressure cuts drive and engine braking. The launch assist can request up to 95% coupling. Wheel speed determines when the shafts can lock. The same pressure drives the clutch readout and the pedal animation. Input interruption clears both sources and the road pad generation invalidates captured touches, including a finger held across a visit to the map.

Run `python scripts/check-clutch.py` against a build on port 4173 to check a three-finger launch, keyboard override, cancellation and map use. Add `--capture .cache/clutch-layout` to render the settings and partial launches at eight sizes.

## Safe areas and focus mode

The four HTML entries allow the browser to use the full display. `SimulatorNav.css` defines the four safe-area variables and applies them once to the shared `sim-shell` container. The header measures that container when choosing a layout. Its breakpoint therefore follows the usable width after the cutout margins. The rendering stage still measures its own content box. Avoid adding another screen inset to controls inside either container.

Fixed controls, the engineering drawer, top-layer dialogs and Show controls use viewport coordinates. These elements account for the safe area themselves. Hide UI lets the camera fill the screen and takes priority over compact display rules. Loading and failure messages remain available.

Run `python scripts/check-insets.py --headers` for the navigation sweep and `python scripts/check-insets.py --capture .cache/inset-layout` for live, dialog and hidden views. Chromium supplies synthetic insets through its emulation protocol. Include both orientations on the same page so a change of inset can expose stale styles.

## Vehicle finish across simulator pages

`selectedVehicle` resolves a model and a validated six-digit finish when opening Drive or the studio. A link with an explicit vehicle defaults to its factory finish, so a stock fleet selection clears a previous custom color. Without an explicit vehicle or paint the saved pair is used. A stored finish is only applied to its matching model.

The app passes the resolved finish to the vehicle mesh, road snapshot and garage checkout. Late scenery initialization uses the finish belonging to the mounted car, even if another tab has changed the stored selection. The aircraft companion reads the same validated selection when a live road snapshot is unavailable.

Use `python scripts/check-paint.py --capture .cache/paint-layout` to select Cobalt in the fleet browser, visit the Skyhawk, return to the car and compare the studio with a stock link. This verifies both browser storage and diffuse colors supplied to WebGL.

## Vehicle instrument strip

The studio and Drive render the same definition list. On compact displays the available width after the ignition, controls and panel toggles determines whether the strip shows one, two or four columns. Rows snap to whole readings. A keyboard-accessible Next readings button advances by the list width and wraps from the end. The full desktop strip needs no paging. The short studio stacks the gear selector and keeps the camera buttons in one row.

Run `python scripts/check-readings.py --port 4173` for both transmissions in the Miata and Integra. The test checks partial fields, text overflow, toolbar and camera clearance, target hits, touch swipes, button paging and restoring the panel. Add `--capture .cache/readings-layout` to draw selected WebGL frames.

## Preserving active simulator sessions

`SimulatorNav` uses a noninteractive current page marker for the live vehicle, Skyhawk and jet. The fleet browser keeps the Vehicle link back to the studio. The other links retain their existing city selection. The shared full screen button reads the document state for each request and synchronizes on `fullscreenchange`. A rejected promise keeps the correct direction, exposes a status message to assistive technology and shows Retry inside the button.

Run `python scripts/check-navigation.py --port 4173 --capture .cache/nav-final` for active tab taps, simulated denials, native browser retries, the fleet link and unsupported full screen. Run `python scripts/check-insets.py --port 4173 --headers` for navigation spacing, including display cutouts.

## Braking when the driver switches windows

Drive treats loss of focus, a hidden document and page suspension as the same brake request. `roadPad` holds a separate reason for each of the map, settings and background state. The hold discards the current gesture, clutch, tilt, gamepad and keyboard state. The normal drivetrain applies the brakes. The window must be both visible and focused before the background hold releases. An open map or settings panel continues to hold the car.

Run `python scripts/check-background-brake.py --port 4173 --capture .cache/focus-layout` to switch tabs at idle, driving forwards, on the map and reversing. The script turns off Playwright focus emulation after navigation and checks trusted window events. It advances the simulator on controlled timestamps, including while the second tab has focus.

## Keeping aircraft in position during interruptions

`watchPageFocus` handles focus, visibility and page history for Drive and both aircraft. The road pad uses its brake hold. Each aircraft uses a `flightClock` that drops flight steps, input polling and drawing until the window is visible and focused again. The interruption releases held input and quiets audio. The first frame back gets zero elapsed time. Later frames keep the existing 100 ms Skyhawk and 125 ms jet limits. The clock leaves map, settings, guidance and pause state alone.

Run `python scripts/check-flight-interruptions.py --port 4173 --capture .cache/flight-interruptions` to switch tabs in Chromium during approaches and verify the first frame back. The script checks real focus events and WebGL buffer clears with a controlled animation clock.

## Adjustable reach for steering and pedals

`Distance from edges` stores a requested extra margin of 0 to 64 CSS pixels in the road control preferences. The default and compact controller layout keep their existing geometry. With an inset, the left and right grid columns reserve room for the wheel or stick and both pedals. The middle holds tools and, on short screens, the gear and signal buttons. CSS caps the margin at the available space on each rotation. The driver keeps the same saved request across both hand layouts.

Run `python scripts/check-shifter.py --port 4173 --inset 64` for the bounds sweep and `python scripts/check-reach.py --port 4173 --capture .cache/reach-layout` for reload, rotation, simultaneous steering and throttle, and reset.

## Keeping flight controls in view

Both aircraft take their navigation props from `useFlightControls`. At the time of a Hide UI gesture, `flightLayout` selects the fully hidden view or a flight view that keeps the live instruments and touch controls. The latter requires an eligible flight and a saved opt-in. Keeping the deck mounted avoids interrupting the yoke, tilt or controller. The Skyhawk still shows flight warnings and the jet keeps its status strip. Show tools brings back navigation and camera controls. The saved setting does not hide anything on startup.

Run `python scripts/check-flight-focus.py --port 4173 --capture .cache/pilot-view` to check both flight views, return to both hangars and verify a reset. The script follows the Jet link without seeding preferences on the destination page.

## Fewer redraws behind flight dialogs

`sceneResolution.frame` reports whether the scene needs a draw. Both aircraft pass a covered flag during flight settings, the Skyhawk map or the jet guide. The simulation already pauses under these panels. The renderer skips scene and camera work between backdrop updates, up to 250 ms apart. A resize, graphics change, restored WebGL context or return to flight allows an immediate draw. Covered intervals do not enter Auto quality samples. A manual jet pause leaves the camera interactive.

Run `python scripts/check-covered.py --port 4173 --capture .cache/modal-views` for both aircraft. The same script with `--baseline` expects the previous full redraw rate. `python scripts/check-quality.py --port 4173` checks Auto, High and Performance in all three simulators.

## Independent tilt calibration in flight

`tiltDevice` keeps a session-only neutral pose for each axis. Recenter replaces both angles. Roll only and Pitch only replace the selected angle and clear its filtered command without disturbing the other value. A rotation or new session calibrates both axes again. Flight profiles can store a separate `pitchRange`. Existing profiles inherit their previous range for both directions. Adjusting roll then preserves the existing pitch range. Steering remains a single-axis setting. The angles describe full sensor input before the normal yoke curves.

Run `python scripts/check-tilt-axes.py --port 4173 --capture .cache/tilt-axes` to exercise the Skyhawk and 738 and return to Drive. This uses simulated orientation events and touch input in Chromium. Only ranges, inversion and smoothing are saved.

## Fewer redraws while parked

`usePowertrainScene` asks `sceneResolution` to limit rendering when the document is hidden or the driving pad has a brake hold. It waits for zero speed before skipping the main draw and cockpit update. Vehicle contact, movement, the city and drivetrain continue to advance. An album shutter request bypasses the limit. The first frame after a resize, quality change, graphics restoration or release can draw immediately.

`python scripts/check-map-draws.py --port 4173 --capture .cache/street-dialogs` checks the main camera and driver’s seat during motion, stops and resizes. Add `--baseline` against the previous build. `python scripts/check-background-brake.py --port 4173` exercises real tab changes in Chromium. `python scripts/check-flight-journey.py --port 4173` replays startup, takeoff, mid-flight controls, switching, a guided jet approach and shutdown using stepped animation frames.

## Building painted blocks from a shared box

`city/harbor/model.ts` creates a single unit box on demand. For positive dimensions, each rotated span takes its own scaled positions and normals. It shares the immutable face index until `joinIndices` writes a combined index and releases each temporary reference. The template supplies the same rounding, face order and normals as Three.js at these dimensions. Degenerate and reversed dimensions use the original constructor. The existing path for caller-owned geometry keeps its own copies.

`scripts/bench-city-geometry.ts` records process CPU time alongside elapsed time and peak resident memory. Its seeded comparison hashes positions, normals and colors in expanded triangle order. The painted geometry test also compares the actual indices, including rotated parts and subsequent independent placements.

## Progressive pedals in the engineering panel

The vehicle simulator creates one street session for the current vehicle and finish. `EngineeringPedals` uses `AxisSlider` and the same road pad as `DriveActions`. The engineering panel listens for pressure changes in the studio and passes them to the engine input event. In Drive the usual input mixer combines pad values with braking, focus and keyboard commands. Closing the controls releases the gesture. A new pad generation discards a held pointer after interruption. The two pressure markers and keyboard sliders are mounted only while the panel is open. The pedal faces and numerical readouts remain available to the engine’s instrument updates.

`python scripts/check-panel-pedals.py --port 4173 --capture .cache/panel-views` exercises the visible studio controls. Use `--drive` to check the same controls on the road. Use `--baseline` on the previous build to reproduce full braking and cancellation by an unrelated release.

## Hiding vehicle tools during a drive

`PowertrainExplorer` keeps `DriveActions` mounted whenever the player is driving and seated, independent of the vehicle toolbar. This preserves the existing pointer captures and road pad state. The keyboard hint follows toolbar visibility. The full Hide UI action still clears input and hides the controls. The studio and on-foot views retain their own actions.

`python scripts/check-road-tools.py --port 4173` checks steering, gas, braking, release and the desktop guide. Add `--capture .cache/road-visibility` for software WebGL frames or use `--baseline` on the previous build to reproduce the dropped gestures.

## Studio inspection with the drawer open

On phones up to 760 CSS pixels wide the open engineering drawer has its own region in the studio. A short or narrow window reserves the bottom portion and leaves 4 px between the regions. Tall phones give the camera row a separate track below the model. In landscape with at least 468 available pixels the drawer sits beside the model. Closing it restores the previous toolbar, shifter and instrument visibility. The existing canvas resize observer fits the current camera. The brake and throttle faces start at the top of their flex containers so vertical travel stays within the case.

`python scripts/check-studio-panel.py --port 4173 --capture .cache/studio-views` measures both regions, exercises the pedals, opens the advanced settings and restores the console. The `--baseline` flag checks the previous overlay.

## Keeping the car above the touch controls

`chaseFraming` observes the stage and control groups only during the exterior drive view. A layout change triggers a measurement of the central buttons. The default framing of all 12 vehicles fits within 18% of canvas height on either side of center and extends at most 24% below the target. The lens shifts up when an obstacle enters that region. On the shortest screens a wider projection keeps the road horizon near the bottom of the toolbar. The offset leaves the orbit, zoom and collision pose intact and clears for the driver, the studio, a walk or hidden controls.

`python scripts/check-chase.py --port 4173 --capture .cache/chase-views` samples the projection matrix of the active shader at draw time, including cached uniforms. It compares the projected Integra bumper against button bounds, checks camera transitions and repeats the small layouts with larger controls and the manual shifter. Use `--baseline` against the build without lens adjustment.

## Brake protection for the mobile engineering panel

The vehicle workspace registers a panel brake on touch or at 760 CSS pixels and below. It retains the brake until the drawer closes, including across rotation. On small screens the drawer shares the studio panel layout. The camera and road remain visible while the panel replaces the normal driving buttons. With keyboard and mouse on a wide window the existing side panel remains available.

Only a command from an engineering pedal can override the panel brake, and only when that is the sole brake hold. `createDriveControls` ignores normal keys, gamepad commands and touch gestures during inspection. Lifting both pedals restores the brake. A map, settings or focus interruption clears pressure and requires a new gesture. The throttle and brake still use the usual drivetrain response. `python scripts/check-drawer-drive.py --port 4173 --capture .cache/drive-drawer` exercises the mobile behavior. Add `--desktop` separately to check a mouse-only window or use `--baseline` on the previous build.

## Independent rudder and yoke on the taxiway

Both aircraft store a rudder contact flag alongside yaw. `rudderCommand` uses bank as steering on the ground only when there is no rudder contact or yaw command. The contact survives a drag through neutral and clears on release, cancellation or flight reset. Airborne roll and yaw remain independent.

`FlightPedals` applies the optional Center rudder on touch preference through the existing centered axis. Absolute travel remains the default and the yoke setting stays independent. `python scripts/check-rudder.py --port 4173 --capture .cache/taxi-views` checks two simultaneous fingers, both ends of travel, return to neutral, partial deflection, cancellation and the saved setting across simulators.

## Smaller lighting and paint buffers for Port Alder

`packCityShading` runs once after assembling the initial world and before the first GPU upload. It visits each geometry once. Static three-component Float32 normals in [−1, 1] become normalized signed 16-bit values. Linear RGB in [0, 1] becomes normalized unsigned 16-bit values. WebGL decodes the values before shading. Three’s attribute setters also encode later updates such as lamp colors. Highlights outside the representable range retain the original attribute. Geometry positions, indices, UVs, dynamic attributes, alpha channels and downloaded models retain their original storage.

Use `npm run bench:geometry` to compare resident buffers and topology. Its raw byte digest includes encoded shading, so it changes across this conversion. `python scripts/check-city-shading.py --port 4173 --capture .cache/shading-views` seeds the scene, synchronizes the city and vehicle clocks and renders eight views. Capture both versions from separate builds for pixel comparisons.

## Fine power and trim on short flight sliders

`usePointerDrag` owns one pointer per surface and handles interruptions for the wheel, yoke, pedals, shifter and optional relative flight sliders. `LeverLabel` keeps the native input for keyboard access. With Fine lever control enabled, the enclosing label captures the initial pointer and setting. Moving relative to that position changes the Skyhawk throttle, mixture or pitch trim, or the jet’s manual flight thrust. Release and cancellation leave these mechanical settings in place. Screen rotation ends the current drag.

`leverPosition` maps 240 CSS pixels or the usable length of a wider track to the full range. It rounds to integer percentages or quarter degrees and clamps both limits. The two aircraft share the saved preference. `python scripts/check-levers.py --port 4173 --capture .cache/lever-views` checks grip changes, two touch orders, rotation, cancellation, simultaneous mixture and trim adjustment, jet reverse lockout and keyboard input.

## Seven steady jet readings on short screens

The jet flight strip reserves a column for each reading in the same order as the instrument markup. Widths measured in monospace characters allow for signed vertical speed and two three-digit N1 readings. Short phones use two compact lines in the existing space.

`python scripts/check-jet-instruments.py --port 4173` checks live and long readings, overlap, overflow and changes in column position. Adding `--capture .cache/gauge-views` flies over Port Alder and records eight layouts. The script restores the live text after measuring the longer values.

## Pinch to zoom from the driver and pilot seats

`lookGestures` manages camera contacts on the canvas for Driver and both pilot views. One pointer pans. Two change the field angle from the original separation, even after reaching a stop. Other surfaces retain their own inputs. A local double tap or double click resets the seat. Rotation, lost focus, context loss and seat changes discard contacts.

The driver stores a factor of the model’s normal field angle so a resize keeps the same relative zoom. The pilot keeps its cockpit presets and 28° to 103° limits. `python scripts/check-seat-cameras.py --port 4173 --capture .cache/seat-views` inspects the rendered perspective and direction, tests steering during a pinch, and checks drag, double tap, scroll and re-entry.

## A clear view of the parked Skyhawk

`hangarDistance` keeps the distance beyond each fitted aircraft view in metres during a resize. `fitHangar` uses measured toolbar positions and the projected upper and lower bounds of the default model. It shifts the lens when possible and scales down only when needed. A ResizeObserver marks layout changes. Cockpit, engine and runway cameras clear the lens adjustment.

`python scripts/check-hangar.py --port 4173` projects the gear, nose, wing tips, antenna and fin through the active WebGL view and projection matrices. It also checks the original framing after hiding tools or returning from another camera. Use `--capture .cache/hangar-views` for rendered views.

## Engine readings on small flight decks

The Skyhawk reuses the same four engine values in a compact two-column grid on narrow portrait screens and one column on short landscape screens. The jet hangar keeps both fan dials, the separate engine switches and four readings per engine in one deck. The flight and cutaway layouts remain independent.

`python scripts/check-engine-readings.py --port 4173` starts the Skyhawk and cycles the right jet engine before checking both decks under power. It substitutes only the numeric nodes to test long readings and restores the live numbers. Add `--capture .cache/engine-views` to record both aircraft at nine sizes each.

## Pause and resume a Skyhawk flight

The Skyhawk tracks manual pause separately from the map and flight settings. Either state stops physics and the instrument refresh, silences the engine and releases held inputs. Manual pause makes the flight deck inert. A changed camera, canvas resize or graphics restoration requests a fresh view while paused. The hangar keeps its reset button.

`python scripts/check-skyhawk-pause.py --port 4173 --capture .cache/pause-views` checks the approach across camera changes, menus, a tab change and resizing. It interrupts a live rudder gesture and throttle key, resumes by touch and Space, retries the approach and returns to the hangar.

## Release accelerator input when switching the engine off

Switching the engine off clears startup stages, scheduled starter sources and both applied and requested throttle. The `engine:power-cut` event clears the scene’s last throttle value, accelerator keys and held pedal pressure. The road pad tracks the active pedal contact, stick and right trigger independently until the driver releases them. It preserves steering, clutch, braking and any panel brake hold.

`python scripts/check-throttle-shutdown.py --port 4173 --capture .cache/shutdown-views` drives the real ignition and accelerator in Neutral. It checks a latched pedal, movement during shutdown, new input between frames and repeated W events. The gamepad and stick tests cover mixed inputs.

## Keep flight commands out of focused sliders

`flightShortcut` guards the jet and Skyhawk keyboard handlers. Native sliders own their arrow keys, focused buttons retain Space activation and text fields, selectors, system shortcuts and consumed events stay outside flight handling. Key releases still clear the held set regardless of focus. The jet ignores the flight pause shortcut in the hangar.

`python scripts/check-flight-keys.py --port 4173` checks both aircraft and holds Arrow Up over Volume during a guided departure. It then verifies a deliberate override with focus off the slider, runway thrust and pause. Add `--capture .cache/key-views` to render the two hangars at eight sizes each.

## Keep the jet’s flight settings steady while paused

The jet session ignores aircraft commands while paused, including direct thrust changes, the parking brake and engine switches. Resume and scenario changes rearm input. The disabled flight control fieldset still exposes the instrument readings. Switching from automatic to manual guidance replaces the fieldset so the Take controls button cannot pass keyboard focus to Park. The camera, navigation, route buttons and settings stay available.

`python scripts/check-jet-pause.py --port 4173 --capture .cache/jet-pause-views` tests both touch and keyboard on the runway and on final. It checks guidance, takeover, a held key, flap detents, disabled switches, camera changes, rotation and restarting on the runway.

## Adjust the jet yoke and rudder’s distance from the edges

The jet and car share the Distance from edges slider. Each saves its own preference. The jet applies its extra margin after safe area padding. The full panel measures the yoke, pedals and any camera buttons on the same row with ResizeObserver. The default zero margin needs no observer. The limit preserves at least six pixels next to a button or a 24 px gap on a dedicated row.

`python scripts/check-jet-reach.py --port 4173` covers sizing, side swap, saved values, reset, focus mode and synthetic cutouts. Add `--capture .cache/jet-reach-views` to exercise simultaneous pitch, roll and rudder on the runway.

## Frame the parked jet between hangar controls

`hangarTools` observes the two bars shared by both hangars. A change to the stage, header or camera row schedules a measurement for the next exterior frame. The jet estimates the projected fin and nose tire from its reset pose and fits them in that opening. Adjusting the camera projection leaves orbit distance and user zoom alone. Entering an interior, engine or flight view clears the adjustment.

`python scripts/check-hangar.py --port 4173 --jet` measures landmarks with the active WebGL program’s camera. Each shader retains its uniforms even when switching back from a different program. The test covers reset, hiding tools, seat and inspection changes and wheel zoom through a round trip in orientation. Omit `--jet` to check the Skyhawk.

## Let the paused jet rest between camera changes

The jet marks the view for redraw on camera setup, orbit changes, cockpit gestures, viewport resize and restored graphics. Reallocating the drawing buffer wakes either aircraft. A paused flight without an open dialog skips the aircraft, city and render passes when the picture is current. The shared lighting state signals pending time, rain and fog transitions so a weather change can finish during pause.

`python scripts/check-covered.py --port 4173 --mode jet --paused-capture .cache/jet-idle-views` counts WebGL calls during quiet frames, camera input, rotation, weather transitions and resume. It retains the checks for settings and the guide.

## Keep the runway clear and group both aircraft together

`FlightHud` places instruments, a menu, a camera selector and pause inside the safe area. `HudInputs` reuses the active flight stick, pedals, lever and controller mapping along the lower edge. The canvas fills the entire viewport. The menu exposes the routes, weather where available, settings, hangar and Full panel. Both aircraft share `sim.flight-panel.v1`. A panel change clears held axes before the new controls paint. A map pauses the Skyhawk and takes priority over the overlay.

`SimulatorNav` owns a single Aircraft dialog with links to the two existing aircraft entry points. Selecting the aircraft in use closes the dialog without resetting the session. `python scripts/check-flight-view.py --port 4173` measures both layouts of the controls. Add `--capture .cache/flight-view-photos` for rendered multi-touch frames. `python scripts/check-flight-menu.py --port 4173` exercises both panels, camera menus, the selector and a held rudder during a panel change.

## Make the road visible with the driving controls active

Road view uses the existing scene, driving pad, transmission and live telemetry. `RoadHud` exposes the camera, engine switch and instrument strip. The city map and driving controls keep their original actions. The layout reserves the second row for short route directions and available street actions. `sim.road-panel.v1` records the choice of Road view or expanded Vehicle tools. The input pad stays mounted during a change, preserving active fingers and their release events. Opening settings or the map still applies the brakes.

`python scripts/check-road-view.py --port 4173` checks control bounds and overlap in the automatic and manual layouts. It tests a held pedal during panel changes, opens both cameras and verifies directions to Glasshouse. Add `--capture .cache/road-view-photos` for rendered frames.

## Offer an unobstructed forward camera

Both aircraft expose Nose in the active flight camera menu and Full panel. `pilotLook` accepts a position just ahead of the spinner or radome. It transforms the local camera by the same world matrix as the aircraft and applies a ground-clearance limit. With the aircraft level the camera looks down by 0.1 radians. Drag, pinch, wheel and reset share the cockpit gesture implementation. Resizing recomputes the default 66° landscape or 76° portrait field of view until the pilot makes a manual adjustment.

`tests/noseView.test.ts` checks camera placement and direction on a translated, banking and pitching airframe. It also switches back to the cabin eye point after a gesture. Use `python scripts/check-flight-view.py --port 4173 --nose --capture .cache/nose-views` to render the two forward views with the flight controls active.

## Change flaps and pitch trim without covering the approach

`FlightHud` keeps both flap switches on the right during manual flight. Tapping Trim or the instrument strip opens pitch trim adjustments on the left without moving either flap button. The gap between the groups accepts camera gestures. Menus, cameras and mixture temporarily use this space. Pause removes the switches. During automatic 738 flight the leg readout shows the selected flap setting until the pilot takes over.

`FlightAdjustments` reads the selected setting from `flaps` and the actual position from `flapAngle`, the same input used to animate the wings. Its bar changes from amber to blue when the two agree. The [Skyhawk flap switch](https://santamonicaflyers.com/wp-content/uploads/2025/03/N5322P-POH.pdf#page=172) steps through 0°, 10°, 20° and 30°. The [737NG flap lever](https://toulouse747.com/wp-content/uploads/2018/12/Boeing-B737-700-800-900-Operations-Manual.pdf#page=773) has positions UP, 1, 2, 5, 10, 15, 25, 30 and 40. Both 738 layouts share `jetAdjustments` and use the same switch logic as the keyboard.

`python scripts/check-flight-view.py --port 4173 --adjust` checks both open and closed states. Add `--nose --capture .cache/flight-adjust-views` to exercise the two adjustments while holding both touch axes. The capture uses touch for the axes and a separate pointer for the adjustments. `check-flight-menu.py` also taps each control using a touch screen.

## Hold the simulation while choosing an aircraft

`SimulatorNav` reports opening the modal and listens for the native close event, which also covers Escape and the system back action. The flight hook treats the selector as a cover over the simulation. It leaves the manual pause flag alone. The road input pad has a separate hold reason for the selector. This clears the current gesture, including a latched throttle, and cannot release a settings or panel hold.

`python scripts/check-picker.py --port 4173 --capture .cache/picker-views` exercises both choices and their hit targets at eight sizes in three simulators. `check-driving.py` opens the selector while accelerating in reverse. `check-flight-journey.py` opens it during a climb, a manually paused jet session and a guided approach.

## Land and park the Skyhawk from the compact view

The shared `groundCue` checks throttle, indicated speed and the last landing time to distinguish taxi, rollout and takeoff. It withholds rotation advice below 75% power. The Skyhawk practice approach uses the existing power control area to prompt the pilot at 10 feet and after contact. The compact status line reports the touchdown rate, parking brake and shutdown.

`python scripts/check-landing.py --port 4173 --compact --capture .cache/rollout-photos` flies a manual approach, checks the instruments, moves the throttle to idle and flares. It then brakes, parks and shuts down without opening Full panel. The driver skips rasterization between photos while running the simulator and input code.

## Show the two aircraft together in one chooser

`SimulatorNav` uses a single Aircraft button from the vehicle and aircraft screens. Each model has a name, engine type, route and an image reference resolved by Vite. The first open adds both images to the dialog. The dialog stays mounted after closing. Its own available width determines whether the two choices fit side by side.

Run `python scripts/render-aircraft.py` with Chromium, Playwright and the normal project dependencies to update the two WebP files. The offline renderer uses the simulator airframes, shared environment and orthographic framing from visible vertices. `check-picker.py` checks deferred requests, decoded sizes, reopening, bounds, tap targets and simulated safe areas.

## Show all four approach lights on short screens

Each end of the runway has four fixed Precision Approach Path Indicator (PAPI) lamps with individual red and white transition angles. Their shader uses the active viewport, pixel ratio and projection to keep daylight lamps from disappearing between samples on a short screen. After a 4 m cap on the physical glow, the renderer enforces a minimum radius of 2.2 CSS pixels and a minimum spacing of five pixels between glow centers. A polygon offset avoids depth ties at the lamp housing. Scenery still participates in the depth test.

`python scripts/check-glide-lights.py` renders both approaches on an isolated backdrop and samples actual WebGL pixels at each lens. The 2°, 3° and 4° checks expect four red, two white and two red, and four white respectively. Use `check-landing.py --compact --capture .cache/glide-views` to inspect the full city at night and in daylight.

## Start both aircraft over Port Alder from the city

Both aircraft links now carry `?city` while the current session is in Port Alder. The jet session reads the same city entry flag as the Skyhawk. It selects the existing city preset and Chase camera, with sound off until a user gesture. Direct entry without that flag retains the hangar and its engine controls.

`check-flight-view.py --city` exercises the two entry routes. `check-flight-menu.py` verifies Chase in both directions. `check-flight-journey.py` reads the jet instruments and gear after switching from a Skyhawk flight, then selects Runway and checks idle speed, zero height and the parking brake.

## Brake the jet from the compact controls

`GroundControls` reuses the space above Thrust. After touchdown at less than 75% thrust it offers separate spoiler and reverse controls. The full-width thrust lever stays in place and locks while reverse is active. Below 3 kt, Park remains available alongside Stow while either system is deployed. Both views share the same control commands. `TakeControls` preserves Nose on handoff and returns other passenger views to the cockpit.

`python scripts/check-jet-rollout.py --port 4173 --capture .cache/jet-rollout-views` starts a guided final and switches to manual in the flare. From that point the simulation uses touch for the stopping sequence. The test also pauses and resumes with both deceleration devices deployed.

## Choose either aircraft from the driving map

`AircraftPicker` owns the aircraft catalog, links, preview images and modal. The navigation header and the vehicle map supply their own triggers. Each opening chooses either normal navigation or a new tab with `noopener`. Closing the chooser restores focus to the original trigger. Escape reaches the topmost dialog first. The map keeps its own brake hold until the map itself closes.

`python scripts/check-map-aircraft.py --port 4173 --capture .cache/map-aircraft-views` checks both choices, actual second-tab jet entry and same-tab Skyhawk entry. `check-driving.py` dismisses the chooser with the accelerator held and checks the brake before closing the map.

## Keep the aircraft above the Chase controls

`aircraftFraming.chase` fits the model between the flight readings and a reserved area for the largest yoke. It measures the safe rectangle on layout changes. The camera uses a fixed projection for each screen size so a pilot can bank, pause or move a thumb without changing zoom. Changing cameras clears the projection offset. The Skyhawk follows a shallower rear angle and uses a separate fixed clearance in metres when computing its chase distance.

`tests/hangarFraming.test.ts` projects airframe landmarks through each camera at three roll and three pitch angles over eight layouts, including the reduced height above a home indicator. It also checks manual zoom through a rotation. `python scripts/check-flight-view.py --port 4173 --city --capture .cache/chase-photos` records both aircraft with simultaneous touch input.

## Hold the last flight frame under a dialog

Flight dialogs already hold the simulation clock. The renderers now retain the last WebGL image while covered, as during manual pause. A changed view, new drawing surface, quality update or ongoing lighting transition can request another frame. `sceneResolution.frame` retains the four-per-second limit for ordinary covered transitions. The jet session also skips its periodic readout update while editing. The first active frame resumes normal rendering.

`python scripts/check-covered.py --port 4173 --capture .cache/covered-aircraft` counts scene submissions while covered, switches quality and time, rotates each screen, and checks the first three frames after closing. `--covered-baseline` checks the earlier periodic refresh. The chooser screenshot test presents its background before opening the dialog.

## Keep the compact controls when hiding flight tools

The choice of Flight view or Full panel is independent of the decision to hide tools. With Keep flight controls visible enabled in Flight view, `FlightHud` keeps its input subtree mounted while suppressing the menu, map and cameras. The eye restores the toolbar. Pause, alerts and the instruments with flaps and trim stay available. A normal Hide UI without this preference still clears the view.

`python scripts/check-flight-view.py --port 4173 --focus --adjust` checks screen coverage, safe areas, pause, resume, quick adjustments and the original yoke element through hiding and restoring the tools. `--focus --capture .cache/compact-focus` records the two simultaneous touches. `check-flight-focus.py` still exercises Full panel independently.

## Build Port Alder in stages on the first visit

`buildCity` and its generators use the same geometry and construction order as the synchronous `buildNow` wrappers for tests and offline measurements. A named yield updates the status and returns to the browser. An unnamed yield lets the entry loop check elapsed time after a block, trail tile, garage deck, room, vehicle or geometry. Only the completed scene starts the traffic channel, ambient audio and traffic asset downloads. On cancellation, closing the generator unwinds nested builders. The flight wrapper releases its temporary companion listener in `finally`.

Run `python scripts/check-city-progress.py --port 4173 --cancel` on the built site to interrupt at Estate, check storage subscriptions and downloads, reopen all three scenes and verify every stage and the first warm frame. Use `--verbose` to print each callback or `--baseline` to measure the earlier one-step implementation. The controlled frame driver waits for completion. Synthetic flight time resumes at or after the latest native frame so the cockpit readout clock continues forward.

## Show Port Alder and a direct exit during construction

`CityOpening` keeps the return action in the vehicle or aircraft component that owns the session. The entry loop opens the native modal, updates its status and closes it on finish, interruption or error. The top layer makes the simulator underneath inert while the modal is visible. The modal covers the viewport. Its content observes all four safe-area offsets. The CSS only references the WebP when the dialog is open.

`python scripts/render-city.py` uses esbuild, Playwright and a locally intercepted page to render the shared city, camera and lights to `src/components/port-alder.webp`. The simulator never constructs the extra camera at runtime. The entry regression exercises touch and Escape, checks focus, tests the hit targets and verifies that the closed modal does not request the preview in the studio or hangar.

## Build consecutive painted boxes in a shared set of buffers

Each positive axis-aligned box contributes its dimensions, position and linear paint to a numeric array. The builder counts its 24 vertices immediately, so lamp ranges remain correct. When another kind of part arrives or the model finishes, it writes the run into position, normal, paint and index arrays with the original corner order. Float32 rounding before translation preserves the existing coordinates. A run uses 32-bit indices if needed before joining the mixed mesh. Flat faces use a preallocated float array in triangle order.

`tests/paintedGeometry.test.ts` crosses the index boundary in one run of 3,000 boxes before adding a triangle and another box. It checks paint, placement from a mutable coordinate array, offsets and reuse of the builder. Run `npm run bench:geometry` and `python scripts/check-city-shading.py --port 4173 --capture .cache/streets` on each version to compare the complete fixture and visible street.

## Remember the runway camera across aircraft

`FlightSetup` offers one Runway camera group. The existing `sim.flight-controls.v1` preferences accept only the four known names. `src/aircraft/runwayView.ts` maps the shared names to each simulator at a manual start. Auto preserves a forward view selected in the Skyhawk hangar and otherwise starts in Chase. It starts the 738 in the pilot seat. The flight guide and both jet panels call the same manual start. City, assisted and passenger starts retain their own views.

`tests/runwayView.test.ts` covers the mappings and preference fallback. `python scripts/check-runway-camera.py --port 4173` checks the controls in both hangars, reloads, switches aircraft, tries the guide and resets the saved choice. Use `python scripts/check-flight-view.py --port 4173 --start-nose --capture .cache/runway` to inspect the resulting cameras.

## Expand the 738 hangar on short phones

On small phones the 738 hangar uses the second Engine shortcut in the header for Gauges. The camera strip retains Engine. A single `EngineDeck` keeps both engine buttons and the thrust input mounted. The disclosure drives CSS for narrow, short views only. Moving to a larger screen shows all readings. On return, the disclosure retains its current state while the page remains open. The flight panel preference is independent.

`python scripts/check-engine-readings.py --mode jet --port 4173` tests both switches, the cutaway, rotation and readings under power. It measures the open and closed panels and substitutes long values to stress the labels. The flight deck test checks that the closed panel leaves at least 118 CSS pixels for the aircraft.

## Open up the Skyhawk hangar

The Skyhawk hangar keeps one `FlightDeck` mounted. The Controls disclosure sets `data-hangar-panel` on the workspace and only affects the parked exterior and cockpit views on short phones. The engine cutaway and runway always use their own layouts. The disclosure expands on tilt or gamepad activation to expose touch takeover. The smaller panel retains the throttle, RPM, ignition and Park. The RPM readout reserves room for letter spacing as well as digits.

`python scripts/check-engine-readings.py --mode skyhawk --port 4173` checks both states, the switches, engine inspection, rotation and a stable throttle position. `scripts/check-hangar.py` now checks the usable vertical gap at 320 × 480 and 400 × 320 in both hangars. The motion, centering and fine lever scripts exercise the yoke with the deck open.

## Keep thrust and cutaway controls in reach

The 738 passes the same fine lever flag to the hangar, cutaway and full flight panel. The existing `PowerSlider` keeps direct control as the default. During a fine drag the control measures the change from the initial contact, including in the engine workshop.

Short cutaway views use a native stage picker beside the thrust lever and five actions below. The picker and the wider button row both write to `opts.selected`. The native Details dialog shows the same station explanation and live readings as the full workshop. Opening it releases held inputs. The shortcuts already respect open dialogs and native select elements. `scripts/check-workshop.py` exercises all seven stages, Escape, focus return, changing fan speed, animation, fuel and engine placement.

## Restart the Skyhawk after mixture cutoff

`engineAction` in `src/aircraft/flight.ts` chooses the label and the single change allowed by the Skyhawk ignition button. The hangar and both flight layouts use `EngineSwitch`. At or below the 5% cutoff, the stopped engine offers Set full rich if it has fuel. Only a subsequent start request applies ignition. The I key operates ignition alone. The simulation, keyboard and controls share the cutoff value.

`tests/skyhawkRestart.test.ts` covers fuel exhaustion, cutoff, restoring the mixture and starting. `python scripts/check-mixture.py --port 4173` follows a parked aircraft through the manual runway transfer, recovery and full-panel confirmation. It waits for the city to finish loading before testing the visible control.

## Keep the Skyhawk and parking brake in view after resizing

In the Skyhawk hangar the Controls button is available up to 960 × 700 CSS px. The existing panel state survives rotation. The folded view keeps digital RPM, throttle, ignition and parking brake. The expanded deck limits the RPM dial to 94 px between 711 and 960 px wide at heights of 581–650 px so the parking brake remains visible with large controls.

`check-hangar.py` measures projected aircraft extremities across the size changes. `check-engine-readings.py` exercises the expanded controls and checks the panel for extra scrolling. `python scripts/check-live-runway.py --port 4173` opens the 738 from a fresh browser context, checks the cockpit and Nose camera with the normal animation clock and WebGL, and switches to the Skyhawk through Aircraft.

## Keep city loading interruptible inside downtown blocks and the estate

`buildDistricts` delegates to the skyline and lobby generators. A new suite, first room template, first tea room and each lobby placement give the city loop a chance to check the frame budget. The Glasshouse generator also delegates pool and garden furniture, the upstairs rooms and the lake to smaller generators. They keep the existing seeded placement order. None of the new steps attaches an incomplete scene to the active renderer.

The district test checks how many lobbies appear between steps. The estate test records when eight named groups first appear in the same fixture used by the interaction tests. `python scripts/bench-city-steps.py --compare /path/to/other/checkout` alternates the order of two checkouts with dependencies installed. It times each generator step in fresh Chromium processes with native 2D canvas drawing. The fixture suppresses downloads and excludes rendering. Use `check-city-progress.py` on a served build for the complete loading sequence, cancellation and warm return.

## Write painted city parts directly into the finished mesh

`src/city/harbor/model.ts` keeps a snapshot of positions, normals, indices and paint on placement. Reused source geometries can change before `finish()`. The fast path copies contiguous XYZ floats and the component path decodes normalized and interleaved attributes. A mesh without normals is expanded for flat shading when necessary. Material UVs are unused. The final pass writes the required attributes, offsets winding and fills the colors from each part's linear RGB. Consecutive boxes share a list of dimensions, translations and colors until that same pass.

The painted geometry suite checks mutation of shared input, placement of interleaved data, mixed winding and builder reuse. The street comparison starts at a whole second and steps in 1/32 s increments so repeated captures stay clear of an emergency light switching. Use the same version of `scripts/check-city-shading.py` against both builds.

## Keep Back active through the first city draw

The city can finish building before the browser has a chance to show it. `createCityEntry` keeps the loading dialog and the canvas busy state through the first draw. The next animation callback yields so queued touches can reach the control that was visible. On subsequent callbacks the dialog closes when input has settled. Returning to the hangar or studio clears the dialog immediately on the next callback. A completed scene stays available for a warm visit.

Some touch browsers drop the active style on a held button and deliver a click in a separate task after release. The dialog tracks touch and pen contacts until release, cancellation, lost capture or window blur. A click ends the wait. A release without a click expires after 350 ms so a drag cannot strand the player. An abort controller removes the temporary handlers on exit, failure and disposal.

`python scripts/check-city-back.py --port 4173` sends a trusted tap at the start of the first WebGL clear on a 400 × 320 viewport. It compares the input timestamp to the draw interval, checks the destination of each event, and verifies the return to the studio or hangar. Use `--hold` to keep a finger on Back across four frames and `--render` to include rasterization. `scripts/check-city-progress.py --cancel` checks a partial build, the protected draw and a warm visit in every simulator.

## Prepare Port Alder materials before the first draw

The first city visit has two phases of work. The city builder constructs and attaches the shared world. Each simulator then positions its scene and camera once. Its render call gives `createCityEntry` the view to prepare on subsequent animation callbacks. The usual render path remains in place in the hangar, studio and after the first visit.

`drawFirstView` checks visibility, layers, instance count and the camera frustum. A temporary list of leaf objects lets Three.js prepare shaders with the original scene lighting and parents intact. Texture references from visible materials are deduplicated. The loader yields after compilation and checks a 12 ms budget between texture uploads. Dynamic targets, video and grouped materials remain with the regular renderer. A traffic model can arrive between these steps. Instance batches stay hidden until their first update supplies the transforms and lamp colors.

Back drops the pending view and keeps the completed city. Re-entry poses the new camera. A failure releases the dialog and reaches graphics recovery. After drawing, the next callback starts a 16 ms wait. This protects the queued press when the browser runs two overdue callbacks together. A finger still on the dialog or a pending compatibility click can hold the dialog longer. Warm visits skip the entire handoff.

Use `python scripts/check-city-progress.py --materials` to leave after an upload batch and check re-entry, storage listeners and model requests. Use `--cancel` to test an earlier exit during construction.

## Keep the Skyhawk yoke on the same side in both flight layouts

The two aircraft share the Distance from edges control. The Skyhawk reads `skyhawkInset` from the existing flight settings. Older profiles start at zero extra pixels and keep their jet setting. Distance changes take effect within the safe area and cap at 64 CSS pixels per side. Flight view reserves the center for power and Park. Full panel reserves a minimum width for the current grid of gauges, switches, yoke and levers. The collapsed hangar controls and compact gamepad controls keep their original spacing.

The default yoke is left of the throttle in both aircraft. Swap yoke side puts it on the right. The Skyhawk previously reversed that preference in Full panel. The short full panel now calculates control heights using the available height after system insets.

`python scripts/check-skyhawk-reach.py` checks position, readable labels, touch targets, rotation and saved settings. With `--capture DIR` it banks and holds rudder while dragging the throttle in both layouts, alternating which contact comes first.

## Let gravity start a car rolling in Neutral

The powertrain stores a nonnegative road speed and tracks direction separately from the shifter. A car in Neutral keeps its current direction as it slows. Once stopped, it uses the sign of the grade for the next force calculation. If braking prevents motion it keeps the previous direction. The direction changes only when the wheels start to turn. The reverse gear limit applies only with a gear engaged. Neutral still respects the selected speed limit.

`python scripts/check-neutral-grade.py` loads the standard saved vehicle pose on the straight section of Ridge Highway, releases the brake, selects Neutral and reads wheel speed and the position shared with the other simulators. It checks uphill and downhill headings, opposite gear lockout, stopping and selection at rest.

## Clear the runway in Full panel on short screens

The shared header includes a Camera views button for aircraft using Full panel. At heights up to 580 CSS pixels the existing camera, cockpit and passenger controls replace the top scene controls on demand. Selecting a view, clicking elsewhere, pressing Escape or resizing closes the choices. Escape and selection return focus to the camera button. The listener subscriptions exist only while the choices are open. Flight view, the hangars and taller decks retain their existing camera controls.

The jet pads stay at the bottom of the stage. On 400–439 px wide phones the seat choices fit above both pads in one line. The separate hangar layout can still wrap the buttons. `python scripts/check-panel-views.py` checks visibility, placement, touch selection, focus, rotation and button access on both aircraft. `python scripts/check-jet-reach.py` also compares the control offsets with the camera choices visible and hidden.

## Enlarge the runway in wide cockpit views

`pilotLook` fits the forward cockpit preset to the actual canvas aspect ratio when flying. As the canvas widens, a vertical field of 72° yields to a horizontal target of 100°. A minimum vertical field of 44° leaves room for the approach on very shallow decks. The forward pitch changes with the focal length so the horizon in level flight stays at the same proportion of the canvas. Aircraft pitch, roll, position and eye position remain unchanged.

The Skyhawk and 738 opt in for the flying cockpit only. Other directions, passenger seats, nose and hangar cameras use their own presets. Manual look and zoom clear the current preset until recentering. `python scripts/check-forward-view.py` samples the WebGL view and projection matrices on the parked aircraft. It checks the center of the horizon against the controls and exercises zoom and double-click reset in both layouts.

## Manual hill starts in first and reverse

The engine derives signed longitudinal velocity from the measured wheel speed and direction. `acceleration` resolves drive force in the selected gear, gravity along the grade and resistance against the actual direction of travel. The reverse speed governor only limits a car backing up in reverse. A car with the clutch open can roll freely. In an assisted manual start, gravity can exceed the available tractive force. A reversal passes through zero speed for one integration step. The automatic hill hold is unchanged.

Wheel speed remains a magnitude for the instruments. The manual gearbox uses signed input RPM, including with the clutch fully depressed and the engine stopped or starting. The shifter and gearbox reject a change into an opposing gear above 0.65 m/s. Neutral and braking remain available.

## Show the direction of travel during rollback

`driveReadings` uses the same rounded mph in the road display, instrument strip and driver’s cluster. When the car coasts in Neutral or rolls against the selected gear, a direction label accompanies the speed. The label clears when the rounded speed is zero or travel matches the gear. Selected gear and direction remain independent.

`usePowertrainScene` compares each drivetrain reading with the last reading it showed. A different gear, transmission mode, clutch contact or direction label triggers a refresh on the next scene update. Steady RPM and speed changes still use the existing 100 ms sampling interval.

## Shift gears with a pedal held

`TouchButton` handles discrete driving commands when another finger owns a continuous control. A multi-touch sequence in Chromium can omit the usual click. A local non-passive touchend listener cancels the default activation and dispatches one button click on a valid release. Each button tracks its own contact. Cancellation, blur, a drag beyond 14 CSS pixels or a release outside the button discards that tap. Native mouse and keyboard activation still use the same click handler.

The gear selector, turn signals, horn and compact camera switch use this path. The clutch and other analog controls retain their original pointer capture. `check-touch-shift.py` sends individual contact releases through Chromium and samples the drivetrain before releasing the pedal.

## Change flaps and trim while steering

The compact instrument button, shared flap and trim steps, flight menu, Full panel switch and pause use `TouchButton`. The expanded Skyhawk flap positions and both parking brakes use the same control. The jet also uses it for gear, spoilers, reverse and stowing the deployed devices. The adjustment panel remains open during new yoke and pedal contacts.

`tap_while_holding` in `check-flight-view.py` adds a distinct touch ID to a running gesture, then lifts only the added contact. This tests a browser interaction missed by the previous mouse click during a held touch. The rollout test applies the same pattern during braking. The expanded panel check waits for Port Alder to finish opening before measuring control deflection.

## Change views while steering

`useTouchButton` shares the same contact handling between `TouchButton` and the expanded panel’s camera trigger. The trigger retains its DOM reference so Escape and selecting a view can restore keyboard focus. The common camera bar, cabin seats and pilot glance buttons now accept taps during another gesture. Regripping the yoke or rudder no longer closes an open camera picker.

`check-camera-taps.py` holds the yoke and rudder with two contacts while a third selects views. It reads the WebGL view matrix to verify left and forward glances. The test also checks the 738 seat selection, return to Nose and the return of both axes to center after release.

## Keep failed jet approaches ready to retry

The jet session checks whether flight has ended before advancing. Physics and obstacle detection can both end the flight during a frame. That frame finishes, releases flight inputs and quiets audio. Later frames share the paused scene’s invalidation checks. Adjusting the view, changing the rendering settings or choosing a new route can request a new draw. Pause and flight inputs cannot cover the failure reason or replace Try again.

`check-jet-retry.py` takes control on short final, retracts the gear and reaches a failed landing. It measures waiting frames before testing Space, camera changes, resizing, Full panel and a return to the same approach.

## Lower the 738 cockpit window sills

The two 738 shell textures share the same cockpit window outlines in fuselage coordinates. The lower edges of the side openings follow the interior sill. The windshield, seat, pillars and camera projection are unchanged. `pilotEye` in `shape.ts` supplies the position for both the cockpit camera and the geometry tests.

The window tests cast rays against the actual fuselage mesh and use the hit texture coordinates to check the window outlines. `check-jet-windows.py` checks transparency in both rendered livery masks, preserves opaque samples on the pillar and lower wall, verifies the camera orientation after glances and captures the view from the ground and above Port Alder.

## Use the ignition with a pedal down

The ignition in Road view and the expanded instrument strip uses `TouchButton`. Each control forwards a single tap to the existing engine switch. Ignition still clears a stale gas command through the shutdown event, leaving steering and brake pressure intact.

`check-throttle-shutdown.py` now uses independent browser contacts to stop with the gas held and start and stop on the brake. After shutdown it moves the original accelerator contact and checks both the pedal display and the throttle target. The test also covers a new press at the same pressure, a held key and cancellation during startup.

## Start an automatic uphill against rollback

`initEngine` uses the actual travel direction for automatic gearbox rotation. When a slope exceeds idle creep the wheels can drive the turbine backwards. The turbine reading and slip retain that sign. The fluid coupling uses its stall characteristics until the wheels turn with the selected gear again. Idle creep tapers with motion in the selected direction. The simulation still passes through zero speed before reversing.

The drivetrain tests dispatch the automatic selector through the same event handling as the dashboard. `check-neutral-grade.py --automatic` uses saved Ridge Highway positions and the sampled terrain, starts on the brake, lets the car roll against the selected gear, accelerates uphill and stops. The Neutral and manual checks use the same stretch of road.

## Start aircraft while pressing the wheel brakes

The Skyhawk uses `TouchButton` for the shared engine action on both decks and for Stop engine in the compact menu. On the 738 the runway starter forwards one tap to `startParkedEngines` from either flight layout. The aircraft retain their existing fuel, mixture and engine logic.

`check-aircraft-starters.py` opens the runway, waits for the first playable frame and holds the wheel brake through startup. It checks the pressure during and after the separate contact, shuts down the Skyhawk without lifting the brake and verifies the jet’s starting indication. Releasing the original finger must return the brake to zero.

## Open tools from an active driving gesture

The road controls dialog, map toggle, Vehicle tools and the return to the compact view use the same contact tracking as the shifter. `CityMap` retains its button reference through `useTouchButton`, including for keyboard focus on Escape. The map and settings own their existing brake or pause behavior. Changing the instrument layout alone keeps the same wheel and pedals active.

`check-road-menus.py` opens panels with a pedal contact still down, checks actual throttle and braking, then moves the original contact after closing. `check-flight-map.py` opens the chart with a second finger while the rudder and a throttle key are held.

## Keep driving controls when hiding tools

`roadSettings` saves the driving preference separately from flight. During a city drive, the optional layout keeps the existing `RoadControls`, `Shifter` and instrument strip mounted. The surrounding tools lose visibility and pointer access while preserving the space that determines the position of the controls. Opening the tools again keeps the current steering and pedal contacts. The default clean view, walking and the engineering studio retain their existing behavior.

`check-road-focus.py` checks the default behavior, persisted choice and reset. It compares the sampled canvas area outside the visible controls before and after the change. It also checks the actual wheel node and service brake through both transitions.

## Read both jet engines during startup

`enginePrompt` reads the two jet engine states and identifies the shaft to show while starting. The compact controls render the two speeds inside the space normally used for a ground action. While starting, the readout is a labelled group with the left and right values and no button action. Full panel continues to use the shared prompt and its own gauges.

The jet test holds one engine below each threshold in turn. `check-aircraft-starters.py` follows a cold start into fan acceleration and checks the speed text, accessible description, fit and eventual return of the park control.

## Use the whole height of the larger flight power control

The direct range input retains native slider behavior. Its larger compact layout extends the transparent border upward into the readout. Chromium tests its inner range track separately, so that track spans the new height as well. Padding keeps the visible thumb aligned with the previous bar. Fine lever control keeps the existing relative drag handler.

`check-power-reach.py` measures the input and its parent, drags near the top of the input and regrips near its lower edge. It alternates contact order, checks the other controls through a fourth touch on Camera views and Nose, and allows time for the Skyhawk aileron to center after release.

## Walk away from a braked car without losing the street

`StreetControls` uses `TouchButton` for both Walk and Back to car. The normal speed check, clear exit position and parking logic still run in the scene. The vehicle resize observer records a pending change. The next render reads the current mount size and updates resolution and camera projection before drawing. This keeps the previous image visible when a layout change would otherwise erase the drawing buffer between frames.

`check-road-menus.py --walk` alternates returning with the original brake finger and returning while walking forward. It checks that buffer dimensions survive presentation and match the layout on the next draw. `check-walk-frames.py` observes normal browser animation callbacks, drawing buffer writes and WebGL draws across both transitions.

## Reuse matching triangle lists in Port Alder

During `buildPackCityShading`, a table local to the current city groups static index buffers by length. A geometry may reuse a previous buffer only when both arrays have the same unsigned element type and every index matches. The positions, normals, material assignment and paint stay with each mesh. The table goes away at the end of the generator. The resident meshes and their shared buffers live and retire together.

Moving parts still have their own transforms. Meshes such as the Glasshouse rooms that rewrite their triangle lists use dynamic draw buffers and bypass sharing. Future code changing a static triangle list at runtime should give that mesh an independent dynamic buffer before the packing step.

## Walk and use nearby actions without covering the conversation

When the walking arrows are available, the collapsed engineering panel button stays in the shared header. Compact screens put the map and street actions along the top of the scene. A nearby conversation and the walking arrows use adjacent spaces along the bottom. On narrow displays the conversation action sits under the text. Other city tasks retain their own panels.

`check-walk-layout.py` opens the map, travels to the coffee shop, exits the vehicle and measures the controls while an action is available. It checks for intersections, inaccessible tap targets and coverage at eight sizes. It also exercises the map, panels, hiding and restoring controls, and returning to the car.

## Park on a hill without holding the pedal

The vehicle drivetrain owns the parking brake. The road strip and expanded street actions use the same button, and the dashboard displays PARK. A stopped vehicle can engage at or below 0.15 m/s. The drivetrain checks the speed again on contact completion. Release remains available if the car slides.

Rear axle load and remaining tire grip set the parking force independently of service pedal tuning. Simultaneous braking uses the greater brake demand so rear tire capacity is not added twice. Parking does not light the service brake lamps. Both parking transitions and ignition shutdown dispatch `engine:power-cut`. The input mixer drops active accelerator requests without dropping steering or the service brake. A parked car ignores gas, including automatic starts. Explicit engine start still works.

Leaving the driver’s seat applies a temporary pedal hold independent of the parking brake. Entering the studio clears the road brake. Grade tests sample outgoing poses as the simulator posts them, so browser message delivery after batched frames cannot substitute an older pose.

## Hold the first city view and let an unpowered automatic roll

Port Alder reports the start and end of the loading dialog to the driving environment, including cancellation and failure. The scene and drivetrain run on separate animation callbacks. While the first scene is being posed and its materials and textures prepared, the drivetrain keeps wheel speed at zero. A transition clears studio wheel speed, converter lockup and old accelerator commands. The gear, ignition and any deliberate parking brake remain selected. The temporary hold ends when the view is ready for input. The engine resets its timestamp on release so the first live tick cannot integrate the last loading interval.

Automatic transmissions allow motion against the selected direction with no drive torque, including when the engine is off or starting. The running converter still supplies creep. The existing manual clutch and neutral logic remain independent. The grade regression checks wheel speed on entry and through release, startup, a change in rolling direction, the uphill pull and service braking.

## Restore flight tools and pause with both hands on the controls

The compact Show tools button and shared navigation restore action use the same touch handler as Hide UI and the camera buttons. Restoring tools keeps the original yoke and rudder elements mounted. Both expanded panels also use the touch handler for Pause and Resume. Those controls invoke the existing pause logic, which deliberately clears the flight inputs.

`check-restore-tools.py` uses two contacts on the primary axes and a third to restore the tools. It compares the yoke element, both axes and rudder before and after the tap. It then lifts the rudder first and repeats with Pause and Resume, keeping both original contacts down until the controls have returned to neutral. The Skyhawk checks include time for control surface travel.

## Keep the road in view on climbs and descents

The chase camera follows the change in pitch of the tire contact plane. A new rear view uses the current incline immediately. During driving, `chaseSlope` damps the change at 5 per second, caps tilt at ±0.16 radians and rotates the eye around the orbit target on the car's lateral axis. The axis follows steering. Using the change since the previous frame keeps the driver's orbit and zoom. The driver camera and the lens shift for short screens stay separate.

The hill check projects the local road direction from the actual WebGL camera and the reported road pitch. It measures the gap below the speed display in CSS pixels, checks the vehicle against the buttons and repeats the measurement after switching to Driver and back.

## Stop walking when the city map opens

The same street session now owns the on-foot drag contact and the set of held movement keys. The city map updates this session on open and close, ending the drag and clearing the keys on either transition. The walking controls and street shortcuts ignore new input behind the map. A repeated keydown cannot restart movement after it closes. The map retains its own Escape behavior, and the drive controls continue to brake the parked car.

The map test opens and closes the panel with a second finger while the original contact stays down. It reads the pedestrian's SVG position after the map's 150 ms refresh, tries keyboard movement and the return shortcut, and checks that a new touch moves the player after closing.

## Spend less CPU time on Port Alder tile bounds

Scenery batches take affine transforms from the prop object. For an output coordinate, the signs of the three matrix coefficients select the local box corners that give its smallest and largest value. `computeTileBox` reads the packed float32 transforms and adds terms in the same order as Three. That avoids transforming all eight corners per prop while retaining exact world bounds. The sphere, extra three metres for moving fixtures, partial uploads and visibility checks are unchanged. This shortcut assumes affine matrices and belongs only to the scenery batches.

`npm run bench:scenery -- --bounds` compares each initial tile box with Three before running the timing pairs. This path uses a stub canvas and excludes paint, uploads and drawing. The unit checks include off-center geometry, negative scale, rotation, empty batches and partial blocks.

## Give gear changes more room between the steering wheel and pedals

In short landscape layouts with the transmission switch, the shifter occupies the second row of the middle two columns. It fits its width to the space already occupied by the signal and tool buttons above. Only the individual gear buttons grow, up to 44 CSS px. The manual row reserves extra space for clutch travel and the current gear reading. Compact gamepad mode and the vehicle studio keep their existing layout.

## Fit the city chart above the fold on short phones

In the vehicle simulator, an expanded map on a short screen takes its height from the viewport that contains the scene and instruments. The canvas keeps its usual size. The chart uses the inside height of the map after allowing for the sticky header. On a stage between 320 and 540 CSS px wide, Fast travel and Directions sit next to the title. From 540 px of available stage width, controls sit beside the chart. The stage width already excludes safe areas.

The browser checks measure the entire chart against the open panel, check button hit targets, scroll to the first and last destinations and repeat with simulated safe areas on both sides of the layout change.

## Zoom the Port Alder chart to the current position

`MapChart` owns the zoom state while the chart is mounted. It receives the current position from the vehicle, the walking session or the Skyhawk. The overview uses the previous city and highlands bounds. The closer view centers on (−z, x) and retains the proportions of the overview to keep the chart and the controls below it in place. The vehicle symbols scale down inside their heading transforms to avoid hiding nearby roads. The active vehicle is drawn above transit so a train or bus cannot cover it. A district label replaces overview names, including nested highlands labels, when zoomed in. The numbered stops remain visible.

Closing the map or switching to a destination category unmounts the chart. The map still owns braking, pausing, the destination list and travel mode. The zoom button is available only when the current position is inside the chart's drawn extent.

## Reuse planted and shoreline geometry during city construction

Three’s polyhedron subclasses rebuild their faces in the constructor before copying the source attributes on clone. The lake banks keep two plain geometry templates with just the positions and normals the paint builder uses. Each crag and crown gets a mutable copy for its own scale and rotation. The builder snapshots geometry at placement, so the cattails, lily centers, flower shapes and stones around the campsite can reuse unmodified geometry directly. These templates are local to their builders and are never attached to the scene.

## Switch aircraft while holding the controls

Aircraft selectors in the simulator header and the Port Alder map use the same release gesture as the other cockpit buttons. A second or third finger can open and dismiss the chooser while the first contact stays down. The current model closes the selector and the other models remain ordinary links. `TouchLink` listens for a tap starting with multiple contacts, retaining native single-touch link handling, mouse actions, keyboard navigation, addresses and tab targets. The existing flight pause and vehicle brake owners handle interruption and return.

## Preserve wheel speed when selecting a gear on a slope

Selecting a gear changes the requested torque direction. Only a stationary axle takes its direction from the selector. While moving, both automatic and manual gear changes preserve wheel speed and direction. The existing longitudinal integrator can slow the axle to zero and accelerate in the new direction. The opposite-gear interlock above 0.65 m/s remains in effect. The direction cue follows the wheels even when the selected gear differs.

## Account for rear tire load when parking on a slope

The terrain sampler supplies the sine of the incline. Tire force limits and rolling resistance use the component of gravity normal to the road. The steering model uses the same reduction in grip. The rear parking limit solves the load transfer for a braking force applied at the rear contact patch. The axle gains load when resisting backward motion and loses load when resisting forward motion. The stronger of that limit and the requested service braking acts within the combined grip limit. The vehicle uses one surface coefficient and a steady load transfer estimate.

`travelCue` reports Sliding with the parking brake set above 0.03 m/s, even before speed rounds to 1 mph. The road strip, instrument panel and driver gauges use this reading. Tests share a real drivetrain frame loop in `tests/driveBench.ts`.

## Release captured controls when the phone rotates

The shared pointer drag hook listens to the Screen Orientation API and the earlier window orientation event. An interrupted drag takes the existing cancellation path. Clearing ownership before calling the control also ignores the second notification on browsers that send both. Ordinary height changes still leave direct steering and pedals active. An already released pedal hold and a fine lever setting are independent of any active contact.

## Stop walking and looking when choosing an aircraft or rotating

The street session tracks the map and aircraft chooser separately. Either can suppress movement, camera drags and street shortcuts. Taking or releasing a hold clears existing walking keys and captured look coordinates immediately. Vehicle braking remains separate. The pedestrian and the road and flight controls share an orientation listener. On foot, rotation and page hiding clear live input even when a captured pointer has yet to lift.

## Share identical mesh positions and lighting normals within Port Alder

Before the first city upload, `buildPackCityShading` pools indices, ordinary static mesh positions and freshly packed normals separately. Within each pool, candidates of the same size must use the same array type and match at every element, including the sign of zero. The pools expire at the end of city construction. The resulting attributes belong to the city. Mark geometry that changes after upload with `DynamicDrawUsage`. The packer keeps individual colors for the moving parking lights, independent UVs for signs, and separate indices for rooms whose visibility changes.

## Keep direct throttle, thrust, mixture and trim steady through rotation

`LeverLabel` keeps the native range for direct changes, keyboard input and assistive technology. The direct control records touches on its input. On rotation it replaces just the active label and slider with a new control at the existing value. This ends browser tracking of the old contact. Releasing pointer capture and blurring the input on their own both allowed the drag to continue in touch Chromium. Inactive sliders keep their DOM nodes and focus. Fine levers use the relative drag hook and cancel while retaining the selected value.

## Widen turn signals and gear buttons on automatic vehicles

On a short touch screen with a stage 400–689 px wide, vehicles without a transmission switch put the turn signals and the gear selector in one column. The settings and horn buttons stack beside them. The middle columns fit six 44 px wide buttons plus both tools while the outer tracks continue to size the steering wheel and pedals. Compact controller mode, the manual transmission layout and cars with a transmission switch retain their existing grid.

## Use spare portrait width for gear and signal buttons

When touch axes sit below the selector and turn signals, those two groups share the row above them. At viewport panel widths from 320 to 409 px the stylesheet reserves margins, the group gap and the transmission switch before sizing six keys. With the clutch and gear readout present, it reserves their widths and divides the remaining space among five keys. Each key grows to at most 44 px. Cars with only R, N and D have the full 44 px at 320 px. The separate short landscape grid and compact controller layout keep their existing rules.

## See more of the road and flight deck through the controls

Driving controls and Flight control settings share a Translucent controls checkbox. The road and flight preference readers treat missing and invalid values as off. The setting is stored separately for driving and flying. A CSS variable on the input group changes the background color of the wheel or joystick, pedals, flight stick and compact power slider. The road overlay uses the same variable for its background override. The setting leaves the opacity of the element, its text, target geometry, travel indicators and active warnings alone. Dark text shadows help keep the labels readable.

## Widen landscape signals without moving the wheel or pedals

On a short stage between 400 and 689 px wide, the driving grid for vehicles with a transmission switch reserves both preferred pad widths, 92 px for the tools, 32 px for outer margins and grid gaps, and 12 px for the signal frame. The three signal buttons share the rest up to a 44 px limit. The manual shifter can expand into the same space one row down. A custom distance from the edges keeps the previous distribution of space so the chosen offset takes priority.

## Cancel a pending button press when the phone turns

The shared touch button watches screen orientation, focus loss, page hiding and visibility changes while a touch is active. It releases those listeners on finish, cancellation, excessive travel or unmount. A rotation invalidates the tap even when the button stays under the contact. A plain resize leaves the tap alone. The button still uses its own non-passive touchend listener to support a second finger on the controls, and links keep native single-finger gestures.

## Download Port Alder on the first drive or flight

The studio and hangars import the city builders only after the player chooses to drive or fly. Driving requests the world and parked aircraft code together. The two aircraft share the flight city module. The existing frame loop yields while the request is pending, displays Loading city files and keeps Back available. Promise handlers only record a result. The active generator consumes it on a later frame. Returning to the studio closes the generator, so a late response cannot attach a discarded scene or trigger its failure dialog. The browser may still finish and cache the download. A failed request on the current visit uses the city entry recovery path. The synchronous construction API for fixtures and benchmarks is unchanged.

## Keep a landing touch on the original command

The shared touch button records the explicit accessible label, or plain text when there are no child elements, at first contact. A release on the same element checks that this action still matches before clicking. Controls with live readings such as the flight instrument strip retain a stable action label. When the original button is removed while pressed, a one-use touchend listener on that element cancels the browser’s compatibility click. These cases occur separately in the jet. The landing gear button disappears at touchdown, while the two rollout buttons are reused for Stow and Park below 3 kt.

## Keep the brake held while keyboard focus moves

AxisSlider records the pointer or key currently making an adjustment. A pointer can take over from a key. An unrelated key release or a change of keyboard focus leaves the drag alone. A key that loses focus must start a fresh press. Touch, mouse and keyboard use the same contact callback, so a repeated throttle key respects the existing power cutoff until release. The driving and engineering pedals, steering wheel, rudder and wheel brake share this component.

## Extend Larger flight controls to ignition, parking and rollout

The compact flight controls share a command height above the power lever. The default size follows the existing screen rule. With Larger flight controls, each action and its replacement prompt receive 44 CSS pixels of height. Two rollout actions need 92 pixels of width with their gap. The adjacent yoke and pedals reserve that space and both side gaps before applying any extra edge distance. The compact display keeps the same number of rows.

## See behind the car from the driver’s seat on a phone

The full-screen rear view uses the same physical lens positions as the dashboard screen. Driver view checks the saved preference and actual transmission state. Selecting Reverse suspends look gestures, saves the previous view by leaving its angles and zoom untouched, hides the vehicle and points the main camera down behind the chassis. The vertical field is limited to 65–104 degrees. A CSS transform mirrors only the scene canvas. The instruments and touch targets retain their original orientation. There is no extra render target and the hidden mirror and instrument updates are skipped while backing. A shift out of Reverse restores the driver view and refreshes its displays immediately.

## Jump to a control in driving, tuning and flight settings

`SettingsRange` renders the slider, label, formatted readout and accessible value in all three dialogs and the engineering tuning panel. The closest `.range-list` supplies the width for the layout. `DevicePanel` shares the connection status and action row for tilt and gamepad, keeping the mapping and sensor logic with their respective inputs. On activation it aligns the device directly below the pinned title, including when the other device collapses above it.

The shared picker uses each dialog's scroll padding to keep the target clear of the sticky controls. Going to Top scrolls to zero even when the heading is pinned. The driving dialog records its offset before switching to tuning. Back restores that offset, focuses the link and scrolls only as far as necessary to show it after a resize. The opener takes focus before the modal opens so native dismissal returns focus to Driving controls on touch too.

Driving controls, Vehicle tuning and Flight controls use a common Go to picker in their sticky footer. A section supplies its own name with data-setting. A ResizeObserver checks which of the mounted sections have layout boxes, including when a desktop window changes width. Flight controls rebuild the list when manual control becomes available. Selecting a destination focuses the control or tuning heading, scrolls only the open dialog and clears the picker for the next jump. The control uses a native select over a visible caption. The footer retains the original height.

## Larger manual shifts in Road view

In Road view the speed display includes the selected gear. With a narrow manual shifter, the duplicate gear output stays available to accessibility tools but takes no layout space. The cutoff is 214 px of space inside the two-row shifter or 373 px of stage width in portrait. The clutch, transmission switch and both shifts each keep at least 44 × 44 CSS pixels in the tested layouts. Full panel retains its visible gear output. Signals and gear buttons share a 44 px height while the existing gesture and drivetrain code continues to handle input.

## Interruptible shoreline construction at Lake Alder

The Glasshouse hands city construction to a Lakeside stage. The bank generator yields after adding at least 2,048 vertices across both meshes, and before final assembly. It finishes each rock or grove in order so seeded randomness, placement and collisions stay deterministic. The loader can pause or discard this work before any partial mesh becomes visible. After assembly the existing distance thresholds still select the granite and trees below 708 m and the aquatic plants below 195 m.

The model builder can take ownership of newly allocated parts with addOwned. A part with plain three-component Float32 positions and normals can be placed directly. Do not reuse the transferred geometry. Shared shapes go through add, which snapshots their buffers. Other attribute layouts keep the copying path.

## Mixture, RPM and fuel flow in Skyhawk Flight view

FlightHud accepts an optional mixture control from the Skyhawk. Opening it replaces the menu with one row below the flight instruments. It uses the shared PowerSlider in direct or fine mode and reads RPM and gallons per hour from the same flight state as Full panel. It closes on pause, Escape, a tap on the scene or the close button. Regripping the primary controls leaves the row in place. The full deck's range styles now apply only to its own flight sliders. The shared throttle and mixture sliders use their own track color and grid placement.

## Flight menu taps with the yoke and rudder held

The flight menu routes, jet weather selectors, common tool buttons, full screen control and audio retry use TouchButton. This preserves native clicks from keyboards and mice. For touch, one release inside the original button dispatches a single click and suppresses the browser’s delayed click. Moving more than 14 CSS pixels cancels a press. The menu test counts events before each action, then exercises the real settings and hangar transitions with the other contacts still down.

## Frame parked cars around the studio shifter

On cars with a choice of transmission, the studio projects the bumpers, roof corners and tire contacts when the user selects or resets a standard view. If the body overlaps the tools, the camera uses the larger available area above or beside the shifter. A lens offset changes the projection without moving the car or orbit pivot. A ResizeObserver watches the controls. Subsequent frames reuse the fit so the driver can still orbit and zoom freely. Switching to a close inspection or driving clears this offset and disconnects the observer.

## Larger gear and clutch buttons in the studio

The studio shifter reserves at least 44 CSS pixels in each direction for each clickable control. The short landscape layout uses a 140 px grid, with room for three keys, two gaps, padding and the border. The width rule is local to the studio so road controls keep their own sizing. Below a stage width of 1,366 px, the studio leaves a separate row for camera views.

## Inspect the vehicle with both hands on the controls

The vehicle heading, Next readings and both restore buttons now share TouchButton with the camera bar, ignition and gear selector. The action remains a normal button for keyboard and mouse input. Touch activation requires a release on the original element, with the shared 14 px drag tolerance. The existing Drive transition clears the studio throttle before opening Port Alder.

## Hangar actions with one finger on power

The Skyhawk hangar, cowling, combustion and engine illustration commands and the 738 hangar, engine switches and workshop actions share TouchButton. Each uses the same simulation actions as a mouse click. The Skyhawk keeps its current throttle for a manual move to the runway. The jet uses the runway’s idle thrust setting and carries both switch positions forward.

## A clear Skyhawk engine view on short screens

The Skyhawk Engine camera and the rest of the hangar remember separate instrument panel choices. On compact screens, Engine starts with the same folded deck as Orbit. The toolbar exposes Controls for the full deck. In short landscape views the air, fuel and exhaust key shares the row above the cameras with the four stroke readings. The canvas and its label layer use identical insets to keep the projected parts aligned. Hiding the interface restores the full canvas. Flying still uses the existing Flight view or Full panel preference.

## Preserve power when leaving a flight tab

Direct levers and pointer drags share interruption handling for orientation changes, window blur, page hiding, background tabs and WebGL context loss. A browser can still move a native range input after it loses focus. The direct lever replaces only a held input, keeping its controlled value. Untouched inputs keep their focus and keyboard behavior. Fine levers and flight axes release their pointer state through the same event listeners.

## Reuse the parked studio image

The vehicle studio remembers the camera position, orientation and projection of the last stationary exterior image. It compares drivetrain state, including the brake, clutch and gear, before skipping a render. Camera changes, resizing, quality and finish changes, context restoration and moving panels or exhaust wake the renderer. The city, active engines, hidden body, cutaway and close inspection views keep rendering. The animation callback still processes simulation input and camera damping. The studio framing check now presents the resize frame before waiting for the controls to settle.

## Vertical speed on a small flight display

Both aircraft share the flight instrument strip. A two-row CSS grid at widths up to 620 CSS pixels places altitude and vertical speed in the third column. Airspeed, heading and the adjustment arrow span both rows. The same readings and accessible names serve both arrangements. The instrument strip can still expand the trim controls. No extra flight state or instrument update loop is needed.

## Jet landing gear position and low approach alerts

The 738 shares one alert function between Flight view and Full panel. A failure takes precedence over stall, angle of attack and overspeed. At or below 500 ft above runway elevation, a descent faster than 0.5 m/s with the gear selected up prompts the pilot to lower it. Above the simulated 270 kt gear limit the alert reports the position without calling for extension. Selecting down shows Gear lowering until the wheels have travelled fully. The common gear button retains its selection label, exposes the motion in its accessible description and scales the amber bar with the same position used by the physical model.

## Port Alder navigation for the 738

The jet opens Port Alder from the flight menu or route row. A native modal suspends flight input while the map module loads. The map reuses the existing city destinations, zoom, live traffic, time and weather. A load failure offers a way to close the dialog. The map hold is independent of the simulator’s manual pause. Both flight overviews expand proportionally when necessary to include the aircraft symbol within the surveyed region. Road and close-up scales remain unchanged.

The 738 supplies its current pose directly to the chart, including after a fresh start. Ordinary flyovers start about six seconds before the landmark on the destination heading. Initial height is 480 m in the city and 760 m on the higher ridge. Airfield starts on the runway. Runway 36 final uses the existing guided 137 kt approach and Nose camera. The original City shortcut keeps its existing flyover.

## Readable glide path lights from the start of jet final

Each precision approach path indicator lens has a slot from zero to three, starting at the inner lamp. The shader reads the camera projection and CSS viewport height. When the actual 9 m spacing projects below 2.6 CSS pixels, it spreads the distant light images along their row, keeping the inner lamp in place. The physical housings, slope calculation, depth test and transition angles are unchanged. The four lights hold brightness through 2,800 m before fading to 5,000 m. Other airfield lights retain the previous fade.

## Independent touch rudder response

Rudder sensitivity and Rudder dead zone are stored with the existing flight preferences. The touch slider applies the signed axis response with an exponent of 1.2 divided by sensitivity after removing the dead zone. Both stops retain full authority. Existing profiles start at 1× and 6%, and out-of-range or nonnumeric fields fall back individually. First-contact centering still runs before shaping. Releasing or cancelling the touch still sends neutral. Both aircraft and both instrument layouts share the settings, independent of the yoke, keyboard and controller mappings.

## Shorter pauses while building the Glasshouse balcony

The Glasshouse yields during work on the rose baskets, both borders and the pergola. Each group keeps its original merge order. The builder copies four sizes of petal and a single flower center before applying each transform. The completed balcony keeps its twelve collision shapes. The synchronous entry point still runs the same generator to completion.

## Responsive airfield painting during first entry

Loading airfield precedes Loading streets. The field generator owns the seeded random stream across yields. A canvas stays private until painting finishes, when it becomes a texture with the same color space and filtering as earlier maps. Grass and pavement noise yield in groups of 1,024. Each group of 1,024 mountain vertices writes colors straight into a typed array from three reusable colors. Abandoning a flight returns through the generator chain and releases the companion’s storage subscription.

## Flare and touchdown guidance during manual landing

Both Skyhawk views now compare runway height with 10 ft before prompting a flare. The 738 director and manual cue share a 12 m reference. After a guided final handoff the manual cue checks the approach leg, descent, runway bounds, prior touchdown, gear and thrust. It never operates the controls. On a successful manual landing, both panels show the measured descent rate for six simulation seconds. An alert or pause takes precedence. The compact flight display uses one status area for messages and clears routine notices when a sheet is open.

## Shorter construction steps in downtown hotel lobbies

The lobby builder pauses between the entrance, valet counter, frieze, portico, seating, lighting and reception. The template cache receives a group only when its meshes are complete. The model builder snapshots each placement, so the desk can share a key ring and a tag, the sofas can share seat and back shapes and each luminaire can reuse its own sockets and bulbs. The original furniture, material and transform order is preserved.

## Engine RPM in Road view on narrow phones

Road view uses the existing drivetrain sample for RPM in every viewport. Below 460 px the instrument strip stacks gear above RPM and keeps an independent column for speed and motion. Rear remains attached to the gear. The parking brake spans both rows when available. Edge gaps shrink by 2 px below 360 px. No new telemetry subscription or touch control is required.

## Optional pitch assistance for the 738 flare

The 738 pilot can enable Flare assist in Flight control settings. The stored flag defaults to false and resets with the other controls. On manual Final or Flare below 12 m, the aircraft can use the pitch portion of the director when descending over the runway with the landing gear down, at least 25° of flap, spoilers stowed, 120–155 kt, at most 5% thrust, a centered yoke and more than 800 m of runway remaining. The track and bank must be within 5° of straight and level. Pitch, roll or a command to increase thrust overrides the aid. Warnings, an overspeed or touchdown also disengage it. The existing status area indicates engagement.

## Share identical artwork across the city’s hotels and offices

Each city’s lobby builder owns a set of read-only prints. Landscape images use the style index, lettering uses both wood color and title, and the valet sign has a single design. Suites borrow the matching landscape when first entered. The materials and meshes still belong to their original templates. A fresh city creates fresh textures.

## Prepare outdoor parking signs as the player approaches

The city builds all outdoor sign meshes and their UVs up front. The three roofs and entrances retain their artwork. The other 16 levels have a one-pixel canvas on a texture at version zero, which keeps the initial city upload from consuming incomplete images. Within 360 m of a garage and below 110 m above its roof, a hidden level can prepare up to eight tiles per update. The budget is shared across the city. On a sudden approach the first draw finishes any missing tiles before upload. Bay occupancy changes only UVs and indicator colors. The canvas stays in place after that first visit.

## Keep the runway in sight while choosing a camera

Flight view shares one camera row between the Skyhawk and the 738. On screens up to 540 CSS pixels high, the secondary buttons use two columns at the edges. Left and right occupy the first row in both cockpits. Window seats keep the A and F sides together by row. The transparent space between buttons passes pointer input through to the scene. Tall screens keep the second row under the camera controls. The Full panel and hangar keep their own placement.

## Skyhawk approach and landing surface

The Skyhawk flight model and landing guidance use the same strip limits. Flight records whether the aircraft was off the strip at wheel contact. The touchdown message uses that saved value for the next six seconds, even if the aircraft crosses an edge on the ground. Landing practice checks track, the far end of the runway, lateral offset below 50 ft and the near threshold at the 10 ft flare cue. Both panel layouts use the result. A missed approach with power available prompts Go around. A power loss suppresses that instruction and advancing the throttle clears the practice calls.

## Independent touch pedal response

Driving controls stores a midpoint from 25% to 75% for each Road pedal, defaulting to 50% on older saves or invalid input. For normalized travel t and the selected percentage m, pressure is t + (m − 50) × t × (1 − t) / 25. This quadratic reaches zero and full pressure with a nonnegative slope over the entire range. AxisSlider applies it to the direct pointer input before rounding to whole percentages. The keyboard, joystick, controller, engineering pedals and engine tuning keep their own responses.

## A clear centerline before Skyhawk engine start

A new manual Skyhawk starts one quarter turn into its crank cycle. The propeller, inspection display, connecting rods and valve motion read the same angle. Taxiing from the hangar carries that state onto the runway, including a manually advanced crank. The engine integrator alone advances the phase during spool-up and shutdown. Assisted departure and in-flight scenarios retain their original initial phase.

## Vertical dead zone for one-thumb driving

One-thumb driving exposes a vertical dead zone from 0% to 40%. The stored default of 16% preserves earlier saves. The joystick applies it to up and down travel around the first contact. It rescales the remaining travel to full pressure before applying the existing response curve. Steering keeps its own dead zone and curve. Direct pedals retain their midpoint settings. A deliberate brake input still overrides the accelerator.

## Keep pedal labels readable throughout their travel

The fill in each Road pedal tracks the actual pressure. Two CSS pseudo-elements draw the bright leading edge inside the fill with a 36 px gap for centered labels. The pressure number, name and hold state stay above the tinted area. The control’s size, hit area, pressure curve, keyboard steps and haptic feedback are unchanged.

## Paint Glasshouse interiors in smaller loading steps

The Glasshouse registers eight interior textures as it builds the rooms. Each canvas is private to the builder while it is being painted. After the sky lounge, the city builder advances that work alongside the other loading steps. The grain pass yields every 4,096 flecks and the triptych yields between mountain ridges. The palette and seeded sequence of marks stay the same. The scene can be discarded while work is pending. Finishing the artwork before the first draw also keeps a direct map jump from triggering eight simultaneous paint jobs.

## Ask for directions while walking

Street prompts and local conversations use TouchButton to register taps alongside a held movement or camera gesture. Each choice belongs to a specific conversation, place and route state. A changed option gets its own button. Switching the topic, walking beyond earshot or closing the conversation discards a queued action without clearing an established route. This keeps a pending Set GPS from activating a new encounter. The walking pad stays aligned to the bottom edge. On screens narrower than 370 CSS pixels the reply sits above the arrows and the two choices occupy the adjacent column.

## Release walking inputs independently

WalkKeys keeps one entry per pointer identifier or physical key code. The walking, swimming and transit calculations still read a set of active directions. Lifting a finger or releasing a key removes the direction when the last input for it ends. Clearing the set also clears every input, including those active on entry to a ride or a menu. A removed pad releases its captured fingers while leaving keyboard input intact. Keyup always releases the physical key, even after a modifier changed.

## Keep fine driving control when changing Shift keys

The drive keyboard handler identifies right Shift separately and uses the logical Shift name for the left key and keyboards without a physical code. Either key enables 30% power, 32% brake or half steering. A map hold clears both inputs. A repeat from the key that was held cannot restore fine control or power after the hold ends.

## Show keyboard commands on the road controls

RoadPad keeps the touch and trigger sample separate from the driving command. A change in the sample or the held driving keys recomputes the command. The wheel, joystick, road pedals and drivetrain use that same result. Braking overrides gas and the strongest brake input wins. Keyboard steering overrides the sampled turn until release. Focused slider steps still start from the slider’s individual setting so releasing a separate accelerator key restores the intended pedal position. The engineering panel and drag feedback continue to read the individual sample.

## Call a missed 738 approach before the flare

The 738 manual flare cue and optional pitch assistance share the runway and track checks. The final must be within five degrees of runway 36, with 3.6 m of wheel clearance at each side, more than 800 m of runway left and at most 100 m to the threshold. On a low descending manual final, the alert checks for a missed approach at 100 ft and for a short approach at 50 ft. A running engine and fuel are required to recommend a go-around. Stall, high angle of attack, overspeed, failure and landing gear messages keep priority. Applying at least 75% thrust or beginning a climb clears the warning. No control is moved by the warning.

## Pick up a held gas pedal without changing pressure

Driving controls stores relativeThrottle with the existing road preferences. It defaults to false. With it enabled, the Gas slider samples the pedal once per contact and adds signed vertical travel to that starting pressure. It applies the driver’s gas response to the distance moved. The full travel is 132 CSS pixels where space permits. Keyboard steps, triggers and the direct brake path are unchanged. Applying the brake while dragging Gas cancels the stored pressure and blocks that gas contact until release.

## Keep full 738 braking during keyboard shortcuts

The 738 combines keyboard, touch, tilt and controller axes once before advancing the flight model. Shift gives the keys 34% travel and one quarter of the normal thrust lever speed. The stronger brake wins. An analog request keeps its full range even when the pilot presses Shift for a different task. The input function reuses the controls object and preserves the pilot’s flare assist preference across frames.

## Show keyboard brake and rudder commands in both aircraft

Flight view and Full panel use the same pedal readings. The Skyhawk combines its progressive keyboard yaw with the separate rudder setting and takes the higher brake pressure. The 738 reads the same combined inputs for the yoke and pedals as for the flight model. A key can override a slider without changing the slider’s next five-point step. The numeric rudder label appears for any nonzero command or a held neutral touch.

## Shorten the longest Ridge Highway loading steps

The Highlands loader builds the repeating road atlas before exposing the material, using the same seeded paint order. It reuses a local palette of linear colors. Detailed tiles yield after groups of 32 cross sections and before preparing the buffers and normals. Only finished meshes join the city. The 19 near and 19 distant tiles, their switching distances and the terrain used by the tires remain unchanged.

## Change gear while keeping fine braking

Driving bindings read the typed character where possible. When Shift changes the character to a symbol, the number row through 7, comma and period fall back to their physical key codes. The existing transmission actions keep their shift limits, keyboard repeat handling and direction checks. Browser modifiers and editable fields stay outside these bindings.

## Match seat zoom to finger movement

Driver view and both cockpits use the shared look gesture handler. A pinch multiplies the tangent of half the vertical field angle by the initial finger separation divided by the current separation. The mouse wheel uses the same projection rule. The seat reports its current field in degrees, applies its existing limits and keeps the original bearing. The driver stores the field as a fraction of the standard lens for the current vehicle and aspect ratio.

## Give Back time to receive a press during city entry

Port Alder issues a WebGL 2 fence after queuing the opening view’s shader programs. The city entry loop polls it with a zero timeout during Preparing materials. This gives input and Back a chance to run while the graphics driver finishes work ahead of the large canvas uploads. The generator releases the fence on completion, early exit or failure. After five seconds or when synchronization is unavailable, the original upload path proceeds. Camera placement, texture resolution, upload order and world construction are unchanged.

A queued touch can arrive after two distinct animation frames following the first draw. The city remains modal through both callbacks and leaves a 16 ms interval after the second. A held pointer or pending compatibility click continues to own the dialog. Returning to a ready city skips this cold-entry sequence.

## Set wheel brake pressure at half travel

Aircraft and cars use the same pedal pressure function and slider setting. Each stores its own midpoint. The Skyhawk and 738 share the flight value, including in Full panel. The touch path maps travel through a quadratic that preserves the 0% and 100% stops. The default 50% midpoint is linear. Keyboard steps, controller inputs and parking commands bypass this mapping.

## Park the Skyhawk with the engine off

The Skyhawk checks ground contact, indicated airspeed, parking state and ignition before showing the compact parking button. After cutoff with Park off, the pilot can set Park alongside Set full rich, Start engine or the disabled Empty tank indicator. Applying Park returns the full row to the engine control. No change to mixture or ignition is implied by a parking action. The throttle remains mounted below the row.

## Give turn signals room on short phones

On short screens in Road view, the shifter shares its width with the signals and tools in the row above. When the car can switch transmissions and the stage is 400 to 496 CSS pixels wide, Driving controls moves above the left pad. Its 44 px width and 4 px gap are divided between the three signal buttons. Horn stays in the row. The same rule covers either steering position. Compact controls, Full panel and vehicles without the transmission switch keep their own layouts.

## Spread shader checks across city loading frames

Three compiles the visible shader programs first. On the first use of each program it reads the link log and both shader logs and caches active uniforms and attributes. After the WebGL fence, the city entry generator calls getUniforms on the renderer’s program list, yielding to input after 12 ms of work and keeping Preparing materials visible. A retry walks the list again so an interrupted program batch can finish. Already initialized programs return their cached uniforms. The renderer retains ownership of programs and their diagnostics. Texture initialization and the single scene draw still use the original objects, camera and lights.

## Let the Skyhawk instruments rest in the hangar

The Skyhawk keeps its flight state mutable inside the simulator. It shares the last published snapshot between direct edits, mode changes and timed readouts. In the hangar, when ignition is off and the propeller has stopped, elapsed time alone no longer triggers an update. The damped control surfaces and pedal use the scene’s 0.0001 threshold relative to the last published position, so small changes accumulate. Pilot inputs and settings are compared exactly. Runway sessions, ignition changes and engine spin down keep the existing readout cadence. Physics, controls, audio and redraw decisions still run independently.

## End a thrust drag when a dialog takes focus

The drag interruption listener watches for focus moving into an open dialog. Opening a modal can leave the page focused and the native range captured, so the existing page blur handling alone missed these interruptions. A held direct lever replaces its native input, preserving its last setting. A relative lever discards its pointer owner. The listener leaves ordinary camera and tool buttons alone and is removed when the control unmounts.

## Discard a hidden thrust control until the next press

The 738 mounts its instrument footer only in a visible panel. Hiding the whole interface unmounts the native thrust range. Restoring the controls creates a fresh range from the current aircraft state. The setting to keep the controls visible hides just the tools during manual flight and leaves the active panel mounted.

## Cancel a tap after its button disappears or a dialog opens

Touch buttons listen for interruptions only while a contact is active. A ResizeObserver checks whether the button still has a layout box. This catches Hide UI even when the same button returns under the original finger. A modal taking focus interrupts controls outside it. Buttons within that dialog can still finish their taps. Buttons, pointer drags and flight levers share the interruption listeners in `pageFocus.ts`. Normal resizing keeps an active button available.

## Give flaps and trim larger touch targets

Flight view passes the saved larger size to the shared instrument overlay. Each flap and trim group can grow to 152 CSS pixels wide. Capping the group width leaves a gap between them when space permits. At heights up to 340 px, the larger layout starts four pixels below the top safe boundary. Both rows stay within the first 90 px on 320 px high screens. The adjustment target size is independent of the menu and camera buttons.

## Keep unchanged studio readings in place

The engine publishes a fresh drivetrain sample on every active animation callback. Its drawer changes a text node only when the formatted value differs. The studio compares idle telemetry before publishing another React update. A change of scene forces a fresh sample. A running engine, spinning crank or moving car keeps regular sampling. Drive preserves its own updates for the city, indicator lights, parking and suspension travel. Both studio and hangar tests use the same React commit counter from `check-quality.py`.

## Refresh the 738 hangar gauges when readings change

The 738 cockpit texture and the React panel keep separate samples of the last displayed hangar readings. Both compare the power lever, engine switches, combustion, fan and core percentages, exhaust temperature, fuel flow and thrust at display precision. Direct actions invalidate the React sample. Entering a new session refreshes both displays. The comparison applies only in the hangar. The simulation, rotors, crew controls, cockpit placards and flight refresh intervals are unchanged. The compact workshop focuses Details before opening its native dialog so the browser can restore focus on close.

## Keep flight settings usable with the yoke and rudder held

The runway camera choices, city resolution buttons and flight dialog actions use the same touch handling as Flight menu. A tap activates the button on release if the contact stayed on its action. Scrolling, interruptions and leaving the target cancel the tap. The dialog keeps its native focus behavior, keyboard events and Go to picker. Resolution continues to use the shared city preference in all three simulators.

## Adjust vehicle tuning while holding a pedal

Driving controls and Vehicle tuning share a single modal dialog. Their navigation, reset and exit buttons use TouchButton. Switching between the two pages keeps the driving hold in place and retains each slider’s normal range behavior. The tuning store still publishes the same vehicle-specific values to both the dialog and the engineering drawer.

## Change layout and input devices with fingers still on the controls

TouchCheckboxLabel renders an ordinary label around the native checkbox and its help text. The shared touch handler leaves a single finger to the browser. When a second or third finger arrives on a setting, a valid release activates the label once, forwarding the click to the checkbox. A swipe or interruption cancels the activation. Keyboard and mouse events retain their normal paths. Tilt and gamepad actions share TouchButton with the other dialog actions.

## Expand flight menu and camera tap areas into clear space

Larger flight controls gives the top buttons 44 × 44 CSS px of touch area. The background and border use an inset pseudo-element, preserving the original visible tile sizes. Spacing keeps adjacent centers at least 46 px apart. A transparent extension to the instrument button increases its touch height without moving the flaps and trim controls. The default layout keeps its original spacing.

## Keep shared vertices in Port Alder traffic

Traffic model preparation copies each part’s position and normal attributes before applying its world and wheel transforms. It reads the original indices without editing the source model. Parts missing normals are expanded before normal calculation to keep faces separate. Each material batch gets a single index buffer when needed. The merger adds vertex offsets, writes consecutive indices for unindexed pieces and switches to 32-bit indices above 65,535 vertices. A batch made entirely of unindexed parts stays unindexed. Lamp identifiers, glass opacity, per-instance vehicle colors, moving wheel pivots and distant silhouettes retain their existing paths.

The city loader can now yield between creating a vehicle and registering it. Its existing cancellation path discards the partially built scene. The fleet benchmark measures construction independently from registering the decoded Integra and Sierra traffic models, then compares every expanded attribute, including lamp identifiers and window color.

## Expand Road view tap areas around the speed display

The Larger controls setting on the drive pad also controls five actions in Road view. A transparent 44 px square on each button extends its hit area around the existing icon. The map and Vehicle tools use the same spacing as camera and ignition. A narrow container rule trims cell padding and reserves room for a direction cue alongside RPM. The map uses the same left offset for the route banner, with the existing vertical margin keeping the banner clear of the tap targets. No new input listeners or additional rows are needed.

## Keep steady steering and yoke tilt with sparse orientation readings

During a tilt session, the first valid orientation reading still takes priority over accelerometer fallback. Some browsers send a new orientation only when the phone moves. Once the orientation stream pauses, a matching gravity reading can refresh the existing pose and advance its smoothing. The confirmation path uses the last fused pose as its target. It cannot set a center or change the target angle. It reads the same screen axes and learns the sign of gravity once per session. Both axes must agree within 2°, the screen angle must match and the magnitude must be within 0.6 m/s² of 9.81 m/s². The same 1.8 s timeout protects a lost signal. The motion-only fallback still calibrates from the first valid reading when no orientation data arrives.

## Choose and cancel Port Alder directions with another finger down

The Port Alder map and destination list use the shared TouchButton and TouchLink components. Those components leave keyboard events and native single-touch link handling in place. They check the final touch position, movement since contact and whether the original target is still available. Travel and directions still use the existing choose action and the chart continues to own the brake hold or flight pause. Ending directions operates in the driving overlay and clears guidance without releasing the pedal.

## Limit 738 turns by the runway grip left after braking

The 738 ground model now bounds the turn rate by the grip remaining after wheel braking. Its assumed dry friction coefficient is 0.45. The existing maximum braking coefficient of 0.423 consumes 94% of that force along the runway. The remaining lateral acceleration follows the friction circle, scaled by weight carried on the gear and the wet pavement factor. Spoilers restore some wheel loading by reducing lift. Reverse thrust and rolling resistance are handled separately. Ground yaw is also bounded by the 15.6 m wheelbase and maximum steer angle. At zero ground speed, wheel steering remains animated and the heading stays fixed. The airborne turn model is unchanged.

## Bring the 738 stopping controls into reach during a rejected takeoff

The 738 uses the existing landing controls after an aborted departure. With the wheels down on the runway, the compact power row exposes Spoilers and Rev above 20 kt when the thrust lever is at 10% or less, even without a recorded landing. Deployed equipment, touch-and-go power, automatic flight, parking and the full control panel keep their existing actions. Both aircraft use applied wheel pressure to suppress takeoff cues once moving. They distinguish a ground roll before departure from a landing rollout and low-speed taxi. A Skyhawk brake command cancels the takeoff assist on the ground, before the next automatic elevator input.

## Scroll the Port Alder map while holding a pedal

The open CityMap attaches a touch listener to its scrollable panel. A new contact can move that panel when another finger is outside it, for example on a pedal. The gesture uses the same 14 CSS px tolerance as a button tap and checks the primary drag direction. Crossing that threshold vertically moves the list, cancels the button press and suppresses native scrolling for that drag. Ordinary single touches stay native. A second contact inside the panel, an interruption, an orientation change or teardown stops the gesture.

## Scroll Driving controls, Vehicle tuning and Flight controls with other fingers down

The same touch handler used by the city chart watches the driving settings dialog, including its tuning page, and the open flight settings dialog. It accepts a vertical swipe from one new finger when all prior contacts started outside the panel. No other touches inside that panel participate. The initial contact count must stay the same during movement. Single touches use native scrolling and form behavior. Closing a dialog releases its listeners. The existing settings hold still interrupts the brake, yoke or rudder input when focus moves into the panel.

## Open the native Go to picker while other fingers stay on the controls

SettingsJump uses the existing touch action ref to recognize a second or third finger tapping the native select. A confirmed touch ending over the picker focuses it without scrolling and calls showPicker in the same event. The single-touch path stays native. A missing showPicker leaves the select untouched. If a browser denies the call the user still has a focused select. A movement beyond the button threshold cancels the tap. The existing change handler focuses and reveals the first control of the selected section.

## Share painted cap centers without softening edges

A cylinder cap has a separate center for each triangle so it can carry different texture coordinates. The painted model builder replaces those coordinates with a uniform color per part. It now folds consecutive equal positions with equal normals in indexed parts, preserving triangle order with a local index remap. Comparisons distinguish signed zeros. Separate parts, hard edges, unindexed triangles and meshes that still use their original texture coordinates remain separate. The builder operates on its own data after placement, leaving the source of a copied part intact.

## Limit tight turns by grip and distance traveled on wet gravel

The low-speed turn rate now uses the same lateral grip limit as the tire model. The car transitions from the parking curve into axle slip between 3.5 and 7.5 m/s. Both contributions must respect the available force. The wheel angle stays under driver control. On a front-driven car the mean rolling speed of the front wheels changes with yaw. Each wheel projection is a base speed plus a coefficient times yaw rate. Solving for the yaw limit using that mean before normalizing wheel speeds bounds the turn against the distance traveled. The two driven wheel rates still average to the transmission output. Reverse retains its kinematic steering limit.

## Keep the service brake applied through a collision

On impact the control layer returns the current brake request to the drive scene. If pressure is nonzero it keeps the input contacts, including steering, cancels pending reset and clutch actions and cuts power. Reapplying power requires a fresh accelerator input. A collision without a brake request releases the controls as before. The scene sends the returned brake request in the same event that stops the drivetrain. Ordinary relocation clears all the controls.

## Clear the road and shoulder under Cedar Pass firs

Ridge Highway and Cedar Pass share an instanced fir with four tiers of staggered tips. The underside of each tier rises toward the trunk. Crown width scales with height and clearance from the road. The builder projects each near tree onto nearby terrain row segments along its side of the road and caps the crown radius at 72% of the nearest distance. This accounts for sharp bends where the centerline changes across the span of a single tree. Distant trees skip the distance check. The existing seeds, instance batches, collision sites, terrain and visibility thresholds remain unchanged.

## Let a vehicle rest against an obstacle and reverse away

The scene remembers the rejected position and heading when rolling a vehicle back after an impact. At rest it checks that rejected pose against the active city. If the obstruction remains, there is no new impact. The drivetrain constrains the sign of the calculated wheel velocity into the obstacle, so the brake remains independent and the opposite direction is still available. An obstruction at a stationary pose blocks both directions. Moving away, clearing the obstruction, leaving the vehicle and relocation release the constraint. An ordinary reset also drops any old constraint.

## Keep the center clear when adjusting an aircraft during a warning

When a warning and a toolbar share the short flight layout, a flex column places the warning four pixels above the actual height of the live controls. The menu and instrument row keep their existing positions. Closing the toolbar returns the warning to the top. The selection uses the shared FlightHud structure. No new timers, input listeners or React state are required. The warning-tools runs of check-jet-gear.py and check-landing.py exercise the shared layout during real simulated approaches.

## Keep a flap press or camera choice active when touching power

The FlightHud pointer handler treats a touch on the power slider like a yoke or pedal contact when adjustments or the camera list are open. This keeps a step button mounted until its own finger lifts. Gear, engine and other discrete commands outside the toolbar keep the previous dismissal behavior. The exception is scoped to the slider inside the power group.

## Wait for a neutral gamepad after closing the aircraft selector

Opening Choose aircraft and editing the flight controls now both call the pilot controller’s rearm method. Polling resumes on return to the flight. The existing centering state suppresses held axes, triggers and button edges until a neutral sample arrives. The controller stays connected. The regression in check-flight-picker-pad.py deflects the rudder, moves the power stick and presses the flap button while the flight is paused, then releases them separately.

## Resume tilt flight at the angle held when the aircraft picker closes

Both flight pages use the same picker callback. Closing the selector recenters the active tilt device before the flight controls mount and read its output. The live neutral angle stays in memory. Saved tuning and permission behavior are unchanged. Calling recenter has no effect without a live reading. The --tilt mode in check-flight-picker-pad.py supplies a different phone angle while the selector is open and checks the first settled control position, subsequent movement and takeover by touch.

## Build adjacent painted triangles in one pass

The shared painted model builder snapshots the coordinates of each faces call and records the last vertex and linear RGB for its paint. Consecutive calls share one group until a box or another part intervenes. The builder computes flat normals using Three on views of the final position and normal buffers. Applying the same identity transform as before preserves float32 normalization and signed zero behavior. Paint changes stay in vertex order. Mixed models emit one sequential index per flat vertex and models made entirely of flat faces stay unindexed. The regression compares repeated builds with separate Three parts, including a crease, a degenerate triangle, mutable inputs and a box between groups.

## Let the browser respond while building the Glasshouse roof garden

The sky lounge builder delegates to the roof and water garden generators. They keep their seeded random streams and partially filled model builders across yields. Each of the ten planters, four citrus trees and groups of up to 48 pond stones returns control to the loader. Blooms, fruit, tree crowns and food pellets reuse their respective templates. Stones and shrubs with unique dimensions transfer their geometry to the builder. The final return value still advances the sail shade, waterfall, fish and feeding animation. Roof garden and Sky lounge identify the two phases to the player. The city stays detached throughout construction. The --roof check in check-city-progress.py exits after work starts and verifies retry. The fixed camera in check-roof-garden.py uses the complete Three scene at the height of a pedestrian on the roof.

## Cancel held throttle on a brake tap between driving frames

The shared road pad clears stored pedal or joystick power when publishing an input with a keyboard brake request. A held stick can still steer and brake but cannot add gas until lift. Polling a gamepad during keyboard braking also keeps throttle at zero. This replaces the throttle cancellation that previously ran only when sampling the next simulation frame. Continuous keyboard and physical trigger inputs retain their own release behavior. The browser regression uses a stopped animation clock to send both key events before another physics step.

## Keep the selected 738 controls through the map, guide and pause

The 738 now distinguishes eligibility for manual input from temporary suspension. Leaving manual flight, entering the hangar, losing the flight or switching to a fully hidden interface ends the active device session. Opening Map, Guide or Pause suspends the flight loop and removes the control surfaces. On return, a layout effect sets tilt neutral and rearms the controller before the stick listens for input and the first frame runs. Existing focus and device loss handlers still apply. Neither permission nor live controller identity is stored.

## Keep Back responsive during Market Loop and shop construction

The Transit stage of buildCity offers the loader a chance to return to the browser after each rail or taxi assembly, each seat and sign pair on the Market Loop coach, and each bus shelter. The cabin reuses five rounded seat components and a strap ring. Only the placed copies are transformed. New buses enter the detached world after their common geometry and signs are ready. The market, side streets and shop window builders keep their own seeded state, placement lists and material batches while yielding per shop, per wall and per window design. The final street update still controls the people, shop displays, art visibility and ladders. Synchronous tests and model exports use buildNow. The --transit option in check-city-progress.py cancels an in-progress visit and retries entry on the same page.

## Keep steering connected while checking the driving map or panels

The road pad keeps its selected device through a map, aircraft picker or compact panel brake hold. Entering and leaving still discards previous touches and rearms the gamepad. Polling stops while a hold is in force. The controller needs a neutral sample before accepting steering, pedal or shift commands. Overlay dismissal sets the current grip as the tilt center. Driving controls keeps its explicit calibration. Losing focus stops both devices. Simulator owns the full reset for hidden controls after establishing the compact drawer brake. The scene component no longer clears a newly suspended device a second time. Intentional panel pedal gestures can still take over the brake hold.

## Share the advertising boards and build Alder FC in stages

District construction delegates to buildStadium. Each step creates at most one canvas. The pitch, net, four repeating designs, stands, entrance and café pass control back to the loader between stages. Each design owns a plane, material and texture local to the current city. All 18 boards retain separate meshes and transforms. The entrance and café have different dimensions and lettering and keep their own materials. The fixed cameras in check-ballpark.py and check-roof-garden.py use the same seeded city renderer in scripts/city_view.py.

## Raise the driving controls while keeping the road in view

DriveActions owns the saved RoadSettings used by the whole row and the Driving controls dialog. The lift preference adds up to 64 CSS pixels of bottom padding in Road view, independently of the horizontal inset. The limit accounts for the home indicator, screen edge, pad height and space for the gear and signal buttons. Short landscape layouts put those buttons between the pads. The chase camera observes the border box of the row, including the new padding, to update its projection without changing the driver’s orbit or zoom. The compact gamepad, expanded tools and wide mouse layouts retain their existing positions.

## Raise the yoke, pedals and power lever together in Flight view

FlightSetup stores the requested flight control height in jetLift or skyhawkLift alongside the existing horizontal distance. These settings share the distance slider and Go to setting menu with the car. Invalid or missing values fall back to zero. The compact manual view offsets the entire input row by a margin that respects the safe area, power controls and maximum yoke height. A fixed allowance above the row keeps the controls stationary when a landing warning appears, camera views open or the pilot adjusts flaps, trim or mixture.

## Interrupt the parked Skyhawk build during driving entry

Driving entry labels the parked aircraft separately and delegates to buildParkedPlane. The Skyhawk hangar and the parked companion use the same airframe generator. The hangar consumes it synchronously through buildNow. During driving entry the generator yields between fuselage, upholstery, cabin, instruments, engine, gear, wings and tail. Only a complete aircraft joins Port Alder. The city owns no partially assembled aircraft on cancellation.

The grain, weave and quilt share one pass through the seeded noise in 32-row strips. Each diagonal of the quilt has a precomputed phase. Plain leather and the stitched edges start from the same image and have separate canvases for the overlays. Keeping full precision until each sample is written preserves the bump maps and colors.

## Share repeated geometry within each Skyhawk

sharedShapes allocates identical geometry once per assembly. Boxes use all three dimensions and the corner radius. Rods use the radius and exact endpoint distance. Ovals scale a single unit sphere per assembly. Meshes keep separate transforms and material choices, including the moving parts in the cylinders and the engine flow display. The airplane, airfield and runway each own their geometry. No cache spans different scenes or survives on a module global.

## Use B or circle to set and release the car parking brake

The road loop consumes the same single parking press as both flight models. It sends a toggle request to the engine before reading the combined steering and pedal command. The engine resolves the toggle against the current brake state, applies the existing speed check on engagement and cuts power on either accepted transition. Explicit boolean requests from touch and from leaving the road still use the same handler. The engine can release the brake even if the car has started sliding.

## Check only the controls mapped to driving when centering a gamepad

gameController takes a road or flight profile at construction. Both profiles check steering, triggers, shoulder buttons and parking. The flight profile also validates the two vertical axes and wheel brake, requires them to return to neutral before accepting input and maps them to pitch, lever and brake. A driving frame leaves these three values at zero throughout its lifetime. This same filter applies on connection and when a hold ends.

## Paint lobby signs and panoramas as the player approaches

The lobby builder registers shared artwork by design within one city. Matching templates have a common list of pending images. A 1 × 1 canvas with version zero keeps a texture on the material while the first view skips its upload. A room within 136 m along X and 144 m along Z can prepare one print per city update, shared across all approaching rooms. When a room becomes visible, the same list finishes synchronously before rendering, including after direct travel. A penthouse can paint its shared gallery image first. A finished image drops its painting callback and retains its texture object.

## Tune gamepad stick drift independently in driving and flight

The shared Gamepad panel reads and writes gamepadZone, a percentage from 0 to 30 with a default of 12. Road and flight use separate preference objects. Both aircraft read the flight preference. The controller reads its current profile once per poll and uses the same threshold for centering and analog response. Steering and yoke curves still apply to the remaining travel. Gamepad steering, pitch and roll skip the touch and tilt dead zone. Previously those thresholds compounded, so the 12% default could suppress inputs until 16.4% in the car and 17.28% in the aircraft. Trigger, button, touch and tilt responses are independent.

## Prepare underground garage entrance signs as the street comes into view

Underground entrances join the existing queue for hidden parking signs. After giving priority to open decks, the parking update can prepare up to eight tiles on one hidden entrance within 520 m and below 110 m of vertical separation. The entrance becomes visible at 450 m. A direct arrival finishes the remaining labels in the first draw callback, before any upload. Marking a bay occupied or available still updates the UVs independently of painting. Aboveground entrances, exposed rooftops and the enclosed floors built on demand keep their previous behavior.

## Keep street signs visible and use the garage map while braking

In Road view up to 420 px tall with at least 380 px of available width, the speed display uses the same grid as the gear and RPM readings. Grid backgrounds cover only the two groups. An empty track in the middle leaves the street visible. The parking brake stays beside speed. Warning text can widen the reading. The controls, camera and event handling stay in place. The visibility probe measures each cell of the split display so that the transparent gap does not count as an obstruction.

Garage ticket, wash and map actions share TouchButton with the driving controls. The ticket action label prevents a held tap from activating a different command. TouchSelect preserves a native select for single taps and asks the browser to open the floor chooser for a second touch when supported. The parking diagram is excluded from the viewport’s 18 px toolbar icon rule. In a short Road view the parking ticket and Walk occupy one column beside the floor plan. At heights up to 460 px, the level and ticket details sit to the right of the diagram.

## Readable Glasshouse floor plans and stable walking controls

The estate guide shares the walking input lock with the city map and aircraft chooser. Its own lock applies while a destination is being previewed. Opening the dialog cancels held directions and camera drags. Dismissing one of two overlays leaves the other lock in effect. A new press is required to move afterwards. The guide and its buttons use TouchButton so a tap can work while another finger is still on the walking pad.

The estate plan opts out of the 18 px toolbar icon rule. At short heights the drawing scales to leave room for navigation and a caption. Four ground floor labels use small offsets in drawing coordinates. Their markers still include the real destinations, so the waypoints and walking distances stay unchanged.

## Keep the car in view when leaving a residential garage

The residential garage camera checks where the line from the vehicle to the requested eye crosses the front of the bay. If the eye would be behind the lintel, it stops 65 cm in front of the door and rises to compensate for the shorter distance. The vehicle scene passes the model’s length and width to the camera. A bound on the projected lower corner keeps the bumper within the space reserved by fitChase. The correction applies only to rendering. The original zoom, projection, position and quaternion are restored after each draw.

The garage and Sound Pier radio use TouchButton. An address identifies the current garage. Both the label and address must still match when the player lifts their finger. The existing beam and controller determine whether the door can move.

## Stop the chase camera before it enters a house or storefront

Port Alder reuses its 100 m collision grid for camera clearance. A signed overhang on a building tells the chase camera which side faces the street. For the camera only, an extra metre covers eaves and trim and the overhang accounts for the front porch or canopy. The collision dimensions and contact checks stay unchanged. The query examines every grid cell between the orbit target and requested camera, keeps the nearest intersecting wall in the camera’s height range and skips unmarked obstacles.

The car scene passes this query to the chase camera. The protected garage and hotel views keep their own rules. For a blocked street view the camera uses the same height and zoom adjustment as the garage exit. A car can back underneath an eave. When the requested camera points through that wall, a small horizontal offset keeps the view nearly overhead and preserves its compass direction. Looking away from the wall leaves the selected orbit free.

## Take control of the 738 while panning the camera

The 738 uses one GuidedActions component for its automatic flight buttons and retry action. The compact view mounts it per flight. Full panel also resets the buttons on a pause change, so an old touch cannot apply to another flight or carry through a suspension. The controls, guide buttons and the loading state of the map use the same TouchButton event handling as the other flight actions.

## See the whole car when parked under a porch

The shortened chase camera uses the projected distance to the nearest upper corner of the car to set its near clipping plane. The car’s footprint radius bounds that distance for any heading. A 25 cm allowance keeps roof fittings in view. The correction starts at 2.5 m of horizontal separation from the orbit target and reaches its full value at 1 m. After rendering, the camera restores its near plane and zoom together.

## Keep the approach when taking control from the 738 flight guide

FlightGuide handles the 738’s Controls, Takeoff, Landing and Keys sections. Its article scrolls independently of the navigation and action row, including during a held camera contact. The guide opens on Landing during final or rollout and Takeoff for a runway start. Fly manually is only available in the hangar. In a guided flight the guide and both instrument layouts call the same session method to transfer control. Manual, paused and failed flights only offer a return to the existing state.

## Use the Port Alder directory while walking

The city directory, cabin shuttle and floor list share the same modal. When the directory mounts, the street session suspends walking and clears active look and movement inputs. Unmounting releases only the directory’s hold. Building actions and floor rows use TouchButton. Changing the nearby building or the door action remounts that button to cancel an old touch. The results list accepts a separate scrolling finger and returns to the first row when a search changes.

## Read the Skyhawk flight guide without leaving the aircraft

The two aircraft share FlightGuide and its styles. That component handles the dialog, section buttons, scrolling, key list and footer. Each aircraft provides three pages, its keyboard bindings, the initial topic and a context-specific action. Neither guide subscribes to the simulation outside the open dialog.

The Skyhawk treats the guide like its map. The flight clock and inputs suspend while it is open. On exit a manual pause and an open settings dialog still apply. Only a hangar launch can change the aircraft’s starting state. The Skyhawk’s full instrument panel offers its guide within the existing flight settings so the camera and pause buttons stay in the small toolbar.

## Reach the last flight menu action with two fingers on the controls

FlightHud resets its menu to the first row on open and watches the scroll container for a swipe while a separate contact is held. Closing the menu ends that listener. A single finger still uses the browser’s own scrolling. Short layouts tighten the spaces between actions and the padding around them, preserving the size of each button.

## Keep each Market Loop bus display attached through stop changes

Market Loop uses a dedicated texture and material for each passenger information display. The canvas starts at one pixel and grows to 1024 × 160 the first time the bus is within 125 m. A change in the stop name or boarding state repaints the same surface. Repeating a frame leaves its version unchanged. Traversing the scene at teardown now finds every uploaded destination map, including on buses that have changed stops.

## Practice runway 36 crosswinds in the Skyhawk and 738

Flight control settings validate and store the signed eastward air mass speed in knots for both aircraft. Positive velocity is wind from the west. The flight models convert to metres per second along Port Alder’s negative Z axis. The practice wind changes the ground track while the original air-relative velocities continue to drive lift, indicated airspeed and climb. The Skyhawk fades drift in the last 3 m. Its assisted climb and new guided 738 departures and approaches start calm.

On the 738, a go-around from manual flight keeps the practice wind for the next circuit. The director resolves the cross-track component along each commanded course and includes sideslip. In the flare it feeds in downwind rudder and opposite aileron from 6 m to 3 m, following the de-crab technique in the [737 Flight Crew Training Manual](https://cmpva.org/descargas/B737_FCTM.pdf#page=299). Heights, gains and the steady wind are simulator choices. At contact the model resolves ground velocity into wheel speed and tire slip. Indicated airspeed and dynamic pressure still use air-relative speed, with wind fading between 20 and 5 kt on rollout. Steering is limited by the existing taxi model. The director releases the wind at a stop.

Each aircraft records its applied wind velocity alongside the position. Runway 36 guidance resolves the horizontal speed, heading, sideslip and that velocity into a track over the ground. At 50 ft or lower the Skyhawk checks a 10° limit. The 738 checks 5° for its low approach warning, flare cue and pitch assistance. At typical approach speeds the two limits correspond to similar sideways speeds. Flare assistance never adds lateral steering.

## Finish scrolling after lifting another finger

watchHeldScroll follows the identifier of the finger that touched the list. A change in the number of outside contacts no longer ends the swipe. A second contact that starts inside the panel cancels the gesture. Existing checks for direction, tap movement, hidden panels and focus loss remain in place. A swipe that starts with one finger still belongs to the browser.

## Select Neutral and start or stop the engine on a gamepad

Drive reads X or square and Y or triangle from buttons 2 and 3 of a standard gamepad. The first selects Neutral and the second operates the same ignition switch as Road view. The flight profile ignores these two buttons, including during controller centering. A held Neutral button suppresses simultaneous shoulder shifts. Both shoulder buttons must produce a new press to request another gear.

Automatic Neutral uses the existing selector and manual Neutral uses the zero gear request. Ignition clears prior power through the same path as a parking brake change. This preserves braking and steering while requiring a fresh trigger press. Returning from an overlay still requires a neutral sample before accepting new commands.

## Keep the fields continuous beneath both approaches

Airfield grass uses an 8 × 8 grid of shared corners. Each cell gets a stable seed and splits into one to three parcels. The first and last row and column draw the same plots at both edges, including field margins and furrows. The painter yields after each row. A temporary 256 × 256 canvas stamps grain over the full 1,024 × 1,024 surface in 16 placements. Only the final surface becomes a texture.

The mountains and runway start from the former post-grass random state. Changing the parcel layout or the number of grain marks can no longer move a ridge or alter runway weathering.

## Use only the two sampled Glasshouse lighting channels

The Glasshouse stores red contact shadows and green lamp footprints on a single linear canvas texture. The upload uses RG8, matching the channels read by the wood and fabric shaders. The original canvas remains available for context restoration and automatic resizing to device limits. The matte material still owns disposal of the texture.

The lighting check renders the real Glasshouse with the candidate map and with a four-channel copy of the same canvas. It reads every mask texel through WebGL, compares room frames, exercises the foyer switch and verifies that disposing the shell releases the map.

## Adjust pitch trim with the gamepad D-pad

Flight checks the standard up and down buttons at indices 12 and 13 when connecting a gamepad. If both have valid values, they participate in centering and disconnection checks. A shorter device can still use the original axes, flaps, brakes and triggers. Road controls ignore the D-pad.

A new press requests a single trim step. Opposing buttons cancel and lifting one cannot replay the other direction. The Skyhawk uses its quarter-degree touch step and the 738 calls the same half-degree adjustment as its instrument buttons. The aircraft apply their existing travel limits. Inverting yoke pitch leaves the direction of trim unchanged.

## Turn the 738 under unequal engine thrust on the runway

The nacelles and flight model share a 5.72 m engine offset. Left thrust minus right thrust, including reverser travel and windmilling drag, times this offset gives yaw moment. The simulation divides by mass times an estimated squared radius of gyration (10.6 m) and applies the existing 0.105 s damping time to obtain a steady yaw rate. The contribution tapers below 3 m/s. It passes through the existing steering, wheel load and friction limits. At rest the heading remains fixed. Airborne sideslip retains the prior calculation.

## Replace unsafe 738 rotation hints with engine warnings

The 738 warning check reports left, right or both engine switches off, exhausted fuel and a restart below fan idle. Failures, stall, angle of attack, overspeed, gear and a powered go-around keep their existing priority. A parked jet retains its start button and spool readout. Manual ground movement restores the warning. Both flight panels use the same engine state.

During a warning, Flight view suppresses the generic rotation target and taxi hint. Wheel braking, spoilers, reverse, parking and stowing remain available. The guide describes the change in ground direction and the stopping and restart controls.

## Cull street tiles after positioning the walking camera

Driving and aircraft prepare their view before the city update. Walking chooses its final position, orientation and lens after that update. The city now delays the static street tile check until the walking view is ready. The test uses each tile’s existing padded bounds and draw range. A separate camera cache leaves traffic and shop display selection alone. The Glasshouse reflection area and rear camera keep the previous distance-only selection.

The walk benchmark compares every selected tile with the corresponding box under the final camera. The street rendering probe counts instanced triangles and draws during the last rasterized frame. Seeded motion and fixed time steps make before and after screenshots comparable.

## Drive with a single joystick and hide both pedals

Driving controls stores the optional `stickOnly` preference alongside `joystick` and the existing hand preference. The driver can choose Hide separate pedals after enabling One-thumb driving. The joystick keeps its full analog range, shows the active percentage and springs back on release. Shorter indicator travel leaves room for the labels. Removing the pedal buttons frees their area for camera gestures.

The wheel, tilt steering and gamepad keep their existing layouts. The first pedal contact records the current input generation. This keeps both pedals mounted through a handoff until the next input reset, so changing the steering source cannot drop a held brake.

## Recenter tilt without covering the runway

Flight control settings saves `compactTilt` separately from the motion session. The option appears once tilt is enabled. In manual Flight view, two buttons take the yoke’s place while leaving the tilt subscription, pedals and throttle in place. The indicator uses the same roll and pitch values and pitch inversion as the standard yoke. Center calibrates the current angle and Yoke ends the motion session. Signal loss restores the touch yoke through the same active status. The full panel keeps its original control surface.

The sensor test drives the existing synthetic orientation stream. The Skyhawk instruments follow simulated surfaces, so the test allows 12 steps of 70 ms and checks a tolerance of 0.1 SVG units around neutral. It then requires movement in the opposite direction after calibration.

## Skip offscreen shop displays and roof details on foot

Walking now uses one city camera for static tiles and batches of shop displays, fire escapes and rooftop fixtures. The earlier separate tile cache has been removed. Distance checks still run on their own schedules. During the city step `view.defer()` queues each nearby batch once and remembers distance changes, even when two updates occur before a draw. `prepareWalkView` supplies the final camera after movement. Identical camera matrices and candidate lists keep their previous selection, and unchanged selections require no instance upload.

Traffic and pedestrian tests during movement still see every direction. Mirrors, the Glasshouse reflection area and enclosed garages retain the distance-only behavior. Driving and flight continue to prepare their view before the simulation update.

## Draw traffic after placing the walking camera

The city still advances all traffic, resolves garage occupancy and records nearby vehicles before the player moves. Only the step that fills the fleet’s render buffers waits for `prepareWalkView`. A reference to the current garage row stays valid through that step. Driving, flight and mirror views draw the fleet at their usual point. Buses and bicycles retain their separate rendering paths.

Vehicles on a service lift use a sphere centered halfway between the original center and the raised center. Its radius includes the additional height so a floor shadow and elevated vehicle are both covered.

## Keep street interactions active while skipping unseen pedestrian poses

The sidewalk update still computes nearby residents, dog locations, collision checks and encounters before the walking movement step. A reusable list holds each resident together with the frame’s close-up and reaction flags. City visibility schedules a single callback per walking update. Once the camera is ready, that callback poses only visible residents and finishes the shared character buffers. The existing bounds include a larger margin for residents with dogs. The full nearby population stays available for mirrors.

The same camera queue handles static prop batches. Cars and aircraft with a ready camera draw people immediately. A regression turns between two directions, restores the mirror view and compares collision lists, dog presence and the coffee order action.

## Recenter tilt steering from the road view

`TiltTools` and `TiltPanel` share the motion indicator, Center button and touch takeover across driving and both flight controls. Each simulator keeps its existing subscription, calibration and saved preferences. The driver saves `compactTilt` with the road settings separately from the flight preference. The indicator uses steering after the chosen dead zone and response curve. Center recalibrates without pausing the drive. Wheel or Stick ends the sensor session without remounting the brake or throttle.

The touch regression sets a known neutral pose after each rotation and uses a second finger to recenter while holding the brake. The flight test uses the simulated frame clock during screenshots, then stops sensor samples explicitly to check automatic fallback.

## Prevent overlapping controller shifts and flap inputs

The shared controller tests each new shoulder press against the current held state of the other shoulder. This covers presses that arrive on different polls as well as simultaneous presses. The edge history still records both buttons, so releasing either one cannot submit a second action. The existing Neutral override for driving and the independent trim, ignition, steering and trigger channels remain intact.

## Restore the 738 thrust lever when reverse loses ground contact

Each jet physics step now stores the effective ground-only reverse request only if the wheels are still on the runway at the end of that step. This keeps the physical interlock, switch and thrust slider in agreement even on the first airborne frame. The turbofan model retains its progressive door motion and forward-thrust interlock. An airborne request cannot wait in the background and engage on a later touchdown. A fresh ground command still works.

## Operate airborne 738 spoilers without leaving Flight view

In manual 738 flight the Spoilers button stays to the left of Gear above the thrust lever. The flight menu also offers Deploy spoilers while airborne with the switch off. The same `SpoilerButton` operates the switch in the compact view, on rollout and in Full panel. The landing gear has a separate button and keeps its travel indicator. The switch still drives the existing gradual motion and limited in-flight travel. Stowing keeps the switches in place. On rollout the simulator mounts fresh Spoilers and Rev buttons so a held touch cannot activate a new command. Guided flight, the hangar and ground deployment keep their previous controls. The type size uses the width available to the buttons, including changes from side insets and a large yoke.

## Prevent parking brake engagement in flight and during the ground roll

The aircraft share `canTogglePark` in `groundCue.ts`. Full panel uses the published values to disable the switch. The Skyhawk edit and gamepad handlers and the 738 session check the live flight model when processing an input. This covers presses across the 3 kt threshold between instrument updates. A rejected command does not take control from 738 guidance. The analog wheel brakes and the automatic landing sequence use their existing paths.

## Keep 738 guidance engaged after an unavailable switch command

`applyJetSwitch` in the 738 input module handles a single command against the live flight model. It checks ground contact, the shared Park rule and the flap and trim limits before changing the switch. The session returns to manual flight at normal speed only when the command changes the aircraft. Pause, continuous pilot inputs and explicit takeover remain separate.

## Filter Port Alder for the driver and live mirrors together

The vehicle scene positions the driver and mirror cameras before updating Port Alder. It refreshes the dashboard and renders the mirror after the traffic update, retaining the existing 80 ms interval. The camera used to select nearby objects is the camera that draws the mirror texture. The full-screen rear view uses just the main camera.

`cityView` transforms both projections into city coordinates. For each nearby sphere or box, visibility in either camera is sufficient. A change to either projection or the presence of a second camera invalidates the selection. The views share one set of instances even when they overlap. This filters the street, roof and shop details, vehicle instances and pedestrians. It does not affect collisions, routes, walking camera timing or traffic simulation.

## Calibrate gamepad trigger drift separately from the sticks

`controllerDefaults` and `controllerSettings` keep the gamepad options in the existing road and flight preferences. The controller reads the selected profile once per poll. Left and right trigger responses use the same threshold as the initial centering check. The aircraft wheel brake on the face button keeps the original independent threshold. Settings changes do not store a live controller connection.

## See the road from the seat without the dashboard

The clear option changes visibility of the driver’s vehicle rig only while the driver camera is in use. The car still moves, collides and responds to controls. Both forward modes use the original seat location, zoom and orientation. The camera skips dashboard drawing and the mirror pass when the car is hidden. Returning to the cabin resets the dashboard timer so the next frame refreshes its displays. The existing rear camera takes over in Reverse without overwriting the saved rear preference. Chase, walking, the cutaway and the studio retain the vehicle model.

## Trace the bumper path in the full-screen rear camera

The dashboard and full-screen camera share the rear-axle arc calculation in `bumperArc`. The dashboard projects a sample onto its existing mirror feed. `parkingGuides` draws the full-screen overlay at each vehicle’s actual width using rear axle position and rear lens distance in metres. The mesh follows the road pivot separately from the hidden vehicle. The actual lens projects it with the rest of the road, including display mirroring. Distances of 1.4, 2.9 and 5.6 m are measured along the axle path.

The first active frame creates the overlay. Static color and index buffers are shared across steering changes. The position buffer changes only with curvature. The scene’s regular disposal pass releases the geometry and material.

## Warn about traffic across the full reversing path

The dashboard and the rear camera use `observe` with the current road users. The check tests overlap on the two axes of each vehicle. A bus can block the reversing path even when its center is several metres to the side. The full-screen camera uses the selected vehicle’s lens offset and width. It checks after Port Alder updates the street and samples alongside the existing readings. Entering and leaving the rear camera refreshes the reading immediately. A close hazard takes precedence over the crossing prediction. The alert shares the gear caption and provides a separate status region for assistive technology.

## Detect parked vehicles behind the car on the current floor

The fleet keeps references to parked vehicles within 10 m and reuses the list on each draw. It collects them after filtering departures and hidden decks, before testing camera visibility. Each parking space has the same chosen model in the renderer and proximity check. An elevation difference of 1.4 m excludes a lifted car or a different deck. Active traffic stays on the street level. The dashboard and Road view use the same rectangle overlap check when reversing. Parked cars cannot trigger a moving cross traffic or blind spot alert.

## Let pilots reach true idle after fractional thrust

`leverPercent` keeps a positive reading below one percent distinct from zero. The Skyhawk and 738 use it for their power labels. The hangar compares the same value when deciding whether its gauges need to repaint. The software keeps the true throttle position in the simulation and uses step one on the physical range for a fractional reading, leaving a downward input available. The 738 start procedure still checks exact idle before enabling either engine.

## Keep cockpit directions and cabin seats above the pedals

Flight view groups cockpit directions and cabin choices at the sides on short screens. The central camera row uses the space above the horizon. With Larger flight controls on, short landscape screens pair window seats by side. The Skyhawk pairs the rear and instrument views to leave room for the brake and yoke. The column width accounts for the wider of the two screen cutouts. Narrow square windows reserve space for live flight inputs before dividing the remaining height among three rows.

## Build only the visible powerplant parts for the parked Skyhawk

Driving loads the same airframe builder as flight with the parked option. Both paths assemble the cowling, exhaust outlets and physical propeller blades. Only the interactive aircraft needs the spinning disc, cylinders and flow paths. It retains the complete engine group. The parked aircraft takes the same initial propeller angle and control surface pose as a fresh Skyhawk.

## Skip distant companion transforms outside the active views

The vehicle from the other simulator is attached to a CityLayer. It keeps the 1,500 m range and yields to a live airliner. Within 100 m the full model participates in the local sun shadow pass, including when behind the camera. Outside that distance the main and rear frusta test a conservative 10 m sphere in city coordinates. During a walk the layer waits for the final camera pose. A reflection view without a single frustum retains all nearby candidates. Only the visibility of the model changes. The traffic channel, pose and controls still update.

## Keep touch power settings while a gamepad stick is held

Both flight models call the shared pilot controller when the pilot adjusts the power slider. It suppresses the right stick's power command until a sample lands inside the configured dead zone. Reversing the stick without a centered sample keeps power at the chosen setting. The remaining axes and button edges continue through the existing poll. Device activation and rearming after a pause retain their full neutral checks.

## Warn when the turning rear bumper reaches traffic

The dashboard and full rear view share the proximity check in assistance.ts. In Reverse the straight strip stays active. Steering adds a check against the path swept by the rear bumper, using the same curvature, rear axle and overhang as the parking guides. The check first excludes distant objects. It then projects nearby bodies into the bumper frame at the midpoint of each 10 cm interval and allows for corner travel either side of it. Pedestrians and dogs keep their previous proximity zone and also receive a 60 cm square along the curve. This only changes the indication.

## Retry road audio with Unmute while driving

The vehicle engine now uses audioOutput with a source cleanup callback. An interrupted or suspended output may have one pending resume. A rejection closes that graph and waits for an explicit retry. The engine and street each own their own context. Unmute asks the engine to retry and sends engine:unmute to the street listener, which is removed when the city is disposed. TouchButton allows the same action during a pedal gesture. Muting by itself does not rebuild audio.

## Open and close the engineering panel while holding a pedal

The engineering drawer toggle uses TouchButton. A second touch now runs the same panel action as a mouse click or keyboard activation. The existing roadPad panel hold resets the input generation on entry and exit, so movement on an old pedal cannot drive its replacement. Mouse-only wide layouts keep their existing shifter and panel behavior.

## Keep steering after a screen rotation interrupts orientation updates

A screen rotation restarts input selection on the new axes. The tilt controller allows 400 ms for a new orientation event, then accepts continuing gravity data. Readings more than 0.6 m/s² from standard gravity cannot set a center. Calibration keeps the measured sensor polarity. Ordinary conflicts between sensors still release the input when stale.

## Start the engine and shift while holding the studio brake

The studio ignition and shifter use the same touch handling as the road controls. The shifter column reports the selected gear with aria-pressed and keeps Reverse, Neutral and Drive alongside the pedals. The engine keeps brake input during ignition.

## Align two-way traffic and paint across Port Alder

The lane graph supplies 480 junctions and 892 pairs of opposing lanes to roadSurface. Each paved block has one 3.35 m travel lane each way. On 808 local blocks the lane centers are 1.85 m from the road axis. The 84 blocks on the three river corridors and Library Street use 3.55 m to clear a marked median, including the Market Street viaduct. Signal heads, stop bars, navigation, bus and taxi pullouts and the traffic simulation use the same offsets. A quarter circle uses the shorter tangent when crossing between profiles. The excess is a straight lead or exit. Taxi distances and steering both account for that length.

The width follows the 11 ft transit lane in [NACTO guidance](https://nacto.org/publication/urban-street-design-guide/street-design-elements/lane-width/). The 40 cm stop bars leave 1.3 m to the crossing. Yellow diagonal hatching separates opposing movements, following [FHWA MUTCD Part 3](https://mutcd.fhwa.dot.gov/pdfs/11th_Edition/part3.pdf). The junctions and crossings sample bare asphalt. Lane paint, wheel wear, gutter joints and drain grates use separate bands in the same texture.

## Drive into Alder Fuel and refuel on Library Street

The forecourt shares one block with the garden between Library Street and Union Square. The two driveway cuts, four numbered dispensers and two raised islands use the street collision grid. A dedicated map stop points at the inbound driveway. Stop parallel to a pump, turn off the engine and tap Refuel or press E. A second press stops delivery. Motion, starting, leaving the bay or filling the tank also stop the pump. Delivered litres and the running price use one volume calculation at 9 US gal/min, below the [EPA limit](https://www.epa.gov/system/files/documents/2023-01/new-motor-veh-air-poll-control-hd-eng-veh-stnd-frm-2022-12-20.pdf#page=492). The posted $3.69/gal is fictional.

The tank starts at 80% and stores litres by model in the browser. The [Acura fact sheet](https://www.acura.com/-/media/Files/Vehicles/INTEGRA/2025/Acura_2025_Integra_Fact_Sheet.pdf) lists 12.4 US gallons. The [GMC manual](https://contentdelivery.ext.gm.com/content/dam/cope/en_us/public/pdf_assets/active/owners_manuals_browse/25_GMC_Sierra_Sierra_Denali_1500_OM_en_US_U_87855280B_2024OCT31_2P.pdf#page=436) lists 24 for the short box. Positive shaft power, engine speed and idle consumption determine flow. Overrun can cut injection. A dry tank inhibits the starter and throttle. Stop away from a pump for a five-litre roadside top-up.

## Project separate low beams and rear lamps onto Port Alder

The two low beam projectors sample one shared texture. The cutoff drops 1% on the oncoming side, with a modest lift toward the right shoulder, informed by [HELLA headlamp adjustment guidance](https://www.hella.com/techworld/en/technical/automotive-lighting/headlight-adjustment/). Each side has a concentrated center and wider skirt. Low beam spacing is 1.314 m on the Integra and 1.614 m on the Sierra. The two rear cones brighten when the brake engages and add white light in reverse. The rain pass uses the same four lens locations, including the Sierra’s longer rear overhang.

Body heading, bank and pitch orient the lights. Each active lamp tests the existing obstacle grid at lens height, limiting range at the first static obstruction. The camera uses its existing overhang and clearance rules. The light trace skips those camera margins.

### Indicators on wet pavement

The lamp state used for the player mesh also drives the light cast behind the car and the wet street. The left and right cones independently add the flashing colour to the steady brake and reverse contributions. The rain pass projects each illuminated lens at its own height and lateral distance. The auto headlamp and tail reflections track the lighting transition as pavement dries. Flight observers read the same flags in the existing road frame.

The fleet measures the front and rear clusters while flattening each model. It uses one side of the symmetric body and filters out mirror repeaters and high markers. A vehicle facing along its lane has the opposite heading convention to a player rig. A negative traffic turn therefore uses the positive local Z lamp. The Mustang rear reflection grows outwards with its three red segments. Route 7 uses its own side repeater, two brake levels and high stop strip. The wet pass takes the same clock as the turn relay or the roadside hazard switch.

The [FHWA Lighting Handbook](https://highways.dot.gov/sites/fhwa.dot.gov/files/2023-05/FHWA-Lighting-Handbook_0.pdf#page=43) describes how water changes the directional reflection of light from pavement. [FMVSS 108](https://www.law.cornell.edu/cfr/text/49/571.108) lists lamp colours and activation. Coordinates follow the game models and intensities are visual estimates.

## Give each vehicle a distinct dual-tone horn

The [Acura parts catalog](https://www.acuraautomotiveparts.org/v/2025/acura/integra/electrical--horn) identifies separate high and low horn hardware. [HELLA’s S98 data sheet](https://www.hella.com/horns/assets/documents/2245_Product-Information-Sheets_Horns_CSA_HELLA_EN_S98.pdf) provides an example of paired diaphragm horns. The game models the Integra with a short 400/500 Hz pair and the Sierra with a lower 345/425 Hz pair. Both frequencies are estimates. The street sound graph caches three harmonic profiles. The two voices have different attack and release times. Driver view reduces gain and lowers the filter cutoff. Traffic uses the same bank with lateral position and distance.

## Follow five stops on the Harbor drive

Select City and Directions on the map and start Harbor drive. The map and dashboard share the current route points. Each intermediate waypoint starts the next leg from the car’s actual position, following the [waypoint and leg distinction](https://docs.mapbox.com/ios/navigation/api/latest/navigation/documentation/mapboxdirections/waypoint/separateslegs/). The car stays under driver control. Only the Ridge Highway arrival ends the trip. Choosing another destination or ending directions cancels it.

At Alder Fuel a northbound driver exits toward Union Square and a southbound driver toward Library Street. Both paths use the eastbound lane of the chosen road, then the ordinary street planner takes over. That avoids routing via a shortcut across the pump island or through the market. The fuel approach uses the sine of the heading so a complete revolution preserves the turn direction.

## Match the four-stroke cutaways and the two reference engine sounds

The [2025 Integra specifications](https://hondanews.com/en-US/releases/release-70527d767f112a34ec2e42bfb502df2b-2025-acura-integra-specifications-features) and [Acura 1.5 turbo description](https://hondanews.com/en-US/releases/release-0d5860f808ceb9825e662cfd5a076ff9-acura-15-liter-turbo-engine) anchor the smaller four. The [Sierra configuration](https://www.gmc.com/byo-vc/client/en/US/gmc/sierra/2025/sierra_1500/trims/features/458437) and [GM 2.7 engine dimensions](https://gmauthority.com/blog/2018/05/gm-releases-2019-silverado-turbo-2-7l-four-cylinder-engine-specs/) inform the long-stroke TurboMax preset. The reference pair uses a 1–3–4–2 firing sequence. Each cylinder starts the power stroke 180 crank degrees after its predecessor. Each cam turns at half speed. Both crank throws use the modeled piston diameter and the corresponding stroke-to-bore ratio. The wrist-pin height comes from the crank pin plus the vertical projection of the fixed-length rod. The cheeks turn with the journals and the valve springs shorten under lift.

The default Web Audio graph uses a complete 720° cycle at RPM/120. Four pulses per cycle produce the main firing frequency at RPM/30. The intake and exhaust spectra differ by runner weighting, attenuation and resonant filters. The simulated boost fraction drives compressor pitch and lift-off hiss. Fuel cutoff leaves pumping sound while the main pulses drop away. Startup schedules four starter-speed dips. The legacy combustion control remains available.

Selecting Engine moves the studio camera toward the open face and reduces the opacity of the headers, casting and bore walls. On the Integra the framed area covers the four cylinders and both shafts. The studio uses the available area above or beside the shifter, then leaves orbit and zoom under driver control.

## Stop for through traffic at Port Alder intersections

`junctions.ts` selects the terminating leg at a T and consistent minor approaches along through corridors. It excludes signals and the highway continuation. The lane flags feed pavement clipping, sign placement and vehicle admission. Each minor approach has a 0.914 m octagon with a plain back, paired street names, a pavement legend, a 0.40 m stop line and a 2.7 m crosswalk with 1.3 m of clear space before it. Placement draws on [FHWA MUTCD, Chapter 2B](https://mutcd.fhwa.dot.gov/pdfs/11th_Edition/Chapter2b.pdf#page=12) and [stop line guidance](https://mutcd.fhwa.dot.gov/pdfs/11th_Edition/mutcd11thedition.pdf#page=613). The game uses simplified sight and gap rules.

Traffic must reach the line, wait at low speed for at least 0.85 s and slow to 0.02 m/s or less. A queued car cannot use time spent waiting farther back to skip the line. Before admission the simulator checks moving through traffic and estimates the player's closing speed from consecutive positions. Existing reservations, walking priority and blocked exits still apply.

## Give Alder Fuel a visible turn and level pedestrian crossings

The last turn into Alder Fuel uses the projection of the inbound lane onto the active side of Library Street. The instruction and its distance refer to the driveway while the total distance includes the remaining drive onto the forecourt. A small overshoot inside the cut keeps the turn visible. The pump and exit logic still share the same `forecourt` position.

At each 14 m opening a 0.6 m ramp brings tires from street level to a level 1.9 m concrete sidewalk. A 0.5 m ramp returns to the forecourt, 18 mm above street level. Both orientations use the same signed slope for the mesh and the tire surface. Drain slots, yield triangles, arrows, two-sided price signs and a lit pedestrian sign identify the exit. The continuous footpath follows the [FHWA guide to pedestrian facilities](https://highways.dot.gov/sites/fhwa.dot.gov/files/FHWA-RD-01-102.pdf#page=62).

### Alder Fuel dispensers

The fuel system selects one of eight faces by pump index and the side of the island facing the parked vehicle. It publishes the change in tank volume since the first press of Refuel. Pausing preserves the starting volume. Walking, ignition, moving off or changing faces ends the sale. The last sale remains visible on that face until the next delivery or scene unload. The receipt and drive control use the same unrounded litres and price conversion.

`pumpMeters.ts` draws the legends, numerals and indicator states in three strips on the station sign texture. Changing a reading updates the UV coordinates of the affected characters. The status board uses the same mesh. The approach follows the quantities, initial zero, product and unit price conventions in [NIST Handbook 44, 2025 edition](https://doi.org/10.6028/NIST.HB.44-2025), sections 3.30 S.1.2.1, S.1.6.1 and S.1.6.4. The game models a nine US gallon per minute flow.

## Brake for a pedestrian crossing the fuel station exit

`pedestrianBrake.ts` advances the front contact circle around the current rear axle arc. It estimates a moving person's position at the same time, skips other floors and checks fixed occluders along a line to the torso. The path includes the wet or dry stopping distance exactly. The warning and automatic braking stages use the existing gear strip and service brakes. Cutting accelerator input also clears held triggers. Brake pressure persists through a short gap in detection and drops when the person clears the path. Reverse, leaving the car and relocation clear the assist. A person already inside the proximity buffer can take a step away without losing time or jumping through the vehicle.

The minimum speeds draw on the [2025 Integra owner’s manual](https://techinfo.honda.com/rjanisis/pubs/OM/AH/B3S52525IOM/enu/details/131236047-69583.html) and [GMC Front Pedestrian Braking](https://www.gmc.com/support/vehicle/driving-safety/brakes/front-pedestrian-braking). Activation from 3 mph for the Integra or 5 mph for the Sierra, the 25 mph cap, grip adjustment, reaction time, hold and release are simulation choices. No manufacturer sensor calibration is claimed.

### Keeping the sidewalk open at a driveway

`footpaths.ts` measures the player vehicle's position over 0.55 s. When it stays within 35 mm and its nose points into a walking route, a pedestrian can check a path on the lot side of the bumper. The preferred path leaves the opposing stream clear. A shorter detour must still clear the front contact circle by the walking radius and another 120 mm. Each candidate samples the city's paving, solid obstacles and nearby residents every 320 mm. A missing surface or a blocked path means the pedestrian waits.

The same stride, corner arc and obstacle checks used to walk around the player also apply to this detour. Detour distance contributes to the gait. Moving the car cancels the stationary check. Brake release still depends on the swept path in `pedestrianBrake.ts`.

When a sidewalk circuit first appears, an overlapping pedestrian or dog starts a few strides earlier on the same route. This prevents a first-frame contact with a restored vehicle. Normal movement and collision checks take over from the next step.

## Yield to opposing traffic before turning left

Cars turning left check the reverse queue of the exit directly ahead. This applies at stop signs, on through streets and on a permissive green. A separate 5.5 s threshold to the intersection center is informed by [FHWA Case F](https://www.fhwa.dot.gov/publications/research/safety/ihsdm/02045/3.cfm). It is a proxy for available time to cross one opposing lane. Opposed left turns retain the existing reservation order so neither waits forever for the other.

When two 50 ms city ticks use a single driver pose, `driverMotion` preserves the measured velocity across the second tick. New samples use the elapsed time since the last movement. Stops, relocating the car and losing the driver clear the estimate. The opposing lane remains protected until the rear of the vehicle is clear.

## Connect the airfield edges to Airport Road and Birch Lane

`aviation/fieldEdges.ts` adds sidewalk slabs, light poles, reflectors, directional boards, chain link and an overlook with seating. The two 2.2 m sidewalks follow the long airport frontages. The field side of each walkway has its own strip for posts and signs. The main entrance remains open for vehicles and pedestrians, and paths from the taxi rank and terminal extend to the apron. The fence has a physical collision span at street level and lets headlights shine through. Airfield geometry, taxi lines, terrain and aircraft paths stay independent. Reference material includes the [FAA wildlife fencing advisory](https://www.faa.gov/sites/faa.gov/files/airports/airport_safety/wildlife/resources/part-139-cert-alert-16-03.pdf#page=2) and [FHWA pedestrian facilities guide](https://highways.dot.gov/sites/fhwa.dot.gov/files/FHWA-RD-01-102.pdf#page=50). The airport remains open for exploration.

## Switch the high beams and bumper fog lights

The instrument strip toggles the high beams by touch or L. The Driving controls menu offers Auto, Low beams, High beams and a separate fog switch on the Integra and Sierra. Dipping restores the previous selection. Auto restores the ambient light sensor and clears the fog switch. The [Integra switches](https://techinfo.honda.com/rjanisis/pubs/OM/AH/B3S52525IOM/enu/details/131236047-246542.html) and [fog lamp instructions](https://techinfo.honda.com/rjanisis/pubs/OM/AH/B3S52525IOM/enu/details/131236047-7048.html) informed the low beam interlock. The [Sierra manual](https://contentdelivery.ext.gm.com/content/dam/cope/en_us/public/pdf_assets/active/owners_manuals_browse/24_GMC_Sierra_Sierra_Denali_OM_en_US_U_85516381C_2025JUN26_3P.pdf#page=150) informed the return after dipping. The Sierra uses engine running as its ignition proxy.

Each high beam retains the low pattern close to the car and adds a narrower lobe near the horizon. The fog pair shares a wide, low pattern with a 17 m range and uses independent positions at 0.276 m above ground on the Integra and 0.538 m on the Sierra. Front optics, road illumination and rain glints follow the same switch. The Integra batches the running strips, eight projectors and two lower lamps in one mesh. Their color ranges update only when a lamp level changes.

The [IIHS Integra measurements](https://www.iihs.org/ratings/vehicle/acura/integra-4-door-hatchback/2025#headlights) put the straightaway low beam at 82.6 m along the right edge and 48.6 m along the left. The high beam reaches 163.2 m and 156.7 m respectively. [IIHS uses a 5 lux threshold above the road](https://www.iihs.org/ratings/about-our-tests/headlights). These measurements informed the asymmetry and reach. The [GMC brochure, page 6](https://www.gmc.com/content/dam/gmc/na/us/english/index/about/download-brochures/2024-models/new/GMTR23CT300-2024-SIERRA-LD-FO_041924_FINAL.pdf#page=6) identifies the dual projectors on the Sierra. The truck's reach is an estimate.

The renderer fades a projector to zero at its range. The Integra's low and high limits are 100 and 192 m, the Sierra's are 94 and 176 m, and the remaining fleet retains 49 and 104 m. A wall can shorten either lamp independently. The low and high patterns each use a shared 128 × 384 map. Three rows now cover roughly a one percent change in slope near the horizon. The dipped cutoff rises in two stages toward the shoulder. The opposite side retains a one percent dip.

### Pavement and gravel in the headlights

At a shallow angle, an ordinary diffuse surface can go almost black while the lane lines still shine. The shader approximates light returning from exposed aggregate. Each mapped headlamp contributes its colour after the beam pattern, distance falloff and any receiver depth test. The contribution fades to zero as the ray grazes a crest and diminishes when viewed from far off the lamp axis. The asphalt uses its filtered stone colour after rain and wear. The farm uses the gravel coverage mask, so the effect stops at the grass and water. The reflected image in the wet wheel tracks is calculated separately.

The [FHWA review of wet pavement markings](https://highways.dot.gov/safety/other/visibility/synthesis-pavement-marking-research/chapter-5-wet-pavement-marking) describes why wet paint can lose contrast. Paint and raised reflectors keep their own narrower response. Road signs, rear lights, sunlight and the tractor's local light pools use their existing paths.

## Keep headlight spill beside a parked taxi

The ground material compares the depth of road fragments with the first vehicle reached by each headlight, following the depth comparison in [GPU Gems, chapter 11](https://developer.nvidia.com/gpugems/gpugems/part-ii-lighting-and-shadows/chapter-11-shadow-map-antialiasing). A 256 × 1 texture records horizontal distance in eighths of a metre along the beam axis for each angular sample. The four channels serve the two upper lights and the optional fog lights. The fleet projects vehicle footprints before camera culling. Bodies on other decks are excluded. A short fade from 18 to 26 m limits the transition as traffic approaches. Only the direct contribution of the obstructed light fades on pavement. The adjacent beam, street lighting and illuminated taxi body remain visible.

## Fit the Sierra with a 5.3 L V8 and rebuild the Integra engine sound

The Sierra 1500 defaults to the [5.3 L L84](https://www.gmc.com/byo-vc/client/en/US/gmc-fr/sierra/2024/sierra_1500/trim/engine/Elevation/L84/MHT). The [GM specifications](https://media.gm.com/content/dam/Media/images/US/Vehicles/GMC/Sierra/2024/2024-GMC-Sierra-1500.pdf) anchor displacement, torque and power. The [L84 firing order](https://gmauthority.com/blog/gm/gm-engines/l84/) sets the phases at four shared crankpins. The banks sit 45 degrees either side of vertical with a half-speed cam and 16 pushrod-operated valves. The V8 uses [ten automatic ratios](https://gmauthority.com/blog/gm/gm-transmissions/10lxx/10l80/) and a 3.23 final drive. With the truck stationary and switched off, select the original turbo four in the simulator panels or open `?vehicle=sierra&engine=2.7`. The [Integra](https://acuranews.com/en-US/releases/release-70527d767f112a34ec2e42bfb502df2b-2025-acura-integra-specifications-features) retains its 1.5 L turbo, CVT and manual option.

`engineVoice.ts` installs the sample renderer from `engineAcoustics.ts` in an AudioWorklet. A ScriptProcessor fallback uses the same renderer. The engine clock provides load, RPM, starting stage, fuel cut and boost. Each combustion event charges a manifold. The V8 divides pulses between two unequal branches before the collector. The four-cylinder model uses a separate intake, turbo spool and pressure relief. Cabin and engine views filter the output. There are no packaged engine recordings. `scripts/check-engine-pull.py` captures the worklet controls during a stepped drive and replays the processor at 48 kHz for repeatable comparisons.

## Use Acura Step Shift under load and keep overrun audible

Acura documents [full-throttle Step Shift and automatic downshift control](https://hondanews.com/en-US/releases/release-5d911be38cf30e49d54f6cb45202df3b-2023-acura-integra-press-kit) in the Integra press kit. The simulated CVT holds a pulley ratio at high demand and changes the ratio near the [6,000 rpm power peak](https://acuranews.com/en-US/releases/release-70527d767f112a34ec2e42bfb502df2b-2025-acura-integra-specifications-features). Wheel speed drives the secondary pulley. A short reduction in torque follows the belt movement. The converter progressively locks at road speed. Lifting the pedal restores continuous ratio control, and braking raises the speed target. The manual gearbox and hybrid calibrations are independent.

The reference engines now prime with a stationary crank, spin on the starter and flare under their own torque. The starting response is independent of the neutral coasting slider. The sample renderer models the pinion release, fan spin-down and pumping during fuel cut. The playback check uses a straight section of runway 36 in the simulation and rejects obstructed runs. The older city test could encounter traffic before reaching the brake marker.

## Return headlight beams from lane paint and road markers

The asphalt atlas and the shader use the same local and median offsets. The shader estimates how much of the camera pixel the narrow paint and lenses cover. Each mapped lamp contributes light after its own vehicle obstruction test. The response falls off as the camera moves away from the beam axis. Rain reduces the return from the stripes, while the amber and white markers retain stronger contrast. Their colors and placement follow the guidance for supplemental raised pavement markers in [MUTCD Part 3](https://mutcd.fhwa.dot.gov/pdfs/11th_Edition/mutcd11thedition.pdf#page=611). The simulated spacing is eight metres.

Open `?city&vehicle=integra&time=night&weather=rain` to try a wet night drive. Only valid time and weather names in a city link override the saved settings. A manual selection releases its own override and preserves the other parameters. The link leaves stored preferences unchanged until a selection is made.

## Give the player audible tire contact on pavement and gravel

`tireSound` connects two independent, speed-dependent noise streams to the street mixer. Tire radius sets the cavity resonance. Load transfer changes the stereo balance, while slip, brake effort, damper travel and surface moisture shape the scrub, impact and spray sound. The gravel trail adds a stereo pattern of short stone strikes. Closed cabins filter airborne hiss more strongly than low-frequency vibration. Walking or stopping fades the wheel signal. The existing audio controls govern both sources.

The split between rolling noise and water displacement draws on [tire and pavement noise research](https://library.ctr.utexas.edu/ctr-publications/0-6819-1.pdf#page=27) and [wet and dry friction course measurements](https://www.nzta.govt.nz/assets/resources/research/reports/120/120-Friction-course-comparisons-of-20-and-14-mm-mixes.pdf#page=28). Gains and filter settings are estimates for the simulator.

## Time the intake and exhaust pulses for the Integra and Sierra

The sample renderer stores the pressure of each firing. As crank angle advances it releases that cylinder into its own exhaust branch and excites the inlet separately. The [L15CA four-into-two manifold](https://acuranews.com/en-US/releases/release-0d5860f808ceb9825e662cfd5a076ff9-acura-15-liter-turbo-engine) sends cylinders 1 and 4 into one outlet and 2 and 3 into another. The turbine damps the combined pulse. A recirculation valve releases stored charge on lift. The Sierra computes the gap since the last event on each bank. The 90°, 180° and 270° gaps change residual pressure and the low-speed outlet sound. This produces [half-order components in the exhaust](https://www.theautopian.com/why-does-a-v8-sound-different-than-a-v6-a-deep-dive-into-the-science-behind-engine-sounds/). Starter pitch follows the crank through successive compression strokes.

For listening context we used a [Silverado 5.3 start and idle](https://freesound.org/people/Therancher01/sounds/610776/) and a [2012 Civic start and rev](https://freesound.org/people/thepodcastdoctor/sounds/487553/). All game audio in these comparisons comes from procedural synthesis. No samples from the reference recordings are in the game.

## Follow the engine from the cabin onto the sidewalk

The final camera and vehicle rig determine the listener position. Chase and driver views keep the engine centered. On foot, the component of the vehicle direction along the camera’s right axis drives a [StereoPannerNode](https://webaudio.github.io/web-audio-api/#StereoPannerNode). Gain falls with inverse distance past 2.25 m and fades to silence from 54 to 72 m. [AudioParam.setTargetAtTime](https://developer.mozilla.org/en-US/docs/Web/API/AudioParam/setTargetAtTime) smooths pan and gain. The renderer also blends cabin filtering and engine-bay detail on the sample clock, reaching 95% of a new setting in about 66 ms. Both the worklet and fallback use the same blend.

The Integra passes the fraction of actual moonroof travel to the engine and tire mixers. This progressively admits airborne tire noise, wind, spray and engine sound. The cabin still provides some insulation with the roof open.

## Left turns in a painted median

A lane qualifies when it has a wide median, a signal at the end and enough approach length for a separate queue. Market Street keeps the median clear for rail columns. The [FHWA intersection guide](https://highways.fhwa.dot.gov/sites/fhwa.dot.gov/files/2022-06/fhwasa13027.pdf#page=268) informed the split between taper and storage. The markings follow the examples in [MUTCD Part 3, Figures 3B-21 and 3B-22](https://mutcd.fhwa.dot.gov/pdfs/11th_Edition/part3.pdf#page=44). Most approaches have a 32 m taper and 24 m of storage. The two ends of a 110 m downtown block share 84.6 m between stop bars. On Grand and Ferry each end gets a 41 m pocket, leaving 2.6 m of neutral median. The same texture coordinates map the 32 to 24 proportions onto 23.43 m of taper and 17.57 m of storage. That holds an 8 m bus, 1.75 m of space and a 6.18 m van. The dimensions are simulation choices.

Short pockets and bus turns use the peak curvature of the taper to start braking before entry. The minimum radius of the cubic is the square of the taper length divided by six times the lateral offset. Buses target at most 1.85 m/s² of lateral acceleration and other drivers target 2.5 m/s² on the short taper, scaled by tire grip. The steering, indicator, cyclist's shoulder check, map and queue split use the same pocket dimensions.

A cubic curve brings a left-turning vehicle onto the road axis with zero lateral slope at both ends. Steering, position and the next turn on the map use that curve. Wheel travel is projected onto the street axis for simulation. Route lengths include the extra travel across the taper. A vehicle commits before entering the taper so dispatch cannot make it jump sideways across a solid line.

Each approach keeps a shared queue up to the split. A vehicle can pass a waiting driver in the other lane once that driver's rear clears the taper. Opposing through traffic has priority on green, even on the first tick before it accelerates. Both signal faces use the same phase and pedestrian hold. The wet road renderer projects the active lens at its actual position and height.

Driveway clearance uses the vehicle rig's contact offsets and radius. The traffic check projects that span onto the following driver's path. A walker checks the nearest point along the span, allowing passage in front of a stopped pickup while its bed still occupies the lane behind it.

## Ridge Highway lanes, wet reflections and tire sound

At the city boundary a 92 m taper carries Library Street's median and 3.35 m lanes into a double yellow centerline and 3.66 m travel lanes. The [FHWA Lake Lowell corridor study](https://highways.dot.gov/media/46266#page=127) informed the lane width. The [FHWA rumble strip guide](https://highways.dot.gov/sites/fhwa.dot.gov/files/2022-06/fhwasa16115.pdf#page=36) informed the 0.3048 m spacing. The local taper length, strip offset and extent fit this simulated route.

The terrain shader reads two distances from the paved strip's UVs. The across-road distance projects lateral offset onto the centerline normal. The longitudinal distance accumulates the surveyed lengths, including grade. The shader draws the paint, wheel paths, reflectors and milled slots in the asphalt pass. Headlamp returns use the same occlusion as city streets. On the ridge the wet pass interpolates both eye height and streak vertices against the same four-metre survey as the paved surface. A 69-row window covers the 118 m light radius, the longest half-streak and the row offset. Its heights update on a change of station. Each streak uses eight segments along the viewing direction. Level streets select the two outer triangles in the same index buffer.

The ground under Port Alder extends 100 km inland for flights. A single indexed mesh splits it every 512 m near town to avoid clipping very long triangles over the road at a shallow camera angle. The shoreline, river, runway and public ramp edges supply extra grid lines. Each cell inside an opening is omitted. All remaining vertices retain the field texture coordinates (x, −z).

From station Z 2120 to 4410 each of the four tires samples a 305 mm strip centered 410 mm beyond the white line. Average overlap per side sets the volume and stereo balance. Speed projected along the road divided by slot spacing sets the impact rate. The first audible contact creates the impact buffer. The strip feeds the tire mixer, so the cabin filter and street volume also apply. Run `python scripts/check-tire-sound.py` for isolated stereo passes with both reference vehicles.

## Dashboard navigation in the mountains

The in-car map uses a heading-up projection, like the [Sierra navigation orientation described in the owner's manual](https://www.gmc.com/ownercenter/content/dam/gmownercenter/gmna/dynamic/manuals/2021/gmc/sierra-1500/2021-gmc-sierra-1500-owners-manual.pdf#page=172). It draws a 2D view at 1.63 pixels per metre. The base map stays under the destination line. Street names and turns have priority over the road number, elevation and grade. Reversing, selecting the radio and using the clear camera retain their existing display modes.

`ridgeMap` samples the same alignment as the terrain mesh. The estate plots, villa garage and Lake Alder waterline come from their world coordinates. The lake outline samples both banks at ten-metre intervals and is cached on first use. The road beyond Cedar Pass uses cumulative distance along the bends to keep gravel dashes fixed during motion. Names remain upright and leave room for the vehicle arrow and route endpoint.

`ridgeReading` compares surveyed elevations five metres either side of the driver, clipped to the road ends. It divides rise by plan distance and projects the slope onto vehicle heading. Opposite headings give opposite grade signs. The reading disappears off road.

## Carry each cylinder pulse to its collector

The [Acura 1.5 L turbo description](https://acuranews.com/en-US/releases/release-0d5860f808ceb9825e662cfd5a076ff9-acura-15-liter-turbo-engine) describes the two paths through the head. The [Integra press kit](https://hondanews.com/en-US/releases/release-5d911be38cf30e49d54f6cb45202df3b-2023-acura-integra-press-kit) describes the coil exhaust and sound at high load. A short reflected path after the turbine models the coil. Inlet noise depends on valve opening, load and engine speed. Valve noise recedes at idle. The starter follows crank speed through compression and coasts briefly after ignition.

In the Sierra V8, gas flows from both cylinder banks toward the muffler. Adding their pressure preserves the main firing tone. Subtracting a portion of the opposite branch preserves the uneven bank pulses at the crossover. This separation follows the distinction between firing and sub-firing orders in [SAE 2003-01-1645](https://saemobilus.sae.org/papers/exhaust-system-design-sound-quality-2003-01-1645).

The processor queues blowdown events in a fixed ring. Each cylinder contributes its own delay based on estimated effective length and 515 m/s hot-gas propagation speed. These delays are shorter than the interval between successive firings throughout the supported rev range. Stationary acoustic modes share one band-pass routine with independent delay states. The worklet and fallback use the same code.

## Listen to the parked car from the street

[Mike Caviezel's account of engine recording](https://www.boomlibrary.com/blog/the-car-engine-sound-primer-mike-caviezel/) describes separate engine and exhaust microphones. The simulator separates the generated pressures at those positions. The transformed center of the engine block follows the engine mount, including the transverse installation. The exhaust uses the same outlets as the condensation particles. One motion of the Integra hood drives both its visible hinge and the engine-bay sound.

For each position, the final camera's right axis sets stereo balance. The nearer ear gets the distance gain. The farther ear gets the corresponding equal-power ratio. The two outlets share the rear signal equally. The scene only sends a new event after the quantized gains or view change. The worklet and script processor smooth the gains on the audio clock. The exhaust passes through its own DC and high-frequency filters. Subtracting that result from the exterior mix yields the front signal. Both ears share one gain envelope. Once centered, the processor copies the original mono result to both channels.

`check-engine-walk.py` renders a level half-ellipse around a stationary engine at 675 or 775 rpm. From the passenger side the exhaust is to the left and the engine to the right. `check-engine-listener.py` drives the live scene from the street to the seat, checks each gain on the worklet and operates the Integra hood and roof.

## Share wall and shutter clearance between light and sound

On foot, the camera checks the direct path to the engine and both exhaust outlets against the city's existing 100 m cells. A separate obstruction weight in each ear keeps an exposed tip audible when the other one passes behind a corner. The model follows the direct-path and frequency-dependent transmission concepts described in [Steam Audio's occlusion documentation](https://valvesoftware.github.io/steam-audio/doc/unreal/occlusion-settings.html). The blocked signal passes through an estimated 530 Hz low-pass at 0.32 gain. The original envelope still drives both ears. A moving edge fades between direct and filtered signals on the audio clock.

Residential shutters report the bottom edge of the moving panels to the same grid. For each section following the bend, the vertical projection is its height times the cosine of the bend angle. The seal rises by the lost projection plus the height of the sections already overhead. This uses the same eased travel as the visible panels. The safety beam and vehicle contact still require full clearance. A headlight or fog light against a close wall uses 10.5% of the intercepted distance for its range fade, capped at 55 cm. Rear lamp falloff is unchanged.

## Alder Market on Library Street

The market uses the same five wall footprints for the rendered shell and the obstacle index. `marketWalls` merges the boxes in world coordinates so the city shade sampler and headlamps reach the same surfaces. The masonry texture repeats every 3.2512 m. Its 8 × 16 inch nominal module includes the mortar joint, following the [Concrete Masonry & Hardscapes Association dimensional guide](https://www.cmha.org/resource/cmu-tec-001/). Coordinates are measured from the storefront and ground level to keep the courses aligned through the entrance returns.

The lettering atlas includes four shelf patterns. Cooler uprights, shelves and handles sit in front of the product strips, with collision extending to the handles. Local scenery batches carry the checkout hardware, exterior service equipment, downspouts and hooded lights. The store has a clear centre aisle and an open entrance.

The rain shader tests drop positions against the roof footprints and heights in `fuel.ts`. This preserves the view of rainfall outside from either side of the threshold and keeps the open path between the two roofs exposed. The street audio mixer fades its rain bed over the outer metre of each roof. The storefront walls also filter passing traffic. Neither shelter changes the weather clock, pavement wetness or wheel grip.

## Getting out at a pump

The same `pumpBeside` predicate identifies a refuelling stop and chooses a local exit before the general sidewalk search. `frontDoorExit` rotates each candidate into world space using the vehicle heading and the front handle position. It tries the driver side first, then the passenger side. Each candidate needs room for the door arc, the pedestrian and the path from the sill. A blocked pair leaves the player in the car.

On foot the inspection range uses the height difference between the car and pedestrian. This keeps a handle reachable across the 18 mm paving step and excludes a car on another floor. Door prompts use the selected vehicle name.

## Light at the pump and inside the car

Alder Fuel's roof and the physical vehicle materials share the positions, dimensions and spacing of 20 recessed panels. The material locates the closest lens to a reflected view ray where it meets the ceiling. Rough surfaces spread the highlight. A separate, broader term lights the upward-facing surfaces and approximates light returning from the paving. The blend fades across the roof perimeter. The [Lithonia RCNY canopy fixture](https://lithonia.acuitybrands.com/products/detail/2124962/lithonia-lighting/rcny-led-canopy/recessed-canopy-led-luminaire) informed the broad lens treatment. This is a visual estimate of illumination.

On the Integra and Sierra a door opens the circuit for the pair of map lights and the rear diffuser anywhere in the city. The cabin calculation follows body roll and pitch, converts both models to metres above the road and falls off inside the pillars. Opening a hood alone leaves the lamps off. Closing the door with ignition off allows a delay before fading. Starting the engine with doors closed shortens the fade. The [Integra manual](https://techinfo.honda.com/rjanisis/pubs/om/ah/b3s52525iom/enu/details/131236047-38871.html) describes a roughly 30-second hold. The [Sierra manual, interior lighting](https://contentdelivery.ext.gm.com/content/dam/cope/en_us/public/pdf_assets/active/owners_manuals_browse/24_GMC_Sierra_Sierra_Denali_OM_en_US_U_85516381C_2025JUN26_3P.pdf#page=153) describes door activation. The truck uses an estimated 18-second hold.

## Contact with the road

The street lighting atlas adds light to concrete and wet asphalt even in areas shielded from the sun. The player's car now blocks some of that light. Following the [ambient occlusion principle](https://learnopengl.com/Advanced-Lighting/SSAO), surfaces closest to the pavement darken a smaller, denser patch. A single depth-tested transparent quad combines a rounded underbody, four tyre patches sized from the rolling radius and a soft strip along the animated door. The front and rear track and wheelbase come from the road layout. Both reference vehicles reuse the same real door pivots and spans as walk-up interaction.

The four undamped contact samples in `terrainRide` give the elevation beneath the axle midpoint, longitudinal and transverse gradients, and residual error at a corner. Subtracting the sprung height keeps the quad fixed to the road through suspension travel. The material fades between 12 and 58 mm of error on twisted ground. The quad moves with the vehicle on its current parking level. It is hidden outside driving and walkaround, in cutaway and with the shell off. It does not participate in hit testing.

## Streetlights on the player car

The lamp heads on the urban blocks and airport roads supply their own coordinates to the wet-road pass and vehicle materials. The fixture direction points into the street. The city groups the lenses into 32 m cells at build time. A query at the axle midpoint visits a single cell, applies an elongated road footprint with a shorter throw behind the pole and checks the rays from each head to the front, roof and rear. The ray test is the same one used for headlamps and building clearance. The shader interpolates the three samples along the wheelbase and softens the highlight according to surface roughness. The day, weather and dusk controls use the existing lamp level. The aircraft scene needs no additional index.

The [Holophane Autobahn options](https://img.acuitybrands.com/public-assets/catalog/122047/atb2_.pdf#page=2) include a Type II roadway distribution and 3000 K LED. The [FHWA roadway lighting workshop](https://safety.fhwa.dot.gov/roadway_dept/night_visib/roadway_lighting_workshop/Module1Workbook.pdf) describes visibility and uniformity along the street. These informed the warm colour and falloff. The 29 m longitudinal and 15 m transverse limits are visual estimates for Port Alder’s block spacing.

## Entering Alder Market

Two leaves slide behind the fixed sidelights. Each moves 973 mm, clearing the existing 1.89 m opening between the mullions. The frame and glass transforms and the collision test share the same travel distance. A player can walk through the opening as soon as the remaining clearance fits their radius. Two fixed plinths guard the pockets. The moving panels share one instanced frame mesh, and the two moving panes and sixteen fixed panes share a second mesh with the shop glass material.

The [AAADM daily safety check](https://www.aaadm.com/daily-safety-check/index.html) describes testing the approach from both sides and waiting motionless in the opening. The [record system 20 operator manual](https://www.recorddoors.com/master-blueprint/fr/downloads/english/sliding-doors/standard-sliding-doors/record-sta-20-sliding-door/user-manual/BAL_SYS20_EN_2V7_REC_102-020110469.pdf#page=12) informed the 0.7 m/s opening speed. Port Alder uses an estimated 0.43 m/s closing speed and 2.4 s delay after the last detection. The sensor reaches 3.36 m to either side of the doorway with wider coverage across the threshold. The ramped motion reverses on renewed presence.

## Sound through the market entrance

The audio graph reads the travel fraction and signed speed from the same door state as the glass. The [ASSA ABLOY SL500 user manual](https://www.assaabloyentrance.com/in/en/product-assets/automatic-doors/sl500/user-manual/user_manual_assa_abloy_sl500_en_in.pdf#page=10) describes a geared motor, toothed belt and carriage wheels on a sliding track. For Port Alder an estimated 5 mm belt pitch places the tooth rate at 140 Hz when opening and 86 Hz when closing. Roller noise follows the position and speed of the leaves. The seals tap only on reaching the closed stop from a closing stroke.

The [True GDM-49 specification](https://www.truemfg.com/wp-content/uploads/true-media/spec-sheets/GDM-49.pdf#page=2) describes fan-driven evaporator airflow. Ten cabinet positions contribute to one stereo fan signal. Outside, the fan source shifts to the opening. Inside, the audible fraction of street noise follows the opening area and falls with distance along and across the aisle. The levels and filter responses are estimates.

## From the refrigerator to the cup holder

Each open cold case has three columns, eight shelves and seven cans across each column. The three flavours share a label sheet. The can profile follows the nominal 12 oz dimensions in [Ball’s standard can drawing](https://www.craftbevwarehouse.com/assets/Uploads/Products/Documents/Ball-12oz-std-can-specs.pdf#page=1). A purchase uses the existing takeaway holder and stationary drink control. The more detailed carried can adds a tab, lid and scored opening.

The player aims at a column from within 1.45 m. Market selection owns one shelf slot. Changing products restores the previous slot. The centre can on the sixth shelf leaves the display until returned or restocked. Either checkout can read it from the customer side. The can moves to the plate in 240 ms. One short beep and a green indicator confirm the read, following the successful decode feedback described in the [Zebra MX101 guide](https://www.zebra.com/content/dam/support-dam/en/documentation/unrestricted/guide/product/mx101-prg-en.pdf#page=23). A second action pays the displayed price. Walking away from the scanner retrieves the unpaid can and clears that register. Leaving the shop before payment puts the item back.

## Daylight inside the reference cars

City lighting supplies a daylight weight derived from the same weather and time interpolation as the streetlamps. The covered ramp fades it to zero and the pump canopy shades the car as it crosses the roof edge. In the driving scene the fourth channel of the existing vehicle light uniform carries this weight for materials from Interior and the four independent door cards.

The fragment shader evaluates broad areas of sky in the body frame. The windscreen contribution falls away behind the front seats. The side windows contribute on both sides and brighter reflections follow the view across rounded surfaces. The roof, pillars and floor bound the effect even for materials the Sierra also uses outside. The ordinary night, courtesy and service lighting remain independent.

The dark end of [Khronos PBR Neutral](https://github.com/KhronosGroup/ToneMapping/blob/main/PBR_Neutral/pbrNeutral.glsl) compresses the original low values in the cabin. The correction acts on indirect light before tone mapping. It leaves scene exposure, street illumination and the instrument textures alone.

## Centre console geometry and drink motion

The Integra has two openings in line behind the selector. The Sierra positions them across the console. Both decks use the same code for the outer trim, upper plate, tapered rubber liners, four fins per well and raised rings. Each plate has two holes through its thickness. Rigid parts join the existing interior material batches. The fleet viewer loads the detailed exported models. Traffic uses its existing separate low-detail meshes.

The deck definitions use each vehicle’s own coordinates. The floor sits 52 mm below the plate in both models. A drink rests on that floor. When the player takes a sip the container rises vertically by 66 mm in the car’s frame before it moves towards the camera. The existing stopped-speed condition still applies.

The [2025 Integra owner’s manual](https://techinfo.honda.com/rjanisis/pubs/OM/AH/B3S52525IOM/enu/details/131236047-7768.html) and [GMC Sierra interior guide](https://www.gmc.com/content/dam/gmc/na/us/english/index/about/download-brochures/2022-models/02-pdf/GMTR22CT100FO_MY22_GMC%20SIERRALD_080822.pdf#page=3) provide layout references. The 88 mm openings and depth are simulator dimensions chosen to accommodate the tapered cups and 66 mm cans.

## Water at Alder Fuel

The [Seattle fueling station guidance](https://www.seattle.gov/documents/Departments/SDCI/Codes/ClarificationSheetAttachment2.pdf#page=4) informed the change from asphalt to an isolated concrete pad. The two grated channels, 4 by 3.7 m joint spacing and tread wear are drawn on a single slab in city metres. Its top is still 18 mm above datum. Existing lane paint, beam occlusion and wheel height probes keep the same coordinates.

The pump canopy and market overhang define both the CPU and shader exposure functions in `weather/shelter.ts`. Falling rain stops at the roof line. Surface wetness fades over an estimated 2.8 m under the canopy and 1.1 m at the storefront. The average at the four wheel positions scales road grip and wet contact noise. Spray follows each trailing tyre, including the front tyres when backing up. A filament of reflected light samples the ground it touches, so overhead lamps still appear in the open approach. The active car masks elevated sources with a soft ellipsoid centred between its lamp positions.

## Crossing the drains and joints

The pad shader and contact test share the dimensions in `fuelPad`. The active vehicle sweeps its four wheel centres between simulation updates near Alder Fuel. Each path checks the five internal cuts per axis and both lips of the two slotted channels. Oblique approaches split the left and right impacts. Crossing slowly or along a cut reduces the normal speed. The crossing fraction orders hits within the audio update. A stationary wheel, initial placement or fast travel produces no repeated strikes.

The [FHWA guidance on concrete pavement joints](https://www.fhwa.dot.gov/pavement/ta504030.pdf#page=8) discusses the relationship between joint spacing, noise and ride. The simulated frequencies, decay and sound levels are estimates. A tyre cavity resonance falls with radius. The steel lip adds a short ring independent of wheel size. Stereo placement follows the wheel side. Both sounds go through the existing cabin filter and respond to the same volume and mute controls as tyre spray. A blend by the number of wheels over concrete adjusts the rolling noise.

## Wet prints and walking across the forecourt

The active car’s four wheel positions feed both the audio and the water trail. The [NIST definition of a transfer impression](https://www.nist.gov/glossary-term/33936) describes the acquisition and deposition that the renderer approximates. The Integra’s contact band uses the four longitudinal channels from its [235/40 R18 wheel](https://www.acura.com/-/media/Files/Vehicles/INTEGRA/2025/Acura_2025_Integra_Fact_Sheet.pdf#page=10). The Sierra pattern uses the four rows and 72 groups of blocks on its model. The geometric half widths used for the contact bands are 95 mm and 114 mm. The two patterns extend to other cars by rolling radius.

Water comes from the road exposure at each wheel. Rotation reduces it over an estimated 11 wheel radii and standing dissipates it with a 12 second time constant. Transfer is strongest where the tyre is still wet and the pad is dry. `weather/tracks.ts` preserves the four paths in a bounded set of instanced strips, in local metres above the concrete and below lane paint. Each strip fades between 4 and 24 seconds of city time. A discontinuous position never draws a connecting segment.

The apron rectangle comes from the station block. It controls both the slab and the search for a safe spot near a front door. The dispenser range and angle test in `pumpBeside` still controls the fuel hose. A driver who stops between the islands can inspect fresh tyre paths on foot without moving to the street.

## Reflected canopy panels

The [FHWA roadway lighting workshop](https://safety.fhwa.dot.gov/roadway_dept/night_visib/roadway_lighting_workshop/Module3Workbook.pdf#page=15) describes the mix of diffuse and specular reflection on pavement. The pump lane keeps its broad baked illumination. In rain, each rectangular diffuser projects a separate image toward the camera. The ground intersection lies a fraction of the way from the source to the observer given by source height divided by the sum of both heights. The apparent footprint of the panel on the ground scales by the complementary fraction. A small roughness term spreads the reflection along the viewing direction.

The existing four-component instance attribute stores the diffuser half extents and a zero width for panels. Other lamps retain their facing direction and positive streak width. The panel contribution fades in opacity at grazing angles. At wet points past the shop front, a ray from the panel to the point tests the end of the building. This keeps reflected light beside the masonry while the wall hides most of the contribution in its shadow.

## Stop lamps

The high lamp and the extra red segments share a brake-only material on each reference car. Automatic running lights follow ambient darkness. Braking also brightens the outer guides. The hatch carries the Integra strip, while the Sierra cab carries eight red sections between clear inserts. The [high mounted stop lamp requirement in FMVSS 108, Table I-a](https://www.law.cornell.edu/cfr/text/49/571.108) informs the steady brake response. [GM’s combined stop and cargo assembly](https://parts.gmc.com/product/gm-genuine-parts-led-high-mount-stop-and-cargo-lamp-84699124) informs the layout.

Driving and flight use the same player lamp function. Traffic exports distinguish the high lamp with lens code 4, so a stopped car can signal without flashing that lamp. The Integra’s vertex-coloured headlamp rows retain their light assignment through export.

## Headlight shadows on the forecourt

A pole should hide the lamp only from points directly behind it. The [direct lighting visibility test in Physically Based Rendering](https://pbr-book.org/4ed/Light_Transport_I_Surface_Reflection/A_Simple_Path_Tracer) motivates testing the path from each surface to each lamp. For streets we approximate that test with an angular depth map. The first shared grid cell supplies each nearby footprint once. At the main and fog lamp heights the visible edges compete with traffic for the nearest depth in each of 256 directions. Four channels share one 1 KiB texture.

If a static object covers a projector axis, pavement can use up to 25 m of the headlight pattern or 17 m of the fog pattern around that obstruction. The shader preserves the pattern past the center ray’s far plane, applies the per-direction depth and then computes paint and reflector response. The center ray still limits other surfaces. Pump islands use a low concrete slab, four end posts, two dispenser bodies and two columns per row. Cabinet gaps transmit light above the base.

## Pedestrian priority at the fuel station

The regulatory sign uses the red triangle, curved arrow and walking silhouette of the [FHWA R1-5 layout](https://mutcd.fhwa.dot.gov/pdfs/11th_Editionr1/Chapter2br1.pdf#page=18). It faces exiting traffic beside the painted yield triangles. The two panels sample the same 192 × 192 region beside the pump numbers in the station atlas.

Each footing stands 10.62 m from the driveway center, outside the through path of a car passing the dispensers. A braced arm places the lens 4.603 m above the apron on the approaching driver’s side of the footpath. [FHWA crosswalk guidance](https://highways.dot.gov/safety/proven-safety-countermeasures/crosswalk-visibility-enhancements) motivated that placement. The baked light falls across the pedestrian route. The vehicle paint lighting and rain reflection use the lens position, with a shorter throw and dimmer return than the main street fixtures.

## Left turns after a driver starts moving

A turn can be reserved while an oncoming driver is stationary. Traffic now rechecks the approach until the turning car has too little space to brake. The car keeps its reservation while waiting, then finishes the same turn once the opposing lane clears. The stop position bounds the sideways sweep of the leading corner along the arc, leaving room for the approaching vehicle’s collision radius and 45 cm of clearance.

The 5.5 s gap for one opposing lane follows the [FHWA discussion of left turns from the major road](https://www.fhwa.dot.gov/publications/research/safety/humanfac/01103/ch1.cfm). The simulator projects up to 1.5 s of measured acceleration, then constant speed. A low pass filter and a 4 m/s² cap limit the effect of variable frame timing. Both traffic ticks in the same render frame see the same estimate.

## Posted speeds from Airport Road to the waterfront

Union Square and Library Street run at 25 mph from Airport Road to Marina Way and at 20 mph from there to Harbor Drive. Both connected sections of Harbor Drive use 20 mph. These are design choices for Port Alder informed by [Seattle’s speed limits](https://www.seattle.gov/transportation/projects-and-programs/safety-first/traffic-operations). The residential part of Library Street beyond the airfield keeps its own 25 mph signs.

A common lane table supplies the roadside panels, initial traffic speeds and cruising speeds. The change at Marina is 25 m beyond the intersection. The braking calculation follows the distance from the front bumper to the sign through the lane handoff. Drivers accelerate only after passing the higher limit on the return trip. Visibility reduces target speeds and wet pavement reduces deceleration. Bicycles and vehicles on an emergency response keep their existing speed logic. The player has full throttle authority.

Straight traffic with priority can reserve an open junction one metre before its braking distance, within the existing 3.2 s cross-traffic gap. Stop signs, traffic lights, turns, blocked exits and conflicting movements retain their checks. The 48 speed panels, T-junction arrows and station guides share a mesh and a 384 × 640 atlas. The fronts use the existing headlight return and occlusion calculation. The designs follow the [R2-1 layout](https://mutcd.fhwa.dot.gov/pdfs/11th_Editionr1/Chapter2br1.pdf) and [W1-7 size table and placement](https://mutcd.fhwa.dot.gov/pdfs/11th_Editionr1/Chapter2cr1.pdf). Each arrow stands on the far side of a T, in line with entering traffic.

The two pier junctions supply the axes for speed changes. Each limit takes effect at a right-hand panel 25 m after Marina Way, with reminder signs facing traffic leaving the signalized intersections. This placement follows the [FHWA guidance on speed limit signs](https://mutcd.fhwa.dot.gov/htm/2009r1r2r3/part2/part2b.htm#section2B13). The sign position, approach speed and braking target use the same distance.

## Library Street lamps and the Harbor Pier promenade

Twenty-six luminaires follow the connected blocks of Library Street. Each curb arm reaches out 3.64 m. Its lens supplies the pavement lighting, three vehicle sight lines and the reflection in rain. The vehicle lookup rotates its search cells, footprint and cutoff to follow the street axis. Shorter promenade and driveway fixtures use a smaller footprint.

The layout draws on [Seattle street and pedestrian lighting](https://streetsillustrated.seattle.gov/design-standards/lighting/) and [FHWA guidance on pedestrian contrast](https://highways.dot.gov/safety/proven-safety-countermeasures/crosswalk-visibility-enhancements). The last lamp on a block is upstream of the crossing and stands clear of the stop sign and curb ramp.

Two guardrail sections run 514 m in total, from the warehouse wharf to Harbor Pier and then to the river. Pickets follow the [Seattle pedestrian rail spacing reference](https://streetsillustrated.seattle.gov/design-standards/structures/). A repeated mask keeps the gaps legible up close and averages them at longer distances. Each section has a continuous collision surface along its cap. The pier entrance remains open. Lanterns fit between existing trees and bench feet reach the lower waterfront slab.

### Horn contacts and release

Road controls track the H key and horn button independently. A press between physics ticks survives for the next tick as a tap. The city owns one release handle per driver and uses the audio clock for the minimum strike and tail. Traffic uses timed pulses. Two oscillators share a distance filter and panner but have their own onset, tuning and decay. The audio context caches the harmonic waveforms and short contact samples.

### Guided jet controls

The 738 now mounts the same flap and trim switches in manual and guided flight. Both panels dispatch to the keyboard switch handler. Only a valid change hands the aircraft to the player at 1×. A passenger switches to the cockpit on handoff. Other camera choices survive a switch press. Opening Trim just expands the controls. The selected notch and measured flap travel remain independent.

### Westview Drive and Ridge Highway

Library Street crosses Westview as it becomes Highway 8. A pair of traffic lanes extends the grid to Cedar Pass. Both Westview approaches use the existing stop lines. The gap check includes moving traffic and the player, allowing for up to 1.5 s of initial acceleration. A driver turning left from Library rechecks the downhill gap after reserving the junction.

Lamps alternate down both stretches of Library Street. Two more arms face across Westview. All share the static ground shading, car light grid and rain pass. The forest-side landings have an open line to the benches. Moving a rock and shrub out of this space preserves the placement of the 5,250 trees.

The Westview approach and the two landings form their own set of instance batches. This keeps the visibility bounds of citywide objects, especially the sidewalk mesh, from reaching across the intersection when viewed toward the mountains. Distance limits and instance geometry stay the same.

### Braking on a slope

The drivetrain integrates one equivalent braked wheel with a slip curve and pressure feedback. The contact force budget already accounts for the incline, lateral acceleration and surface grip. The controller releases fluid pressure as slip approaches the peak and reapplies it as the wheel recovers. Below 3 m/s the blend returns to a static brake hold. The rear parking brake remains independent.

Wheel animation, transmission input speed and tire scrub follow the measured tread speed. The chassis, speedometer and collision checks follow ground speed. Each pressure release increments a counter that triggers the next valve sound. Spring pitch and steering reserve use longitudinal contact force after removing the effects of grade and air drag from the observed change in speed.

### Highway 8 signs and weather visibility

`city/highlands/warnings.ts` puts the crest, speed, junction, bend and pavement signs, the city emblem and the delineator patches in a single 512 × 512 atlas. Each 200 m section shares its existing scenery group. The supports belong to the roadside mesh and the panel normals follow the local highway tangent. Both these panels and the city route signs use `reflectiveSigns`. Its front faces return light from unobstructed lamps and its backs stay grey. The high beam distributes some light outside the central hotspot while keeping the existing dipped component.

`lighting.hazeDepth` uses the current exponential fog density in city metres. The static scenery pass tests the nearest corner of each tile along the forward viewing axis, with a separate test for a rear camera when active. The 2.65 optical depth threshold leaves less than 0.1% of the original colour. Clear skies, deferred viewpoints and orthographic cameras bypass this extra test. Collision, navigation and traffic remain independent of tile visibility.

### Combustion and torque readings

The engine publishes `firing` and `load` with crank angle and shaft speed. In gear, load is the positive torque sent to the converter or clutch divided by the engine’s rated peak. That input already includes boost response, transmission torque reduction and limiter effects. Free revs use the torque curve. The gauges show the corresponding N·m and mechanical hp at the current crank speed.

The pressure renderer smooths effective throttle and torque separately. The former governs inlet roar, pumping and turbo bypass. The latter drives cylinder charge, the pressure difference between the V8 banks and the four’s shared exhaust. Fuel cut suppresses combustion flashes and new vapor while leaving the crank, valve motion, existing puffs and compression noise in motion. Neutral and an open manual clutch prevent road speed alone from cutting fuel.

### Paths through Pine Hills

The residential builder detects a lot boundary along Library Street. Only blocks with a public greenway get an entrance. Both street names come from the avenue and street grid, and the two faces of each sign share one atlas and one indexed mesh. Timber, stone, roof tiles, flower beds and lanterns use the existing scenery batches. The lanterns contribute to light pools, the nearby vehicle light list and the rain pass.

The grass stops at the edges of each 2.54 m path. Each end rises from the 60 mm sidewalk to 154 mm over 2.35 m. The visible rotated slab and the height lookup use the same grade. The nearest evergreen moves inward if it would touch the roof. The move preserves the tree count and random sequence. The [FHWA pedestrian facilities guide](https://safety.fhwa.dot.gov/saferjourney1/library/pdf/pedfacguide.pdf#page=83) informed the lateral clearances. These are pedestrian walks.

The two yards facing Library Street at each entrance share their fence line with the existing collision boundary. Stone piers have their own footprints. The planting stops short of signalized corners. Fir crowns use seven tiers of branches, shaded below and turned up at the top, informed by [Oregon State's Douglas fir photographs](https://landscapeplants.oregonstate.edu/plants/pseudotsuga-menziesii). Lawn grain follows city coordinates across adjoining lots.

Each hydrant faces the road. The three outlets follow a [Mueller drawing](https://www.muellercompany.com/sites/muellercompany.com/files/uploads/media/fh-84_rev-l.pdf#page=1). Their 480 mm height follows the range in [Kettering's construction details](https://storage.googleapis.com/proudcity/ketteringoh/uploads/2020/01/KETTERING-STANDARD-CONSTRUCTION-DRAWINGS-January-2020.pdf#page=36). The two blue lenses share the road sign material. The six-inch offset from the median stripe follows [Riverside's marker guidance](https://www.rvcfire.org/pdf/fire-marshal/guideline-ofm/OFM-02%20-%20Private%20Fire%20Mains%202026.pdf?v=7669#page=15).

### Street level

The walking camera samples each slab. `atStreetLevel` accepts the road through the top of a footpath at 154 mm, including the sloped aprons. It excludes basements, pier decks and upper floors. Traffic, other walkers, crossing cues, outdoor rain, the Exchange Street viewfinder and street activities use this same range. Boarding checks use it again when the player acts. Station boundaries, vehicle doors and trip state still determine which actions are available.

Each junction keeps its offset and two vehicle phases. On green a through driver can request an open exit at braking distance, limited to two seconds of travel. Each reservation subtracts the space needed by drivers already heading for the same exit. The last rear bumper must have room to clear the far crosswalk by 56 cm. A pedestrian still on the stripes holds conflicting traffic on red.

The 57-second cycle allows seven seconds to start at second 35. Crossing 16 m at 3.5 ft/s takes just under 15 seconds. The flashing hand counts down the first 12 seconds of clearance. The steady hand covers the last three seconds. The player cue and the instanced signal faces share the same clock. Nearby walkers keep their individual sidewalk pace of 1.18 to 1.61 m/s. See [FHWA pedestrian timing and audible signals, parts 4I and 4K](https://mutcd.fhwa.dot.gov/pdfs/11th_Editionr1/part4r1.pdf) and [walking speed observations](https://www.fhwa.dot.gov/publications/research/safety/04091/02.cfm).

The walk sound uses one sample buffer per audio context, synthesized from an 880 Hz fundamental with two harmonics. The audio clock repeats it nine times per second during **Walk**. Each active update renews a 180 ms stop time to prevent a stalled renderer sustaining the signal. Leaving the corner or losing the walk indication fades the pulse and stops playback within 12 ms.

When a vehicle needs more time to clear, the pedestrian clock can start up to nine seconds late. The handoff rounds the delay up to a tenth so the invitation never starts before the far crossing clears. Both views keep the offset through the first vehicle green so a left turn gives the oncoming driver three seconds from the actual start of green. The local all-red period extends by the same amount into the next green. The pedestrian display, sound, movement and countdown use that clock. The vehicle and flight views exchange one byte per junction for the delay in tenths of a second and the occupied flag.

### Pine Avenue curb ramps

The residential builder shortens adjoining slabs at the 20 signals. A shared L-shaped corner supplies two perpendicular ramps, flared edges and a level turn. A 750 mm run rises 60 mm. Each ramp is 1.4 m wide. The two tactile strips are 610 mm deep and follow the slope. Dimensions draw on [U.S. Access Board sections R304 and R305](https://www.access-board.gov/prowag/technical.html).

The pavement sampler takes the higher of the running and lateral grades on each flare. They intersect along the same diagonal used for the mesh. The posts sit on the small square beside both ramps. A short upper bracket lets the overhead lenses stay over their existing lanes. People walking the crossing take the inside line. When there is room, someone leaving a car at a corner starts on the outer part of the landing.

### Left turns when the light changes

Traffic already checked the speed of an opposing driver and allowed stationary simulated queues to start. The first green now also accounts for a stationary player. For three seconds, left turns yield when the front of the player's vehicle faces the junction in the opposing lane and is within 4.5 m behind the bar or up to 3 m beyond it. The existing checks on speed, acceleration and remaining braking distance still apply. The interval uses the low end of the startup range in the [FHWA Traffic Detector Handbook](https://www.fhwa.dot.gov/publications/research/operations/its/06108/04.cfm).

Between seconds three and nine of green a stopped car or van can advance past the stripes and wait with its centre 5.15 m short of the junction centre. The front driver needs an open exit, a clear crossing and no approaching player. Opposing through traffic and right turns continue. Only one left turn per approach can wait inside. After the last conflict clears, the turn follows a quarter circle of radius 5.15 m plus the outgoing lane offset. Straight sections at both ends preserve position, heading and distance at the lane boundaries. An extra bit in the existing traffic packet distinguishes a waiting vehicle from a committed turn. The lights and wet reflections share any resulting red hold.

See the [FHWA guide to permissive left turns, section 4.3.1](https://ops.fhwa.dot.gov/publications/fhwahop08024/chapter4.htm) and the [SGI driver's handbook on waiting with wheels straight](https://sgi.sk.ca/documents/37148/138037/drivers_handbook.pdf/cdd760de-a90c-401e-9a5e-f2d60b4041e2#page=65). The distances and timing limits above are specific to the simulator.

### Opposing turn lanes

At 42 intersections, 44 pairs of opposing approaches have median pockets. Both axes qualify at Library Street where it crosses Grand Avenue and Ferry Boulevard. As the centre of a car passes the stop bar, its path shifts 55 cm left over 6.7 m. A cubic curve brings the wheels straight again 6 m before the junction centre. This separates the left turns while keeping the original queues, crosswalks and receiving lanes. Wheel travel includes the curve and the shorter straight exit. Each driver still yields to the opposing through lane and checks for room after the far crossing.

The outside corners of a 6.18 × 2.16 m van sweep a radius of roughly 10.26 m on the widest turn. The two arc centres are 21.17 m apart. The bus needs more space and keeps its own path and exclusive turn. For the first three seconds of green an opposing car in a paired turn lane waits for a longer-waiting bus with an open exit to make its request. Emergency vehicles retain priority.

Three 124 × 124 pixel patches in the existing 512 × 2048 asphalt texture carry the tire wear and white dotted lines for the two receiving lane offsets and the four-way pattern. The remaining quarter of the row supplies plain pavement. The 61 cm marks and 1.22 m gaps follow the [MUTCD guidance for line extensions](https://mutcd.fhwa.dot.gov/htm/2009r1r2r3/part3/part3b.htm#section3B08). The [FHWA intersection guide](https://highways.fhwa.dot.gov/sites/fhwa.dot.gov/files/2022-06/fhwasa13027.pdf#page=278) describes how markings can help opposing drivers follow separate paths. The offsets and waiting distances are simulator choices.

### Couriers and Route 7

Riders can move up from second three until second six of green. They stop 6 m before the centre, leaving 85 cm of straight travel to start pedalling before the curve. The hand signal follows the distance to the turn or bay entry, with a shoulder check before extension. The rider can signal again when stopped. The glove moves back to the rotating grip before the bend. The elbow bends down and out as the distance between the shoulder and glove changes. These gestures draw on the [Oregon Bicycle Manual](https://www.oregon.gov/odot/DMV/Pages/Online_Bicycle_Manual/Section_5.aspx).

The same frame and fork transforms place the two bicycle lights and their wet-pavement sources. The front lens turns with the fork. The rack light follows frame lean and gets brighter during braking. Each light faces away from the other, so a viewer in front of the bicycle sees the white reflection.

The 8 m bus can start pulling forward from second three until second five. It waits 4.2 m before the centre, keeping 30 cm between the back bumper and the near stripes. Its centre follows a 6.05 or 7.75 m radius through the turn. Route distance, door arrival estimates, wheel steering, following gaps and the oncoming player check use this path. Dry corner speeds target 1.85 m/s² of lateral acceleration. The dimensions and speed are simulation estimates. For scale, see [NACTO on transit turn radii](https://nacto.org/publication/transit-street-design-guide/intersections/transit-route-turns/turn-radii/) and the [8.7 m BYD midibus](https://bydeurope.com/pdp-bus-model-8-7).

Bit 20 of the sixth traffic value identifies a bus or bicycle waiting to turn. Lower bits retain the door timer, sprint or parcel delivery data. The receiver accepts a waiting flag only for a vehicle already admitted to a signalized left turn. A car still uses bit two.

### Passing on foot

On a sidewalk circuit a walker can spend part of a stride stepping sideways. Their distance around the block advances more slowly during that step. The walker checks for pavement, fixed objects, vehicles and nearby people. A pet stays on its established route with its owner. On a zebra crossing the available width narrows toward each ramp or signal mast. The traffic snapshot carries lateral positions during a pass and still accepts earlier snapshots.

At the intersection of two paths, the simulation estimates how far apart people will be when the player reaches the other path. A walker can slow down and follow behind the player. This distinction between turning and slowing draws on [Olivier and colleagues' study of two walkers](https://pubmed.ncbi.nlm.nih.gov/23665066/). Distances and timing are tuned for the simulator.

### Curb drainage

The [WSDOT hydraulics manual, page 126](https://wsdot.wa.gov/publications/manuals/fulltext/M23-03/M23-03.03Revision.pdf#page=126) gives the 500 × 610 mm grating dimensions used here. The 35 mm frame, spacing and corner setbacks are choices for Port Alder. The frame sits flush with a 690 mm gutter. Every block face has an inlet 8 m from each end and evenly spaced inlets between them.

Both directions of travel use the same distance along a block. Each road vertex carries that distance from the first inlet, the signed distance across the street, inlet spacing and a flag for the adjacent block. The shader adds concrete, joints, iron and a film of water to the existing street. It can turn the paint atlas around for a left turn without moving a grate.

The same survey indexes frames in 32 m squares. Each wheel sweeps from its last position to its current position. Both edges can trigger within one update. A discontinuity, a stationary vehicle or a vehicle on another level suppresses impacts. The steel sound shares the forecourt's stereo positioning, tyre resonance and cabin filter.

### Market Street landings

Both kinds of block use the same corner casting. The downtown builder cuts two bands out of the ends of each solid slab so a corner can meet a garage driveway without covering the ramp. The paving survey follows both sloping faces. The 60 mm rise, 750 mm run, 1.4 m clear width and 610 mm tactile field draw on [U.S. Access Board R304 and R305](https://www.access-board.gov/prowag/complete.html).

The two shafts on the mural side of Exchange stand beyond the flares. Their longer arms keep the lights in the same positions. Only the fasteners disappear beyond 70 m. The casting shares the visibility range of the rest of the sidewalk. The ground shader samples concrete in city coordinates, with fine aggregate, broom marks, rain rings and roughness tied to surface water.

### Rain on the windshield

The [2025 Integra manual](https://techinfo.honda.com/rjanisis/pubs/OM/AH/B3S52525IOM/enu/details/131236047-7082.html) describes intermittent, low and high operation. [GMC's controls guide](https://www.gmc.com/support/vehicle/climate-seat-controls/windshield-wiper-controls) describes the optional Rainsense function. The simulator assumes automatic operation for the two reference vehicles. Its two continuous speeds are 40 and 60 cycles per minute in the Integra and 38 and 56 in the Sierra. These choices use the ranges in [49 CFR 571.104, S4.1.1](https://www.law.cornell.edu/cfr/text/49/571.104) as a reference.

A sample near the windshield checks the station roofs and underground parking independently of the wheels. A wash can supply its own spray. Rain intensity and road speed determine the requested sweep rate. The crank finishes the current cycle before changing gear or parking. Water already on the pane drains separately. The shared road packet carries water level and crank position to an observer in flight.

The same crank drives both blade meshes, the cleared arcs in the glass shader, the rubber sound and the linkage. The blade tips slow at the ends of travel. Each reversal triggers one short impact, including the final return. The motor and rubber gains decay automatically if the renderer stops updating.

### Tire contact on a garage ramp

The [FHWA guide to driving in wet weather](https://highways.fhwa.dot.gov/safety/speed-management/guidelines-use-variable-speed-limit-systems-wet-weather/chapter-2-driver) relates available friction to water on the pavement, tire condition and speed. The simulator keeps its existing wet grip curve. It applies the local water level at the tires, even when the weather above the garage is different.

The underground cover calculation uses depth below the local entrance, including the uphill estate. It fades from 0.08 to 2.55 m. The rig pitch projects each axle and the windshield to their own heights. Grip and tire sound use the average exposure of the two axles. The particle system samples the trailing axle alone, exchanging ends in reverse. Each spray stream stores that axle's height and the slope behind the vehicle. This keeps spray on the ramp and off the street above. The windshield, lighting and ambient rain also use their own sampling positions.

### Hearing the two banks and the turbo four

Each L84 bank has a different sequence of gaps between exhaust events. The crossover returns part of the pressure difference after 2.28 ms. At low speed those returns reinforce the edges of the pulses. As the time between pulses shrinks above about 2,500 rpm, more of the sound comes from the sum of the two banks. The firing note stays at four times crank speed. The returns put some of the rhythm above the bass range, following the principle in [TI's audio enhancement guide](https://www.ti.com/lit/an/sloa329a/sloa329a.pdf#page=9).

[Acura's 1.5 L turbo description](https://acuranews.com/en-US/releases/acura-15-liter-turbo-engine) explains how the four exhaust ports join in pairs. Both paths feed one turbine. It damps the high frequencies even at idle. The pressure model keeps more of the second engine order in the exhaust and uses the intake for the higher notes. A separate estimate of compressor speed rises with boost and falls more slowly. A closing throttle lets the trapped air recirculate while the shaft slows down. A torque change alone during a CVT step leaves the bypass closed.

### Starter engagement and shutdown

[DENSO's starter manual](https://assets.denso-am.eu/production/attachments/Starter-Alternator-Manual-English.pdf#page=10) describes pinion engagement, reduction gears and the overrunning clutch. During cranking the pressure model advances the gear mesh and armature from the same crank increment as the cylinders. A load peak just before compression top dead center slows both shafts. Engagement excites the solenoid and the pinion housing. On ignition the gear mesh stops and the motor whir decays independently. The starter filters sleep during normal driving.

After switch-off the engine controller still reports crank speed. The audio processor uses stage 3 for these final turns. The crank pumps air without combustion or drive torque. The output drops with speed below 490 rpm and releases below 80 rpm. An interrupted prime or crank never enters this stage. The existing master gain still controls mute and pause.

### Windows around the corner on Library Street

The district builder marks the end of each regular 29 m lobby that faces Library Street. A high stone base and a lintel replace the solid fill between the 26 m furnished room and the outer face of the tower. The sill, piers, trim and lights share the existing local scenery batches. The window seat and the two panes beside the door retain their collision boundaries. Rain, headlights and walking use the same metre grid. Garage entrances and hotel driveways keep separate floor plans.

Each of the ten rooms owns one instanced set of three transparent panes and another of planters. They follow the same visibility rule as the room. Pane dimensions come from the instance matrices, so the market glass shader keeps its droplet sizes across the side and front. On the gallery side, a partition supports the original landscape and a second impression seen from the street. Both use the same canvas and material.

Each lobby also supplies two rectangles to the rain shader. One follows the full tower base. The other connects the two awnings through the room, taking account of the shifted entrance at garages and hotels. The precipitation mesh selects nearby rectangles in city coordinates from each camera, including mirrors. A 16 m cell needs the 27 m rain radius plus 8 m on either side of its centre. The list changes only on a cell transition. The shader suppresses drops under the lintel and awnings, while exterior rain and the wet glass remain visible.

The [San Francisco Downtown Historic Design Standards](https://sfplanning.org/sites/default/files/documents/publications/Downtown_Historic_Design_Standards.pdf#page=20) and the [Balboa Park Station Area Plan](https://generalplan.sfplanning.org/Balboa_Park_Station.htm) informed the sightlines, framed bays and clear ground-floor glazing. The dimensions follow the existing Port Alder towers.

### Beacon Square on Library Street

The lobby builder takes 1.1 m from the solid wall facing Library and records the outer corner and the wall depth. The original solid still blocks passage along the full window. The street case uses the garage entrance kit for lettering, light bars and metalwork. The return sits between the display glass and the ramp jamb. Local X increases from Grand toward the alley and local Z increases into the recess.

The street window shares all ten colours, the moulded paint sample geometry design and the five wheel patterns with the B4 studio. One instanced draw carries the curved samples. The shader estimates two white highlights from the reflected eye direction and widens them at distance to reduce flicker. The sample shape follows the visual principle of [curved automotive paint displays](https://www.stardustcolors.co.uk/accessories/111-paint-speedshapes.html) and [BASF colour samples](https://www.basf.com/dam/jcr%3Ad2a126d1-7959-3705-b0dd-d1cc2d8f4198/basf/www/us/press-photos/en/photos/2018/06/BASF_ACT_Trendbook_2018-19_Press-Kit_19_EN.PDF#page=8). All geometry and artwork are generated in the simulator.

A walker within 2.85 m of the samples can try the nearest colour. Selection calls the same studio control used by the buttons downstairs. The window reads the colour back from the display car, so the lamp and prompt follow a change made on either level. The studio retains that car when the detailed underground floor unloads. The window supplies no vehicle keys.

## Wet pavement at underground entrances

The wet asphalt shader samples the public garage’s first descent at the same one-metre intervals used by the deck mesh. Each streak uses the eight segments already in the ridge geometry. The entrance position and lane half-width apply only to the approach and the ramp. The lookup extends one streetlight streak width behind each retaining wall so triangles at a rail cannot reach up to street height. It ends at the back wall.

The eye and the reflected point use local pavement height. Exterior sources fade at the mouth. Vehicle lamps inside the portal follow the same 0.08 to 2.55 m shelter transition as tyre grip and spray. The enclosed deck test skips the entire batch out of view of the street. Surface streets keep the two-triangle path outside the entrance.

## 738 acceleration and flap travel

In a guided departure the jet retains Flaps 5 while turning over the harbor. The pitch director can now correct a small altitude overshoot before rolling out. On the city straight it waits for the gear to stow, at least 1,000 ft above the field and bank within 15 degrees before accelerating. Flap selection follows indicated airspeed. The speed controller converts its indicated target to true speed using the simulated density ratio. At the nominal mass, the director selects 1 and then UP near 168 and 182 kt. It begins slowing 3,650 m before the base turn, selects 1 and 5 as airspeed falls, then selects 15 in the last 1,290 m. It waits for the intermediate settings to engage. The earlier base, final and flare logic still handles the landing.

The takeoff sequence follows the pattern in the [737 NG Flight Crew Training Manual, Takeoff and Initial Climb](https://p7aviation.com/LMS/wp-content/uploads/2023/03/B737-NG-FCTM_Rev_21.pdf#page=133). Speeds, mass scaling, the altitude gate and distances are simulator tuning for this short circuit. The speed thresholds scale with the square root of the ratio of current mass to dispatch mass. A floor on the first threshold keeps the aircraft accelerating past its turn speed even at light weights.

`flapAfter` computes actuator travel from current position to selected detent. Aerodynamics, instruments and meshes share the integrated position. The downwind pitch controller estimates camber one second ahead to counter elevator lag. This preview never writes to the aircraft state. Taking control leaves the last target and current actuator position intact.

## Guided go-around on runway 36

`canGoAround` gates the menu and the action itself. The two height floors account for the greater altitude loss possible during a manual handoff. The action also checks runway alignment, descent rate, bank, pitch, airspeed, flap deployment, spoiler position, fuel and engine state. The guards describe the local flight model. They have no operational meaning outside the simulator.

The session releases held inputs, changes to normal replay speed and keeps the current camera and aircraft. The guide selects Flaps 15, commands thrust, winds trim toward neutral at one degree per second and waits for a climb above 1.5 m/s before raising the gear. Once the gear is up and height, speed and flap conditions allow, it selects Flaps 5 and rejoins the same outbound climb. Normalizing the heading keeps the outbound tracker from commanding a full turn after the first circuit. The underlying engines, control surfaces, time and fuel continue from the moment of the request.

The sequence draws on the [go-around procedure described in the accident investigation report](https://skybrary.aero/sites/default/files/bookshelf/4550.pdf#page=78). Acceptance thresholds, pilot handoff, turn geometry and controller tuning are specific to this simulator.

## 738 moving surfaces and cockpit

`jet/wing.ts` owns the span stations and section sampling. Hinge matrices work in each chord plane, preserving span even at the change in sweep. Each side has an inboard panel and an outboard panel split at the kink, with a second leaf that opens past 10°. Track noses stay on the spar, rear housings ride with the main leaves, and rails bridge the joints. Six spoiler panels per wing pivot over recessed beds on the detailed model. The moving surfaces follow the actual actuator angle. The cockpit selector follows the requested detent.

The main gear uses a fixed upper attachment. Each brace follows the moving leg at one end and the wing at the other. Compression changes leg travel while preserving the tire radius. Cockpit trim samples the glazing boundaries on the fuselage loft. The seated camera switches aim and field of view without changing eye position. Six displays share four canvas regions for attitude, navigation, engines and control status. The model uses the 737NG double-slot arrangement and common display layout as references. See [the flight instrument summary](https://aerocadet.com/cbts/pdf/b737ng-flight-instruments.pdf) and [Boeing’s 737NG planning data](https://www.boeing.com/content/dam/boeing/boeingdotcom/commercial/airports/acaps/737NG_REV_B.pdf).

## 738 leading edge and indications

Each wing has two inboard Krueger flaps with folding noses and four outboard slats. The inboard panels swing out of recesses in the lower skin. The outer skins follow the curvature of the cove and their tracks pass through slots in its front wall. The mesh splits at changes in sweep so that each straight section rotates about one axis. Spoilers that share a hinge line also share a mesh.

The actual trailing flap angle sets the target for `Jet.leading`. The three stops are retracted, extended at flaps 1 through 5 and fully extended above 5. The inboard flaps stop at the first extension. The visual actuator moves at an estimated 0.42 stages per simulated second in either direction. The existing lift model already accounts for flap deployment. The dial tracks the actual trailing flap angle between detents. Leading edge lights follow travel and extension. The gear handle follows the command while all three lights read the simulated gear position.

References include the [FAA description of 737 slat tracks](https://www.faa.gov/lessons_learned/transport_airplane/accidents/B18616), [737NG operations manual, Flight Controls](https://toulouse747.com/wp-content/uploads/2018/12/Boeing-B737-700-800-900-Operations-Manual.pdf#page=797) and [Boeing’s inboard flap bullnose assembly](https://shop.boeing.com/cpd/bpp_114a1110-14).

### 738 inboard flap drives and indicator

`krueger.ts` fits four gooseneck hinges and one hydraulic cylinder to each inboard flap. The ends of the pivot sleeves follow planes of constant span. This keeps the rotating knuckles between the fixed cheeks on the swept hinge. A second hinge folds the rounded nose after the main panel clears the wing. Each of its two tie rods has fixed length. Transform its nose attachment into panel coordinates, then solve for the sliding end on the straight guide. The guide absorbs the change in distance as the nose rotates.

The controls update the main hinge, nose and rod transforms in that order. Each wing draws its moving cylinders, pins and rods in one instanced mesh. Build the well ribs, pipes and inner brackets last in the fixed wing and moving skin batches. At zero travel their index ranges can be skipped without changing the silhouette. Both sides of the flap share the leading edge texture with the slats.

In **Flaps → Dial**, the camera uses the pilot eye and focuses on the actual instrument. In flight, the shortcut and a ray hit on the face both use that lens. The needle assembly rotates with measured trailing edge travel between adjacent detents. The face texture changes only when the state of the leading edge lights or gear lamps changes. The main screens keep their own rendering cadence.

The mechanism follows the layout in [NASA CR-4746, Krueger flaps](https://ntrs.nasa.gov/api/citations/19960052267/downloads/19960052267.pdf#page=32) and the [Boeing flap installation](https://shop.boeing.com/cpd/bpp_114a1001-12). The [737NG controls and indicators](https://toulouse747.com/wp-content/uploads/2018/12/Boeing-B737-700-800-900-Operations-Manual.pdf#page=773) informed the dial and legend layout. Hinge spacing, slider geometry and pilot zoom are fitted to this model.

### 738 slat hardware and wing sound

Each of the four slats on a wing has two main rails, two auxiliary rails and one telescoping cylinder. The [JTSB 737-800 investigation, p. 54 of the PDF](https://www.faa.gov/sites/faa.gov/files/2023-06/AA2009-7_1.pdf#page=54) describes the arrangement. The main rails have an I section and the cylinder moves through its own lined opening. In `slatRams.ts`, the moving slat transforms the clevis pin first. The barrel points from the spar to the pin. The wing bay then transforms the barrel, both sleeves and their seals as one assembly. The flex callback must run before the cylinder update.

`highLift.ts` shares the estimated screw lead, hinge travel, leading edge travel rate and angles. In **Flaps → Slats** the selector still commands the trailing edge. The meter measures the slat itself at 0°, 8°, 22° and intermediate positions. It can keep moving after the flap reaches its target.

`liftSound.ts` samples changes in actual extension per simulation second. The change in hinge travel divided by the lead estimates screw speed. The two moving systems have independent starts, reversals, stops and stereo balance. A flight change or a pause discards the old measurement. The engine noise buffer supplies both gear and fluid noise. Once the devices stop, airflow still varies with airspeed and exposed flap and slat area, including in a flyby. See the [FAA discussion of airframe noise](https://www.faa.gov/sites/faa.gov/files/2021-11/Airport_Noise_Mitigation_Safety_Study_report_PL115-254_Sec179.pdf#page=43). The synthesis and frequency balance are estimates.

## 738 windshield and rain response

The [737NG operations manual, section 3.10.3](https://toulouse747.com/wp-content/uploads/2018/12/Boeing-B737-700-800-900-Operations-Manual.pdf#page=551) describes windshield air at the two No. 1 panes. In `cockpit.ts`, each grille sits on the horizontal part of the glare shield. The shield and the sloping liner share an edge. The liner follows the glazing mask around to the sliding window track. Split the geometry at the creases to preserve a sharp corner while smoothing each curve. These parts share the existing cockpit mesh. The grille profile and dimensions are estimates.

The front glass mask and cabin trim share the same corner stations. The intermediate points in the upper edge compensate for curvature across the fuselage. Each side post follows the middle of the gap between panes. The body holds the two fixed spindles. The full airframe adds a single dynamic mesh for both wipers. It interpolates 25 poses fitted over the outer surface of the nose. Both interior and exterior views use those vertices.

The scene passes the current rain intensity and flight clock through the airframe. The simulator automatically selects park, intermittent, low or high. Each stroke finishes before parking. The seven-second intermittent cycle follows the [737NG wiper selector description](https://toulouse747.com/wp-content/uploads/2018/12/Boeing-B737-700-800-900-Operations-Manual.pdf#page=551). Automatic selection and continuous sweep rates are simulation choices.

`windshield.ts` solves the crossing times of each motor at 128 angles. The most recent pass in either direction sets the local water depth even when the entire stroke fell between frames. The wet area grows with rain and indicated airspeed, then drains as the airplane leaves the shower. Rain tapers between 640 and 980 m like the shared cloud layer. Runway grip retains its own surface history.

`wetGlass.ts` fits a transparent mesh to the six window outlines only when the pilot first encounters wet glass. On each front pane the shader reverses the blade mapping and checks distance from its spindle on the nose. It reads one row of a 128 × 2 single-channel texture. Outside that sector, including both side windows, droplets and moving streams use the undisturbed water level. The shader estimates the reflection of sky light on each bead. No extra scene camera is involved.

The installed exterior light and wiper panels share a close-up camera. `OverheadControls.tsx` pauses the flight and puts native buttons over their hardware. `wiperBoard.ts` reads the current left and right positions, updates the painted plate only on change and turns the knobs independently. `Jet.wipers` holds manual settings for the current flight. An unset side follows local rain. The seven-second Int interval includes the sweep.

Each motor also supplies its own crank phase, rate, turn count and water level to the cockpit sound. `wiperSound.ts` shares the rubber, gear and end-stop synthesis with the cars. Separate seeds, positions and gear notes distinguish the two sides. `rainSound.ts` schedules local impacts on the two panes in quarter-second groups with brief overlapping tails. It feeds the existing cockpit filter. The passenger cabin and outside cameras retain the previous rain bed.

## 738 mode control panel

The cockpit maps the circuit to the [737NG mode control panel layout](https://toulouse747.com/wp-content/uploads/2018/12/Boeing-B737-700-800-900-Operations-Manual.pdf#page=567). A single texture covers the board and the faces of its raised keys. The switches share a pivot axis and follow guidance engagement. The primary flight display shows the active guidance mode and speed reference above the airspeed tape.

The director converts its requested true speed to indicated knots at local air density. This is a one-way instrument feed. Manual takeover retains the latest speed reference. The heading window shows the next straight leg, with 360 for runway 36 and 180 for downwind. The altitude window shows the 355 m circuit and missed approach reference rounded to hundreds of feet. The [managed speed window blanks during VNAV](https://toulouse747.com/wp-content/uploads/2018/12/Boeing-B737-700-800-900-Operations-Manual.pdf#page=213). The V/S window stays blank without a selected vertical speed mode. Current airspeed, altitude and vertical speed remain on the primary display.

## 738 flap fairings and passenger cameras

Each flap track has a rounded fixed nose and a wider moving canoe. A narrow joint separates the cap from the housing. The two cover seams follow the shoulders. The moving parts stay in the existing track mesh. The [extended 737 flap photograph](https://commons.wikimedia.org/wiki/File:A_fully_extended_flap.jpg) informed the profile. The contour and dimensions are estimates.

The window seats lean 37 mm closer to the glass. The forward eye moves 45 mm forward to see the engine past the reveal. The aft eye moves 104 mm aft to open the view along the trailing edge. The default glance varies with horizontal field of view to retain the winglet on narrow screens. The pilot, aisle and exterior cameras are unchanged.

## 738 control stand

Cockpit → Levers aims down from the captain’s normal seat. The aft electronics panel and curved scale share a texture and a draw call. Its three racks carry guarded controls, three fire handles, audio selectors and raised tuning knobs. Both active and standby window pairs update only when the flight computers change destination. The [737NG radio panel description](https://www.hssgweb.com/usr/uploads/2025/01/1179873066.pdf#page=641) and [pedestal installation examples](https://www.flaps2approach.com/journal/2012/4/25/populating-the-b737-center-pedestal.html) inform the layout.

The [737 speed brake sequence](https://data.ntsb.gov/Docket/Document/docBLOB?FileExtension=pdf&FileName=Attachment+8+-+United+737+Flight+Manual+Systems+%5BExcerpts%5D-Rel.pdf&ID=19691280#page=7) informs the landing logic. Manual arming moves the handle independently of the panels. With both thrust levers at idle, touchdown above 60 kt with gear down latches the automatic command. The 3D handle then travels from ARMED to UP at the same rate as the spoilers. A go-around cancels arming. Adding forward power or lifting off cancels an automatic deployment. Selecting Spoilers directly still gives the pilot manual control.

The flight deck builds the control stand on the first pilot view. The lever slots and scale texture share a curved profile. The flap handle moves to the selected gate while the existing gauge follows the moving surfaces. The [737 flight controls reference](https://static1.1.sqspcdn.com/static/f/1003521/14628641/1318581726933/B737NG%2BFlight%2BControls.pdf#page=21) locates the gates at 1 and 15. The trim wheels and pointers follow trim on the simulation clock. Each start lever follows its own engine switch.

The [reverse idle stop](https://toulouse747.com/wp-content/uploads/2018/12/Boeing-B737-700-800-900-Operations-Manual.pdf#page=718) holds the two lift handles until their respective cowls pass 60% deployment. Both thrust grips stay at idle through the engine model’s stow interlock. This is a visual linkage. The existing spool logic still governs engine thrust.

The [CDU layout](https://toulouse747.com/wp-content/uploads/2018/12/Boeing-B737-700-800-900-Operations-Manual.pdf#page=1091) informs the two sloping keyboards, six line keys per side and the function rows. The captain sees the destination threshold bearing, range and ground speed from horizontal airspeed, slip and crosswind. The right display uses fuel, flow, height above the field, indicated speed and independent N1 readings. Both pages are original to this simulator.

### Route selection on the installed computers

Open **Flight menu → Flight computer**, press **U** or tap a unit in **Cockpit → Levers**. Shift with U selects the first officer. The [737NG operations manual, Flight Management 11.10 and 11.40](https://toulouse747.com/wp-content/uploads/2018/12/Boeing-B737-700-800-900-Operations-Manual.pdf#page=1194) informs the route fields, ACTIVATE prompt and white EXEC light. The simulator has three preset routes and a shorter key sequence. MENU shows the flight’s current navigation data. PROG opens the active crossing or, on the ground and in local flight, engine readings and fuel. LEGS measures direct bearing and distance from the current position to each fix, including the planned descent and approach intercept. The flight director still flies its existing curves.

The scene intersects the pilot’s pointer with the inclined keyboard surface in aircraft coordinates. The same surface defines both the close-up camera and touch targets. During review, pause the aircraft and draw only the installed computer group on input or resize. Both screens, key markings and independent EXEC lamps share a 512 × 448 texture. Returning to the normal view restores navigation on the left and progress on the right.

Each open unit holds a temporary route. ACTIVATE arms EXEC. ERASE and closing the unit discard the edit. EXEC rechecks the field, ground speed, parking brake, phase and fuel before changing the two route flags on the existing jet. Crossings require at least 1,800 kg. The captain’s default map range follows the new route unless the pilot already set it. The J1 tug keeps the selected eastbound departure. At the hold on A, **Depart 36** follows the active route. B2 still defaults to the return from 27R and accepts an explicit return after landing on 09L.

### Crossing progress

The [737NG operations manual, Progress 11.41.13–15](https://toulouse747.com/wp-content/uploads/2018/12/Boeing-B737-700-800-900-Operations-Manual.pdf#page=1194) informs the last, active, following and destination fixes. The simulator displays time remaining to each fix and the estimated reading on the cockpit ET clock at the runway threshold. Simulated time includes taxi, stops during computer inspection and follows the selected guidance rate.

`progress.ts` measures each polyline backwards from its threshold once. The planned route on the navigation display uses the same points. Project the aircraft onto the nearest segment, then compare the remaining arc length with the stations of the five fixes. This keeps both maps and LEGS in sequence even when CMD is disengaged. In particular the last return leg includes a right turn over the inlet. The guidance strip shows remaining route distance to the destination while the maps count down to the next fix. MENU and LEGS retain direct ranges. No changes feed back into flight control.

On the existing half-second computer update, integrate estimated speeds and combined flow through the remaining legs in steps of up to 500 m. Estimate the climb from remaining altitude, use the simulated descent and landing flap schedule and weight live speed and fuel flow most heavily over the next 2.2 km. Approximate the along-route component of the current wind, fading it as the jet turns north. Flow and speed estimates come from simulated approaches in both directions. Page two and the ENGINES line key leave the engine readings accessible in short landscape views.

## 738 navigation display and rudder pedals

The [expanded MAP presentation](https://toulouse747.com/wp-content/uploads/2018/12/Boeing-B737-700-800-900-Operations-Manual.pdf#page=1043) places the direction of travel at the top. The map and pedestal share ground speed, track, bearing and range calculations. The ground vector uses the same horizontal airspeed, slip and wind as the flight step. Below one knot the compass holds heading. The triangle and heading pointer stay aligned with the nose.

The [737NG EFIS panel](https://www.hssgweb.com/usr/uploads/2025/01/1179873066.pdf#page=930) supplies the eight 5 to 640 NM detents. Each range belongs to one pilot. Local flights start at 5 NM. For a crossing the captain starts at 40 NM and the other pilot at 5 NM. These presets and the touch gestures are simulator choices. A manual selection takes precedence for the rest of the flight. The two rotating collars share an instanced mesh. A ray in aircraft space selects a collar. In panel space the same ray picks the corresponding tilted glass. Each close-up uses that pilot’s eye position.

During descent the captain’s unselected range steps to 20, 10 and 5 NM inside 18, 9 and 4.4 NM of the threshold. Final and go-around select 5 NM. The first officer’s preset stays at 5 NM. Neither change writes into a crew selection.

The base texture still serves all six screens when the scales match. Separate ranges remove the last two triangles from the display draw and place a 256 × 256 map at that face. Changing the selection refreshes the map immediately, including in the hangar. A single aircraft state still drives both maps. The [position trend vector](https://toulouse747.com/wp-content/uploads/2018/12/Boeing-B737-700-800-900-Operations-Manual.pdf#page=1030) begins at the apex of the triangle and estimates consecutive 30 second arcs at constant bank and ground speed. At 5 or 10 NM it projects one interval, at 20 NM two, and above 20 NM three. It disappears on the ground, below 30 m/s and at extreme bank.

The local circuit uses the shared strip endpoints and the director’s turn stations and radius. On the crossing, T/D and INTC come from the director's descent and glide path distances. The return uses the inverse of the same distance calculation along the westbound leg, including the final turn allowance. Both marks are fixed to those world positions through changes of heading and scale. The airport ring gives way to the actual runway outlines on the two shortest ranges.

The [FAA AIM, section 5-4-21](https://www.faa.gov/Air_traffic/publications/aim_html/chap5_section_4.html) describes following the assigned missed approach. Each fictional airport here has one local right-hand circuit. On **Go around**, `missed.ts` uses the director’s stations and turn radius to build CLIMB, DWIND, BASE, FINAL and the active runway. For 09L, rotate into the eastbound runway frame and extend the climb to the Gannet turn. Both the climb and the final pass the threshold, so the director leg disambiguates them even after a manual handoff. The guidance strip, LEGS and both maps measure direct range to the active point. Previous crossing estimates stop immediately. Touchdown ends sequencing, and a new route, pushback or lineup clears the circuit selection.

The map reserves space for the aircraft triangle and half-range text. Try both sides of the fix for its label, keeping the active name and its diamond clear when another fix is close. At crowded scales leave the symbol without a label. The active name and distance also appear above the compass.

The [pedal dimensions](https://www.homecockpit737.com/assets/pdf/BOEING-737-MEASUREMENTS.pdf#page=58) inform the 150 mm tread width, 230 mm height and 100 mm fore and aft movement. Each side links both crew stations. The [brake pedals above the rudder bars](https://assets.publishing.service.gov.uk/media/698c54d69db95e3291140b74/Boeing_737-8K5_G-TAWD_12-24.pdf#page=5) tilt with the filtered service brake input. Parking holds both forward. The simulator uses one service brake channel.

## 738 nose landing gear

The [737 operations manual](https://toulouse747.com/wp-content/uploads/2018/12/Boeing-B737-700-800-900-Operations-Manual.pdf#page=1457) describes forward retraction, wheel snubbers and mechanically linked doors. The [door assembly reference](https://fliphtml5.com/ognnl/dxrm/B737_NG_B1%3AB2%28CFM56%29_-_ATA_29%2C_32/235/) places hinges on the outer edges of the bay. Dimensions, support geometry and the travel curve are simulator estimates.

The wheel well shares station boundaries with the fuselage. Both the painted skin and the backing omit the same keel strips. The rim connects those strips to a sloped sill under the level roof. The doors open over the first 19% of extension and retrace that curve during retraction. The fork steers and compresses beneath a fixed trunnion. Support rods run to brackets on the rear wall. The stowed gear is hidden only at zero travel.

The two fork lamps share one existing beam. Its origin and target follow steering, and its height follows the axle. It illuminates with the city lights only while the gear is selected down and fully extended. The light stays attached to the airframe to keep the scene light count stable.

## 738 main landing gear

The [737 gear description](https://toulouse747.com/wp-content/uploads/2018/12/Boeing-B737-700-800-900-Operations-Manual.pdf#page=1457) describes seals around the wheels and aerodynamic covers on the outside hubs. The model keeps both main assemblies visible through the full stroke. The outboard tires and cap faces lie along the sloping belly at the upper stop. Tapered shields follow the legs into channels in the wing roots.

At assembly, `mainWell.ts` cuts paired wells through the fairing, shell, glazing backing and lower wing. Edges inherit the original paint coordinates and normals. Each rubber seal opens into the leg channel. The brace anchors sit above the inner sidewalls even under compression. Both main wheels use the same indexed geometry. At full stow the draw range skips the internal hub hardware. All indices return as soon as the legs start moving.

## 738 wing shadows and aft flap guides

The loft builder can reverse triangle winding without changing the mesh diagonal, vertex indices or UV order. Mirroring a wing or a fuselage section changes the outward winding. Reversing the affected triangles before computing normals lets directional shadows offset both wings toward the light on their upper surfaces. The receiver offset corresponds to one texel of the jet’s 52 m shadow field. A small depth bias covers the filter edge.

The [737 flight controls description](https://toulouse747.com/wp-content/uploads/2018/12/Boeing-B737-700-800-900-Operations-Manual.pdf#page=797) identifies double-slotted trailing edges. The [extended flap photograph](https://commons.wikimedia.org/wiki/File:A_fully_extended_flap.jpg) provides visual context. The detailed model adds 16 guide assemblies across the two wings. Each main flap carries two plates per guide. The aft flap carries a roller, saddle and end caps. During construction, five samples of the existing aft transform define each slot. Offsets perpendicular to travel preserve clearance on the steeper inboard path. The parts share the existing leaf meshes and move with the same transforms. The lightweight airliner retains its simpler underside.

## Port Alder approach lighting

Both approaches use the same strip endpoints as the flight model. Paired directional runway end identifier lights (REIL) sit 40 ft outside each edge, close to the threshold, following the placement in [FAA Order 6850.2C, section 401](https://www.faa.gov/documentLibrary/media/Order/FAA_Order_6850.2C.pdf#page=38). Both units read the weather clock and flash together [120 times per minute](https://www.faa.gov/documentLibrary/media/Order/8200.1D_USSFIM_with_CHG_1.pdf#page=104). Streets beyond both ends limit the space for approach lighting.

Each direction has 26 pairs of [three-light touchdown bars](https://www.faa.gov/documentLibrary/media/Order/8260.3B%20Chgs%201-23.pdf#page=248), spaced 100 ft apart to the midpoint. The edge lamps show yellow in the last 2,000 ft as seen along the runway toward the far end, following the [FAA Aeronautical Information Manual, chapter 2](https://www.faa.gov/Air_traffic/publications/aim_html/chap2_section_1.html). The same lights serve the two approaches.

The shader estimates the projected spacing between lights to limit glare where many lamps land on a single pixel. The four glide indicators draw last, attenuating the background under their cores to preserve red indications. Other emitters add light. Rain and fog reduce reach. The wet surface adds one quad per instance in the same draw. Its position follows the intersection of the sight line to the mirrored lamp with the runway plane. A tapered lobe approximates scatter on rough asphalt. The shader rejects off-runway fragments, and the dry draw range skips the reflection vertices.

## 738 side consoles and steering

The lower edges of flight deck windows 2 and 3 define each console. The ledge follows the pressure vessel, tapers into the main panel and has a lower return to the cockpit floor. Both sets of trim, window latches, warm air slots, trays, light controls and mask stowage share the existing cockpit mesh. The [737 operations manual, chapter 1](https://toulouse747.com/wp-content/uploads/2018/12/Boeing-B737-700-800-900-Operations-Manual.pdf#page=437) shows the two sidewall light controls. They are model detail only.

The [captain's steering wheel and indicator](https://toulouse747.com/wp-content/uploads/2018/12/Boeing-B737-700-800-900-Operations-Manual.pdf#page=1456) use a single additional rotating mesh. The wheel and nose fork read the same angle. They rotate around different local axes, following the simulated steering deflection and centering together as the gear retracts. The marker runs close to the fixed scale to limit parallax. The captain's pedal enclosure steps down under the rim.

## Port Alder jet taxi and parking

The [737NG airport planning manual, section 4.2.5](https://www.boeing.com/content/dam/boeing/boeingdotcom/commercial/airports/acaps/737NG_REV_B.pdf#page=119) diagrams turns about the main gear axis. The simulator uses the model's own 15.60 m wheelbase. Pedal steering has 7° of travel in either direction. Past one fifth of the input range, the shared axis blends in the captain's tiller up to 78° at rest. A speed curve progressively limits this extra authority and removes it by 25 kt. This curve and the automatic blend are simulator assists.

The ground integrator advances along the midpoint heading of each step and turns the airframe about the main axle. Brake demand and runway grip limit lateral acceleration. Each main tire uses its lateral distance from that axle's center to calculate its travel in a turn. The nose tires follow a longer arc. Steering, tire rotation and the cockpit indicator read this same simulation state.

The runway paint, connector lights and geometry, apron markings and pavement checks share coordinates in `aircraft/taxiways.ts`. At taxi speed the three gear footprints can span adjoining surfaces. Initial touchdown and high-speed rollout still require the runway. At J1, the distance cue changes from distance along the taxiway to distance from the nose axle to the stop bar. Parking requires a stopped aircraft with the brake set, within 1.5 m along the line, 2 m across it and about 7.5° of the inbound heading.

## Pushback from J1

Stand J1 creates a parked 738 with both engines off, the flaps retracted and the tug attached. A pilot command releases the brake for the push. The tug owns steering, speed and stopping until the crew requests the brake at the end. Applying toe brakes signals the tug to hold. Thrust, reverse, engine switches and the taxi light remain inhibited while connected. Once the aircraft brake is set the tractor withdraws, turns away and stops beside the stand. The existing starter, fan, fuel, sound and flight controls take over.

`aircraft/jet/pushback.ts` measures distance along the main axle's path. A straight start leads into a 34 m turn and a 6 m straight finish. Heading follows a cubic curve with zero curvature at both ends. The gear angle comes from the curvature and the model's wheelbase. Main tires roll backward, with separate travel for the inner and outer tracks. The nose wheels trace the longer arc. With steering bypassed the handwheel stays centered. The view of the tractor and aircraft rotates around the same local reference throughout the turn.

The [737 towing procedure](https://toulouse747.com/wp-content/uploads/2018/12/Boeing-B737-700-800-900-Operations-Manual.pdf#page=164) describes steering bypass. [Changi ground operations guidance](https://id.changiairport.com/content/dam/cag/footer/conditions-of-use/GOSM.pdf#page=68) covers brake release, a straight start and gentle manoeuvring. The [TLD TMX-150](https://www.tld-group.com/products/conventional-aircraft-tractors/tmx-150/) supports 737 towing. Its [listed dimensions](https://www.aes-gse.com/our-services/gse-fleet/tmx-150-12-2/) informed the original low-profile tractor. The path, speeds, crew timing and appearance are estimates for Port Alder.

## Flying a circuit from the stand

`aircraft/jet/taxiGuide.ts` measures progress at the main axle along straight lines and circular turns. It steers toward a point 5 m plus 0.6 seconds of travel ahead. Curvature gives the requested nose gear angle. The existing tiller limit, steering lag, wheel contact checks, tire forces, engines and brakes still determine the motion. Ground guidance has no position override. Flight mode lights stay off while taxiing.

Taxi A selects Flaps 5, turns onto A and stops with a target of 7 m between the nose axle and first solid bar. This allows for the 4.77 m nose overhang. Depart 36 requires another pilot command. It continues the right turn onto the runway, straightens for 24 m and passes control to the harbor circuit. Taxi to J1 starts from a parked, aligned landing before C with idle thrust and both engines running. The spoilers stow on departure from the stop. The flaps retract once the jet reaches the parallel taxiway. The final left turn leads to the J1 nose wheel mark. The simulator releases guidance with Park on. Selecting a new leg preserves the same airframe, fuel and clock.

The C exit uses one strip of pavement with texture coordinates following the bend. Geometry, blue edge lights, green centerline lights and wheel support use the same 16 m centerline radius. The wet-light shader clips taxi reflections to the apron and taxiways, including the curved pavement around the grass. The [FAA guidance on markings](https://www.faa.gov/AIR_TRAFFIC/PUBLICATIONS/atpubs/aim_html/chap2_section_3.html) and [airport lighting](https://www.faa.gov/air_traffic/publications/aim_html/chap2_section_1.html) informed the yellow centerline, holding position, blue edges and alternating yellow and green lead-off lights. Dimensions and light spacing are adapted to the existing field.

## J1 docking and a repeat tow

`standPosition` in `aircraft/jet/taxi.ts` projects the nose axle onto the J1 lead-in. The cockpit cue, docking board and tug interlock share this measurement. The board gives a correction toward the line, counts down more precisely inside 15 m and 5 m, and distinguishes STOP, ALIGN, PAST and a parked OK. The [ADB SAFEGATE apron guide](https://adbsafegate.com/media/i0yffqy5/integrated-apron-management-solutions_white-paper_nov_2018.pdf#page=9) describes azimuth and closing distance guidance. This board uses simulator coordinates directly.

The tug waits for N1 at or below 1% and N2 at or below 5% on both engines. Its rear axle follows a cubic curve to a brake check 3.8 m ahead of the measured nose pin. The tractor reverses into place at up to 0.51 m/s, holds for connection, then waits for Push back. The path starts at the parked heading. Integrating the curved segment's lateral displacement gives the initial straight distance needed to finish on the parallel taxiway. After Set park, the tractor returns to the same bay around a 7 m radius turn. The jet retains its clock, fuel, engine state and wheel travel.

The [EATC Ground Operations Manual](https://eatc-mil.com/uploads/2017/Publications/EGOM%202020%209th%20public%20version.pdf#page=338) and [Changi ground operations guidance](https://id.changiairport.com/content/dam/cag/footer/conditions-of-use/GOSM.pdf#page=68) informed the brake handoff and disconnect sequence. Coastdown thresholds, approach speeds and timings are gameplay estimates. A single command stands in for ground crew coordination.

## Alder Sound and Gannet Bay International

Alder Air 738 flights can start on 36 or leave the existing hold on A. The latter path changes the active route on the current aircraft. It keeps fuel, engine temperatures, clock, positions and all actuator travel. The director turns onto 090°, climbs to 6,000 ft, schedules 235 kt IAS, then begins reducing speed at the start of the descent. The distance to 09L drives the descent, flap schedule and gear command. The 3° segment starts 12 km before the threshold and targets a point 275 m beyond it. A go-around uses the local circuit director in a coordinate frame rotated by 90°, extending the upwind leg for the longer runway.

`src/aircraft/gannet.ts` describes the two 3,800 × 60 m strips, their 1,600 m separation, parallel taxiways, E2 fillets and nose wheel stop at B2. The 09L threshold is at world (−3,900, −76,000) m. Positive u is east along the runway and positive v is south towards the terminal. The chart, markings, taxi director and ground checks share these coordinates. The director projects the main axle onto the route and accounts for wheelbase at the stop. Touchdown support excludes the parallel taxiways. At taxi speeds the support test checks the two main gear locations and the nose gear individually.

The shared city builds the islands in sectors. Welded terrain rings terminate at the water plane. A separate offshore water grid limits depth errors near the islands and airport. The hub begins construction 26.5 km from 09L in five stages, with a catch-up path for cameras inside 18 km. The island silhouettes on the chart are schematic. The route chart reports the aircraft's actual position, track data and fuel when opened.

The scale and approach draw on [FAA airport design guidance](https://www.faa.gov/documentLibrary/media/Advisory_Circular/AC-150-5300-13B-Airport-Design-Chg1-w-errata.pdf#page=91), [Boeing's 737NG airport planning data](https://www.boeing.com/content/dam/boeing/boeingdotcom/commercial/airports/acaps/737NG_REV_B.pdf#page=111), [the FAA approach discussion](https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap5_section_4.html) and the [250 kt reference below 10,000 ft](https://www.law.cornell.edu/cfr/text/14/91.117). The airfield, speed schedule, descent, fuel threshold and approach are fictional game estimates.

## B2 dispatch and the South Inlet approach

On arrival at B2 the player can stop the engines and request a tractor. The tug checks fan coastdown and the parking brake, approaches the actual nose gear from the equipment bay and couples. A successful push request switches the active route on the existing jet. The alternative **Stand B2** starts a cold jet facing south with a connected tractor.

The J1 and B2 push paths share a main axle model. B2 mirrors the turn using a local heading of 270° minus the aircraft heading. The solver computes the initial straight distance from the measured parking position, projects the curved segment onto the apron and keeps the tow eye at the moving nose wheel. After release, the tractor steers back to its bay. Taxi guidance follows the parallel centerline east, turns north and holds the nose wheel about 29 m short of the E4 bars so the pilot can see the markings. **Depart 27R** authorizes the crossing and left turn onto the runway. Both turns have a 32 m centerline radius.

The [FAA guide to airport markings and signs](https://www.faa.gov/air_traffic/publications/atpubs/aip_html/chap2_section_3.html) informs the location signs, red runway signs and paired solid and dashed bars. [Boeing’s 737NG planning manual, p. 123](https://www.boeing.com/content/dam/boeing/v2/airports/acaps/737NG_REV_C.pdf#page=123) distinguishes the nose gear steering limit from effective steering and shows how the nose, wheels and wingtips follow different paths. Gate positions, tug motion, hold distance and taxi speeds are simulator estimates.

The director and both navigation displays use the same curve from `homeCourse.ts`. The westbound leg tracks a smooth offset from x = −3,900 m to x = 6,200 m across the sound. Near the coast, remaining distance includes the arc into runway 36. The 1,700 m radius right turn uses ground speed and curvature for bank guidance, with radial error correction. A missed approach rejoins the Port Alder circuit. The farm belt and fishing harbor sit on the same coastline as the road and mountain terrain. Island and ridge materials share `coastalTerrain.ts`.

## B2 arrivals

The 738 and terminal share a local frame at the gate. In `arrivals.ts`, the floor sits 3.04 m above the apron. The aircraft's forward left door station, painted exit, cabin cutout and docking calculation use the same longitudinal coordinate. The bridge computes its endpoint from the actual parked pose, moves laterally first, then approaches the door. A shared uniform opens the paint, window backing and cabin liner. The frame follows the shell curvature. The bulkheads and luggage bins taper at the pressure vessel ends.

`session.ts` only admits a visit while stationary and parked at B2 or J1 with the engines off. Either a departing aircraft with the tractor ready or an arrival after shutdown can connect. The bridge waits until each fan is at or below 1% and each core at or below 5%. A timed eight-second extension hands control to the walker. Reboarding at L1 closes the opening and retracts the bridge before restoring the flight controls. The existing aircraft continues stepping throughout the visit. It retains its pose, fuel, clock and tractor state. The walking camera drives nearby detail selection while the parked 738 remains the traffic reference.

`terminalHall.ts` cuts through one 32 m section of the pier. Its glass tunnel, waiting hall, reclaim belt and pickup road share metre coordinates with the walking boundaries. Guided walks first find an unobstructed path to the aisle and remove redundant waypoints. Manual input cancels guidance. A local proximity sensor drives two sliding panels and the passable gap together. Both rendering and collection query suitcase positions at the same aircraft time. Passengers and transfers use the shared city models. Bridge travel, vehicle spacing and passenger flow are gameplay estimates.

The [FAA terminal planning guide](https://www.faa.gov/documentLibrary/media/Advisory_Circular/AC-150-5360-13A-Airport-Terminal-Planning.pdf#page=46) informed the sequence from gate through baggage reclaim to the curb. [Boeing's 737NG airport planning manual](https://www.boeing.com/content/dam/boeing/boeingdotcom/commercial/airports/acaps/737NG_REV_B.pdf#page=55) and the [US Access Board guide to accessible routes](https://www.access-board.gov/files/aba/guides/ABA-Standards-Guide_Chapters1-5.pdf#page=80) provided door and circulation references. The fictional layout has no accessibility or operational certification.

## Port Alder arrivals at J1

J1 uses city coordinates. B2 retains the local frame of its jet bridge. The aircraft pose locates the forward port sill and the first turning point outside the stairs. The rest of the J1 path follows the apron to the existing terminal at x = −276 m, through the two doors at x = −271.5 m, then along the path through the airport fence. Both the world detail selector and first-person camera use the passenger’s origin. The 738 stays parked and remains the traffic reference.

`alderArrival.ts` shares the 3.04 m sill, 17 rises, tread depth and platform length with `airStairs.ts`. The walking eye follows the slope across the tread noses. A single reversible sequence moves the chassis, lowers its feet, swings L1 forward and extends the forward guard. A shut-down request still waits for both N1 and N2 limits. Boarding reverses this sequence before flight controls return. The opening cuts the liner, glazing backing and paint together. The folding door uses a single hinge as a visual approximation of the plug door mechanism.

The model draws on [Mallaghan’s powered stairs](https://mallaghangse.com/products/passenger-stairs/self-propelled-passenger-stair) and [Heathrow’s apron guidance](https://www.heathrow.com/content/dam/heathrow/web/common/documents/company/team-heathrow/airside/useful-publications/Pax_on_ramp_guidance.pdf#page=4). We chose the dimensions and timings for the in-game jet. Temporary barriers lead away from the wing and around the adjacent light aircraft. Ground staff supervision and service traffic control remain implicit.

The two ground-floor portals fit the existing 59 × 39 m building. A 27 m bay contains the claim belt, information desk, seats, lights and automatic glass doors. Its geometry loads on the first J1 visit. The street address, other terminal rooms, upper floor and driving collision footprint stay in place. The Airport Road exit uses the existing two-metre walkway. The same bag motion and pickup distance apply at both airports, with the J1 carousel rotated a quarter turn.

## Gannet Sound road and ferry pier

The airport and the waterfront share the B2 passenger's coordinate system. In `aircraft/jet/causeway.ts`, a lane is a sequence of positions with horizontal distance, height, heading, grade, speed target and district. The outward lane starts at the existing pickup deck. The return lane ends with a turn behind the waiting taxis. `roadAt` interpolates by distance along the lane and handles the angle wrap. The pavement ribbons, lane paint, crossing, signs, wheels, steering, camera and oncoming traffic use those same samples.

The 3.66 m travel lanes follow the 12 ft example in the [FHWA design guidance](https://highways.dot.gov/media/46266#page=127). The 160 m approach curves, 241 m spacing between the two main towers, speed targets and maximum grade of 3.73% are design choices for this fictional waterfront. The low viaduct crosses the runway axis 975 m beyond the threshold. Its towers are displaced laterally from the extended centerline. Aircraft obstacle clearance has not been certified.

`walkTerminal` keeps the same passenger, bag, jet, clock and weather during a ride. The automatic driver looks ahead to slow before bends and stops. Hand driving uses a bicycle model relative to the local road tangent with limited lateral travel and assistance at the curb. The 2.70 m wheelbase follows the [2017 Prius brochure](https://cdn.dealereprocess.org/cdn/brochures/toyota/2017-prius.pdf#page=22). The two in-dash displays use the same surfaces as the Port Alder Prius. [Toyota's hybrid description](https://pressroom.toyota.com/2017-toyota-prius-liftback-sept16/) informed the motor and four-cylinder layers. Engine speed is estimated from road load. No recorded engine samples are used.

`city/aviation/causeway.ts` projects the player's lights onto the wet road shader in metres. The elevated terminal pickup deck retains its own material. Quay roofs, sea wall, ferry and pier remain visible from the air. `wharf.ts` builds street and deck detail for a landside visitor. Street groups have individual distance limits. The stall, lamp, bench, tree and roof support dimensions come from the same arrays as pedestrian collision. `groundTransport.ts` feeds both the airport and waterfront into the shared fleet and pedestrian batches.

### Parked aircraft shadows

The 738 key light covers a 52 m square at the aircraft. The camera moves with the passenger while that square stays at B2. When a walking or riding passenger is at least 80 m away and the sun has stayed in place, `scene.ts` reuses the existing 2,048 × 2,048 depth map via [Three.js LightShadow](https://threejs.org/docs/#LightShadow.autoUpdate). The parked model, visible materials and world keep rendering. Returning within 80 m, boarding, changing the sun position or losing the map resumes updates. WebGL restoration requests a fresh map explicitly.

## 738 final approach and pilot instruments

`aircraft/jet/ils.ts` projects aircraft position and wind-corrected track onto the destination runway. A positive localizer deviation points right, a positive glide deviation points up, and one full unit is two dots. Both navigation and pitch guidance use the same estimated three-degree wheel path ending 217 m into runway 36 or 350 m into 09L. The model puts a virtual localizer 305 m beyond the far threshold. Its sector extends to 18 NM within 10° and 10 NM within 35°. The glide pointer requires the inner 8° sector within 10 NM and an angle below 5.25°. The compact needles and glide pointer end at the threshold. The primary display keeps the localizer through the flare. On a valid approach inside the lateral scale, the green runway appears below 2,500 ft and rises over the last 200 ft using simulated wheel height. See the [737 display description](https://toulouse747.com/wp-content/uploads/2018/12/Boeing-B737-700-800-900-Operations-Manual.pdf#page=882).

Flight path vector selection is shared by both pilots for one flight. The [white symbol](https://toulouse747.com/wp-content/uploads/2018/12/Boeing-B737-700-800-900-Operations-Manual.pdf#page=877) uses angular drift from heading to ground track and vertical speed relative to horizontal ground speed. The pitch ladder and vector rotate together. A short tap on either FPV key projects a ray from the cockpit camera into aircraft coordinates, intersecting the same plane used to build the button faces. The key, P shortcut and settings checkbox share one action and preserve guidance. The EFIS indicators and primary displays reuse their existing maps.

The [FAA AIM, section 1-1-9](https://www.faa.gov/air_traffic/publications/media/AIM%20Basic%20w%20Chg%201%20and%202%20dtd%201-22-26.pdf#page=68) informed the course width of 700 ft at threshold, glide beam width of 1.4° and nominal service ranges. The [737 flight instrument diagrams](https://toulouse747.com/wp-content/uploads/2018/12/Boeing-B737-700-800-900-Operations-Manual.pdf#page=880) informed the two axes on the PFD. Source selection, front-course gates, transmitter locations and flare eligibility are simulator assumptions.

`primary.ts` draws the attitude display. A tap on either primary display sights that screen from its own pilot’s eye point. Tap again for the panel. In manual forward views `ApproachScale.tsx` puts the same fly-to needles in the gap between trim and flaps. Camera pitch and yaw suppress the duplicate during instrument scans. Once a hand-flown aircraft establishes on the approach with gear down and at least 25° of flap, the physics step records Final. That enables the existing safety checks even after an early handoff. The check never commands a flight control.

## 738 flight directors

The [737NG operations manual](https://toulouse747.com/wp-content/uploads/2018/12/Boeing-B737-700-800-900-Operations-Manual.pdf) describes the two F/D switches and takeoff cues in sections 4.10 and 4.20 and split-axis bars in Flight Instruments. Each F/D switch controls one pilot’s bars. The middle lever still follows automatic thrust. All three levers use one instanced mesh. Turn either director off in Flight control settings, with J or Shift J, or by tapping its switch. The two settings follow a manual departure from the hangar. I and Shift I focus the primary displays.

`guidance.ts` exposes target bank and pitch alongside its actuator demands. The pitch target combines current flight path angle and the incidence needed for the requested lift. During takeoff the director commands wings level, 10° down below 60 kt and 15° up afterwards. The game still cues rotation at 131 kt. The bars saturate at errors of 25° in bank and 12° in pitch. The angular scaling, transition to climb guidance, warning limits and removal below 50 ft on final are simulator choices.

`commandBars.ts` uses the current guidance result in CMD. After a disconnect it tracks the route leg and turn radius separately, sampling the same law at 20 Hz on a temporary copy of the jet. The airborne laws write scalar selections only. Taxi and tug commands never run on the copy. The simulated pilot retains thrust, yoke, pedals, flaps, gear and trim. Wind and sideslip change the requested bank. A localizer signal alone no longer selects the final speed on a manual descent. A missed approach clears the previous cues before the next physics step.

Both pilots share the primary texture until their switches differ. Only then does `instruments.ts` allocate a 256 × 256 texture for the first officer and omit that quad from the shared atlas draw. The independent map range uses the same strategy. Selecting the same settings again hides the extra mesh and stops its updates.

When the player takes control while studying either primary or navigation screen, `session.ts` keeps the current lens and its pilot eye. Cabin and exterior handoffs still select the forward cockpit. `views.ts` reserves the same space for the thrust and yoke controls on both sides of that transition. The available height depends on whether the flap controls wrap below the top row. The two displays share this calculation with different lens angles for the physical location of their glass.

## Clock and warning instruments

`jet/avionics.ts` shares the backlit parts of both clocks, warning panels and EFIS selectors on a single 800 × 320 atlas. The two tilted clock faces use the actual main panel transform. The rest of the artwork lies on the switch caps and front surfaces of the fixed glare shield. The [737NG EFIS layout](https://toulouse747.com/wp-content/uploads/2018/12/Boeing-B737-700-800-900-Operations-Manual.pdf#page=929) and [clock diagrams](https://aerocadet.com/cbts/pdf/b737ng-flight-instruments.pdf#page=169) informed the arrangement.

The upper FLT timer accumulates airborne simulation seconds. The ET timer includes taxi and the rest of the session. Both change from minutes and seconds to hours and minutes at one hour. The atlas changes only at a displayed second or caution transition. The sweep hands move separately. The caution logic monitors flight warnings, fuel below an estimated 600 kg, engine power loss aloft and incomplete gear travel in a descent below 500 ft.

### 738 roll and spoiler geometry

Each detailed wing has four flight spoilers between two ground spoilers. The [737 NG flight controls description, pp. 780–783](https://toulouse747.com/wp-content/uploads/2018/12/Boeing-B737-700-800-900-Operations-Manual.pdf#page=783) describes the up-aileron side and the start of roll assistance at about ten degrees of wheel movement. In aircraft space positive roll lowers the negative-Z wing. Its aileron rises, followed by its flight spoilers. `jet/spoilerMix.ts` combines that movement with speed brake travel for the mesh, actuators, both displays and the flight model. The ground pair responds only beyond the airborne speed brake limit.

Each bank loses lift in proportion to its local travel. The mean drives the polar, the difference changes the bending on each side and the flight panels assist roll. The ailerons still work inside the central wheel range. Disturbed wake drag offsets the reduction in induced drag at altitude and fades out in ground effect. The [extended speed brake indication, p. 794](https://toulouse747.com/wp-content/uploads/2018/12/Boeing-B737-700-800-900-Operations-Manual.pdf#page=794) uses actual lever travel with a small dead band below 800 ft or with at least 25° of flap in flight. Roll input by itself leaves the caution off.

Each rod follows a lug transformed by the same swept hinge as its panel. The barrel pivots on a fixed bracket. The gland stays on the barrel as the exposed rod changes length. The draw for the 18 moving cylinder parts on each wing is hidden at rest. Panel ribs and clevises share the existing wing and panel batches. The flap carriages still move independently below the spoiler wells.

### 738 wing bending

The flight integrator drives a damped bending response on each side at the physics timestep. The input is aerodynamic lift relative to dispatch weight plus a speed-dependent differential from wheel input. Tire support and the vertical component of engine thrust are excluded. At a runway start the wings carry no lift. In an airborne start they begin loaded. Changing cameras never restarts the response.

The [Boeing 737NG winglet description, section 5](https://mentourpilot.com/wp-content/uploads/2020/10/Wingtip_Devices-Doug-McLean-Boeing-flight-safety-conference-2005.pdf#page=18) gives about 15° of outward cant on the ground and 6° in one-g flight. Three spanwise sections outside each pylon share their end profiles. Each assembly moves with its spar, including slat guides, flap tracks, aileron, spoiler mounts and moving rods. The tip rotates with the navigation lens and the coloured airfoil strips. Only the 45 points at its inner ring need a vertex update. The road and aircraft views share the bending model.

[FAA correspondence on 737 overwing exits](https://downloads.regulations.gov/FAA-2016-5447-0004/attachment_1.pdf) describes the slip-resistant route. The painted arrows here follow the individual leaves inboard. The stencil, seams and static discharge wick positions are illustrative.

### Exterior lights on the 738

The [737NG Operations Manual, Aircraft General 1.40.2](https://toulouse747.com/wp-content/uploads/2018/12/Boeing-B737-700-800-900-Operations-Manual.pdf#page=460) describes the lamp layout. The port wing shows red forward and starboard green. Both show white aft. Two white wing strobes and one tail strobe flash together. The fuselage carries two red beacons. Wingtip sources use their own spar transforms after the wing bends.

`jet/exteriorLights.ts` automates the crew actions. Pushback and running or spooling engines enable red flashes. Takeoff power with brakes released, rolling above 36 kt or being airborne enables white strobes when clear of the tug. Each group flashes every 1.2 seconds with a half-cycle offset. The pause-aware clock uses the frame interval before cruise acceleration. Reduced motion holds both groups at a dim steady level while enabled.

One depth-tested instanced draw handles the nine glows. A packed vertex attribute weights the wing and logo lights, white flashes and red reflections on the aircraft. The skin shader follows the moving surfaces without adding a light or a shadow pass to the city.

### Alder Sound inlet and the divide

`highlands/divide.ts` samples the snow ridge, shoulder and inlet spur on one horizontal grid with 48 m spacing. Each horizontal position on the divide has one height. Adjacent triangles share vertices and normals. The shorter vertical change chooses the diagonal of a cell. Elevation, exposure and slope blend forest, stone and snow into the same material used on the coastal islands. The [National Park Service description of glacial terrain in the Cascades](https://www.nps.gov/mora/learn/management/upload/Geologic-Features-and-Processes.pdf) informed the peaks, bowls and ridgelines. The terrain is invented for Port Alder.

The inlet uses the actual turn radius and tangent positions from `homeCourse.ts`. The divide is a sibling of the lake scene so a distance check on the boathouses cannot remove it on the approach. The distant Ridge Highway mesh now keeps all of the outer survey bands. Their grass normals join inside each tile. The physical road samples, trail ruts and the mountain under the car still use the existing cross sections. The airfield terrain keeps the original random stream for all runway objects.

Both Ridge Highway detail levels use the same atlas, shading and height-based colours. On the grass strips the U coordinate carries the transition into the outer slope. Beyond 86 m, adjacent strips reference a common vertex for each lateral band and half-metre survey station. The asphalt keeps its own road markings and longitudinal UVs. All survey strips face up and cull reverse faces. The structural deck over Alder Creek has separate geometry.

### 738 taxi and landing illumination

The [737NG operations manual, forward overhead](https://toulouse747.com/wp-content/uploads/2018/12/Boeing-B737-700-800-900-Operations-Manual.pdf#page=441) and [Boeing maintenance manual, chapter 33](https://electronicsandbooks.com/edt/manual/Hardware/B/Boeing/737/737-678_HAP_SDS_D633A101-HAP_TD/PDF/33___039.PDF#page=196) inform the placement of the fixed landing and turnoff lamps and the steering light. The crew logic in `jet/lightSwitches.ts` draws on the [FAA AIM guidance on use of aircraft lights](https://www.faa.gov/Air_traffic/publications/aim_html/chap4_section_3.html). The procedures, angles and photometry are simplified for the game.

The two reflector pairs fit the fixed inner leading edges. The turnoff pair faces outboard, the landing pair nearly straight ahead. The steering light follows the lower fork and its suspension. `airfieldSurface.ts` registers the Port Alder materials and picks up the two Gannet runways and aprons as they stream in. Only the jet scene binds the extra shader. `groundLights.ts` transforms the pavement into aircraft coordinates, evaluates the cones at each visible surface and uses local wet roughness and the viewing direction to shape the reflected component. One weaker, shared nose spotlight remains for nearby objects.

Below 7 m/s the captain leans forward 16 cm and up 9.2 cm to see closer pavement. The offset eases out by 20 m/s and when looking to the side or down at the displays. The flying eye point and aircraft pose are unchanged.

### Pilot lighting controls and taxi signs

The forward overhead is part of the 738 flight deck. The ten circuits in `lightSwitches.ts` determine the order of the physical levers, touch targets and keyboard focus. Each flight holds a sparse set of manual choices. Any unselected circuit continues to follow the crew. The tug inhibits the forward beams and white strobes. The steering light also needs the nose leg down and locked. These simulator interlocks take precedence over either source of commands and leave the selection intact.

Opening Lights pauses the flight and clears held controls. The camera looks at the installed switch plate. While paused, only that assembly draws on a change of selection or size. A mask for lamp state, manual selection and interlocks avoids repainting the face when nothing changes. A single instanced batch holds all ten levers. The plate and native controls use the same projected width, including when the phone rotates. Closing the panel restores the flight view and leaves guidance engaged if it was active.

The [FAA AIM, airport signs](https://www.faa.gov/Air_traffic/publications/atpubs/aim_html/chap2_section_3.html) describes black lettering and arrows on yellow direction and destination signs. On 36 the exit faces look back along the runway. The apron face stands across the end of C, clear of the return lane. The sign bases share the city batches and their housings enter the ground collision grid. The dimensions and locations fit Port Alder's compact layout.

### The South Inlet approach

In the shared city, `fieldSurface` cuts a 2,980 × 2,224 m opening south of Port Alder. The replacement surface uses the same height and world axes as the surrounding grass. `lowlands.ts` paints crop rows, drains, a canal and lanes into a single map over several build steps. Both ends of the main road and every farm drive use the same road functions as the bridges and yards. The southern continuation meets the village road at (3760, −356). The pond feeds the canal, which reaches the sea at a tide gate.

`steadings.ts` places roofs, silos, covered crops and windbreaks on this plan. The trees share a mesh and have per-instance transforms and colours. The city obstacle grid receives the buildings and trees. The night lenses follow the world lighting and rain. At 9.7 km from the district centre, the structures, trees and lamps leave the scene together. The terrain stays visible so altitude and camera direction cannot expose a hole.

The [Skagit Delta drainage overview](https://ofm.wa.gov/wp-content/uploads/sites/default/files/public/about/publications/riparian-taskforce-2024/AppendixH/PDF%202.%20Skagit%20Delta%20handout.pdf#page=2) and [Washington NRCS hedgerow guidance](https://efotg.sc.egov.usda.gov/api/CPSFile/18091/422_WA_CPS_Hedgerow_Planting_2008_pdf#page=1) informed the layout. The inlet is fictional. The regression test checks the inset edges, the main channel and a conservative 1 in 50 slope from the threshold.

### 738 main flap tracks and hangar inspection

In `wing.ts`, each main flap uses the same swept hinge and extension law to build the track and to pose the flap in flight. In `flapTracks.ts`, sample the two ends of the axle separately. An outer rail made by duplicating the centreline missed the height of the roller by several millimetres at large deflection. Offset the guide lips normal to the path and turn the end stop with its tangent. The screw pivots at the spar bearing. Its rotation follows the distance to the moving nut with a 24 mm lead. Two arms carry the load from the nut around the guides to the underside bracket. The slotted guides on the second leaf remain independent.

The 738 hangar uses the flight actuator, detents and aircraft mesh. In **Flaps → Drive**, the chosen fairing skips the first part of its index buffer, leaving the carriage, bracket and pins visible. Selecting any other camera draws the full batch. For Track and Drive the existing hangar rim light swings under the wing. The camera does not add a light to the flight renderer. A single generated atlas in `wingPaint.ts` maps to the top chord samples of the moving surfaces. Keeping the exit lane on a separate strip avoids stamping text over the arrows.

The [737 carriage description](https://electronicsandbooks.com/edt/manual/Hardware/B/Boeing/737/737_ALL_CMMOHM_D6-17370_TD/PDF/CMM-27-55-73-81205-20090701-011-___.PDF#page=12) informed the screw and track arrangement. The [exterior markings catalogue](https://e.jcaero.com/web/content/804?download=true&unique=b2698acc7b898dffa00dde0ca6cd0d55e6b5c5af#page=31) and [737-800 exterior inspection walk](https://s2c5cf842c44ae19b.jimcontent.com/download/version/1568037031/module/11416647521/name/EXTERIOR%20INSPECTION%20B737-800%20-%20Sjapstore.com.pdf#page=6) informed the stencils and the two aileron discharge wicks per wing. The geometry and artwork are original.

### 738 root transmissions

The [737 flap transmission test stand](https://www.emprise-usa.com/test-stands/boeing-737-and-757-flap-transmission-test-stands) distinguishes four positions on each wing. A [737NG technician’s close-up of transmission 4](https://www.sjap.nl/flap-driveshafts-gearbox-action/) shows the drive on the left inboard flap. These references inform the count and general location. The dimensions and linkage are original estimates.

Each inner main leaf has two drives. The existing outboard support uses the curved tracks. At the fuselage, an identical support would cross the leg channel. In `rootTrack.ts` the fixed screw runs behind the well. Transform the trunnion with the swept flap, then intersect the circle swept by the rigid link with the screw axis. The forward solution locates the shoe. Its travel sets the screw angle at the same 24 mm lead as the other drives. The root hardware shares the screw geometry already built for that wing.

**Flaps → Root** removes the access plate beside the selected wheel well and skips the two skin ranges and the small root fairing. The exposed rib sections are built on first use and attached to their respective leaves. Normal cameras restore the draw ranges and cover. **G** and the existing gear button use the flight timer in this inspection. Changing between Root and Gear preserves the command. Leaving these cameras commands extension. Runway starts create a new ground state with the gear extended.

### 738 main gear doors and shock struts

The [737NG main gear door description (ATA 32)](https://fliphtml5.com/ognnl/nzbs/B737_NG_B1%3AB2%28CFM56%29_-_ATA_29%2C_32/215/) informed the three door attachments. In `mainDoors.ts` the centre panel bolts to the upper cylinder. The outer door hinges at the wing sill and follows a crank on the trunnion. The inner door hinges on the centre panel. A bellcrank follows the angle of the side brace in the leg frame. Intersect the circle around each hinge with the circle around its crank pin to solve the two constant-length pushrods. Keeping the same solution when the pilot reverses the gear avoids a jump. The inner door curves around the exposed tire.

In `gear.ts` only the piston and axle slide along the rake as the strut compresses. The two torque links fold at a common pin determined by their fixed lengths. Both sides share one posed geometry. Recompute its positions and normals only when gear travel or shock compression changes. The tires keep their independent rotation.

**Flaps → Gear** keeps the wing intact. Both service cameras show three jacks and lower the hangar by 235 mm. Keep the jacks visible during the return stroke if the player switches views. The [737NG airport planning manual, §5.4.5](https://www.boeing.com/content/dam/boeing/v2/airports/acaps/737NG_REV_C.pdf#page=153) and [ATA 07 training illustrations](https://fliphtml5.com/ognnl/jdkl/B737_NG_B1%3AB2%28CFM56%29_-_ATA_00%2C_31/221/) informed the layout. Dimensions and contact points are fitted to the model.

### 738 tire rotation

Use the [Goodyear aircraft application chart, Boeing 737-700ER/800/900](https://www.goodyearaviation.com/resources/pdf/Application-Charts-2022.pdf#page=5) for the 16.5 inch main section on a 21 inch rim and the 7.75 inch nose section on a 15 inch rim. The two rolling radii remain 570 and 343 mm to fit the existing axle heights. In `gear.ts` each surface of revolution shares the wheel batch. The full tire has four recessed grooves, two raised sidewall ridges, balance marks and a recessed hub. Move each main wheel 251 mm out from the leg centre and give the inner tire enough room above the stowed axle.

`wheelSpin.ts` tracks tread speed in metres per second for the main and nose axles. Integrate the difference between tread travel and ground distance at the flight physics rate. Add that offset to the existing taxi distances before converting to radians. The original paths retain the yaw correction on each main wheel and the signed tow distance during pushback. The wheel state feeds the mesh and sound without changing the aircraft force calculation.

The [737NG operations manual, Landing Gear Operation](https://toulouse747.com/wp-content/uploads/2018/12/Boeing-B737-700-800-900-Operations-Manual.pdf#page=1457) describes braking the mains during retraction and stopping the nose wheels on snubbers. The main brake builds over the first 2.5% of travel. The unbraked pair coasts until fully stowed. At touchdown the nose tires wait for the pitch to fall below 0.003 radians. A grip-dependent limit controls how quickly each tread reaches pavement speed. The dry target uses the [NASA runway study, p. 26](https://ntrs.nasa.gov/api/citations/19760004993/downloads/19760004993.pdf#page=26). The time constants, friction model and wet response are estimates.

For touchdown sound, keep the vertical impact tied to sink rate. Drive tire scrub from the remaining longitudinal speed difference and shorten its tail as the wheels spin up. The nose contribution is strongest at the pilot position. Both contacts use the existing impact and bandpass noise sources.

## Gannet Bay north shore

`bayRidge.ts` measures north and east from the threshold of 09L. The terrain query interpolates the same two triangles per 80 m cell used to draw the slopes. The jet checks the field above 500 m here as well. `bayBuildings.ts` creates indexed podiums and chamfered towers with a shared façade map. Their footprints and heights feed the existing obstacle grid. `bayBlocks.ts` lays out blocks, streets, parks and close trim. `bayFront.ts` supplies the hall, port and quay. The street layer at the west end follows the existing Sound Bridge ride.

The layout draws on [Vancouver's protected views](https://vancouver.ca/home-property-development/protecting-public-views.aspx), [downtown tower spacing](https://guidelines.vancouver.ca/policy-rezoning-downtown.pdf#page=13) and [Seattle's promenade and piers](https://seattle.gov/waterfront/visitor-information). Gannet is fictional. Heights and separation are design estimates.

## Bay Roasters on Quay Street

The fourth market stall supplies the 10.8 × 16 m footprint in `jet/pier.ts`. `cafeShell` leaves the street entrance clear in the building mesh. `wharf.ts` creates the furniture, machine, sliding doors, glass and lamps within 152 m on the road or walking session. The café uses the same shopper position, clock, rain cover and door fraction as the walk from B2. Lamp pools are evaluated on the room material.

The 2.6 m doorway and fittings share their dimensions with pedestrian collision. A six-metre grid limits clearance queries to nearby obstacles. The guide searches inside the room, then uses the promenade on the street side of the shops. A manual step interrupts the guide. The visitor carries a bag and coffee independently. At the bar or the window, `useCoffee` verifies reach before advancing to the next stage. The machine fills one cup from the left group over six seconds of simulation time.

Reference dimensions come from the [Linea Classic S two-group installation guide](https://au.lamarzocco.com/wp-content/uploads/2023/09/instguide-lineaclassics-may23a.pdf#page=1). The [US Access Board route guide](https://www.access-board.gov/files/ada/guides/accessible-routes.pdf#page=12) and [2010 standards](https://www.access-board.gov/guidelines-and-standards/buildings-and-sites/about-the-ada-standards/ada-standards/) informed the opening and low service counter. The game has no accessibility certification.

## 738 flap track covers

`jet/fairing.ts` builds the fixed nose into its spar and the removable rear cover into its Fowler flap. Seal retainers and access panels follow the same longitudinal stations and elliptical facets as the cover. A local tangent fixes each fastener to a sloped face. The builder reuses two flat polygon templates per screw size and merges the parts into the existing geometry before adding brackets. In **Drive**, the index range skips the rear cover and all its fasteners together.

The [737NG ATA 57 seal overview](https://737playbook.cn/wp-content/uploads/2020/11/seal_replacement_overview08232019112159.pdf#page=1) shows the relationship between seals, retainers and the fairing. The [ATS flap support catalog](https://www.atsmro.com/wp-content/uploads/2026/03/ATS_PMA_STC_WINTER26.pdf#page=100) provides context for the end bulkhead. Individual fastener positions, catches and panel outlines are estimates.

The **Track** camera moves its eye and orbit target together with the actual flap angle. A separate framing limit reserves space for the flight buttons and camera bar on short displays. Moving the flap leaves player zoom and orbit adjustments intact.

## 738 flap drive stations and circulating ball nuts

The [Boeing component index](https://electronicsandbooks.com/edt/manual/Hardware/B/Boeing/737/737_ALL_CMMOHM_D6-17370_TD/PDF/FM___139.PDF#page=91) pairs opposite stations. In `flapStations.ts`, count across the airplane from left tip to right. L1 and R8 are the outer pair, L2 and R7 are the middle pair, L3 and R6 sit under the inner main flaps. **Root** selects the separate 4 or 5 drive by the wheel well. Switching sides reflects the camera and work lamp. Each wing owns its root lid. Place the exposed ribs and hole flanges at the signed span of the surface sample.

The [737 carriage description](https://www.electronicsandbooks.com/edt/manual/Hardware/B/Boeing/737/737_ALL_CMMOHM_D6-17370_TD/PDF/CMM-27-55-72-81205-20090701-009-___.PDF#page=13) informed the supports. `ballNut.ts` instances three hollow housings on each wing. Transform the axle with the moving flap, align the bore with the pivoting shaft without applying shaft spin, then apply the bend of that wing bay. Short opposing trunnions leave the middle of the axle clear for the thread.

**Nut** builds a section the first time a player opens it. The selected shaft supplies its angle even while the full aircraft is hidden. The thread origin, lead and initial position match **Drive**. The camera stays with the nut while the shaft turns and translates. The [THK return pipe diagram](https://www.thk.com/eu/en/products/ball_screw/selection/0008/) informed the illustrative return path. In `nutSection.ts`, space 28 balls by arc length on one closed path with a helical load segment and a curved return. Advance them at half the relative helical surface speed. Deriving each position from shaft angle lets the same ball retrace its path when the player reverses the flaps.

## 738 integrated standby flight display

The instrument sits in the 91 mm gap between the captain’s map and the upper engine display. Its 83 mm square face follows the [ATA 34 training dimensions](https://fliphtml5.com/ognnl/yqtw/B737_NG_B1%3AB2%28CFM56%29_-_ATA_34_Pt_2/). [Boeing’s illustration at the ICAO RVSM seminar](https://www.icao.int/sites/default/files/sp-files/SAM/Documents/2002/RVSM/BoeingRVSMSem-Chen.pdf#page=12) informed the bezel, two vertical tapes, controls and heading ribbon. The [737NG flight instrument summary, pp. 163–165](https://aerocadet.com/cbts/pdf/b737ng-flight-instruments.pdf#page=163) describes APP, BCRS, HP/IN, STD and the reset interval. All artwork is generated in the simulator.

`standby.ts` keeps one pressure value in hPa. The selector moves in 1 hPa or 0.01 inch increments. STD substitutes standard pressure and leaves the saved value alone. The altitude calculation uses a standard troposphere and rounds to ten feet. Speed blanks below 30 kt. Both displays use the same approach receiver. APP draws the two scales and any received pointers. BCRS reverses the lateral cue and removes the vertical scale. These selections have no effect on guidance.

`standbyDisplay.ts` paints the display and the legends on one atlas. Rays hit the installed instrument in the tilted panel’s coordinate system. The close lens uses the captain’s eye. The hangar moves its controls below this lens and restores the previous layout on exit. In flight, changing to manual keeps the close view. Hold RST for two seconds and release to start ten seconds of simulated attitude realignment. A drag or pinch cancels the press.

## 738 seatback displays

Each window seat now has two eye positions. The original lean towards the glass keeps the engine and flap sight lines. Look in moves the eye back over the cushion and turns towards the aisle. Screen frames the preceding row's physical display. A ray hit on that glass focuses it, then changes pages. Home restores the original window eye. The captain's avionics and the passenger screens share flight data and have separate controls.

The 222 × 125 mm panel takes its size from [a 737-800 retrofit](https://news.delta.com/media/image/55766). The choice of route and flight data follows [Panasonic Avionics' passenger map description](https://www.panasonic.aero/blog/blog-post/how-we-make-moving-maps-bringing-3d-interactivity-to-the-cabin). The carrier art, hardware layout, graphics and mounting details are original to Alder Air.

`passengerMap.ts` projects world metres north up. The map shares the island centres and runway locations with the scenery, the turns with the approach director and the outbound and home paths with the navigation displays. Ground speed includes slip and wind. The arrival estimate comes from PROG and ends at the runway threshold. A go-around shows the local circuit at the appropriate airport. Manual flight can leave the route and force the view to zoom out.

`cabin.ts` projects each seat's bounding box against the camera frustum in aircraft coordinates. It rejects a distant seat when its entire projected box lies within a solid rectangle in the shell of the preceding seat. The compacted instance buffer renders the existing full seat geometry. The occupied passenger's screen is separate so a change of page updates just that texture.

## 738 aft galley and stabilizer roots

[The manufacturer's 737 NG specifications](https://www.boeing.com/Commercial/737ng) give a maximum of 189 passengers for the 737-800. The original model had 32 full rows of six. Alder Air now uses 30 rows of six with a rear service area. The [Qantas 737-800 seat plan](https://www.qantas.com/infodetail/flying/inTheAir/ourAircraft/738-12J162Y.pdf#page=1) shows the general relationship between rear seating, lavatories and galleys. The single-class layout and cabinet arrangement here are original. The 32 pairs of windows stay at their existing stations. Two aft service partitions and the rear doors separate the last row from the worktop.

Cabin, Aisle and Galley place the camera between the partitions. The lens uses sight lines to the exit sign and the nearest extended wheel. The camera moves slightly forward along the aircraft centreline on short displays. Dragging and zooming still work.

Five bays fit [ATLAS half carts](https://www.aviopack.com/products/atlas-half-size-meal-trolley-178). The 301 × 405 × 1,030 mm trolley has four pairs of wheels. The centre cart rolls 676 mm over a 2.4 s cycle. It releases a quarter-turn lock before releasing its wheel brake. Wheel rotation follows distance travelled, and the brake sets again at full travel. The animation can reverse mid-stroke. Movement is allowed in the hangar or at a shut-down J1 or B2, using the same checks as passenger access. The tug can accept a push request during service but waits for the cart to stow before moving.

The original fixed tail skin ran through the two beverage stations. For each chord sample, `stabilizerSkin` solves for the intersection of the swept airfoil with the fuselage loft, ending 30 mm inside the painted skin. The inner liner sits 67 mm inboard at the widest point. The external sections and live elevator hinges retain their original coordinates. The actual tail mesh, including its shadow geometry, has the new root profile.

## 738 reading lights and cabin trim

Boeing describes [switch placement and interior lighting on the 737-800](https://boeing.mediaroom.com/2010-12-10-Norwegian-Air-Shuttle-Takes-First-737-With-Boeing-Sky-Interior). Its parts catalogue identifies [a passenger service unit with a speaker and air outlet](https://shop.boeing.com/cpd/bpp_417n3011-802b) and [the middle reading key](https://shop.boeing.com/cpd/bpp_70071). Alder Air uses an original housing and placards. Each half row has three vents, three lenses and a bank of lettered buttons. The blue crew-call key sits apart from those buttons.

A lamp belongs to a seat. The aircraft carries twelve independent bits for rows 10 and 24. The panel uses passenger order on both sides. The starboard frame rotates through 180 degrees around the cabin vertical so that F remains the window light. Overhead taps intersect the plane of the fittings in aircraft coordinates. A separate check for the small key below the map leaves the glass available to switch pages. The reading controls never take over from guidance.

The fabric shader evaluates the three possible light cones for the nearest half row in local space after applying the seat instance matrix. It interpolates from each lens towards its own tray, with a soft edge, distance falloff and a stop at the seat in front. A cool contribution to the ceiling and upholstery follows the existing day and night blend. The light cannot enter the exterior lighting pass. The camera fitting helper balances the upper and lower viewing angles around the space needed for controls.

### 738 cockpit illumination

The [737 NG flight instrument summary, pp. 158 and 179](https://aerocadet.com/cbts/pdf/b737ng-flight-instruments.pdf#page=158) describes the captain's four display unit controls and ambient compensation. [AviationHunt's panel diagrams](https://www.aviationhunt.com/b737-cockpit-lighting-control/) show main panel lighting on P1 and P3, background and AFDS flood controls on P1, and the separate flood and panel knobs on P8. The in-game panels combine these references. Rotary travel, positions, lighting curves and initial settings are estimates. The geometry and artwork are original.

The 738 carries twelve dimmer values. A new start from the hangar copies its settings. The captain selects the brightness of the left primary and navigation displays and both centre screens. The first officer has separate right-side controls. Display units retain an ambient minimum. The display renderer scales the colours at each quad independently, including when the two pilots share one texture. When map ranges or flight directors diverge, the first officer's separate material inherits its own gain before the next redraw.

The airframe transform cancels out of the local light calculation. Geometry normals follow moving and instanced parts. The two panel zones, AFDS controls and pedestal receive separate washes. Panel lettering uses the existing printed face maps. The screen texture, cockpit windows and world materials stay outside the wash. The pilot can tap a bank in its mounted position. A paused, orthographic view draws the same bank and reads the same layout for touch targets. No extra scene lights, city render or shadow map are needed for that view.

### 738 control wheels

Each column pivots at the floor and carries a bearing for the wheel. The filtered aircraft commands drive both columns together. The wheel and the spoiler mixer use the same 87.5° roll reference. The paired thumb switches on each outboard grip use the same half-degree trim steps as the keyboard and the flight panel. The opposite grip carries three independent reminder drums. The card, labels and digits share one 512 × 768 texture. Changing a digit moves its texture coordinates.

The [737 measurement drawings, pp. 49–51](https://www.homecockpit737.com/assets/pdf/BOEING-737-MEASUREMENTS.pdf#page=49) informed the 345 mm span, 195 mm height, 710 mm hub height and tapered clip. The [737 NG operations manual](https://toulouse747.com/wp-content/uploads/2018/12/Boeing-B737-700-800-900-Operations-Manual.pdf#page=585) describes the disconnect controls. The [aircraft performance study, p. 64](https://ntsb-reports.com/data/20210702103407/2021-07-02-Boeing-737-275C-N810TA-Rhoades-Aviation-Honolulu/media-file/27238/Aircraft-Performance-Group-Study-Attachments-5-9-A7-Full-Release#page=64) gives unloaded travel for an earlier 737. The simulator uses that value as an estimate for the 738.

Yoke uses a separate inspection eye. A first tap selects a detail. Close views follow the wheel transform, so the next tap can operate the switch or digit as the aircraft turns. The flying eye remains fixed for the sight line test. The test projects the vertices of both wheels against the lower edge of the primary display at 17 roll settings and three column positions.

The shared drag surfaces handle native touch start locally before the browser can claim a long gesture. Pointer capture still owns each axis separately. This keeps later finger taps available for flaps, trim and camera controls during a sustained input.

### Alder Air 380 at Gannet Bay

The aircraft picker loads a separate `a380.html` entry. Its scene uses the same `coast`, `soundWater`, time, weather, runway, E4 and terminal code as the existing flights. The scenery moves relative to the main bogies. B3 uses the same stand coordinates in both views. A visitor sees a parked airframe there. When flying the 380, the player owns the moving aircraft and passes the bridge position to B3. This is local to one session.

The [Airbus A380 airport planning manual, sections 2.2 and 2.3](https://www.aircraft.airbus.com/sites/g/files/jlcbta126/files/2023-12/ac_a380_1223.pdf#page=34) supplies the envelope, engine stations across the wings, gear layout and loaded sill heights. Model coordinates are metres aft of the nose, above the ramp and to port. The flaps and their track fairings use the same moving mesh. Both door positions are shared with the boarding equipment. Rotunda positions, detail profiles, poses and timing are estimates.

The guided circuit follows an analytic ground track, levels above the ridge, then turns back towards 27R. It integrates speed, fan spool, steering, gear and flaps in steps of at most 50 ms. The scripted speeds and descent are independent of the 738 flight model. Each engine drives its own fan and Web Audio synthesis. Select **Tour** for automatic camera changes, or choose a fixed preset to stay with one view.

The east approach adds Lantern Point. The coast road follows the same shore stations as the terrain. Flight height queries interpolate the two rendered triangles of each terrain cell. The airport and the island load together at Gannet Bay.

#### 380 moving surfaces, gear and engines

The [Airbus flight control overview, page 3](https://www.fzt.haw-hamburg.de/pers/Scholz/dglr/hh/text_2007_09_27_A380_Flight_Controls.pdf#page=3) informs the panel layout. Each half wing carries two droop noses, six slats, three flaps, three ailerons and eight spoilers. Two elevator panels per side and upper and lower rudders move independently of the fixed tail. Split the fin paint at the hinges. The wing skin and movable panels use two indexed meshes. Rebuild vertex positions and normals from their neutral pose when a demand changes. Apply the same spanwise bend to the engines and navigation lights. A damped estimate of lift drives tip displacement. Manual inputs and guided changes in attitude drive the same actuators.

The [Airbus gear diagrams](https://www.aircraft.airbus.com/sites/g/files/jlcbta126/files/2023-12/ac_a380_1223.pdf#page=71) inform the fold directions. Cut the five wells out of the textured skin, fairing and wing roots. Sample the lower envelope before clipping to fit the door leaves. A single reversible travel coordinate drives the doors, nose leg, wing trucks and body trucks. The body axles move aft before the wing doors open inboard. Keep the shorter strut leaves open when down. Drive wheel rotation from accumulated travel.

Render the ten main wheel pairs as one instance group in airframe coordinates. The nose wheels have their own size and steering axis. Expand these same matrices when baking the static B3 visitor. The [side view of F-WWOW approaching Toulouse](https://www.flugzeug-bild.de/bild/passagierflugzeuge~airbus~a-380/68394/airbus-industries-f-wwow-airbus-a380-841-28052014.html) shows the forward axles hanging lower on both sets of main gear. The angles and free strokes are visual estimates.

`widebody/undercarriage.ts` solves the five strut lengths and truck angles against the runway in the same rotation order as the aircraft. The first axle rolls the beam toward level before the full truck shares the load. Spring displacement and braking pitch affect the airframe and attached cameras. Flight guidance retains the nominal loaded-height datum. The two arms on each strut pivot on the moving knee. Reset the beam and strut to stowage attitude as the doors open, before folding begins.

Each of the eleven axles integrates distance from its own contact speed, including the path difference in a turn. Only the rear body axles countersteer. Relative speed drives rubber scrub while vertical closing speed drives the first-contact sound. The nose pair and main trucks have separate positions and sound envelopes. Rain slows spin-up and softens the scrub.

The [Trent 900](https://www.rolls-royce.com/products-and-services/civil-aerospace/widebody/trent-900.aspx) fan and the sound graph use 24 blades and the [EASA E.012 reference LP speed](https://www.easa.europa.eu/en/downloads/7779/en#page=15) of 2,900 rpm at 100% N1. Each engine has separate fan orders, core, inlet, starter and exhaust sources. Use the camera's position and right vector in aircraft coordinates for exterior stereo. Cabin and cockpit views attenuate high frequencies. Only the [inboard engines](https://www.aircraft.airbus.com/sites/g/files/jlcbta126/files/2022-04/Airbus-FAST_Special_A380-Nov16.pdf#page=22) move their sleeves and develop reverse power.

#### A380 wing loading and track motion

Positive Z is port. Use the [lift change from opposing ailerons](https://www.nasa.gov/aeronautics/aeronautics-stem/bga/ailerons/) and the actual spoiler command for each wing. A damped differential displacement adds to the common bend on one side and subtracts on the other. Scale it with dynamic pressure and fade it out at taxi speeds. The hinge motion, box geometry, pylon attachments, wingtip lamps and exterior camera guard all sample the same two displacements. Use the gradient at the engine station to rotate the entire nacelle around the top of its pylon.

The upper wing skin contains its walkway boundaries and seams in the mesh. The fixed batch only changes vertex height and the spanwise normal. The moving batch still applies full hinge and track motion. Separate the flap hinge aft of the spoiler pocket from the aileron hinge. Tracks 2 through 6 have paired rails, a fixed nose and a separate aft fairing pivot. Check the three trailing-edge panels and five lower fairings against the [extended flap clearances](https://www.airbus.com/sites/default/files/2021-11/Airbus-Aircraft-AC-A380.pdf#page=33) and [track clearances](https://www.airbus.com/sites/default/files/2021-11/Airbus-Aircraft-AC-A380.pdf#page=38) in Airbus AC A380 section 2-3-0. These are ground dimensions, before adding lift or pitch.

#### A380 intakes and three-shaft starts

All four fans share one geometry with 24 swept blades, a rounded spinner and a curved spiral. The [manufacturer's specification](https://www.rolls-royce.com/products-and-services/civil-aerospace/widebody/trent-900.aspx) and [cutaway](https://www.rolls-royce.com/~/media/Files/R/Rolls-Royce/documents/civil-aerospace-downloads/High-Res-posters/High-Res-poster_Trent-900.pdf) guide the 116-inch diameter and arrangement. Each inlet lip meets its barrel at a shared section. Joint bands replace strips of the shell instead of covering them. Integrate each rotor angle using mean fan speed over the step. Attenuate individual blade highlights at blade-passing frequency and the spinner marking at shaft frequency. Pausing removes the exposure effect while preserving shaft angle.

Each master runs its own starter, combustion state, shaft speeds and exhaust temperature. N1 drives fan geometry and power indications. N2 and N3 drive separate intermediate and high-pressure sounds. [EASA E.012](https://www.easa.europa.eu/en/downloads/7779/en#page=15) gives the 100% reference speeds of 2,900, 8,300 and 12,200 rpm respectively. The [FAA powerplant handbook, chapter 5](https://www.faa.gov/sites/faa.gov/files/07_amtp_ch5.pdf) informs the pneumatic starter sequence. The B3 timing is abbreviated. Motoring drives N3 first, airflow pulls N2 and N1 along, ignition starts a thermal rise and a brief low exhaust pulse, then air pressure falls away after starter cutout. Runway and final practice initialize all three shafts warm. The cockpit reads the same four engine states throughout shutdown and cooling.

#### 380 return to B3

The E2 centreline and the returning bogies share the inbound path in `widebody/taxiPath.ts`. A mirrored first turn from 27R joins the southbound part of the 738 route. The aircraft stops after the holding position, continues on the parallel and runs the B3 push curve in reverse to reach the original nose gear mark. The yaw stays on the same revolution so a turn through north does not command a steering reversal. The body rotates about the aft axle during takeoff and flare.

The return keeps the original circuit object and clock. The park stop enables fuel cutoff. Each fan decelerates to rest before the bridge command is available. Both galleries must dock before a new flight resets the scene.

#### 380 captain and observer views

The [Airbus airport planning manual](https://www.aircraft.airbus.com/sites/g/files/jlcbta126/files/2023-12/ac_a380_1223.pdf#page=34) gives the 7.13 m pilot eye reference for one loaded condition. [Airbus FAST, page 48](https://www.aircraft.airbus.com/sites/g/files/jlcbta126/files/2022-04/Airbus-FAST_Special_A380-Nov16.pdf#page=48) identifies the eight 6 × 8 inch displays. The [A380 display layout, slide 75](https://www.maartenuijtdehaag.com/ee6900_fms_01_flightdeck.pdf#page=75) informed their arrangement. Seat offsets and the station 4.01 m aft of the nose are estimates.

The cockpit uses a separate camera in metres with forward along −Z. The exterior camera uses the corresponding position and orientation on the rotating airframe. The cockpit renders over the outdoor view after a depth clear, keeping the runway depth range independent of close controls. Five canvas pages supply the eight displays. The heading-up chart plots the actual circuit coordinates. The live guidance strip displays measured values. Touch rays select screens or engine master cells. Startup, individual cutoff and collective shutdown pass through Circuit so off-camera fan speed, sound and bridge interlocks follow the same state.

#### B3 and the outer sound

The 380 stand display transforms the nose gear from the turning pivot into stand coordinates. It waits for alignment before showing the closing distance. In the last 15 m each segment represents a metre, with tenths on the numeric display. The red stop and subsequent green confirmation follow the sequence described in [Hong Kong AIS AIC 01/24 §3.4](https://www.ais.gov.hk/HKAIP/aic/AIC01-24.pdf#page=3) and the [Airservices Australia aerodrome guidance](https://www.airservicesaustralia.com/aip/pending/aip/aerodrome_27NOV2025.pdf#page=9). Only a changed message refreshes the canvas. Other aircraft see the static stand marker.

The forward lamp uses lower power on taxiways and goes dark as the aircraft turns onto B3, following [Munich Airport’s safety briefing, page 7](https://www.munich-airport.com/_b/0000000000000045331595bb6b0ecaa6/munich-airline-safety-briefing.pdf#page=7).

Gannet Bay streams six new coastal meshes with the airport. Each height query interpolates the same triangle as the rendered grid. The ridge and the islands share an edge cache per mesh to clip triangles at the −2 m sea surface. The 12 turbines use a shared static batch and one instanced draw for rotating blades within 8.7 km of the array. Their 164 m sweep follows the [Vestas V164 reference](https://www.vestas.com/en/media/mwow-press-releases/2018/mhi-vestas-launches-the-first-10-mw-wind-turbine-in-history). The site, 105 m hub height, blade profiles and shaft speeds are design choices for Tern Strait.

#### Passenger views on the 380

The [Airbus A380 airport planning manual, upper deck](https://www.airbus.com/sites/default/files/2021-11/Airbus-Aircraft-AC-A380.pdf#page=44) shows eight abreast. The [main deck cross section](https://www.airbus.com/sites/default/files/2021-11/Airbus-Aircraft-AC-A380.pdf#page=45) shows ten. Alder Air uses 2–4–2 above and 3–4–3 below. Row pitches of 1.01 m and 0.81 m, the finishes and the individual cabin sections are original design choices.

The exterior and the cabin share longitudinal window stations and a floor datum. Each passenger camera uses the actual bank, pitch, position and yaw of the 380 to see the airfield, moving wing surfaces and engines. A second depth pass renders the interior over the outside view. The seated camera moves toward the centre of the seat when the passenger turns to face the screen. Both seating plans are built on first selection. A camera change tests the seat boxes in cabin coordinates and updates two instance lists, one for seats and one for screens. The moving map reuses the guided route geometry and the aircraft readings. Visible screens share one canvas with at most four updates per simulated second.

The listener moves with the passenger camera. The audio graph projects each inlet onto the listener's right axis and attenuates it by distance. The passenger filters are estimates of how the sidewalls attenuate the direct sound. The cabin geometry and map textures are released with the flight scene.

#### Sound Landing

The new waterfront occupies the 1,830 m station on the north shore. Both jets build it through the same coast layer. The wheel has a horizontal axle and 32 cabins on a 55.5 m radius. A 1,344 s rotation gives a tangential speed of 0.259 m/s, close to the [London Eye operator's published 26 cm/s](https://www.londoneye.com/media/q2nlmboz/le_presspack_aw_03.pdf#page=7). The radius, bearings, passenger deck and position are original to Gannet Bay. The truss rotates as one batch. The cabin instance matrices translate without rolling. Separate bands of collision volumes follow the disc above the quay.

The 738 passenger controller in `jet/arrivals.ts` keeps the parked aircraft in the scene during the transfer. `jet/ferry.ts` integrates a 26 s acceleration ramp, an 11.5 kt cruise and a symmetric stop over 1,525.29 m. Two quarter turns of radius 108 m connect the slips to the channel. The return traverses the same curve backwards so the double-ended hull need not turn at the berth. `onLanding` checks pedestrian clearance against the promenade boundary, canopy posts, lights, planting and wheel supports.

Boarding selects the cabin at the platform. The passenger camera and level cabin instances use the same wheel phase. Bearings sit outside the glass and the rim leaves room for the corners of the cabin as it moves. The wake uses the shared scene shader for depth and responds to lighting, speed and travel direction.

#### Shared flight interface and exterior geometry

The 380 uses FlightHud, useFlightControls, CameraBar, SimulatorNav and FlightSetup. Both airliners also use FlightWeather and the same base styles. The guided commands and four-engine start sequence come from Circuit. Each view uses the shared renderer and a separate pose. The free camera computes its offset relative to the selected part in aircraft coordinates, pushes the lens out of conservative airframe volumes and slides it along the boarding pier. The pilot and cabin views keep their own eye positions.

The [Airbus airport planning drawings](https://www.aircraft.airbus.com/sites/g/files/jlcbta126/files/2023-12/ac_a380_1223.pdf#page=34) anchor the dimensions and pilot eye. The contour stations, windshield angles and frame thickness are visual estimates. In widebody/nose.ts, both UV charts close on the same centreline. The shell leaves out triangles at each window. Its edge vertices also form the outer frame rings. Each pane has a single averaged reflection normal. Ground visitors use the same geometry. One continuous fixed leading section and separate moving flaps share a rear spar. The flaps have clearance along the spar and at both ends.

#### Depth across cameras

Enable Three's logarithmic depth buffer on the car and engineering scene, fleet display and all three aircraft. Use SceneShader for custom materials. It runs the depth calculation after each vertex transformation, then writes the matching depth for fragments. This matters for transparent objects that only test depth as well as those writing it. Ordinary materials use Three's own shader chunks. A depth buffer cannot resolve two surfaces in exactly the same place. Separate real layers or share the surface. The Gannet runway top is at field height, crossing pavement 12 mm lower and markings 9 mm higher. The shoulders stop at the runway edge.

#### Manual flight on the 380

Circuit owns the one aircraft state. Taking control keeps the engine spool, aircraft attitude, moving gear and flap travel. The selected camera stops following the tour without recentering. The two practice entries initialize that same state at normal speed. The manual pilot uses the shared jet input mixer, flight stick, pedals, power slider and flap controls. Releasing focus, pausing and opening settings clear held axes.

ManualFlight integrates thrust from four fan speeds, drag, rolling resistance, lift and banked turns at steps of at most 50 ms. Ground speed includes the along-track wind at contact. In the air the speed is relative to the air mass. The controller maintains flight path at neutral pitch within the model's lift limit. The gear, flaps, displays and lights read the resulting state. The [Airbus planning manual, approach speeds](https://www.aircraft.airbus.com/sites/g/files/jlcbta126/files/2023-12/ac_a380_1223.pdf#page=143) gives the 138 kt reference at 395 t. [EUROCONTROL](https://learningzone.eurocontrol.int/Ilp/Customs/ATCPFDB/details.aspx?ICAO=A388) gives an indicative V2 of 150 kt. The 145 kt rotation cue, control gains, detent positions and performance are simulation estimates.

#### Joining moving and static panels

Separate adjacent moving panels at their meeting edges. The Integra uses a 4 mm opening at the window pillars and an inset dark strip behind it. The pickup uses a 4.6 mm opening in the local model scale, with the same positions on the lower panels and upper frames. Keep both hinge origins fixed. The console insert shares the deck as its base, so only its top and sides need triangles.

The same ownership matters for long spans. Build a beam across a bridge or a pump island once, outside any loop over its sides. At shared corners one run owns the end post. Keep the rails, glazing, trim and collision volumes on both runs. At Gannet Bay, adjacent tower tiers meet at the same elevation and only exposed ledges receive horizontal geometry.

#### Aircraft fittings

The mounting face of a flush key, tray or bolt belongs to the supporting panel. `jet/shape.ts` removes that cap before rotating and batching the fitting. The 738 Krueger straps are extruded continuously through each bend. The hydraulic sleeve stops inside the collar and the narrow rod enters the seal by 2 mm. Slat actuators scale the insertion by chord. Both mechanisms still use instanced cylinders with their original pivot positions and extend through the wing flex transform.

#### Gannet pavement and stand B3

The taxiway, shoulders and apron in `bayPavement.ts` share edges. Bands across each runway sample the fillets from `exitHalfWidth` in `aircraft/gannet.ts`. The wheel test uses the analytical arc. Asphalt ends at the concrete apron, which gets its joints from a repeating 512 × 512 texture. Centreline ribbons use a common cross-section at each bend. At the usable apron edge the paired 15 cm yellow lines have 15 cm between them, with 4.5 m marks followed by 7.5 m gaps. The reference is the [FAA Aeronautical Information Manual, Airport Marking Aids and Signs](https://www.faa.gov/air_traffic/publications/media/AIM_Basic_w_Chg_1_dtd_8-7-25_FINAL.pdf#page=118).

The B3 sleeve carries the glazing between the framed floor and roof as it slides through the fixed gallery. Ground transport uses the exact tangent at each end loop to meet the flat road at the terminal and the quay.

#### From two deck levels to one arrivals hall

The B3 stand and walkable galleries share door stations, bridge reach and the Terminal B coordinates. A passenger can leave at initial docking or after a guided turnaround. The brakes must be set, both bridges connected and fans stopped. The circuit clock continues while the plane stays on its marks. Entering the terminal returns playback to 1×. Time acceleration for the taxi, ferry or wheel applies only to that ride.

While a passenger is near B3, open the two port sills in the skin material using the local station and height. Replace the solid exterior sleeves, terminal infill and B2 side partition with their walkable counterparts. The walkable interiors are built on first use. The 738 and 380 share the passenger camera, input, wayfinding, bag, cab, ferry and wheel code. The B2 rotunda stays parked during a B3 visit.

The upper route descends 4.83 m in seven runs. The main route descends 2.06 m in four. Floor meshes, walking height, rails and wayfinding use the same joints. The [US Access Board ramp guide](https://www.access-board.gov/aba/guides/chapter-4-ramps-and-curb-ramps/) informed slope, rise and landings. These are design targets for the fictional terminal. [Airbus airport planning, section 5](https://www.airbus.com/sites/g/files/jlcbta136/files/2021-11/Airbus-Aircraft-AC-A380.pdf#page=175) shows an M2L and U1L turnaround. Gannet retains its existing M1L and U1L connection and estimated door stations.

#### Listening on the way to Sound Landing

Each airliner allocates the shared passenger sound graph on the first walk. It feeds a separate low-pass filter and limiter into the same output. The aircraft fades out, then returns on boarding. The new graph reads travel distance for footsteps, the closest point along the carousel for its bearing, and real vehicle speed for tire, motor and wake sounds. The taxi estimates the power request from acceleration, grade and road resistance. The ferry's two propulsion tones drift apart, while stereo water noise swells on the audio clock, including during accelerated crossings.

The [US Department of Energy full hybrid overview](https://afdc.energy.gov/fueleconomy/animations/hybrids/fullhybrid/fullhybridoverview.html) informed the electric pull-away and coasting. [Damen's battery ferries for Ontario](https://www.damen.com/insights-center/news/north-americas-first-all-electric-car-ferries-depart-damen-for-ontario) informed the propulsion choice for Sea Lark. The pitches and levels are authored estimates.

### A380 wheels, wells and contact shadows

[Airbus AC A380 §7-2-0](https://www.aircraft.airbus.com/sites/g/files/jlcbta126/files/2025-12/AC_A380_20251201.pdf#page=287) and the [dimensioned footprint](https://pubs.sciepub.com/ajcea/5/2/5/figure/1) give tire centres. Each axle in `dimensions.ts` specifies its own track. `wheel.ts` shares the main tire geometry across twenty transforms and the nose geometry across two. Flip the second wheel after applying the common axle rotation to orient each hub outward. The nose trunnion travels slightly past horizontal. The inner body leaves open beyond vertical to clear the inner tires.

A procedural texture wraps the active tire tread and sidewall. Distant wheels draw alternate radial slices from the same vertex buffer. A 27–32 pixel transition band keeps a small camera movement from switching repeatedly. The B3 visitor retains the full geometry in its static batch and uses vertex paint. The active aircraft projects contact shadows onto the pavement from the same wheel matrices used by the renderer. Each shadow fades according to the gap below that tire.

### A380 spoiler allocation and wing sound

[A380 flight controls training, ATA 27](https://studylib.net/doc/25657804/ata27-mc1) describes partial and full lift dumping on page 44. [Airbus systems overview](https://www.fzt.haw-hamburg.de/pers/Scholz/dglr/hh/text_2007_09_27_A380_Flight_Controls.pdf#page=13) covers high lift. Number the eight panels from root to tip. Keep panels 1 and 2 out of the roll command. Air braking acts symmetrically. Wing and body contact counts come from the same axle integration that drives wheels and sound. With lift dumping armed, the first contact at a wing or body truck starts all six ailerons and sixteen spoilers together. Full travel requires contact at both wing and both body trucks. Restoring power or decelerating to taxi speed brings the surfaces back. The manual lift estimate and the wing bending model use the changing deflections.

[NASA airframe noise flight measurements](https://ntrs.nasa.gov/citations/20080018649) informed the distinction between flap noise and engine noise. Those measurements involved a different aircraft. Each wing has an independent broadband flap source and a lower band driven by that wing’s spoiler extension. Pan them from aircraft coordinates, apply the cabin filter and level off their gain at high airspeeds. After compression, a soft peak guard leaves the mix linear through ±0.64 of full scale.

### A380 independent high lift

`widebody/highLift.ts` owns the lever, selected configuration and two drives. Both manual and guided flight advance the same angles in degrees. `Circuit.slats` and `Circuit.flaps` expose normalized travel to the airframe, aerodynamic model and sound. The pedestal follows the lever. The flight controls display marks the targets in cyan and the current travel in green.

The [Airbus A380 flight controls presentation, p. 13](https://www.fzt.haw-hamburg.de/pers/Scholz/dglr/hh/text_2007_09_27_A380_Flight_Controls.pdf#page=13) describes the two inboard hinged noses and six slats per side. Each slat and its pair of curved rails share a virtual pivot. Matching span stations keep the spar and the slat aligned as the wing bends. The tip load still moves each engine and pylon together.

The [Airbus flight deck briefing, issue 2, pp. 1.6 and 9.4](https://avia.mvsm.ru/wssdoc.aspx?ID=B64L0RvY0xpYjE0L0EzODBfQnJpZWZpbmdfRm9yX1BpbG90c19QYXJ0IDIucGRm&list=%D0%98%D0%BD%D1%81%D1%82%D1%80%D1%83%D0%BA%D1%86%D0%B8%D0%B8+%D0%92%D0%90#page=12) gives the following angles and the 212/205 kt automatic flap schedule.

| Configuration | Slats | Flaps | Aileron droop |
| --- | ---: | ---: | ---: |
| 0 | 0° | 0° | 0° |
| 1 | 20° | 0° | 0° |
| 1+F | 20° | 8° | 5° |
| 2 | 20° | 17° | 5° |
| 3 | 23° | 26° | 5° |
| FULL | 23° | 33° | 10° |

`aircraft/liftDrive.ts` contains the shared Web Audio motor and gearbox. The 738 keeps its original voice settings. The A380 has separate leading and trailing drive tones, motor acceleration, air noise and position relative to the observer. Pausing, muting and starting another flight release the drives without playing a false end stop.

### A380 engine cowls and reverse thrust

[Airbus AC A380 §2-12-0, Trent 900 drawing](https://www.aircraft.airbus.com/sites/default/files/2025-12/AC_A380_20251201.pdf#page=112) gives a 2.35 m aft cowl. [Safran](https://www.safran-group.com/products-services/airbus-a380-nacelle-systems) describes the electrical reversers on the two inboards. A [rear photograph](https://commons.wikimedia.org/wiki/File:Back_Side_of_an_Airbus_A380_Engine.jpg) informed the stepped metal lips and exposed plug. All geometry is original.

In `widebody/reverser.ts` the forward and aft lips of the bypass duct separate as the sleeve slides aft. Curved vanes remain fixed inside the sleeve cavity. The blocker doors pivot toward the stationary engine core. A slot at the crown lets the sleeve travel past the pylon. Both inboards share vane and blocker geometry and a single actuator position. The parked model omits the hidden vanes and doors.

The lever requests power. The sleeves must open fully before engines 2 and 3 can accelerate in reverse. The fans unload before stow, then the forward controls unlock. The guided rollout follows the 80 to 60 kt reduction in the [A380 Flight Crew Training Manual, NO-220](https://studylib.net/doc/28002580/fctm-20110826). A manual handoff preserves the selected power. The engine display and pedestal distinguish the middle pair from engines 1 and 4.

The sleeve motor follows travel. The side and forward rumble follows actual N1 and opening, while the aft bypass noise falls. The direct and cabin paths share the engine position and use the existing insulation and peak guard.

### A380 fan acoustics at takeoff

[Rolls-Royce's Trent 900 cutaway](https://www.rolls-royce.com/~/media/Files/R/Rolls-Royce/documents/civil-aerospace-downloads/High-Res-posters/High-Res-poster_Trent-900.pdf) specifies 24 blades and a 116-inch diameter. The intake geometry and the sound calculation share that radius. At 100% N1 the model produces a blade passage frequency of 1,160 Hz. The broad noise around it follows fan speed and load.

[NASA CR-2014-218421](https://ntrs.nasa.gov/citations/20150000884) describes combination tones at multiples of shaft frequency radiating from the inlet. Each simulated engine has a repeatable train of 24 pressure pulses with small arrival and amplitude differences. At audio setup, the first 23 shaft harmonics become a Web Audio periodic wave. The separate blade passage tone carries the 24th order. The combination tones grow smoothly as blade-relative flow becomes supersonic and project primarily forward. The cabin filter stays downstream of all four engines.

### A380 wing inspection and fin lighting

[Airbus A380 Aircraft Characteristics, §2-10-0](https://www.aircraft.airbus.com/sites/default/files/2025-12/AC_A380_20251201.pdf#page=90) identifies separate engine and wing scan lights. The [exterior light summary](https://preflightbase.com/en/a380/general.html) describes their coverage and the automatic logo light. Each side has a pair of housings below the main deck windows. The metal shader transforms each vertex back into aircraft coordinates after wing bending, hinge motion and engine mount rotation. Two overlapping beams light the leading edge and inlets, with weaker spill inside the fan barrel. The fin receives a separate pool across both rudder joints on the ground or with slats out.

**Auto** is a simulator aid that follows ambient light while at least one fan turns. **On** and **Off** override the inspection lights alone. A fresh practice start restores Auto. The stationary city model carries the fittings without running the inspection shader.

### A380 navigation lights and anti-collision signals

[Airbus AC §2-10-0](https://www.aircraft.airbus.com/sites/default/files/2025-12/AC_A380_20251201.pdf#page=91) locates the two upper beacons abreast, the lower beacon on the belly and separate white navigation and strobe lights on the tail. The [ATA 33 training description](https://www.scribd.com/document/226100644/a380-Level-i-Ata-33-Lights) describes the two wing pulses per tail flash. The simulator uses real elapsed time for that pattern even in 10× replay and freezes it on pause. Strobes operate automatically in flight. The red lights start with pushback and continue through engine rundown.

The tip lenses are vertices of the bending wing. A single depth-tested point batch uses the same span weights for its luminous centres, limits direct visibility by viewing direction and projects local spill onto the fence. The roof glow follows the painted shell coordinates, clear of the passenger cutouts. Intake lip and liner winding follows the exposed side of the metal, so the shadow offset points into free air. The starboard droop spar mirrors its port counterpart.

### A380 gear acoustics

The [Airbus landing gear overview](https://www.fzt.haw-hamburg.de/pers/Scholz/dglr/hh/text_2008_06_05_LandingGear.pdf#page=32) distinguishes nose, wing and body mechanisms. Each of those three locations now contributes airflow around the exposed wheels and struts, buffet at open doors and a valve sound driven by actuator speed. The audiovisual sequence uses the same reversible `gearMotion` positions. The wing bay can stay quiet while the forward body axle clears it.

The model approximates [sixth-power aerodynamic sound energy scaling](https://ntrs.nasa.gov/citations/19740051582) with cubic pressure and limits growth above approach speed. Each door release, gear lock or door closure starts a short procedural impact. Propagation delay and stereo balance follow listener position. Both decks and the flight deck use the existing cabin filter. Pause and mute clear the pending impacts and previous pose.

### A380 powered gear doors

The [A380 airport planning manual, §2-3-0](https://www.aircraft.airbus.com/sites/default/files/2025-12/AC_A380_20251201.pdf#page=75) shows the swept doors for the nose, wing and body gear. The simulator models eight drives across those five bays. Each cylinder runs between a fixed wall pin and a moving pin on the door. The bracket feet sample the same curved surface as the door. The pin offset allows the inner body leaves to swing through vertical without drawing the rods through the wall.

The hinge transform rotates the foot and pin. The barrel turns to follow the pin and the exposed rod length changes with the distance between the two pins. The reversible gear sequence controls both the geometry and the sound. The shared camera picker includes **Gear bay**. This view has a local inspection light and lowers its aim toward the axles near the ramp.

### A380 spoiler linkages

Each of the [eight panels per wing](https://ieeexplore.ieee.org/abstract/document/1515253) now has [one servocontrol](https://studylib.net/doc/25379621/a380-level-i-ata-27-flight-controls). Two hinge supports and a lower mount follow the wing box. The blade and its brackets rotate around the swept hinge line. The cylinder direction comes from the moving upper pin relative to the fixed lower pin. The exposed length changes while the barrel keeps its length. Both ends follow the local wing deflection.

The pocket depth tapers with the outer wing thickness. The spoiler drives sit at the end of the moving surface mesh. With both banks closed, the renderer limits the draw by index count and the position and normal uploads by vertex count. Each pose replaces any pending upload ranges. Opening either bank updates all vertices even if several poses passed between renders.

### A380 spoiler airflow

The [Southampton and Airbus Noise Technology Centre study](https://eprints.soton.ac.uk/502673/1/AIAA_Clean_OP_DA_Preprint.pdf) describes a broadband wake and higher-frequency noise near a deployed spoiler’s edges. The simulation uses two filtered noise bands per wing. The pressure envelope varies independently on each side using the existing noise buffer. Its cubic speed term approximates a sixth-power relation for acoustic energy, with a soft limit above approach speed.

The mesh and the sound read the same panel stations, chord and angular limits from `wingPlan`. Each panel contributes in proportion to projected area. Distance and direction modify the contribution at the listener. The weighted pan moves with the camera, the active panels and wing flex. The [projected height](https://elib.dlr.de/112800/1/Aviation_2017_final.pdf#page=15) influences the wake band. Both bands pass through the existing cabin filter for interior views.

### A380 trailing edge

Each of the three Fowler panels per wing has two supports. The [DLRK A380 mechanism diagram and description, Fig. 2](https://www.fzt.haw-hamburg.de/pers/Scholz/dglr/dlrk2008/papers2008/81264.pdf#page=2) informed the lift layout, drive arms and 33° travel. The flap fraction drives a rail displacement that eases off as rotation takes over. Each carriage sets the moving rod end. The two fixed link lengths determine the elbow on the same branch of the triangle through a reversal. The contoured nose fits a recessed cove, with a separate lined opening at each drive. Panel joints replace faces in the skin. The same span stations bend the panels and drives with the wing.

The shared view selector includes Flap tracks. Only the active aircraft builds all the internal drive details. Moving hardware uses contiguous ranges in the wing batch so a closed wing skips concealed parts.

### A380 flap acoustics

The [Airbus high-lift system account](https://www.aviationtoday.com/2001/10/01/a380-more-electric-aircraft/) describes the central power control unit and the transmission to the actuators. The sound model combines a shared drive at the centre wing box with two sets of local gear and roller sounds. It uses measured change in flap angle and the same nonlinear travel function as the meshes. A change of lever alone cannot trigger the tracks. The slats retain their own motor.

Each side combines the six contact positions using distance and the current wing bend, then pans the result relative to the listener. Two moving sources per side use the shared engine noise buffer and an oscillator. Reversal retunes them in place. A stop releases them, with a short fade to avoid discontinuities. The central motor handles drive engagement and seating.

### A380 wing vertex updates

The fixed and moving batches use the packed three-component floating point attributes produced by the harbor model builder and wheel-well cutter. The flight update reads the original positions and normals and writes just the coordinates that can change. The wing box changes Y and the normal's Z. The hinged wing surfaces retain their original span station. All tail surfaces now use rigid 3D transforms and their own upload ranges.

### A380 aileron response and hinges

[Airbus Safety First 14, p. 12](https://safetyfirst.airbus.com/app/themes/mh_newsdesk/pdf/safety_first_14.pdf#page=12) describes the flight-test tuning below 300 kt. The outer panel gets 40% of the inner panel's roll component. The centre follows the inner with a 350 ms delay. A 36-sample history stores the actual rate-limited response at 10 ms intervals and interpolates at the delayed time. It advances with the aircraft, so a paused frame cannot advance the delay. The history influences the differential wing bend. Flap droop and ground lift dump apply to all three panels together. Small roll corrections get up to 3° of spoiler assistance. At greater demand the outer spoilers carry more of the command, with wake audio following each panel's angle.

The [ATA 51 outer wing description](https://www.scribd.com/document/349573854/Level-III-Ata-51-Structure) gives four hinges on each inner and centre panel and five on each outer panel. Each pin, shoulder and spar fitting stays with the flexing wing. The panels rotate around those axes, with notches in their rounded leading edges and room for the knuckles. The common view picker includes Ailerons for checking a reversal.

### A380 engine sound during start and shutdown

The [FAA Powerplant handbook, chapter 5](https://www.faa.gov/sites/faa.gov/files/07_amtp_ch5.pdf#page=16) describes the air starter disengaging and coasting after the valve closes. Each A380 core now tracks starter output in equivalent N3, coupled while engaged and decaying separately after cutout. The HP compressor continues to accelerate. This state lives in the flight simulation so a camera change or unmute cannot replay the start.

The [Trent 900 type certificate](https://www.easa.europa.eu/en/downloads/7779/en#page=15) gives 2,900, 8,300 and 12,200 rpm at 100% LP, IP and HP. [Rolls-Royce](https://www.rolls-royce.com/products-and-services/civil-aerospace/widebody/trent-900.aspx) gives 24 swept fan blades. The model uses these for shaft and blade rates. A separate broadband combustion band follows light-off and fuel cutoff. Its centre moves through the 300–500 Hz region discussed in [NASA's combustor noise study](https://ntrs.nasa.gov/api/citations/20180005229/downloads/20180005229.pdf#page=2). The LP fan keeps moving air after fuel cutoff.

The fan and jet on each side use separate stereo panners at 1.08 and 6.56 m aft of each intake. Both follow the visible pylon's deflection and tilt. The cabin transform maps the passenger's seating position and head rotation into the same frame. Noise bands wrap at different points in the shared noise buffer so their cycles drift apart without resampling.

### A380 Trent fan and intake

The [Rolls-Royce specification](https://www.rolls-royce.com/products-and-services/civil-aerospace/widebody/trent-900.aspx) lists a 116-inch fan with 24 swept blades. The [exposed rotor](https://commons.wikimedia.org/wiki/File:Rolls-Royce_Trent_900_front.jpg) and [installed engine](https://commons.wikimedia.org/wiki/File:Trent_900.jpg) informed the variable sweep, spinner and platform. [EASA E.012, p. 8](https://www.easa.europa.eu/en/downloads/7779/en#page=8) gives an anticlockwise LP shaft when viewed from behind. The fan turns clockwise from the intake. No photograph is embedded in the model.

Each blade has two faces, a tip cap and a root entering the cylindrical platform. The bare metal lip uses the fixed cowl's shader with its own surface response and four filtered joints. It retains the wing inspection wash. The spinner and fan have independent exposure rates. Once blade contrast drops below 1%, the same span profile carries a continuous average reflection. Only one of the two meshes draws on each engine. Both use the same angular position. Pause switches back to the complete rotor at the current angle.

### A380 wing loading in flight

The [A380 flight control training notes, page 48](https://studylib.net/doc/25379621/a380-level-i-ata-27-flight-controls) describe load alleviation with all ailerons and spoilers 6 through 8. Two broad gusts and a shorter oblique one vary with world position. The weather input sets their intensity. Sampling 24 m either side of the fuselage gives a shared lift change and a difference between wings. The lift increment follows the [discrete gust relation](https://ntrs.nasa.gov/api/citations/19840005662/downloads/19840005662.pdf#page=38), using the same wing loading, density and lift slope as manual flight.

A 170 ms filter smooths the measured normal load before scheduling common upward aileron and spoiler travel. Roll demand takes priority. The existing flexible wing carries the engine mounts, moving blades and control linkages through each deflection. The speed schedule, filter, intensities, travel and relief fraction are estimates.

### A380 engine covers and gate rendering

The [Airbus Trent 900 drawing](https://www.aircraft.airbus.com/sites/default/files/2025-12/AC_A380_20251201.pdf#page=112), [installed engine](https://commons.wikimedia.org/wiki/File:Trent_900.jpg) and [strake placement reference](https://www.airlineratings.com/articles/what-are-strakes) guide the inboard fin on each inlet. A tapered shoe follows the same 52.5° row as the barrel. The [exhibition engine](https://commons.wikimedia.org/wiki/File:RR_Trent_900.JPG) shows how the access panels, small ports and intake warning follow the case.

The two sides of the engine cover share a painted half circumference. Each exterior ring carries longitudinal and angular coordinates. The crest, panel edges and fastener rows live in that paint, eliminating the offset decal mesh. The inboard reverser moves its own stretch of paint. The nozzle, liner and pylon keep their vertex colours. At B3 the parked aircraft batches visible metal, stationary fans and textured cowls separately. Baking the positions into airframe space retains a copy of each local inlet station for the lip shader.

### A380 flyby

The shared camera picker offers Flyby during manual and guided flight. `Flyby.frame` holds an observer in Gannet Bay coordinates through the pass. The lens tracks the fuselage while the stereo pair faces across the flight path. A separate apron position keeps the camera clear of the passenger bridges. The camera sets a new position leaving the apron, when the aircraft comes too close or when it recedes beyond 540 m. The wing, nacelles and controls use the normal flight model throughout.

Track velocity comes from changes in aircraft position per simulated second. Camera cuts and accelerated playback therefore do not introduce artificial pitch spikes. For each of four intakes and four exhausts, `engineField` estimates the position at emission by solving `|r - v t| = c t` for the positive travel time. That ray sets pan, gain and radial speed. The engine frequencies scale by `c / (c + radial speed)` with positive speed for a receding source. Onboard and chase listeners travel with the aircraft and retain the original engine frequencies. Fan Mach and propagation share a temperature estimate based on altitude.

See [NASA Glenn on Doppler shift](https://www.grc.nasa.gov/WWW/K-12/VirtualAero/BottleRocket/airplane/doppler.html) and [NASA on the speed of sound](https://www.nasa.gov/wp-content/uploads/2018/07/speed_of_sound_9-12.pdf#page=4).

### A380 pitch controls

The [Airbus surface layout](https://www.fzt.haw-hamburg.de/pers/Scholz/dglr/hh/text_2007_09_27_A380_Flight_Controls.pdf#page=21) identifies four elevators and a trimmable horizontal stabilizer. [FAA A58NM, page 5](https://studylib.net/doc/27653104/a380-a58nm-rev-6) and the [INSA Toulouse diagram](https://moodle.insa-toulouse.fr/file.php/131/Exam_2010_Presentation.pdf#page=9) inform the travel limits. Positive cockpit trim means nose up. The leading edge lowers as the stabilizer turns about its rear spar. The two elevator panels per side turn about their swept hinges in the stabilizer frame. The pilot's stick commands up to 30° up or 20° down relative to that frame. Trim moves the whole assembly between 2° nose down and 10° nose up. Rotation and airborne pitch use achieved trim. Taking control retains the balance point of the guided path.

### A380 ground power and tail cone

The [Airbus airport planning manual](https://www.airbus.com/sites/g/files/jlcbta136/files/2021-11/Airbus-Aircraft-AC-A380.pdf?pubDate=20260328#page=93) places the APU inlet on the upper right. The [PW980A description](https://www.rtx.com/en/prattwhitney/products/commercial-auxiliary-power-units) and [ATA 49 training sequence, pp. 70–74](https://www.scribd.com/document/607729149/A380-49-B12X1) inform the two-shaft model. The inlet must open before the electric starter runs. Fuel enters at 8% N2 and the starter releases at 40%. Once running, the free turbine holds 100% N1 while the gas generator accelerates from its unloaded 86% as the packs and main engine starters draw air. Normal shutdown unloads the compressor for 50 seconds, brings N1 down to 67% over ten seconds, cuts fuel and closes the inlet as N2 falls through 7%.

B3 requests ground power from bridge retraction through engine start, then again from runway exit through shutdown. The gate crew sequence is automatic. The fuselage supplies the exact boundary vertices of the recessed intake and exhaust to the shared parked and flying model. The door rotates about its rear chord. APU audio separates the inlet motor and compressor from the muffler, using the same listener orientation and cabin filter as the four engines.

### A380 wing seat and ground loads

**Wing seat** moves the existing upper deck module aft by 24 window pitches and starts in the seat at window 50. Its listener follows the same station change. The eye aims farther outboard on tall phones so the wingtip stays in the opening. The two upper-deck views share one cabin and use the upper bridge.

The apron texture and the axle model read the same 6 m grid in Gannet Bay coordinates. Each of the 11 axles samples only while loaded. The speed perpendicular to each crossing excites separate nose and main strut sounds. On asphalt, the acceleration of two long-wavelength profiles drives the wing response. The first contact of each bogie contributes an impulse based on sink rate. The existing symmetric and differential bending modes carry these velocity changes into the flaps, lights, pylons and engines. See [Kirk and Perry on taxi vibration](https://www.cambridge.org/core/journals/aeronautical-journal/article/abs/analysis-of-taxiing-induced-vibrations-in-aircraft-by-the-power-spectral-density-method/7A5160F3402F662A3D612298996151E4) and the [FAA joint spacing guidance](https://www.faa.gov/documentLibrary/media/Advisory_Circular/150_5320_6e.pdf#page=50).

### A380 vertical tail

The [Airbus surface diagram, page 21](https://www.fzt.haw-hamburg.de/pers/Scholz/dglr/hh/text_2007_09_27_A380_Flight_Controls.pdf#page=21) and [FAA A58NM, page 5](https://openairdocs.org/files/sha256/32/9a/329a98798893eeb41bbe8a3e784996186b7da3a59510083d8e03df0aa21888ea#page=5) inform the two rudder leaves and their 30° travel to each side. The WHEEL / F CTL page and fin use the same achieved pedal angle. The leading edge turns inside a rounded recess about an inclined hinge. The lower seal lifts with the blade. Clipping the emblem into the flat sides at assembly time gives each point on the surface just one paint colour. The cove, hinge bands, seals and discharge wicks share the stabilizer draw.

Both rudders follow the same rate and acceleration limits. In manual flight, the average achieved deflection over a step produces a yaw rate target, scaled by the roll model’s dynamic pressure factor. The simulation integrates a damped response on top of the coordinated turn. The ground model continues to use the steerable wheels. The guided flight sets its own heading and advances the rudders once from the turn or steering demand.

[ATSB AO-2010-089, p. 224](https://www.faa.gov/sites/faa.gov/files/QantasA380_Accident_Report.pdf#page=244) identifies two electrical backup hydraulic actuators on each rudder. Each pair shares a sound source on the hinge in normal operation. Travel since the previous sound update controls the valve noise. Airspeed and deflection set the wake. Panel height and the swept spar define the texture coordinates across all colours of the fin. The Tail camera follows pitch and bank so pilot inputs remain visible against the fin.

### A380 cabin air and transmitted engine sound

The [A380 ATA 21 overview](https://studylib.net/doc/8880547/level-i---ata-21-air-conditioning) describes ground connections, two air generation units and the two decks’ recirculation paths. The [A380 FCOM, DSC-21-10-10-20](https://studylib.net/doc/27930363/airbus-a380-fcom--part-1-) describes the pack valves closing during a start with crossbleeds open. At B3, ground air fades as the bridges retract. Once available, the auxiliary unit loads its compressor for the packs. Both packs yield to the air starters. Each engine pair can then feed its own side. These states advance in the flight simulation even when audio is muted.

The [aircraft cabin acoustic study](https://www.eucass-proceedings.eu/articles/eucass/pdf/2013/01/eucass4p395.pdf#page=4) describes vibration transmitted through the engine mounts. [The TU Munich report on interior noise](https://mediatum.ub.tum.de/doc/601937/601937.pdf#page=34) discusses turbulent flow along the skin. The simulator retains each Trent’s own LP and IP shaft frequencies in the cabin, with more transmission near the main deck wing roots. The shared exterior mix still comes through the fuselage filter. Inside, separate left and right air outlets, fan tones, body and window noise follow the listener. Electric recirculation continues during starter use.

Intermittent broadband layers create a noise source and bandpass filter at the first audible command. At zero gain they fade for half a second, stop and disconnect. The next command resumes at the phase of the shared audio clock. The APU and cabin each release their own sources as a group.

### A380 Flyby sound

[NASA’s flyover simulation](https://ntrs.nasa.gov/api/citations/20080042292/downloads/20080042292.pdf#page=10) relates emission time to observer time through the acoustic travel distance. In Flyby, each of the four moving inlets and four exhausts uses the travel time along its own ray to read the engine state at emission. A circular history records shafts, starter air, flame, reversers and flight conditions on the simulation clock. It retains 208 samples per engine, normally 20–40 per simulated second, with extra samples at starter and fuel changes. Continuous values interpolate. The first ignition pulse waits for the first lit sample. Attached views read the current engine state.

The [NASA review of airframe noise](https://ntrs.nasa.gov/citations/19920001387) identifies high-lift devices and undercarriage among the main approach noise sources. Each wing, three gear groups and the fuselage now have separate Doppler and stereo directions in Flyby. This keeps a passing wheel or flap from sounding stationary beside a moving engine.

### A380 outer wing and tip fences

The spar’s rise varies quadratically from the fixed centre section to the last rib. Treat the span coordinate as distance along the unloaded beam. For this simplified beam, the derivative of the rise gives the sine of the local angle. Integrating the corresponding cosine brings each rib inboard. Rotate the vertical section, normal and pylon about the local chord datum. Apply the hinge and rail motions first. Cache those positions until their own inputs change. The two navigation lamps, two wing strobes, reflected light, engine sources, flap drives and spoiler noise use the same section calculation.

[Australian Aviation’s interview with the supplier](https://australianaviation.com.au/2008/11/australian-made/) describes the upper and lower fences. [Le Bourget 2009](https://commons.wikimedia.org/wiki/File:A380_Winglet.jpg) and [2013](https://commons.wikimedia.org/wiki/File:British_Airways_Airbus_A380-841_F-WWSK_PAS_2013_10_Wingtip_device.jpg) show the sweep, lamp housing, leading edge and three dischargers. The model’s last rib ends inside the fence. Each stripe occupies its own triangles. Wicks on the [segmented ailerons](https://commons.wikimedia.org/wiki/File:Airbus_A380_ailerons.jpg) travel with their own panel.

### A380 touchdown

[Airborne lidar observations](https://journals.ametsoc.org/view/journals/atot/27/10/2010jtecha1412_1.xml) describe puffs near wheel contact. [NASA tire spray measurements](https://ntrs.nasa.gov/citations/19870015025) and the [Airbus water trough tests](https://d10x.airbus.com/wp-content/uploads/2024/02/Airbus-Flight-Tests-Videos-Water-Trough.pdf) describe water displaced by rolling tires. Each slipping axle emits smoke at its measured ground position. Water comes from the last loaded axle of each truck. Runway moisture attenuates the rubber noise and smoke while driving the spray and its hiss. Tire speed can catch up while spray continues. A fixed pool on the simulation clock feeds one transparent batch in world space.

In Flyby the same history used by the engines now carries main and nose contact, tire slip, rolling distance, ground moisture, pavement impacts and strut impulses. Record changes of support even inside a regular sample interval. Read each group at its own acoustic emission time and avoid interpolating impacts across the instant of contact.

### A380 forward lighting

[Airbus Aircraft Characteristics §2-10-0](https://www.aircraft.airbus.com/sites/g/files/jlcbta126/files/2023-12/ac_a380_1223.pdf#page=90) locates the lamps. [A380 training, ATA 33, pp. 58–65](https://www.scribd.com/document/349573138/Level-i-Ata-33-Lights) describes the wing-root clusters, takeoff row and turnoff pair. Install two landing lamps and one taxi lamp inside each fixed leading edge. Mount the other five on the nose gear barrel. The turnoff pair faces outwards. The nose lamps require a locked leg. The landing lamps stay available as the leg folds. A common power state feeds their directional highlights and pavement illumination.

The 738 and A380 share the conversion from ground vertices to aircraft coordinates and the wet reflection calculation. Each jet defines its own sources and controls. On the A380, seven projected beams cover landing, taxi, takeoff and turns. The camera position affects the wet reflection independently from the diffuse light. A weak spotlight ahead of the strut illuminates nearby scenery. The previous origin behind the nose gear overexposed its doors.

### A380 swept wing under load

Each signed rib in `wingPlan.ts` first rotates about an estimated 38% chord axis, then tilts with the spar. Increasing upward bend lowers the leading edge on either side. See [NASA CP 3022](https://ntrs.nasa.gov/citations/19890009876) and [the XRF-1 deformation study, §3.1](https://doi.org/10.1007/s00348-023-03642-7) for the direction of this effect on swept wings. The mesh caches hinge positions and normals before the two rotations. The same transform moves both light projections, the nacelle groups and the individual acoustic sources. The first 7.7 m of span remain fixed. The belly fairing tapers past the aft ends of the two body wheel wells to contain their roofs.

### A380 engine acceleration

The [EASA E.012 Trent 900 certificate](https://www.easa.europa.eu/en/downloads/7779/en) describes three shafts. Above idle, the model in `core.ts` limits high-pressure acceleration with rotor speed. N2 follows available core power and N1 follows the intermediate stage with a longer lag. Each engine has a small fixed response variation and its usual steady thrust trim. The practice presets initialize all three speeds for each engine. Fan angle, manual thrust, the instruments, the hot jet and the blade-passing note share these values. Cutoff and starter engagement retain their separate paths.

The intake changes from a rising blade passage note to multiple shaft harmonics when the relative flow at the blade tips becomes supersonic. See [NASA's multiple pure tone report](https://ntrs.nasa.gov/citations/19750003121). The forward radiation pattern now rolls off smoothly toward the rear windows. No extra audio nodes or recordings are required at runtime.

### A380 flap and tip condensation

The outer edge of the extended flap can generate a stronger vortex than the wingtip at approach incidence. See [NASA's flap vortex research](https://ntrs.nasa.gov/citations/20080014303) and [NASA Glenn's explanation of visible wingtip vortices](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/induced-drag-coefficient/).

In each flight substep, `wingWake.ts` transforms the moving Fowler flap ends and fence stations through the bent and twisted wing, aircraft attitude and gear heave. Four short histories retain world position, release velocity, time and intensity. A turn moves the next release point without rotating the entire wake. `condensation.ts` expands and fades the trails in one transparent draw with normal depth testing. The aircraft can stop emitting before the last air dissipates.

### Four A380 strake vortices

[DLR's stereo-PIV work](https://elib.dlr.de/19155/) describes the inboard nacelle strake at high incidence. [Martin Oswald’s A380 approach photograph](https://www.planespotters.net/photo/1997506/a6-eee-emirates-airbus-a380-861) shows where condensation forms. Each short stream starts at the trailing corner of the actual fin. The first samples follow the rigid pylon. By the leading edge they follow the flexing rib inboard of the engine. Airspeed advances the irregularities along that path. Local load, spoiler position and incidence set visibility in rain. The paths end ahead of the spoilers and share the mesh and opacity texture used by the longer trails behind the moving flaps.

### A380 rain and wiper drives

Each flight substep advances two motors, the film on the glass and the falling rain level in `Circuit.windshield`. The two manual speeds follow [Airbus A380 technical training, ATA 30, p. 38](https://pdfcoffee.com/level-iii-ata-30-ice-amp-rain-pdf-free.html). The left and right selectors in the flight menu can run at 83 or 125 cycles per minute, stop at the next park position or use the simulator’s Auto setting. Switching views leaves both motors running.

The 738 and A380 share the sweep integrator, blade builder and rain shader. Each model supplies its own windscreen shape and motor rates. The A380 maps blade travel and drops in metres from the centre post. The outer blade follows the actual nose triangles and water shades their existing material. Inside, the pilot sees this pattern on a matching subdivided pane. A tapered shroud closes the panel below the glass. Static aircraft bake parked arms into the fittings. The cockpit sound bus adds glass impacts and one panned drive per running blade. Leaving the cockpit releases these sources.

### Four fan tones at approach power

The original linear trims put every adjacent pair of fans the same distance apart in frequency. Their blade tones rose and fell together twice a second on short final. The LP speed target now has a small engine-specific curvature. The four corrections cancel at common demand, with no change at idle or rated thrust. Fan geometry, instruments, core speeds and the flyby recorder see those same shaft speeds.

[NASA’s inlet distortion experiments](https://ntrs.nasa.gov/citations/19790006704) found that reducing ingested turbulence suppressed subsonic blade tones and had much less effect at supersonic tip speed. The sound model blends in forward flow between 8 and 64 m/s. It reduces the pure tone and increases the existing noise band around blade passage. The blend fades out between tip Mach 0.81 and 1.07. The static run-up, shock orders and Doppler path remain separate.

### A380 wing attachments under load

Each engine has one damped pitch degree of freedom around its leading wing attachment. The moment estimate uses that fan’s squared N1 above idle, with the sign changing as an inboard reverser deploys. Vertical wing velocity changes and runway impulses excite the support. The same transform carries the sleeve, rotor, strake wake and inlet and nozzle sound sources. A practice approach starts at equilibrium.

The fore fairing, narrow saddle and aft heat shield use a sectioned loft with the service panels painted into the shared cowl map. See the [Airbus planning drawings](https://www.aircraft.airbus.com/sites/g/files/jlcbta126/files/2023-12/ac_a380_1223.pdf#page=102) for the installation envelope and [NASA’s engine load analysis](https://ntrs.nasa.gov/citations/20040000616) for background on engine load paths.

### Fan reflections and spinner paint

The fitted blade geometry and the high-speed reflection share one packed local coordinate attribute. Sweep is sampled from the same leading-edge law on both meshes and survives the parked aircraft batch. Blade contrast falls with both shaft speed and projected pixel size. The paint on the spinner is integrated over the angular travel of a nominal 18 ms exposure, with periodic wrap. The spiral and twelve intake liner joints now live on the underlying surfaces, removing separate strips of geometry.

### A380 axle strikes

The [Airbus gear layout](https://www.aircraft.airbus.com/sites/default/files/2025-12/AC_A380_20251201.pdf#page=87) supplies five legs. Each newly contacting axle contributes its squared impulse to the owning leg. Wheel history carries the five totals without interpolating future impacts. An audio update takes the square root of the increase so that it also hears contacts between frames. The first update after a mute seeds the totals. Revisiting an earlier emission time in Flyby cannot repeat an impact.

A short filtered tire strike and two damped strut modes play at each leg, with different rates and stereo positions for the wing, body and nose assemblies. The longer scrub and spray still follow wheel slip and water separately. For background on spin-up and loading see [NASA’s landing loads study](https://ntrs.nasa.gov/citations/19980232079).

### A380 fan discharge

Each bypass outlet has its own band of rotor wake and guide vane noise. The center follows 2.2 times the fan blade passage frequency from the delayed nozzle sample. Level grows with squared fan speed and projects aft. The inboard channels attenuate with actual reverser opening as the forward cascade sound builds. [NASA’s fan prediction overview](https://ntrs.nasa.gov/citations/20120012957) distinguishes inlet and discharge sources. [The QF-1B measurements](https://ntrs.nasa.gov/citations/19770026169) inform the estimated broadband peak.

### A380 spoiler pockets

The wing material uses one 768 × 768 atlas for two faces of each spoiler, the floor under it and the access panels over the flap drives. The loft assigns the coordinates before well cutting and wing flex. The far stand preserves those coordinates when it combines the parked aircraft. Hinge feet taper along the swept pin axis. The indicated travel used here is 35° on the inner pair and 50° on the other six. The exposed drive includes a backup pump on numbers 5 and 6, per [ATSB AO-2010-089, appendix B](https://www.atsb.gov.au/sites/default/files/media/4173625/ao-2010-089_final.pdf#page=243) and SAE AIR4253B table 22B.

### A380 spoiler travel and sound

[SAE AIR4253B](https://saemobilus.sae.org/standards/air4253b-description-actuation-systems-aircraft-fly-wire-flight-control-systems), table 22B gives a 116 mm stroke and 100/80 mm/s hydraulic rates. Solve each lower pin location once from the closed and open geometry. Each of the 16 servos follows its own target in metres. Invert the pin triangle to drive the skin, rod and wake. The inner pair supplies the common lift and drag response. Roll, relief and brake orders can reverse mid-stroke.

Flow noise and a cushioned closing sound follow piston motion. The direction and level are energy weighted across each wing. A raised surface continues making aerodynamic noise with airspeed after its valve closes. [Parker's hydraulic vibration guide](https://discover.parker.com/noiseandvibration) describes the distinct fluid and structure paths.

### A380 fan outlet tones

One periodic wave per outlet keeps the first three blade-passing harmonics and their sidebands locked to the delayed LP shaft sample. The second harmonic projects preferentially aft, following [NASA 19990031947, figure 14](https://ntrs.nasa.gov/api/citations/19990031947/downloads/19990031947.pdf#page=8). Only the inner two bypass streams divert in reverse. A new sound graph or flight starts oscillators directly at their sampled frequencies. This avoids an audible slide from Web Audio's initial 440 Hz setting.

### A380 night inspection lighting

Spoilers, Flap tracks and Ailerons share a soft work light on the existing aircraft material. The shader uses distance from the camera, view angle and the deformed surface normal. The pool reaches along the wing and fades at the edge of the frame. At night the cockpit wing light switch selects automatic operation with a turning engine, manual operation even with engines stopped, or Off. The gear bay retains its own focus and falloff. Passenger views, ground observers and the surrounding scene receive no extra light.

### A380 flap track fairings

Each of the five external fairings per wing now has a single transverse hinge at its lower edge. The old pivot followed the swept wing surface across each shell, which twisted the moving section into the fixed nose. A strip of seal geometry holds one edge on the fixed rim while the other follows the hinge. Both ends bend with the spar. Cut the crown of the moving cover for the lowest point swept by the flap, including its initial aft and downward travel.

The widths and midsection lengths use [Alexander Vollrath, table 1 and figure 4](https://opendata.uni-halle.de/bitstream/1981185920/32137/1/Vollrath_Alexander_Erarbeitung_Loesung_Lagerung_Fairings_fuer_AirbusA380.pdf#page=16). Separate texture intervals for the fixed nose, moving section and tail cone put the cone seam at the corresponding station on each track. All use the existing fixed and moving wing batches.

### A380 wing root and articulated gear doors

The inner flap drive runs inside a fixed shoulder between the body well and the flap cove. Its liner falls with the rail and returns inboard ahead of the descending flap. The other five tracks on each side retain their separate moving covers. See [Vollrath, figure 4](https://opendata.uni-halle.de/bitstream/1981185920/32137/1/Vollrath_Alexander_Erarbeitung_Loesung_Lagerung_Fairings_fuer_AirbusA380.pdf#page=18).

Each wing well has a main door, a folding auxiliary leaf on its moving hinge, a fairing attached to the trunnion with the leg and an upper hinged door. The shared wing material supplies both sides of the doors, including on the B3 visitor aircraft. See [Airbus AC A380 §2-9-0, sheet 1](https://www.aircraft.airbus.com/sites/default/files/2025-12/AC_A380_20251201.pdf#page=74) and [ATA 32 training, p. 10](https://studylib.net/doc/18850153/ata-32-landing-gear).

### Five A380 gear sound sources

Each truck now has its own stereo position along the folding leg. Use the trunnion and retraction direction from the visual model. Blend the projected area of the exposed gear with a separate low, irregular shear-layer response across the open bay. A shorter catch and heavier leg lock have different damped impulse responses. Flyby reads the gear position and airspeed alongside the delayed wheel sample and avoids scheduling a second propagation delay. See [NASA report 19760021873](https://ntrs.nasa.gov/citations/19760021873) for the source separation and [full-scale nose gear experiments](https://www.tara.tcd.ie/tara8/server/api/core/bitstreams/9fed9608-e2c4-496b-aabb-5881bcc1559e/content) for the approximate V⁶ and V⁷ intensity scaling.

### A380 leading edge

The [Airbus plan](https://www.aircraft.airbus.com/sites/default/files/2025-12/AC_A380_20251201.pdf#page=38) and [high lift presentation](https://www.fzt.haw-hamburg.de/pers/Scholz/dglr/hh/text_2007_09_27_A380_Flight_Controls.pdf#page=13) guide the two droop noses and six slats per wing. Each slat carries two curved rails. The fixed nose uses a single smooth loft with real openings and recessed edges. The moving panel, rails and fixed skin all sample the same wing stations under bending and torsion. The combined draw range exposes the rails first, flap carriages second, then spoiler drives. This also covers slat travel with the flaps at zero.

### A380 slat drive and wind

The centre drive and the two wing racks use actual slat travel between physics samples. Each wing combines the 12 moving rail positions by energy, accounting for wing bend, camera orientation and relative motion. The roller noise and geared shaft stop at the end of travel. A held, open slot still produces broadband noise in moving air. A reset or a change of practice start discards the previous stroke.

The distinction between track noise and gap noise follows the [DLR INTONE study](https://elib.dlr.de/192867/). Below the speed roll-off, the pressure envelope uses the square root of the fifth-power intensity relation described in [Koch §2.1.2](https://elib.dlr.de/145546/1/ELIB-Eintrag-2021-KochM-145546-DissertationFB.pdf#page=35).

### A380 droop nose joints

The [Airbus high-lift diagram](https://www.fzt.haw-hamburg.de/pers/Scholz/dglr/hh/text_2007_09_27_A380_Flight_Controls.pdf#page=13) distinguishes the two hinged devices on each inboard leading edge from the six sliding panels farther out. A curved seal now spans each moving lip and the fixed spar. The exposed upper cover, underside and end ribs sample the same six angular intervals before wing bend. A single set of seven sine/cosine pairs serves all four covers whenever the slat angle changes.

### A380 body steering and wheel brakes

[Airbus AC A380 §2-9-0](https://www.aircraft.airbus.com/sites/default/files/2025-12/AC_A380_20251201.pdf#page=71) specifies carbon brakes on the four wing axles and on the front and middle body axles. The [body gear drawing](https://www.aircraft.airbus.com/sites/default/files/2025-12/AC_A380_20251201.pdf#page=77) shows the steering actuator and brake rods. The spinning tire instances now end at their hubs. Each beam carries the axle housings, brake rods and stacks. The two aft body axles turn independently on vertical pins. Their steering horns rotate through the same yaw as the wheels. Each sliding rod follows the distance between its fixed mount and moving horn. These parts use the existing beam draw on the flyable aircraft and the parked model.

### Six-wheel A380 body gear supports

Each leg hangs from a cross pin between the bay walls. A pair of rigid links connects its cylinder to a fixed bearing. Their knee is the lower intersection of two equal-radius circles. The straight position supplies the downlock stop described in [Airbus AC A380 §2-9-0](https://www.aircraft.airbus.com/sites/default/files/2025-12/AC_A380_20251201.pdf#page=70). The beam now rocks about a journal 475 mm above its centre axle. Both the contact solver and the rendered assembly account for that offset. Moving the upper pin up by the same amount preserves the stowed wheel heights.

### A380 body gear doors

Each six-wheel well has inner and outer powered doors, a centre door on the outer hinge and a fairing on the inner hinge. The forward cutout leaves space for the strut after the two main doors close. The aft sections meet behind the rear axle. One jack per side follows two moving pins in the door batch. The other eight cylinders keep fixed anchors. All four leaves use the same reversible travel coordinate as the wheels. A reversal preserves hinge position and jack length. The centre drive sound follows stroke speed and direction, the fairing adds valve flow and only a completed centre movement can seat.

The arrangement follows [Airbus AC A380 §2-9-0](https://www.aircraft.airbus.com/sites/default/files/2025-12/AC_A380_20251201.pdf#page=77) and [ATA 32 landing gear training, page 12](https://studylib.net/doc/18850153/ata-32-landing-gear). Cutouts, linkage lengths, hinge angles and timing are estimates for the simulator.

### Six A380 ailerons under load

The three panels on each side now apply a torsional load to the outer wing. The effect starts beyond 26 m and grows smoothly to the fence, so the flap tracks and engine mounts stay in their original frames. A downward deflection loads the wing behind the elastic axis and lowers the leading edge. Each side integrates a damped response to the actual panel angles, including the delayed centre command, common droop, relief and lift dump. The original bending response remains. WingPose carries both displacements and both twists to the fixed and moving meshes and the lamps. Wake origins and nearby acoustic sources use the same section transform.

All 26 hinge shafts enter recessed bearings in the moving ribs. Skin UVs span the hinges continuously while the discharge wicks remain unpainted. AileronFlow projects hinge motion onto a chordwise stroke. The three hydraulic flows mix by energy at their panel stations. The shorter outer horn sweeps less fluid. Holding a fixed deflection releases the valve sounds. The cabin and exterior share those same sources.

See [NASA TM-2009-214649, p. 21](https://ntrs.nasa.gov/api/citations/20090030511/downloads/20090030511.pdf#page=21) for the direction of twist and [ATSB AO-2010-089, figure B58](https://www.faa.gov/sites/faa.gov/files/QantasA380_Accident_Report.pdf#page=243) for the actuator types.

### A380 Fowler flap skins

Each of the six upper surfaces uses one indexed loft. The forward band, straps over the joints, service covers and trailing edge finish share the moving wing material. The rib stations and texture share the same joint positions. Lower surfaces use the existing inspection panel tile. The last tenth of each of the ten external track covers carries high-visibility red paint. The color change shares a row of coordinates and UVs at the edge of the paint. The cover still rotates around its own transverse hinge.

The [passenger view on slide 29 of W. H. Mason's high-lift presentation](https://archive.aoe.vt.edu/mason/Mason_f/HiLiftPresPt1.pdf#page=29) shows the band and red tips. The simulator draws its own markings procedurally.

### A380 right wing inspection

The Controls camera orbits in aircraft coordinates. Its up vector follows the airframe during the look-at calculation and resets immediately so the other cameras retain their reference to the horizon. The aim point follows a third of the right tip's vertical displacement. The wing can still bend and twist relative to the frame. The existing exterior clearance calculation runs before the camera is placed.

Controls uses a longer reach for the virtual inspection light than the close-ups of the ailerons, spoilers and flap tracks. Both settings use the existing aircraft material, night level and WING switch. The actual leading edge lamps and the pilot's view are unchanged.

### A380 flap drive section

The [DLRK 2008 A380 mechanism drawing, Fig. 2](https://www.fzt.haw-hamburg.de/pers/Scholz/dglr/dlrk2008/papers2008/81264.pdf#page=2) shows a crank, strut, sliding carriage and rear link. Each flap rides two supports. On supports 2–6, the rear link now sets the shared travel law. Intersect the line of carriage travel with the circle around the fixed rear pin, always on the same branch. Solve the forward crank and strut against the moving lug. Station 1 has a separate belly installation. Both pairs of rollers at every support travel down the inclined beam and turn through the distance rolled divided by their radius.

**Camera views → Flap drive** looks out through the fourth starboard support. The camera rides its bending rib. A split in the existing triangle indices opens the near fairing and skin for colour and shadow passes. The inspection fittings share joint transforms and get a separate mesh on first use. Other cameras restore both covers, including when the flaps are stowed. The parked variant omits the enclosed mechanisms.

### A380 flap sound

The visible linkage and audio use the same solution in `flapLinkage.ts`. Measure angular speed at the fourth drive, travel at the carriage and roller angle on its inclined rail separately. The crank picks up speed again near FULL even as the rolling speed falls. Local gearbox tones, sidebands and wheel texture follow those three quantities. The stereo source on each wing uses the energy-weighted positions between the two axles at all six supports. The centre gearbox and both wings now follow the flyby listener, including vertical pan and Doppler shift.

On reversal, unload the old drive, let its pitch fall and take up the new load once. Stop the sources on a hold. Reset or mute releases the sound without a seating impact. [NASA transmission vibration tests, p. 16](https://ntrs.nasa.gov/api/citations/19870011122/downloads/19870011122.pdf#page=16) informed the mesh harmonics and sidebands. The aircraft's gear ratios and acoustic response are estimated.

### A380 fan face and inlet airflow

The [Rolls-Royce Trent 900 fan close-up](https://www.flickr.com/photos/rolls-royceplc/14334253271) informed the conical centre cap, the dark spinner, spiral and separate root platforms. Both fan geometries meet the spinner at the same radius. The four-component rotor attribute now tags both sides of each leading edge separately from the rest of the airfoil. This confines the bright edge to the blade nose, including after the parked aircraft is baked. Small features fade with pixel coverage and angular exposure. The radial reflection follows the view and the scene's sky lighting.

[NASA CR-2014-218421](https://ntrs.nasa.gov/api/citations/20150000884/downloads/20150000884.pdf#page=6) describes the distinct tonal and broadband contributions to fan noise. The narrow orders stay tied to the individual low-pressure spools. As tip-relative Mach number rises, distribute more energy into a broad band below blade passage, a second band near passage and inlet flow. Each fan has its own envelope, offset and loop duration. The same inlet direction, emission-time sample and Doppler shift drive the tone and the turbulent flow. The added band allocates its filter and source only above idle.

### A380 outer fairings and jettison outlets

The [ILA underside photograph](https://commons.wikimedia.org/wiki/File:ILA-A380-Flaptracks2.jpg) shows the flattened flanks, rounded keel, blunt red ends and an outlet on the second fairing in from the wingtip. Compare the [British Airways nozzle detail](https://commons.wikimedia.org/wiki/File:British_Airways_Airbus_A380-841_F-WWSK_PAS_2013_06_Fuel_dump_nozzle.jpg) with the [Singapore Airlines upper deck view](https://www.airlineratings.com/articles/singapore-airlines-a380-business-review). The references guide original geometry and paint.

Each rear shell changes from a round channel to a rounded rectangle aft of the carriage. The tapered underside, rolled corners and end plate share the same hinge. A metal collar and open tube on track 5 ride the same transform before the wing bends. The five cover travel angles are fitted to the extended ground clearances in Airbus AC A380 §2-3-0. The flap angles and linkage travel are unchanged.

In Wing seat, the upper-deck camera moves up to 39 mm closer to the window in landscape. On short screens it looks farther outboard to keep the tip clear of the flap selector. The passenger listener follows the seat position and yaw.

### A380 upper wing vapour

`WingWake` estimates the peak pressure drop from the manual lift curve and dynamic pressure. It applies isentropic cooling and compares the local water vapour pressure with saturation. The expansion follows [Gierens et al., JAS 66, 217–226](https://elib.dlr.de/58309/1/i1520-0469-66-2-217.pdf). The low-altitude pressure distribution, temperature and humidity are estimates. The same calculation runs on manual and guided legs.

The upper wing cloud shares air distance with the strake trails. Its centres move with the local rib, its thickness in view depends on the angle to the wing and each spoiler weakens its own region. The white wing strobes and inspection lamps affect the night tint. The free trails keep their world history when the cloud clears.

### A380 reverse sound and passenger transmission

Engines 2 and 3 have an additional acoustic source at the centre of the exposed cascade. Each samples its own fan speed and sleeve travel at the emission time. The band around blade passage tracks 24 times the fan frequency. The broader turbulent components use an estimated velocity exponent from the [NASA cascade tests](https://ntrs.nasa.gov/citations/19740009391). A separate vibration enters each wing root.

The passenger path uses the distance to the glazing, a filtered direct path and a weaker stereo reflection delayed by one deck width. See the [NASA window study](https://ntrs.nasa.gov/citations/19870002889) for the transmission mechanism and [Assessment of in-cabin noise of wide-body aircrafts](https://www.sciencedirect.com/science/article/abs/pii/S0003682X22001839) for A380 measurements. The cockpit retains its own filtering. All material is synthesized.

### A380 bending beyond the flap tip

The outboard panel bends and twists about its moving support. The additional bend starts at station 26 m with zero offset and zero slope. Each wing retains its own vertical velocity as the main spar moves, then responds to the three ailerons, outer spoiler and ground dump. A damped response advances on every flight substep. Two adjoining quadratic sections share a continuous slope and account for span contraction by integrating the local slope on each side of the join.

Wing skins, fences, lamps, wake release points, mist, camera clearances and the outer actuator sound positions use that deformation. See Claude Lelaie, [A380 flutter tests](https://safetyfirst.airbus.com/app/themes/mh_newsdesk/documents/archives/a380-flutter-tests.pdf), for the distinction between bending and torsional motion.

### A380 inboard reversers on a wet runway

The [A380 nacelle](https://web.safran-group.com/safran-on-board/en/a380.html) uses electric reverser actuation. Each half has three synchronized drives in the model. The fixed cascade has channels for the rods. Only the aft vertices of each polished tube, the collar and the mounting shoe follow the sleeve through 730 mm. The two lips pass outside and inside this assembly. See also [US20190136796A1, paragraph 16](https://patents.google.com/patent/US20190136796A1/en) for the actuator arrangement.

Sound and spray use the same fan speed scale. At ground contact, each exposed inboard cascade projects onto the runway from its own flexed pylon. Spray strength varies with the square of the speed estimate, sleeve opening and pavement wetness. The water spreads forward and sideways, losing momentum in world space. The tire and engine wakes share one particle pool.

### A380 flap airflow and rain on the wing

The outer flap at span station 26 m has a shared chord calculation for the visible wake and stereo airflow. Each wing projects two broadband sources through its own bending frame. The faster fluctuations come from just aft of the translating hinge, the slower ones from near the trailing edge. See [NASA’s wing and flap array measurements](https://ntrs.nasa.gov/citations/19970022599). Deflection, speed, local bending and spoiler 6 adjust the level. The gear, flap drive and spoiler hydraulics keep their own sound paths.

The paint uses the same rain layer as the windshield. Rain wets the upper panels separately from pressure condensation. The film moves aft on the existing panel UVs, then drains faster in flight. A mipmapped single-channel texture varies roughness along the flow. A grazing reflection uses the sky direction and night level. The wing material retains the original inspection lamps. See [NASA water film measurements](https://ntrs.nasa.gov/citations/19850037467) for the distinction between attached water and airflow over the surface.

### A380 fan face, intake flow and cabin response

The running fan resolves the forward edge and the blade face separately. Spanwise twist and stagger steer the broad sky reflection while exposure integrates the passing edges. Each throat uses the axial speed from the tip Mach model. Free-stream kinetic energy offsets fan suction. The resulting cooling and pressure ratio feed the wing’s humidity model. Two curved samples per throat share an instanced draw on the four moving pylons.

Ground interaction depends on capture area, speed and intake height. Wet vortex cores use the existing condensation strips. The same intermittent flow modulates inlet sound on dry and wet pavement. Flyby evaluates it at emission time. The three groups of blade-passing orders run on each fan’s shaft clock. Cabin vibration follows the wing roots and the difference between core and fan load.

### A380 rotation loads and guided vertical path

The runway bend target and manual lift calculation now use the same airfoil coefficient. Ground incidence follows pitch, with separate contributions from the moving slats and flaps. The ground target reaches full weight as the trucks unload. Existing actuator losses, runway impulses, outer-wing inertia and pylon response still act on that motion. In flight, the common load follows the change in vertical velocity.

The guided circuit records the actual departure station. The integrated gradient ramps over 600 m, blends through the cruise ceiling and eases into the glide. A quadratic flare matches the 3° slope at entry and carries a finite sink rate to contact. Pitch follows path angle plus a trim calculation shared with manual flight. Replaying faster still traverses the same intermediate stations.

### A380 load at the tire

The axle support solve uses the free tire radius first. Each leg then divides the available stroke between the oleo and its tires. The hub drops with the rigid beam. Each axle compresses only after taking up its own remaining gap. Wheel spin integrates the effective rolling radius and the two track lengths through a turn.

The instanced wheels have two sampled rubber shapes. The shader holds the contact patch level and moves the tread texture with the rim, including the reversed wheels. The same deformation runs in the depth pass. The parked B3 aircraft bakes in the ramp load before batch merging. Wheel materials take the inspection lighting from the aircraft.

### A380 rollout under the wing

Each physics step projects the rocked axle onto the runway using bank, pitch and heading. A pair of tire marks starts at contact and ends when slip runs out. The renderer combines the pairs into one mesh, keeps the texture fixed in metres and reuses its buffers. Sound history carries actual rolling speeds and normalized tire deflection on separate main and nose gear channels. Broad tire resonances respond to load and speed. The runway texture varies with distance travelled.

Low orbits in Gear, Gear bay, Bogie and Nose gear follow a sloped clearance limit below the moving wing and nacelles. This keeps the lateral camera position stable while the wing descends after spoiler deployment.

### A380 passenger windows in rain

Each cabin shell shares a recessed lining and two seals across its window stations. A pane shader samples one mipmapped droplet field per occupied deck, allocated on the first wet frame. The circuit advances runoff even when the pilot looks away. Passenger views attenuate exterior streaks and the nearest window supplies a directional rain sound to the cabin listener.

### A380 wing response and seated passengers

Manual flight supplies the unspoiled section lift to the wing. The airframe, landing gear and both wings share one lift reduction for speed brakes and ground dump. Common and differential bending now use the same analytic damped response as the outer panels, with a midpoint load and discrete axle impulses. The main wing velocity still drives the engine mounts and outer panels.

The seat uses the same wheel impulses along with pitch acceleration, lateral force, fore-aft acceleration and filtered normal load. The cabin, exterior view and ears move together from the resting eye. The aisle, accelerated playback and reduced motion retain a fixed eye. Sidewall sound follows the nearest wing's speed and distance to the main and nose gear.

### A380 exhaust and low-pressure turbine

`turbine.ts` builds the fixed exhaust casing, struts, primary nozzle and plug into the nacelle batch. The last low-pressure stage shares the fan's pivot, phase, motion blur and draw call. Its exposure response uses the same shutter as the front fan. The blades approach the backing annulus as their highlights merge to keep the projected rim smooth. A reserved leading-angle value in `fanBlade` identifies the turbine when airport batching bakes a parked aircraft's transforms.

The acoustic origin follows the primary nozzle on each moving pylon. The blade count and N1 drive a periodic wave and a band of filtered noise. The sound uses the nozzle's emission time, including the delayed N3 on a pass. The hot flow responds to the difference in core and fan load. The two inboard reversers divert bypass air independently of this sound.

For low Reverse orbits, `exteriorEye` keeps the camera below the flexible wing panels before tracing out of the engine volumes. The gear camera passes underneath both wings and engines. The other exterior views retain their free orbit.

The Reverse orbit uses a 50° vertical field at the reference aspect. The field widens by up to 4° on short landscape screens. Intake and Reverse use the same smooth height and aspect weighting, leaving the flight controls and close inspection zoom intact.

### A380 roll response and wing finish

In manual flight the stick requests a rate. The bank calculation samples the differential lift of the six actual ailerons, projected spoiler area weighted by span and differential wing twist at the start of each substep. A damped angular velocity carries the turn through a reversal. The controller remembers the requested angle separately, anticipates residual travel and makes a small opposite input as the pilot centres the stick. The controller has hysteresis to avoid cycling the servo at the edge of the neutral zone. The allowable held bank narrows below about 49 m. Guided flight continues to follow the route and uses bank rate to drive its surfaces.

[Airbus AC A380 §2-3-0, pp. 6–7](https://www.aircraft.airbus.com/sites/default/files/2025-12/AC_A380_20251201.pdf#page=41) identifies the inner and outer ends and both aileron joints. Each joint uses the angle difference and local hinge-to-trailing-edge length to estimate the exposed triangle. Place a source at its centroid, carry it with bending and twist, and combine the two sources on each wing by acoustic energy. The gap sets the lower frequency band. Airspeed sets pressure. [NASA's flap side-edge study](https://ntrs.nasa.gov/citations/19970022599) informs the qualitative model. Applying it to neighbouring ailerons is an extrapolation. Hydraulic noise follows the actuators independently of airflow.

The right 384 pixels of the 1152 × 1344 wing atlas hold the walkway, inspection covers, tank doors and aileron finishes. Keep the lower skins outside the wet paint mask. The fixed skin uses one smooth loft per bay. Join the rear shroud above the outer aileron joint and keep matching ribs on its upper and lower edges. All markings use the wing's own triangles.

### A380 spoiler drive batches

Build the actuator pairs from wingtip to root, after the slat and flap hardware. Each completed pair records the index, motion and vertex counts reached so far. Check the actual spoiler positions from root to tip across both wings and stop drawing after the innermost exposed pair. This keeps the overlapping sides of a reversal visible. Restore each closing linkage once before limiting subsequent flex updates. The flap cutaway uses its own full range.

### A380 elevator response and control sounds

The two symmetric pairs share a pitch order. Each pair integrates its own motion in the frame of the trimmable stabilizer. The inner and outer rates are limited separately, and each drive ramps its velocity toward a stop. The gauge reports the angle weighted by panel area and lever arm. The manual pitch calculation uses the weighted sines of the achieved angles at the start and end of a step. It integrates pitch rate toward a damped target. On rollout, the model lets the nose descend onto the nose strut before applying the stronger ground damping. The guided circuit still provides its own pitch trajectory.

[ATSB AO-2010-089, pp. 223–224, figure B58](https://www.faa.gov/sites/faa.gov/files/QantasA380_Accident_Report.pdf#page=243) shows a conventional servo and an electro-hydrostatic drive on each elevator, three trim drives and two conventional servos on each outboard aileron. This corrects the previous outboard pump assignment. The sound model assumes normal hydraulic operation. Absolute angular travel accumulates between sound updates, retaining motion even if the stick reverses before the next update. Each elevator sound follows its swept hinge as the stabilizer trims. The trim machinery has its own source in the tail cone. Surface airflow depends on deflection and airspeed and can continue after a stroke stops.

[Airbus AC A380, figure 2-3-0-991-010](https://www.aircraft.airbus.com/sites/default/files/2025-12/AC_A380_20251201.pdf#page=44) shows the tail in its down configuration. The stabilizer and elevator skins reuse the wing texture, including the existing rain response. The four hinge covers on each leaf follow the pin stations. The same UVs go to the parked wing batch. The Elevators camera follows the airframe during pitch and bank. Its virtual work light uses the existing wing inspection setting at night.

### A380 exhaust at the four pylons

[Airbus AC A380 §6-1](https://www.aircraft.airbus.com/sites/default/files/2025-12/AC_A380_20251201.pdf) references the inboard core nozzle when reporting exhaust velocity and temperature at idle, breakaway and takeoff. [EASA E.012, note 6](https://www.easa.europa.eu/en/downloads/7779/en) places the temperature probes at the first LP turbine stage. `exhaustStream` uses the rise above ambient and N3 as proxies for heat carried downstream. Velocity excess depends on the simulated fan and core speeds, free stream and sleeve travel. Engines 2 and 3 can divert bypass flow independently of the hot jet.

The visual model follows the [background refraction principle](https://ntrs.nasa.gov/citations/20180002139). `heatHaze` instances a finite cone at each live nozzle using its actual pylon transform. For each visible ray the shader finds the length inside the stream, tests depth near the entry and displaces a sample of the lit scene using two scales of moving density gradients. The screen copy precedes rain and spray. The effect skips interiors, Performance mode and reduced motion.

[Stone et al.](https://ntrs.nasa.gov/citations/20090015381) distinguish small structures near the lip from large structures downstream. The engine sound field puts a second low band eight metres behind the primary nozzle. It samples delayed speed, temperature and sleeve position at that location on a pass, with separate pan and Doppler. The estimated 2.8 exponent for pressure corresponds to an intensity exponent of 5.6, within the range discussed for heated jets in [NASA's dual stream study](https://ntrs.nasa.gov/citations/20120002931). The low band has independent fluctuations on each engine and the existing cabin transmission filters it at passenger seats.

### Four-engine A380 startup and shutdown

Tour frames the four inlets from 42 m ahead of the nose after tow disconnect. The extra five degrees of vertical field on short landscape displays keep the nose wheels above the engine masters. The Engines and Intake presets retain the close cameras. A shutdown at B3 still uses the paired view since the forward sight line would cross the pier.

Each LP shaft has an independent initial phase in both the flyable airframe and the parked visitor. Rotor speed and blade phase use the [EASA E.012](https://www.easa.europa.eu/en/downloads/7779/en) reference speeds. Once fuel lights, the existing response factor for each engine also scales its approach to idle. On cutoff the resisting load falls with shaft speed. Each of the three shafts integrates a linear drag term and a constant friction term up to rest. The audio engine uses those same simulated speeds.

[NASA Glenn's sub-idle study, section III.B and figure 8](https://ntrs.nasa.gov/citations/20160010065) describes deceleration toward zero speed at ground shutdown with no free stream. The study uses a different engine. The shaft constants here preserve the short B3 turnaround. They are estimates for the simulator.

### A380 visibility at shallow angles

The A380 structure shader qualifies the logarithmic depth varying with [centroid interpolation, GLSL ES 3.00 §4.3.9](https://registry.khronos.org/OpenGL/specs/es/3.0/GLSL_ES_Specification_3.00.pdf). This keeps the sample inside the triangle when a narrow wheel well panel covers only part of a pixel. It preserves the depth formula and the renderer's other materials. The merged visitor uses the same correction on its plain and wing batches.

At Gannet Bay the parallel taxiway runs 3,710 m. Each long strip now shares edge positions between consecutive sections up to 64 m long. This limits clipping and interpolation across the near plane when looking down the lane, including the A380 startup camera in portrait. Taxi guidance, contact heights, the asphalt footprint and the paint offset are unchanged.

### A380 trailing edge and airflow

The fixed upper skin extends over the rounded front of each Fowler flap. The extension follows the local track length and nose radius. Both sides of the gap use the same span stations at each joint, track and drive aperture. That keeps the edges aligned as the wing bends. The underside returns into the existing cutaway. The lift links still pass through the lined openings.

[Virginia Tech's high lift notes, slides 27–29](https://archive.aoe.vt.edu/mason/Mason_f/HiLiftPresPt1.pdf#page=27) illustrate overlap, gap and the view over an A380 flap. Compare the installation with the [Airbus airport planning drawing, §2-3-0](https://www.aircraft.airbus.com/sites/default/files/2025-12/AC_A380_20251201.pdf#page=39). The local profiles and clearances are simulator estimates.

For sound, each flap samples the distance from the fixed lip to the moving surface halfway between its drives. Transforming one point back into the stowed section lets the calculation reuse its line segments and cache the distance between movements. Each opening contributes its span times the extra clearance above the stowed value. Its position follows wing flex. Range and spoiler shielding weight the energy, pan, pitch and width of the combined wind sound on that side. A wider opening favours lower frequencies. This separates the gap noise from the outboard vortex as discussed in [NASA's airframe noise study](https://ntrs.nasa.gov/citations/19970022599).

### A380 flap and slat reversals

[ATSB AO-2010-089, pages 221–222](https://www.faa.gov/sites/faa.gov/files/QantasA380_Accident_Report.pdf#page=241) describes two hydraulic motors for the flaps and a hydraulic and electric pair for the slats and droop noses. Each transmission in the simulator has its own rate and acceleration. A lever change compares the new target with the position the shaft would reach if it began braking now. The calculation finds the peak speed that leaves enough room to stop, then evaluates the acceleration, cruise or braking segment for the elapsed time. A short move can skip cruise entirely.

The leading edge stops immediately on a low-speed lock. Load relief changes the trailing target and preserves drive momentum. Practice presets place both drives at rest. The actual surfaces still determine drag, lift, track and crank movement and instrument readings. Rates from their measured angular travel now change the notes of the motors, pinions and reduction gears as each shaft brakes and picks up load in the opposite direction.

### A380 leading edge sections

The six sliding panels on each side have a short underside and a thin upper lip around the rounded fixed nose. The two droop noses keep their sealed hinge. Each sliding panel turns about a virtual centre below the wing. Both flanges of each rack rotate about the same station before the wing bends. Radius scales with local chord. The existing lower skin texture places the reinforced strips over the two drive stations. Alternate bays mirror the texture across the narrow joint.

At each rail, measure the distance from the moving lip to the nearest segment on the fixed nose. Subtract the stowed seam and weight by local contribution at the listener. The low shear noise shifts down in frequency as the channel opens. Higher edge hiss follows the opening, while track noise follows exposed arc length. These separate sources follow [Koch §2.1.2](https://elib.dlr.de/145546/1/ELIB-Eintrag-2021-KochM-145546-DissertationFB.pdf#page=35) and the [DLR INTONE study](https://elib.dlr.de/192867/). Both wings use independent fluctuations and the same cabin filtering as the engines.

### A380 inner wing and engine mounts

Each wing section carries a forward camber offset. It peaks near the inner droop nose and fades towards the tip. The upper surface blends into the spoiler line. The lower surface tapers ahead of the hinge, keeps its depth at the pivot and rejoins the original underside by 31% chord over the inboard wheel wells. This preserves clearance for the folding doors and leaves room for the upper seal to unroll. The two inner pylon fairings reach 20 cm higher with the same fan axes. Each condensation trail starts at its nacelle strake and climbs over the local upper skin before the wing bends.

### A380 departure from 27R

`Departure` holds the aircraft until all four cores are lit and all four fans have stabilized at the intermediate setting. Brake release takes 0.4 s. Guided and manual flight share the same calculation of net acceleration from fan speed, air density, drag, wheel load and brake input. The guided pilot begins rotation at 75 m/s and enters climb when the wing carries the aircraft. The initial pitch target includes the curvature of the climb path. Acceleration blends into the circuit speed schedule over the first 165 m.

`Undercarriage` calculates the last point of tire contact from the stroke, pitch and hanging angle of each type of main truck. As the aircraft unloads, the oleos extend, the beams rock and tire deflection falls. The loaded height datum remains the reference for the flight path. The visual offset blends out over the first six metres of climb.

### A380 floor vibration

The cabin reuses the two spatial waves from `GroundLoad` to vary rolling noise. `floorVibration` sums energy from each loaded axle using tire deflection, rolling speed and distance from the listener to the leg. Each side takes the centreline nose gear and its own wing and body trucks. Lower and upper deck transmission differ. Two filtered bands per side decay and stop independently when their wheels lose contact or the listener goes outside.

### A380 landing and wheel brakes

`runway.ts` supplies the common thrust, aerodynamic drag and rolling resistance for both pilots. The guided circuit blends into this model during the last 260 m of approach. On rollout the controller requests the remaining deceleration after drag and the two inboard reversers. Actual panel angles feed wing lift and drag, axle load limits brake pressure, and tire spin-up delays braking. A separate pedal demand slows the aircraft for E2 once the ground spoilers retract.

`Brakes` integrates pressure, heat input per wheel and lagged temperature for the two braked axles of each main truck. Only the forward and centre body pairs receive parking pressure. The rear steering pairs coast during retraction. WHEEL / F CTL shows the sixteen spoiler positions, maximum indicated temperature per truck and mean pressure. DECEL uses the measured speed change. The delayed main gear sound source carries achieved brake force and wheel speed to the exterior, cabin and passing observer.

### A380 wheel assemblies

The two wheel instance sets share lathed surfaces and vertex colours between the close and distant index ranges. The lower resolution range skips small bevels, the valve and the tether while retaining the bolt faces. The axle beam carries the brake piston housings and feed lines. The nose fork carries the tow pin and steering axle. This keeps the fittings aligned when the wheel spins or the truck rocks.

The tire shader cancels the hub rotation on the flattened tread and rotates the UVs instead. Both pilots and the parked aircraft at B3 use the same installation angles. For the static aircraft, the stand builder rotates only the rigid vertices and their normals and offsets the tire UVs before combining the 22 wheels in one batch. A single 512 × 256 texture contains both sizes.

The Bogie and Nose gear cameras use the same reversible parameter as the door and leg animation. Both follow the horizontal motion and rise of their own gear toward the doors. The side view lowers below the wing as the main wheels disappear. Orbiting upward progressively removes that downward offset.

### A380 after-start controls

The [Airbus preflight check article](https://safetyfirst.airbus.com/the-importance-of-the-pre-flight-flight-controls-check/) explains the reason for exercising the surfaces. The [A380X after-start guide](https://docs.flybywiresim.com/pilots-corner/a380x/a380x-beginner-guide/04_engine-start-taxi/) informed the order and pedal disconnect. The guided crew selects configuration 2 at idle. Once the flaps and slats reach their stops, `ControlCheck` moves the captain's stick and pedals one axis at a time. It waits for the elevator drives, delayed ailerons, both banks of spoilers or the rudder servo before counting the dwell. Pedal travel during the check leaves steering on the taxi path. Pausing freezes the simulation. Taking over clears the pilot order and preserves actuator position and velocity.

The 3D controls follow the pilot, including toe braking in manual flight. The temporary F/CTL page uses the achieved angles. The existing valve, seat and tail sounds follow physical travel. Only Tour directs the camera. Accelerated playback uses one wing shot to avoid fast cuts.

### A380 wing lights and pump sound

The fixed leading edge carries two landing lamps and a taxi lamp on each side. See [Airbus AC A380 §2-10-0](https://www.aircraft.airbus.com/sites/default/files/2025-12/AC_A380_20251201.pdf#page=91) and [A380 ATA 33 pp. 58–65](https://www.scribd.com/document/349573138/Level-i-Ata-33-Lights). The housing replaces part of the leading edge. Its perimeter uses the same ribs and chord stations as the adjoining wing skin. Each hole in the back plate accepts one recessed reflector. The glow positions and runway projection use the same reference section. The parked aircraft uses this geometry too.

[ATSB AO-2010-089 pp. 216–225 and figure B58](https://www.faa.gov/sites/faa.gov/files/QantasA380_Accident_Report.pdf#page=243) describe the hydraulic systems. [EASA E.012 §9](https://www.easa.europa.eu/en/downloads/7779/en) specifies two pump drives per engine. Engines 1 and 2 supply Green, 3 and 4 supply Yellow. The acoustic model estimates delivery from actual movement of the flight controls, high lift devices, landing gear and doors. The nose and wing gear contribute to Green and the body gear to Yellow. Gear motion comes from the same function that positions the model.

Each engine stores circuit demand alongside spool speed in its sound history. A periodic wave and filtered noise share the engine's position, propagation delay and Doppler shift. Pump frequency follows N3. Displacement changes the sound level. A stopped shaft produces no pump sound and a held surface stops drawing flow.

### A380 runway excursions

Manual flight samples each loaded axle against the Gannet Bay runways, 7.5 m shoulders, taxiways and apron. The renderer and ground model share the island dimensions. The fraction of the gear on grass drives extra rolling resistance, and the suspension reacts to small bumps. The same pavement boundaries apply at every speed.

Back to runway moves the existing aircraft to the nearer centreline, facing the longer clear stretch. It keeps the pilot, engines, aircraft configuration and clock, sets idle and the parking brake, and seats the wheels without drawing a skid across the field. The action is available on grass and after rolling into the bay.

Each axle records whether its contact patch is on grass. The wheel sound history carries the surface at the nose and the fraction of the loaded main tires on grass for distant cameras. Only paved contact contributes to rubber squeal. Soft ground changes the rolling filters and the floor vibration follows the same bumps as the suspension. Each truck leaves at most one dust or spray trail in the existing particle batch.

### Airliner speed brakes

The 738 and A380 share the gear, spoiler and arming buttons. Each aircraft supplies its own selection, interlocks and actual surface travel. The A380 uses the same manual selection from the HUD, keyboard and pedestal. Holding the pedal in flight adds a temporary request. The handle moves first. Sixteen rate-limited spoiler actuators drive the panel geometry, cockpit display, wake and hydraulic sounds.

In flight a roll request takes priority over symmetric braking. The mixer reduces the shared deflection to leave room for the differential. The inner pair on each side supplies the symmetric lift-loss signal for pitch compensation. On the ground the existing main-gear contacts govern partial and full lift dump. Arming defaults on during manual practice and guided handoff. See [Airbus A380 Technical Training Manual, ATA 27, pp. 42–45](https://studylib.net/doc/25657804/ata27-mc1) for the control priorities and the distinction between flight speed brakes and lift dump.

### A380 pedestal interaction

The speed-brake and flap levers share the dimensions of the painted scales. A ray first tests the handles, including all four thrust levers to prevent taps through them. A drag stays with the original selector and follows the finger in a plane through the initial contact. The speed brake accepts continuous input. The slat and flap lever has five notches and hysteresis at their boundaries.

The flap handle moves independently of the two powered transmissions. The same high-lift controller accepts taps, drags, the HUD, keyboard commands and guided operation. See [Airbus A380 Technical Training Manual, ATA 27, pp. 52–53](https://studylib.net/doc/25657804/ata27-mc1) for the five pilot positions and automatic modifications to surface commands.

Two short stereo buffers model contact and latch sounds on the flight deck. A change of camera, pause or aircraft resets the listener's starting position. Active sources end after each impact. Actuator and airflow sounds still follow the surfaces at the wings.

### A380 manual arrival at B3

The taxi offer uses the pilot's current position, speed and heading. A cubic curve matches both the lateral offset and heading on the runway, then feeds the first turn at zero offset and slope. Forward speed projected onto the runway advances this part of the path. The exit and stand use the same bogie reference as pushback. Reversing the first bend lets the pilot arrive on 09L or 27R. Reversing the last two bends connects the eastern exits to B3.

The pilot accepts the route in the current aircraft. The engine cores, wheel travel, brakes, APU, camera and clock keep running. The map and ground markings use the same turn geometry as guidance. Brake planning reserves the distance travelled in the current time step before computing the remaining stopping distance.

See [Airbus A380 Aircraft Characteristics, December 2025](https://www.aircraft.airbus.com/sites/default/files/2025-12/AC_A380_20251201.pdf), sections 4-3-0 and 4-5-2, for swept paths and 90° runway exits. Gannet Bay uses a 60 m runway, a 30 m taxiway and a 32 m bogie turn radius. The simulated path is an estimate. The Airbus examples also include procedures that track the centreline with the cockpit.

### Handing the A380 back to taxi guidance

The runway lead-in also works on the straight portions of E1 through E4, the parallel taxiway and the B3 stand. At each candidate station the aircraft's lateral offset and heading are measured relative to the painted line. The joining curve ends before the next bend. A minimum turning radius and the remaining braking distance determine whether the offer appears. Taking control keeps the previous exit and direction for the next handoff.

The B3 board measures the actual nose gear in manual and assisted parking. Near the stand the auxiliary power unit starts so electrical power is available during shutdown. A stationary pilot can secure the aircraft at the stop without a final position correction. Both passenger bridges use their existing door locations.

### A380 fuel, lift and ground clearance

The [ICAO engine emissions databank](https://www.easa.europa.eu/en/domains/environment/icao-aircraft-engine-emissions-databank), Trent 970-84 record 01P18RR103, lists 0.255, 0.720, 2.157 and 2.605 kg/s at the four static certification points. Each core uses its lit state and high pressure shaft speed to estimate a position on this curve. The APU draws separately. The same four rates reach the fuel display and the time history for the directional engine sound. A flyby retains the ignition boundary when interpolating between samples. The burner and low exhaust bands follow the delayed flow while fan orders still track each rotor.

The [Airbus A380 planning manual](https://www.aircraft.airbus.com/sites/default/files/2025-12/AC_A380_20251201.pdf) gives weight variants in §2-1-0 and ground heights in §2-3-0, figures 001 and 004. The simulator uses a 315 t zero fuel weight and a 395 t reference mass. The examples fit the takeoff limits in WV003. The 180 t fuel load exceeds that variant’s 395 t landing limit and shows ABOVE MLW. For a normal local flight use 20 t or 80 t.

Both pilots use a rotation reference scaled with the square root of dispatch weight. During flight, fuel actually burned reduces the mass used for thrust, lift, drag and braking. Wing flex uses force. A symmetric downward fuel moment offsets part of the extra lift needed to carry more mass. On the ground the belly height and tire compression respond separately. The reference height of the tip fence, slat profile, lights, nacelles, pylon crowns and camera clearance volumes reflect the 395 t stance.

The right lower multifunction display supplies the Fuel view. The left one retains the flight plan. The load keys are on the physical display. A ray through the cockpit camera selects the key in display coordinates. Taking control, resuming taxi guidance and requesting a tow keep the same fuel state. A new runway exercise starts with the selected dispatch load. Final 27R sets up the standard landing exercise.

### Wind on the A380 approach to 27R

Gannet uses metres east and south. The shared wind selector stores knots along one axis at a time. The extra north and south selections apply to manual A380 flying. The guided circuit follows its existing path. On Final 27R the starting yaw cancels the crosswind at the initial horizontal airspeed. The yellow navigation symbol points along the nose and the green diamond follows the velocity over the ground. Ground speed includes wind, vertical-speed correction for manual flight, tire slip during rollout and the reverse direction of pushback.

The [FAA Airplane Flying Handbook, chapter 9, Crosswind Landings](https://www.faa.gov/sites/faa.gov/files/regulations_policies/handbooks_manuals/aviation/airplane_handbook/10_afh_ch9.pdf) describes the transition from crab to wing low. [Airbus, A Focus on the Landing Flare](https://safetyfirst.airbus.com/a-focus-on-the-landing-flare/) gives about 40 ft as the flare reference for a stabilized A380. The simulator uses that height to start helping with lateral alignment on this exercise. The existing rudder, roll controller, ailerons and spoilers respond to demands. With Flare assist off, pitch and thrust remain with the pilot. Any pedal contact, roll command, gear retraction, wind change or go-around power cancels the assist for that approach.

WindMotion models a lag between pedal-driven yaw and the air-relative path. At touchdown it projects ground velocity onto the aircraft axes. Main-wheel contact, surface and water govern lateral grip. At rotation the inverse transform preserves motion. The low-side struts take extra load as roll settles. WheelSample combines residual lateral motion with wheel spin-up for the pavement sound. The brake controller still measures longitudinal slip. Wing condensation and tire plumes retain the wind at emission.

### Gannet Bay wind indicators

The weather front carries horizontal wind in metres per second in the world frame. For the A380, world X points south and world Z points west. The 738 supplies its current Z drift. Road scenes retain the prevailing breeze. Rain streaks subtract camera velocity from the falling drops. Their horizontal position integrates the breeze modulo the 54 m tile so a change of direction preserves the drop pattern.

Four wind cones mark the runway ends, each 300 m along the strip and 155 m outside the centerline. [FAA AC 150/5345-27F](https://www.faa.gov/documentLibrary/media/Advisory_Circular/150-5345-27F-Wind-Cone.pdf) gives the size 2 dimensions, L-807 mast, directional response from 3 kt and full extension at 15 kt. The sleeve follows a damped heading about the mast and bends from the end of the stiff frame. All stations share one dynamic fabric mesh. Analytic normals follow each deformed ring. The hanging mesh stays unchanged in calm air.

On the A380, a selected wind at taxi speeds below 25 kt selects ground speed on the HUD. The cockpit primary display still shows airspeed. The navigation display gives wind direction of origin and speed in knots. The wind arrow points downwind, while the track diamond follows the aircraft over the ground.

### A380 manual flight recovery

The pilot holds sixteen rolling checkpoints, one per simulated second starting at manual takeover. FlightHistory indexes the flight model's fixed numeric fields and switches once, including the high-lift drives, wing and engine dynamics, fuel, brakes, linkages, wheel marks and struts. A rewind writes back to the same objects. No scene, DOM, keyboard, gamepad, or audio node is saved. Wind and weather selections stay current while the aircraft's lateral motion returns to the checkpoint. The input layer releases held controls, and the delayed sound samples and spray and vortex trails are discarded.

The new branch starts from the restored state even if the pilot changes the thrust lever immediately. Changing dispatch fuel, accepting a tow, restarting or leaving manual flight ends that history. Merely crossing a shoulder does none of these things.

### 738 wheel support during excursions

The flight integrator and pushback use wheelSurface. It transforms the nose axle and both main trucks from the 738 body frame into airport coordinates. The estimated supported shares are 12%, 44% and 44%. Grass adds rolling resistance and reduces the grip available for braking, wheel spin and turning. The footprint does not change classification at 25 kt. The stricter onJetPavement predicate remains available for route clearance checks. A separate check protects the occupied stands. Port Alder uses the city water mask and Gannet uses the same island, runway shoulders and taxiway boundaries as the A380.

The [FAA Airplane Flying Handbook, chapter 9](https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/airplane_handbook) describes the extra resistance on soft fields. The numerical coefficients here are gameplay estimates. A soft-field discussion for light aircraft cannot supply 738 or A380 off-runway performance data.

### Ground contact on the Gannet infield

Each A380 brake pair uses the last contact sample for its own axle. This changes the anti-skid pressure cap, deceleration and heat together. The layout follows [Airbus A380 aircraft characteristics, section 2-9-0](https://www.aircraft.airbus.com/sites/g/files/jlcbta126/files/2023-12/ac_a380_1223.pdf). Both wing axles and the forward two body axles on each side carry brakes. The nose and rear body wheels roll freely. The [FAA Airplane Flying Handbook, chapter 9](https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/airplane_handbook) describes added soft-field resistance in light aircraft. Grip coefficients here are gameplay estimates.

The same ground profile that excites the suspension feeds the nose and main wheel sound histories. Actual braking torque contributes to the main tire noise. The surface beneath each trailing axle sets spray intensity. Each truck records a bounded path through grass at physics cadence. A single lazy mesh draws paired tracks using tire widths, axle spacing and steering. Pavement breaks the strips and rewind clears them. The track buffer stays outside the flight checkpoints.

Gannet grass uses one mipmapped tile at three scales with alternating mowing passes in island coordinates. Aircraft beam projection shares receiver registration with the runway and apron. Grass keeps its rough surface in rain.

### Finding the runway again

The two airliners share a bearing calculation in runwayRecovery. The 738 supplies clockwise heading and the A380 negates its yaw. Projecting the nearest point on a runway centreline onto the forward and right axes gives a direction relative to the nose in every camera view. Clamping the station to the thresholds lets the cue report a runway behind the aircraft after an overrun. Within about 22.5 degrees of the nose or tail it says ahead or behind. Otherwise it reports the side.

The shared FlightHud displays that advisory in flight practice. At rest with power low and reverse and park off, the advisory slot can show Back to runway. Opening the menu hides this shortcut. It checks motion, power, park and reverse again on activation so a delayed tap cannot tow a moving aircraft. The pilot can still request a tow from the menu while rolling.

The 738 tow keeps the existing flight object, including its engines, fuel, controls configuration, clock and touchdown record. The session releases held inputs. The tow sets idle and Park, stops rotation and translation and clears old guidance commands. Arrivals align at least 90 m before the C or E2 turn so taxi guidance can still take them to J1 or B2. Departures use the normal 36 start or line up 90 m inside the Gannet threshold. The [Boeing 737NG airport planning manual, section 4.2.6](https://www.boeing.com/content/dam/boeing/v2/airports/acaps/737NG_REV_C.pdf) gives a 22.1 m wingtip radius at maximum steering for the 737-800W. The extra straight approach is a game allowance for resuming a flight, independent of real recovery procedures.

### A380 suspension at the pavement edge

FieldRide samples the two contact points on each of the eleven axles using the steering angle, axle station and track widths from [Airbus AC A380 §7-2-0, landing gear footprint](https://www.aircraft.airbus.com/sites/default/files/2025-12/AC_A380_20251201.pdf). The airport mesh, track marks, contact shadows and suspension share the same grass elevation. Each truck follows the local longitudinal slope and cross slope. The highest supported tire limits travel of the rigid beam, and the two tires on each axle can compress by different amounts.

Heave, pitch and roll follow the mean and differential support heights with damping. These offsets affect the visible airframe and camera. Pilot commands, flight attitude and strike detection stay in the flight model. Signed height changes at rolling axles also drive the existing wing, pylon and cabin response. A tow seats the struts on pavement with the current fuel load and clears spring velocities. A rewind restores the earlier suspension and tread state.

The two wheel batches store soil and wetness per tire. A loaded tire collects soil with distance over turf and sheds it with distance on pavement, faster in rain. The material samples a repeating grain texture in the rotating tire coordinates. The hub and its fittings keep their own finish. Soil stays on the tread during a tow, while stopped and in flight.

### A380 tire sounds at a change of surface

A loaded tire travelling through half the height of the runway step sends a pulse to its own strut. The squared vertical speed sets the pulse energy up to a limit. A tire climbing the hard edge excites a stronger pulse than a tire dropping onto soil. Rolling bumps deeper in the grass stay below the crossing height. Landing, towing and resetting a pose cannot create a rolling pulse on first contact.

SoundHistory carries the cumulative energy for each of the five struts separately from touchdown. The mixer reads changes at the listener’s propagation delay and remembers the last audible energy, including through a camera change. Events on one strut within an update combine. A simultaneous landing takes precedence. The rubber attack and two estimated resonances use one shared procedural buffer with per-strut pitch, direction and attenuation.

### A380 Brake to Vacate on a manual approach

[Airbus Safety First on brake use](https://safetyfirst.airbus.com/take-care-of-your-brakes/) describes Brake to Vacate as a single, modulated application during the landing roll. [Airbus on runway overruns](https://safetyfirst.airbus.com/further-preventing-runway-overrun/) identifies BTV among the A380 autobrake modes. [Airbus on braking indications](https://safetyfirst.airbus.com/is-it-a-loss-of-braking/) explains the distinction between the selected mode and achieved deceleration. The simulator keeps DECEL tied to measured speed change.

The pilot selects an exit while approaching the northern runway, with gear selected down and ground spoilers armed. The two later exits in the direction of flight are E2 and E1 on 27R, E3 and E4 on 09L. The navigation display highlights the same centreline and radius that the aircraft follows if the pilot later accepts taxi guidance.

After touchdown, idle thrust and actual spoiler deployment enable braking. The controller uses the difference of squared ground speeds divided by twice the remaining braking distance. The target is 5.2 m/s with 95 m of straight pavement left before the 32 m turn. The demand is capped at 2.45 m/s² and eases near release. Rolling resistance, aerodynamic drag, live fan speeds and reverse thrust contribute before the wheel brakes supply the balance. The existing eight brake pairs still apply spin-up, pressure, anti-skid, temperature and load limits. The speed, distances and limits are simulation estimates.

Only the brakes are automatic. The pilot keeps steering. Pedal takeover, forward power during braking, a go-around, leaving the runway or disarming the spoilers cancels the selection. At taxi speed the pilot can steer through the turn or request taxi guidance. Rewind restores the selection and the actual brake state together.

### Touch flight controls on final

The A380, 738 and Skyhawk use the same FlightHud. With a coarse primary pointer, flightDefaults selects larger controls and clear backgrounds. The first mobile settings save marks the profile with touchLayout so later changes to either checkbox persist independently. Older profiles retain calibration, handedness, wind and camera choices. The desktop defaults and road controls are separate.

In touchFlight.css the yoke and the two pedals occupy opposite corners. Narrow portrait layouts put the pedals and power controls in a single column beside the yoke. This keeps its centre fixed when gear gives way to reverse on touchdown. The marker follows the calibrated input directly during a drag. Release centres it immediately. Between drags the marker follows instrument updates for controller and tilt input. The browser check measures touch bounds separately from the visible indicators and direction labels. Raise flight controls retains the requested offset in settings and limits the applied offset to keep the neutral marker and power buttons below the central sightline. Portrait layouts also reserve space for the lower pedal label.

### A380 electric thrust reversers

[Safran describes the A380 electric thrust reverser actuation system](https://web.safran-group.com/safran-on-board/en/a380.html). Engines 2 and 3 now drive separate sleeves. Each accelerates, coasts briefly on cancellation and slows to a stop. Its position drives the blocker doors, cascade exposure, thrust, mount response, spray, exhaust and flight deck indication. Reverse power on each engine waits for its own sleeve to open. Forward power waits for both to stow. An open sleeve on the ground waits for its fan to slow to 36% N1 before stowing. The threshold, rates and 3% difference in drive speed are simulation estimates.

The motor pitch follows actual travel speed. Each stop excites a short mechanical impact in the exterior and cabin mixes. Flyby playback reads position, rate and impact at the time of emission. The electric drives no longer add load to either hydraulic system.

### A380 flare and spoken heights

Both jets read the same **Flare assist** preference in Flight control settings. It defaults to off. On a manual A380 descent, flare.ts checks the ground track and wheel clearance against both Gannet runways in either direction. The aid needs 1,200 m remaining, gear down, at least CONF 3 selected and 26° of actual flap, spoilers stowed, no warnings, less than 5° of bank, 122–158 kt adjusted for mass, idle thrust and a centered yoke.

At 40 ft or below the controller estimates the lift needed to ease the descent toward 0.75 m/s. It allows 0.48 s for the aircraft to respond, uses the wing lift slope and trim, and limits the command to 42% aft stick. The normal elevator drives, pitch response and tire contact determine the touchdown. Moving the yoke or advancing thrust takes priority on the next physics step. Crosswind alignment and Brake to Vacate operate independently.

[Airbus Safety First, A Focus on the Landing Flare, pp. 6–8](https://safetyfirst.airbus.com/a-focus-on-the-landing-flare/) describes the 40 ft reference on a stable A380 approach and the 20 ft thrust reminder. The pilot display and voice use main gear height relative to the runway. HeightCalls tracks downward crossings through 100, 50, 40, 30, 20, 10 and 5 ft. With more than 5% thrust selected, the reminder replaces twenty. At 75% thrust and above, the system cuts off landing calls immediately, even while the aircraft is still sinking at the start of a go-around. Mute, camera changes and rewind discard stale calls.

The sound graph requests one mono MP3 after audio unlock. The eight 800 ms slots hold phrases synthesized with [Flite’s cmu_us_awb voice](https://github.com/festvox/flite/blob/master/lang/cmu_us_awb/cmu_us_awb.c) through FFmpeg, filtered for a cockpit speaker and encoded at 16 kHz. The game distributes the synthesized phrases. The voice model and renderer remain outside the game.

### Gannet approach guidance

Both jets use `aircraft/ils.ts` for the angular receiver and `ApproachScale` for the small manual flight indications. The scale ignores touches, yields to trim and clears at the threshold. The physical primary display retains lateral guidance over the runway. A positive deviation means fly right or up. The widebody chooses an inbound runway from ground track and cross-track distance. There is a 400 m gap between the two parallel coverage areas. The receiver has no connection to the flight controls.

The A380 circuit integrates the change in descent gradient from tan(3°) to 0.012 over the last 260 m. This gives a straight-line aim point about 290 m beyond the threshold for a guided touchdown at 390 m. Practice starts 5 km from that aim point. The receiver sees the same wheel height as the circuit. The visual lights use the camera's actual elevation instead. All four Gannet approaches use fixed bars 450 m beyond their thresholds. See the Gannet Bay sightline measurements below.

Gannet's two strips and taxiways share one directional point batch. The shader attenuates overlapping rows using projected lamp spacing. It spreads the four PAPI lights apart on distant views while retaining the optical angle to each fixed housing. The two sweeps per second follow the simulation clock and respect reduced motion at setup. The city and terminal lights blend separately so they cannot saturate the runway backdrop as easily.

The simulated course width and vertical sensitivity follow [FAA AIM 1-1-9](https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap1_section_1.html). The lighting patterns use [AIM 2-1](https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap2_section_1.html). See also [AIM 2-3](https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap2_section_3.html) for runway aiming marks.

### A380 return to 27R

Both jets put the shared `GoAroundButton` beside Full panel on final. O invokes the same eligibility check at the time of the command. On the A380, `Circuit.manual` owns the physical integrator and `Circuit.pilot` exposes it to touch, keys, gamepad and pedestal only during hand flight. A change of pilot clears held inputs and rewind history. This leaves the lagged controls, engine shafts, current bank, weather and flight clock intact. The automatic flare uses the regular flare law without saving a change to the pilot's assist preference.

`CircuitGuide` projects the live position onto the local tangent of the existing Gannet circuit. A point about six seconds ahead provides a bearing to compare to the actual ground track. The bank servo and elevators fly the turns. The speed controller estimates a power setting from drag, load and climb rate, then the cores and fan response determine actual thrust. The initial climb must be sustained before gear and flap retraction. The descent follows the three-degree slope to the same 27R aim point used by the receiver. The rudder controller measures heading error on a circle so that it can straighten the aircraft after repeated turns. Braking uses the existing E2 plan, actual reverse sleeve travel and wet wheel grip. At taxi speed the guide joins the same painted exit as a hand-flown landing.

The order of thrust, pitch and configuration changes draws on Airbus Safety First's [Flying a Go-Around, Managing Energy](https://safetyfirst.airbus.com/flying-a-go-around-managing-energy/) and [Preventing Tailstrike During Go-Around Near the Ground](https://safetyfirst.airbus.com/preventing-tailstrike-during-go-around-near-the-ground/). The guidance gains, limits, timing and circuit are specific to this simulator.

### A380 wind from pushback to parking

`Circuit.motion` holds the wind and lateral velocity for the entire flight. The windsocks, rain, wake and cockpit use that wind before manual control begins. When wind is selected, the guided takeoff uses airspeed for rotation. Above two metres, `release` resolves the ground velocity and climb into airspeed and slip. The same free-flight model now flies both the first windy circuit and a missed approach. Taking control changes the input source while the existing trim, thrust, wind correction and braking plan stay with the aircraft. On a nearly level final the roll controller settles to level, preserving the actual surface travel during the transition.

The calm 27R demonstration retains its scripted path. All three approaches extend flaps in stages, lower the gear 8.8 km from the glide aim and set short-final thrust for the current drag. The 1,000 ft stabilization target follows Airbus Safety First [Control your Speed During Descent, Approach and Landing, p. 15](https://safetyfirst.airbus.com/control-your-speed-during-descent-approach-and-landing/) and [Prevention of Unstable Approaches](https://safetyfirst.airbus.com/prevention-of-unstable-approaches/). The heading correction follows the crab method in the FAA Airplane Flying Handbook, chapter 9, Crosswind Approach and Landing. The flap distances, bank correction and power schedule are simulator estimates.

### A380 departure from either end of the north runway

The choice at B3 controls pushback direction. The westbound taxi to E1 starts 48 m east of the stand center, while the eastbound taxi to E4 starts 48 m west. Both use the same tug path with opposite steering. The outbound path uses the actual distance from the stand to the chosen entry. Each hold leaves room for the A380 nose ahead of the wheel reference point. One atlas supplies the turn and holding signs for both ends. The location, direction, holding signs and enhanced taxiway markings draw on [FAA AIM 2-3-4 and 2-3-8](https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap2_section_3.html).

The existing route measures distance along 27R. For 09L, `courseU` reflects the east coordinate about the runway midpoint. Heading and bank reverse, while the north offset, glide gradient and turn radius stay the same. Both patterns stay on the north side. Left and right follow the [FAA AIM 4-3-3 traffic pattern convention](https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap4_section_3.html). The circuit and its dimensions belong to fictional Gannet Bay.

The 09L guide engages above two metres and uses the same flight model through landing, go-around and pilot takeover. The flight deck draws the selected route and the seat screens keep north up. Practice starts supply the airspeed, heading and descent vector directly. Converting that velocity a second time would change the glide angle. A go-around selects the runway under the actual final approach, even when the pilot departed in the opposite direction. Brake to Vacate picks E3 for 09L and E2 for 27R, then the existing taxi paths lead back to B3.

### Touch controls in Full panel

The A380 Full panel now passes the same size and transparency settings to its manual inputs as Flight view. Its touch area uses a CSS size container inside the camera viewport. The yoke and pedal heights follow the remaining space after the header, instruments and safe areas. On short landscape screens the two airborne buttons leave 40–72 CSS pixels open at the center for the runway. The 09L and 27R shortcuts live inside Controls in Full panel. Either shortcut closes the dialog before starting the approach.

On the 738 the pads use up to 64% of the viewport height. With the cockpit selector on taller screens they stop above its buttons. On shorter screens the selector opens in front of the pads on demand. All three aircraft share the transparent surface styles, with thin travel marks and contrasting labels. The Skyhawk instrument console still has its own grid. Pointer travel, trim, sensitivity and the flight model are unchanged.

### Handing the A380 back to the guide on final

The flight menu and Full panel settings share the same landing action. `landingOffer` checks the received front course and the aircraft's configuration. `Circuit.beginLanding` checks again on activation. The approach can differ from the departure runway. The guide projects the current distance to the runway threshold onto the final leg. Only that reference moves at engagement. The same flight model retains the aircraft's position, rates, trim, gear, flap travel, four spools, fuel, wind and selected brake exit. As with other changes of pilot, the previous manual rewind history ends at handoff.

The guide measures ground track, follows a point ahead and changes pitch and power to match the glide. Inside 1,000 ft on final the bank command is limited to 0.20 radians and then 0.16 below 90 m. The descent command stays between level and 5.05 m/s down. The existing approach, flare, rollout and exit logic fly the rest. The three-degree reference and signal geometry follow [FAA AIM 1-1-9](https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap1_section_1.html). [Airbus guidance on stable approaches](https://safetyfirst.airbus.com/prevention-of-unstable-approaches/) informed the tighter margins below 500 ft. The limits and controller gains are choices for this game.

### Transparent yoke travel in Flight view

The three aircraft use one size calculation in `touchFlight.css`. With both large and translucent controls enabled, the landscape pads can reach 60% of the screen height. A separate bound keeps the neutral marker below the central view after allowing for a home indicator and the edge inset. The clearance above the pads also reserves the flap and trim row. On narrow portrait screens the inside corners of the pads sit below the approach lights at the default height. Text-only advisories use the label shadow. Warnings and interactive prompts keep their backgrounds.

The coordinate mapping still leaves 12 CSS pixels inside each end for the pilot's thumb. The extra distance makes a short movement request less pitch or roll while retaining the full range at the stops. The saved sensitivity, dead zones, keyboard, tilt, gamepad and Full panel settings are unchanged.

### Gannet Bay sightline measurements

The A380 and 738 use the same physical precision approach path indicator (PAPI) on 09L. [FAA AC 150/5340-30J §7.5.4.2.3 and Tables 7-1 and 7-2](https://www.faa.gov/documentLibrary/media/Advisory_Circular/150-5340-30J.pdf) describe the additional setback and angle settings for a height group 4 installation with an ILS. Gannet uses 100 m beyond a nominal 350 m intercept. A lens 0.69 m above the field and 0.43 m ahead of its housing projects a 3° line about 24.25 m above the threshold. From the outside in, the four transitions are −35, −15, +15 and +35 minutes of arc relative to that line.

The reference paths are fitted to the simulator's wheel and cockpit geometry. The 738 director, descent planner and receiver share the 350 m reference. The A380's higher and farther forward cockpit retains its existing wheel path. At the threshold the camera is about 24 m above the runway in both guided approaches. The renderer evaluates each lamp from the current viewpoint. The distant glows have a minimum horizontal spacing of five CSS pixels. The cases, angle tests and depth checks remain in world space.

### Port Alder approach and 738 handoff

The 738's pilot sits almost 15 m ahead of the pitch pivot. On a stabilized descent, projecting the forward and vertical offsets onto a 3° slope adds roughly 108 m to the wheel intercept. A 217 m wheel intercept therefore puts the cockpit on the same visual path as the lower Skyhawk in the practice approach. The 738 Final preset derives its starting distance from 139 m of wheel height and this intercept. It initializes trim to −0.3° and pitch to the neutral angle of attack plus trim and flight path angle. Switching pilots in flight changes neither pitch nor trim.

Runways 18 and 36 use the four standard angles from [FAA AC 150/5340-30J Table 7-2](https://www.faa.gov/documentLibrary/media/Advisory_Circular/150-5340-30J.pdf), at ±10 and ±30 minutes of arc about 3°. Each bar sits 325 m down the runway. Angles depend on height above the lens and distance along the runway axis. This keeps the outer and inner lamps aligned when viewed from near the threshold. The lamps are 8 m apart. The constrained strip uses 10 m from pavement to the inner lamp, which leaves 6 m between the outer lamp on 18 and the parallel taxi pavement. This is a scenery compromise below the 15 m clearance for jet runways in §7.5.4.7.1. The glow projects 145 mm ahead of each housing to avoid partial occlusion in multisampled frames.

### Gannet Bay exit lights and wet pavement

The A380 and 738 share the field. On 09L and 27R, `exitLights` samples each 32 m radius turn from the same `inbound` station as the ground guide. E2 and E3 accept traffic from both directions. They share one straight row after the merge. The first green sits at the start of the curve. The last alternating lens sits 6 m beyond the holding position and shows green to traffic approaching from the parallel. The design draws on [FAA AC 150/5340-30J](https://www.faa.gov/documentLibrary/media/Advisory_Circular/150-5340-30J.pdf), §§4.3.2, 4.3.5, 4.3.9 and Table 4-1.

The point lights and their reflections share direction and colour calculations. Each pavement fixture occupies two adjacent RGBA texels. A table of offsets at 20 m intervals selects nearby fixtures on one strip per camera. The shader projects each virtual lamp onto the ground along the reflected sight line, widens it with distance and attenuates the result with surface wetness. Its mask follows the runway shoulders, taxiway fillets and apron boundaries in airfield coordinates. Grass, off-airport approach lights and the glide indicators receive no reflection pass of their own. The effect fades out by 260 m range or 40 m camera height.

### A380 mounted cameras

The existing **Tail** inspection orbit looks at the rudders. **Tail cam** looks forward from the fin. **Taxi cam** looks down the keel at the nose truck and pavement. All three use the common camera menu, motion controls and exterior sound listener. Selecting a fixed camera turns off orbit input. The same airframe rotation and strut heave move the lens, the wings and the wheels. Switching the view leaves the flight director and manual controls alone.

The [ATSB report on QF32, p. 3](https://www.faa.gov/sites/faa.gov/files/QantasA380_Accident_Report.pdf#page=23) describes a fin camera with a view of the wing. The [Airbus A380 airport planning manual, figure 4-4-0-991-001](https://www.aircraft.airbus.com/sites/default/files/2025-12/AC_A380_20251201.pdf#page=151) shows the captain's blind area. Its [lighting diagram](https://www.aircraft.airbus.com/sites/default/files/2025-12/AC_A380_20251201.pdf#page=90) lists taxi camera lights for the nose and main gear. These references inform the two views. The model uses estimated mounts and lenses.

The housings share the fuselage batch. Each view and its lens use one station and downward angle in `externalCameras.ts`. The optical center stays in body coordinates as the nose leg steers and folds. The taxi camera borrows the gear inspection light at night while the gear is out. This only affects the aircraft material. The runway turnoff and taxi beams keep their own power logic.

### Pine Hills gardens

`architecture/gardenTrees.ts` paints maple sprays, fir shoots, bark and blossom heads onto one 768 × 256 sheet. Six-sided branches and crossing sprays give the trees volume when the camera turns. The block geometry uses separate seeds for plant shapes so the district generator still places the same houses, driveways and vehicles. The high fork on Central keeps the lower sight line open. The two tree profiles follow NC State Extension descriptions of [red maple](https://plants.ces.ncsu.edu/plants/acer-rubrum/) and [Douglas fir](https://plants.ces.ncsu.edu/plants/pseudotsuga-menziesii/).

The walking camera and mirrors share the close planting selection in `architecture/edgeIsland.ts`. When the visible order changes, `cityView.batch` copies the tint and matrix from the same placement. The turf shader samples a 2048 × 256 single-channel contact mask under planting and posts on the four Pine Avenue blocks around Central. Only lawn geometry receives this mask. The larger city shade map still handles sun and lamp spill.

`architecture/mailbox.ts` faces each box toward the lane, using the house directory number on the door and both sides. Each plate uses the same cell in a shared texture. The 100 mm square timber and 1.092 m box floor take their scale from [USPS mounting guidance](https://www.usps.com/manage/mailboxes.htm). These are garden posts behind the public walk. The cart and post use separate footprints in the shared obstacle grid.

### Parking and driveway crossings on Pine Avenue

The street mesh keeps the two 3.35 m traffic lanes. Each block supplies the two ends of its sidewalk, the driveway centres for occupied lots and the position of each crossing. The garage wall, driveway, roof and curb cut use the same garage offset. The sidewalk stops at each apron. Its mesh and wheel surface share the 60 mm rise, diagonal side flares, 1.23 m level path and second rise to the 127 mm driveway. A ray test compares the top triangles to the height used for driving and walking.

The curb layout reserves the garage openings, signed taxi ranks and 6.1 m beyond the outer crosswalk edge. Each remaining interval takes whole parking spaces from 7.2 to 8.2 m long. The first 108 rows of a 2048 × 118 single-channel texture record both curbs at 32 samples per metre. The street shader reads the distance to the next space boundary and applies paint, weather and headlight response to the original asphalt. The raised beds have rounded ends with matching collision shapes. A 710 mm channel along the curb leaves the full storm grate open.

The [NACTO lane width guide](https://nacto.org/publication/urban-street-design-guide/street-design-elements/lane-width/) gives a 7 to 9 ft range for curb parking. The simulated bay is 2.69 m wide. NACTO’s [curb extension guidance](https://nacto.org/publication/urban-street-design-guide/street-design-elements/curb-extensions/) describes edge islands where drainage must stay open. The simulator uses extra separation to fit the existing concrete gutter. The [FHWA pavement marking guide, sections 3B.19 and 3B.24](https://mutcd.fhwa.dot.gov/htm/2009/part3/part3b.htm#section3B19) informs the parking lines and shoulder stripes. The [Access Board pedestrian route guidance](https://www.access-board.gov/prowag/technical.html#r302-pedestrian-access-routes) informs the level walking space. These are design references for a simulation.

### Opposing queues on a right turn

The [NACTO corner radii guide](https://nacto.org/publication/urban-street-design-guide/intersection-design-elements/corner-radii/) distinguishes the curb radius from the vehicle’s effective turning radius. Here the vehicle follows the arc between the two lane centers. At Pine and Central the right turn between local lanes has an 8.95 m radius.

The straight-line braking check in `cityTraffic` can see a car in the opposing lane when the turning driver is looking diagonally across the corner. For an admitted right turn, project the player’s whole vehicle onto the cross section of the exit lane. For a vehicle following a turn of radius `r`, the outer front corner sweeps a radius of `hypot(r + width / 2, length / 2)`. The vehicle can proceed when that corner stays clear of the player’s body, a 16 cm margin and half a second of motion toward the exit lane. A pickup with its tail across the lane still blocks the turn.

The turning car keeps its intersection reservation until it actually leaves the arc. The pedestrian clearance interval and the all-red hold still apply. Use the color of the active signal lens when checking a departure in the browser. The nominal phase alone can report green while traffic is still clearing.

### Central Avenue between Pine and Birch

After the two Pine Avenue bands, ten rows in the Pine Hills curb texture run along Z. The transverse coordinate of the road mesh points toward negative X here, so the shader reverses its sign when selecting a curb. The islands, their collision shapes and the white parking lines all come from the same four planting intervals on each block face. The first trunk is 23.5 m or more from a junction. Low planting and a continuous gutter follow the [NACTO guidance on planted curb extensions](https://nacto.org/publication/urban-street-stormwater-guide/green-infrastructure-configurations/stormwater-curb-extension/). These are raised beds with clear drainage alongside them. The simulation does not model infiltration.

Tree crowns and trunks share one instanced mesh and use the garden foliage material. The streetlights sit between the crowns and use the same lens locations for pavement lighting, wet reflections and the vehicle lighting query. The [Global Street Design Guide](https://globaldesigningcities.org/publication/global-street-design-guide/utilities-and-infrastructure/lighting-and-technology/lighting-design-guidance/) informed the spacing and the separate lighting at pedestrian entrances.

All four greenways have a flush join at both sidewalks. The paving survey and the inclined slabs rise 94 mm over 2.35 m, following the [Access Board guidance on grade breaks](https://www.access-board.gov/prowag/technical.html#r30261-grade-breaks). The signs face both directions. A common seat position anchors the slats, the collision box and the on-foot action. Standing restores the walking position and heading.

At each entrance, `trailPocket` locates two 3.84 × 4.48 m landings. The residential builder cuts those rectangles out of both the grass and the height survey. A visitor can leave the 2.5 m sidewalk without stepping up the 67 mm lawn edge. The planter walls end at the paving. The paving shader keeps the stone courses aligned over the grade changes and applies the shared wet concrete finish. Alternating lamps sit outside the 2.54 m clear path.

The [Access Board drinking fountain guide](https://www.access-board.gov/ada/guides/chapter-6-drinking-fountains/) informed the paired spout heights of 899 and 1,042 mm and their placement. The mesh, collision volumes, approach prompts and stream use one set of measurements. The camera and mirrors share a list of visible pairs. A 3.6 second valve drives a short ballistic arc with a crest 140 mm above the outlet. The falling tail continues after shutoff. The splash starts when the stream meets the basin, and the procedural sound follows the listener’s heading. Only the running fixture submits the water and droplet geometry.

The curb plan also supplies Central Avenue’s parked cars. Each side of each block has a central group of three clear spaces by the path and two outer groups. A separate seeded draw picks one space in each outer group, with a small offset from the bay center. The city assigns these eight slots after the home driveways so that existing curb and driveway model identities stay stable. The fleet, obstacle grid, shadows, headlight blockers and reversing sensors use those same parked models.

### Vista Road crossing

Vista remains a two-way stop. The stop signs and parallel crosswalk boundaries on Vista stay in place. The two through approaches on Central get open pavement under the crosswalks and 590 mm longitudinal bars. Positions keep paint out of the main wheel tracks. Both curbs on each street now have a physical slope, flares and a level landing using the same corner castings and height samples as Pine.

The [FHWA crosswalk markings guidance](https://mutcd.fhwa.dot.gov/htm/2009r1r2r3/part3/part3b.htm#section3B18) informed the stripe widths, gaps and alignment. The reflective pedestrian diamonds and arrow plaques follow the [FHWA non-vehicular warning signs guidance](https://mutcd.fhwa.dot.gov/htm/2009r1r2r3/part2/part2c.htm#section2C50). Both arrows point from the driver's right toward the crossing.

When a player on foot enters the road within a marked crossing, the traffic model identifies the occupied arm. Incoming vehicles on that arm and vehicles exiting toward it wait behind the crossing. An approaching vehicle that already reserved a path but has yet to reach the stripes also yields. A vehicle already entering the crossing still uses the live pedestrian position for emergency braking. Traffic can resume when the player reaches the sidewalk. Passing along the sidewalk does not hold the junction.

### Birch Lane and the Runway Overlook

The northbound turn uses the existing stop bar, crossing and traffic priority on the stem of the T. The reflective W1-7 across the road faces the incoming lane, following [FHWA guidance on two-direction arrows](https://mutcd.fhwa.dot.gov/htm/2009/part2/part2c.htm#section2C47). Its post stands behind the 2.2 m sidewalk. The parking guide and shelter fascia use the bottom 256 pixels of the expanded airport sign sheet. The existing signs retain 192 pixels per row.

The viewing area draws on the [Minneapolis–St. Paul aircraft viewing area](https://www.mspairport.com/about-msp/aircraft-viewing-area) for the parking and lighting and [Charlotte Douglas Airport Overlook](https://www.cltairport.com/community/airport-overlook/) for covered seating. A 57.4 m parking strip opposite the entrance fits seven bays. Low planted islands mark the ends. Two extra rows in the curb texture store this block only. The gutter, wet surface, tire contact and inlet sound now use the physical edge of the airfield sidewalk.

The field lies outside the building lot grid. Both public walks and the entrance gap on Airport Road come from the same spans in `fieldWalks.ts`. When a driver gets out on the field side, the curb search checks the adjoining walk and nearby clear positions along it. This prevents the lot search from choosing a house across the road. The bench positions determine the slats, obstacles, seated camera and location where the action appears. The shared view keeps the body aligned with the seat while the player looks around. The rain shader checks the shelter roof footprint and its height before drawing drops.

### Crossing Birch Lane

The marked intersections on Central Avenue share one list in `junctions.ts`. Each outbound lane identifies a crossing between its two curbs. The sidewalk, traffic and street finish read the same intersection. A walker on the stripes holds both an incoming vehicle on the reverse lane and a vehicle turning into that arm. The model has no fourth arm across the airfield. Stopped side streets keep their transverse lines. A single reflective sign mesh serves the four priority approaches at Vista and Birch.

Two L-shaped corners face two straight curb cuts at the airfield. The [Access Board guidance for perpendicular ramps](https://www.access-board.gov/prowag/technical.html#r304-curb-ramps-and-blended-transitions) informed the layout. The 60 mm rise over 750 mm gives an 8% grade. Each tactile strip spans the 1.4 m clear run. The field sidewalk retains 1.45 m of level paving behind the ramp. The sloped faces and the walking and tire heights use the same flares. The curb lip stops at each flare and the public walk continues past the support posts.

### Painted intersections

The three values in the `approaches` road attribute describe the incoming movement at each end and the length of the block in metres. The same classification determines where to stop the longitudinal markings. `streetPaint.ts` uses the gutter station and the direction of travel to locate the crossing and stop line. The two ends remain aligned when the left pocket uses reversed texture coordinates. Junction squares carry zeros.

The [FHWA crosswalk guidance](https://mutcd.fhwa.dot.gov/htm/2009r1r2r3/part3/part3b.htm#section3B18) informed the nine 590 mm stripes at 1.75 m spacing. Minor approaches use two transverse lines. A 400 mm stop bar extends over a left pocket only when one exists. Priority approaches have no bar. Subpixel coverage reduces shimmer. Aggregate uses city coordinates so the small patch of unmarked texture inside a junction no longer stretches the stones. The material applies partial wear in the wheel paths before shadows, wetness and [headlight return](https://highways.dot.gov/safety/other/visibility/pavement-markings).

### From Birch Lane around Depot Road

The two corners on the airfield side and the six facing lots share the same ramp geometry and surface heights. `fieldWalks.ts` records the public sidewalk from Birch to Airport Road in the same coordinates used for exiting the car. It lists the exposed field edges separately from building lots so that the curb inlet shader and wheel contacts see the same drains.

Both [destination signs](https://mutcd.fhwa.dot.gov/htm/2009r1r2r3/part2/part2d.htm) stand behind the sidewalk. The [diagonal markings](https://mutcd.fhwa.dot.gov/htm/2009r1r2r3/part3/part3b.htm#section3B24) run at 45 degrees. The spacing follows world coordinates along each curb through the T intersections. The two fence returns end 60 m either side of the runway axis and the closest lamps stand 65 m from it.

### Reading the lane at a shallow angle

The long axis of a pixel on the road can cover several metres even when its width is a few centimetres. On local streets the two 110 mm yellow lines and the 120 mm white lines use only that width for filtering. The amber and white lenses use both dimensions. Under headlights the same coverage determines the reflected brightness. Where the diagonal shoulder replaces the ordinary white edge it also replaces the lens positions.

The [STOP pavement marking](https://mutcd.fhwa.dot.gov/htm/2009r1r2r3/part3/part3b.htm#section3B20) uses the free end of the turn guide row in the existing atlas. The block station places the word 4 m before the bar on the incoming side. The patch next to the letters has a small, finite texture area for unmarked pavement. Collapsing that area to a single coordinate produced black streaks from the chase camera in software WebGL.

The eastbound Depot post stands 480 mm behind the 2.2 m walk. The initial pedestrian pose samples the same paving heights as subsequent steps. The same road session stays alive while the driver walks.

### Crown Green

The five lawns lie between Airport Road and Willow Street, from Depot Road to Union Square. Each keeps its original two paths. The original park surface was one continuous raised rectangle under the paths. The new paving splits the lawn at the path edges and seat pads so the two sloping ends actually reach the sidewalk. The rises are 89 mm over 2.35 m. The seat, trees and sign stand outside the 2.5 m walking route, following the separation of furniture and through traffic described in [NACTO Sidewalk Zones](https://nacto.org/publication/urban-street-design-guide/street-design-elements/sidewalks/sidewalk-zones/).

The sign, street label, bench and sitting position all refer to the same block. The two street names come from the route planner's street list. The five sign faces share one texture. Existing trees keep their palette and height. The airport-facing grove moves inward to leave space for six smaller trees per block without consuming more city seed values.

### Returning to a parked car

The driving scene owns the gamepad connection. The wheel and pedals disappear during a walk, so unmounting those controls releases their size listener only. Both seat transitions clear the keys, pedal pressures and tilt tracking and put the existing gamepad back into centering. The simulation skips polling while the driver is away. A held trigger, stick or mapped button cannot act on the first frame back. The same device must first report neutral. A disconnected controller stays disconnected. Page interruption, context loss, changing vehicles, reset and fast travel still close the connection.

### Harbor Drive at Union Square and Library Street

Both T intersections use the same approach list for striping, warnings and yielding as the Birch crossing. Each has two full corners on the shop side and two straight ramps on the promenade. The crossing layout follows [FHWA guidance on visibility at uncontrolled intersections](https://highways.dot.gov/safety/proven-safety-countermeasures/crosswalk-visibility-enhancements). The 60 mm curb rise over 750 mm, flared sides and 1.37 m of level space behind the ramps were sized with [Access Board R304](https://www.access-board.gov/prowag/technical.html#r304-curb-ramps-and-blended-transitions) in mind.

Between Sailmakers Hall and the river, the promenade replaces the top of the seawall. At the pier the pavement rises from 60 to 250 mm over 3.88 m to meet the deck. The collision and walking surfaces use the same rise and run as the concrete. Short stone returns protect the exposed sides. The entrance no longer has two overlapping slabs. The original Sound Pier apron remains in place.

Only the inland side of this road has building lots. When leaving a car on the other side, the game searches the promenade for a clear position along the curb. A car on the shop side uses the inland sidewalk search, including directly opposite the pier.

### Service windows on Harbor Pier

The coffee stand, chowder window and wheel booth use their existing positions, stall geometry and interaction points. Their counters share one set of three textured quads. Each row of the 1024 × 768 canvas occupies a 256 pixel band. The signs sit 27 mm in front of the dark backing. The counter and the wall shield all of the equipment, so the booth still uses its existing solid. The festival stalls retain their own counter layout.

The coffee sign and sleeves read the Bay Blend name and color from the drink menu. The type and proportions of the machine follow the two-group dimensions in [La Marzocco’s specification](https://www.lamarzoccousa.com/commercial-products/espresso-machines/linea-classic-s/). The soup kettles follow a [16 inch diameter and height](https://www.webstaurantstore.com/avantco-s600-14-qt-round-countertop-black-food-soup-kettle-warmer-120v-600w/177S600.html). These are original shapes built from local scenery instances. The boarding sign reads the cabin interval and rotation period from the wheel model.

The awnings at both Harbor Pier and Sound Pier share one roof definition. Position, depth, stripe pitch and height set the bounds used in the rain shader. Attendants have the sheltered flag, so an umbrella cannot pass through a service window. Open deck visitors still use the regular weather rules. Three light pools under the fixtures illuminate the attendants and worktops through the existing city lighting texture.

At Union Square and Library Street the Harbor Drive lamps face across the near lane from a point 5.9 m before each marked crossing. The existing streetlight assembly provides the post, bracket, reflector, wet road contribution and collision boxes. The four new poles are outside the ramp flares.

### Leaving Alder Fuel

The station block sets the two driveway positions. The same openings control parking paint, centre lines, wet markings, guide boards and the route out. A car at the dispensers is closer to Willow Street, which has no driveway. Start on the street ahead of the car instead, price both directions from the exit and preserve the current pump aisle past the bollards. Keep the turn instruction through the near traffic lane. The Harbor drive and individual destinations now share this code.

Both Willow Street intersections use the marked priority junction system for signs, striping and crossing users. Split the station and showroom pavements around the same lowered corners. The guide arrows and driveway openings follow the conventions in the [FHWA guide sign chapter](https://mutcd.fhwa.dot.gov/htm/2009r1r2r3/part2/part2d.htm) and [pavement markings chapter](https://mutcd.fhwa.dot.gov/htm/2009r1r2r3/part3/part3b.htm).

### Union Square crossings and lamps

Use the two route junctions at Willow Street and Harbor Drive to bound the ten blocks of Union Square. The six unsignalized intersections in between use the same crossing signs, yields, ramp geometry and paint as Willow. Market, Grand and Ferry retain their signal phases. Their pedestrian paths use the ramp landing and the mast base stays on the inside corner. The overhead arm reaches back to the original lane position.

The first and last poles in a block light the approaches to the crossing. Fill the span between them at intervals of up to 33 m. That spacing is a scene choice informed by the existing lamp falloff. The [FHWA roadway lighting guidance](https://highways.dot.gov/safety/proven-safety-countermeasures/lighting) discusses segment lighting and the importance of seeing people at crossings. Each lens feeds the street shading, wet road reflection and vehicle lighting together.

### Union Square lobby frontages

The district builder chooses an end wall only when the lot abuts Union Square or Library Street. Hotel driveways and garage ramps keep their existing geometry. The two sides of each corner share the same sill height, glazing material, planter geometry and indoor lighting. A continuous solid at the sill keeps a pedestrian from stepping through glass. The original street entrance stays open.

The first four bays align with the interior print and posts in a 29 m office. Only the remainder changes with depth. The 41 m and 46 m lobbies add bays along the wall toward the rear entrance. Planters and glazing share the room’s visibility range. The interior print and the street-facing one share one material. The night pools use the existing ground shading layer.

At Willow and Market, the tenant changes use the original seeded storefront selection count. The shop type drives both the display stock and the ground-floor directory. All 30 names remain in use.

The 25 corner lobbies on Union Square and Library Street use the directory’s building or studio name on the entrance plate. The old sign above the awning disappeared from view on the near sidewalk. A brass-edged board now hangs between the jambs. Its bottom edge sits 2.97 m above road level, clear of pedestrians, and its top edge stays below the awning. The room template supplies the text plane. Each copy gets a plate material with a 512 × 80 map cached by name and wood finish. Its queue prepares one image on approach and completes the visible room before display. Directory seeds and street numbers remain unchanged.

### Harbor Drive entrances

The block between the two pier junctions keeps its generated dimensions, addresses and upper floors. The ground storey on the street side uses the existing room plan. The side and rear wall returns share the upper facade material and building shadow. The opening in the middle is for pedestrians. The exterior driving collider still spans the building.

The shallow approach rises 94 mm over 2.35 m from the sidewalk to a 1.56 m landing. The walking surface and the rendered slope share the same grade. The 6 mm sill leads to the interior floor. At the open doors, the walking controller passes the current pose to the room and back through the recess, preserving position and heading. The lift has its own pocket, interaction point and travel. On foot, approaching the glass within reach of the door loads the furnished floor. The same floor stays in place during entry and exit. Weather cover follows the walker across the threshold. The two new canopies shelter only the street entrance. The rain cache checks each canopy and roof separately.

The window view uses the same aisle, lamp spacing, first row of furnishings, sill displays and light state as the full room. It draws within 86 m and yields to the full floor when a walker reaches the door. Both addresses share eight glass panes in one batch and four planters in another. The glass, frames and rails read the same door travel. Taxi stand names come from the route registry. A single atlas supplies the curb and street faces and both sides of the projecting panel for both bays of each stop.

The storefront proportions follow the window bases, transoms, recessed doors and projecting signs in [NPS Preservation Brief 11](https://www.nps.gov/orgs/1739/upload/preservation-brief-11-storefronts.pdf). The [U.S. Access Board guidance on entrances and gates](https://www.access-board.gov/ada/guides/chapter-4-entrances-doors-and-gates/) informed the approach and clear opening.

### Directions from Ridge Highway to the city

The Ridge Highway destination on the city map sits in the uphill lane of Library Street. The return route joins the street graph at Westview Drive, where the downhill lane begins. The navigator computes the street route once at that point and keeps a snapshot of its points, distance and first instruction.

On the descent, each position update adds the remaining highway length to both the city distance and the distance to the next manoeuvre. The polyline uses the centre of the downhill lane between the paint limits, projected onto the road normal in curves. The offset fades to zero at the single gravel track. The street navigator takes over at Westview. The city and highway use the same destination throughout the transition.

### Westview Drive crossings

Westview carries the two side approaches. Library Street reaches the city side and the Ridge Highway terrain reaches the forest side. A single crossing query covers all four arms. Turning drivers and through traffic check for a walker on the actual entry and exit arms. A reservation made before the walker arrives can still be held behind the stripes.

The [FHWA intersection sight distance review, cases B1 to B3](https://www.fhwa.dot.gov/publications/research/safety/ihsdm/02045/3.cfm) gives the passenger car time gaps used here. A driver starting from a stop on Westview looks for 7.5 seconds to turn left and 6.5 seconds to turn right or cross. A right turn needs the near stream. A left turn or crossing needs both streams. Occupied exits and intersection reservations remain separate checks.

### Highway traffic and the Cedar Pass turnaround

The street geometry and dispatch graph still end at Westview. `highlands/highwayTraffic.ts` appends two lanes for ordinary motorists to the traffic queues and handoff table. Bus, cab, courier and response routes keep the original graph. Initial highway vehicles follow the existing city IDs. A moving car keeps its body, odometer and queue position when it changes roads. Both tabs reconstruct the same position from the lane and distance.

The highway survey runs along Z. Sample both lane centres every two metres, including the curve normal correction. Integrate each length separately and interpolate the headings. The road elevation comes from the same terrain triangles as the player vehicle. Resolve grade along and across the body for pitch and roll. Project the ends of the player's footprint onto the curved path to measure available stopping space. Elevation also enters collision checks, parking sensors, tire spray, sound and wet reflections.

The last 56 metres before the turn widen around a hatched island. A 6.4 m radius semicircle links the two paths. Its apex is the zero point for distance around the turn. The queue transfers one tangent beyond it so the same spacing rule works across the handoff. The target turn speed limits lateral acceleration to 2.1 m/s² on dry pavement. Both branches of the navigator follow the lane offsets, then converge on the gravel track. The island, edge lines and arrow are part of the terrain shader. The road sign uses the existing reflective atlas.

When the driver selects a city destination on the climb, the navigator saves the route from the downhill exit and adds the remaining approach and arc. It uses the angle around the painted island to shorten the arc during the turn. The first street instruction takes over once the car faces down the grade. Outside the terrain atlas's eight-metre half-width, the apron uses a mirrored strip of asphalt with a longitudinal offset.

At build time, project each roadside board's outside edge back to driver positions at two-metre intervals. The sightlines cover 60 m of paved approach and 26 m on gravel. Move a tree, rock or shrub beyond the rays before sampling ground, fitting the crown and creating its collision volume. This preserves the seed sequence. The timber boards use the street sign material for headlight return and individual foundations on the slope. [MUTCD 2A.19 paragraph 03](https://mutcd.fhwa.dot.gov/pdfs/11th_Editionr1/part2r1.pdf) describes clearing vegetation from sign faces. The distances are gameplay choices.

### Night traffic

While flattening each traffic model, measure the outer headlight and brake clusters. Keep those positions when the vehicle switches to the distant mesh. The fleet sends four points per visible motor vehicle to one instanced draw. It uses the vehicle's pitch and roll. Each camera computes the facing angle and apparent lamp size independently. The depth buffer hides the lights behind solid geometry. Rain and fog broaden the glow and shorten the visible range.

Wet pavement projects two front and two rear sources using the same spacing and heights above the local roadbed. The rear intensity follows the braking flag. The distinction between steady tail lamps and stop signals follows the [definitions in FMVSS 108, S4](https://www.law.cornell.edu/cfr/text/49/571.108). The rendered intensities are artistic settings. The player vehicle, transit buses and bicycles keep their separate lighting systems.

### Westview crossing surfaces

The two priority approaches share a nine-bar pattern, crossing centre and depth. Each shader paints its own surface. The highway ends the hatching, longitudinal lines and reflectors before the stripes. This keeps the paint in contact with the surface and avoids drawing a second layer of pavement.

All four corners use the same ramp casting and walkable planes. On the forest side the casting joins the bench pad along both edges. The two main approaches have a reflectorised crossing sign and a light on the driver's side, ahead of the crossing. The placement follows [FHWA crosswalk visibility guidance](https://highways.dot.gov/safety/proven-safety-countermeasures/crosswalk-visibility-enhancements). Each 60 mm rise has a 750 mm run, an 8% slope, following the [Access Board guidance on curb ramps](https://www.access-board.gov/prowag/technical.html#r304-curb-ramps-and-blended-transitions).

### Gamepad braking across a map visit

Entering the map while already braking records that the road controller was active. On the first sample after the map closes, the same controller can resume with the brake trigger still down. Read the current value, including the configured trigger dead zone. The first sample still checks the steering stick, accelerator, parking brake, ignition and selector. Any other input outside neutral or a separate control reset requires full centering. Initial connection, returning to the seat after walking and flight controls keep their normal interlocks.

### Pedestrians at Harbor Pier

Two visitors walk between the shops and the promenade. They cross the arm facing the hotel at Union Square and the one facing the library at Library Street. The paths use the same 1.4 m ramp openings as the pavement mesh. Both curves start on level concrete behind the sloped surfaces. The slower visitor covers 1.07 m/s, based on the 3.5 ft/s reference in [FHWA pedestrian clearance guidance](https://mutcd.fhwa.dot.gov/htm/2009r1r2r3/part4/part4e.htm#section4E06). The second walks at 1.32 m/s. These two intersections have no pedestrian signal.

Before stepping down, visitors check for existing vehicle reservations, traffic clearing the far side and the player's approach. The occupied arm blocks new through or turning movements that would cross it. A turn using only the other two arms can continue. The player's position and the two visitors are checked independently. A visitor can step aside to pass a person on foot. The car and aircraft snapshots carry distance, direction, walking state, lateral movement and time at the end of each path in eight floats. Signal timings remain separate.

The former 11 m proximity check clipped the predicted braking path of both reference cars. While driving, the nearby list now includes pedestrians within 27 m. The brake controller can test up to 23 m of travel plus the nose offset and contact margin. It still checks obstructions, floor height, speed and steering. Once braking begins, subtract the car’s travel from the original stopping path each step. Someone still occupying this path keeps the brakes applied even as the instantaneous stopping distance shrinks. The short release timer starts once the path clears. Walking retains the 11 m local list.

### Counter service at Salt & Fin

The pier owns one reusable tray. The sidewalk clock drives the handoff, the cook's reach, two spoon lifts, the soup level and the return. The first order builds the bowl, sourdough, spoon and steam. These parts stay local to the stall. A driver leaving on foot, reentering a vehicle or leaving deck level cancels the order.

The walking camera glances down at the tray without moving the player or saving a new direction. The angular offset depends on the vertical field of view and the screen shape. Moving or dragging gives the player control again. Nearby conversations, coffee and the wheel keep their existing camera behavior.

### Library Street storefronts

The eight projecting signs use the same tenant lookup as the storefront and building directory. A shared 1024 × 768 atlas carries the lettering and trade symbols. The two outward faces use opposite winding and the same text direction. The cases follow each wall's setback. Their bases sit 3.54 m above the street, well above the [80-inch vertical clearance reference](https://www.access-board.gov/ada/guides/chapter-3-protruding-objects/).

Flower buckets at Bay Produce and the juice case at Lemon Grove use the existing local window batches. The intervening bays keep the fruit racks. The displays use the same mullion spacing, glass, light level and distance checks as the rest of the market.

### Walking into a market

The two Crown Avenue markets and the two Harbor Drive entrances share the construction code in `inside/streetFronts.ts`. The building address supplies the opening, level and lift position. The same ramp slope drives the pavement mesh and walking height. The doorway controller moves the rails and glass and reopens the door if the threshold is occupied.

Each market keeps its own window stock while the player is inside. The other two addresses use the fitted display bays from the room builder. All four doorways share one glass batch. The camera can reach either the four market panes or the eight waterfront panes within 185 m. The view code checks the final camera and mirrors, then uploads changed transforms for moving doors.

### Produce halls

The room layout identifies the two street markets. `marketSigns.ts` uses the same ordered table list for crate colours, overhead names and their placement. The produce artwork and both faces of every aisle board use the texture and geometry of the door signs. The light switch dims the signs, floor and ceiling fixtures together.

The side walls follow the solid exterior returns. At the rear, the stockroom and restroom share an opaque partition. Their furnishings occupy the tail of each existing instance buffer. The renderer checks the camera in room coordinates before drawing. When both doors are shut and the camera is on the shop side, the draw ends at the last visible fixture. From behind the partition or during door travel, the full buffers draw again.

### Light behind the car

Each rear housing projects one fully feathered cone toward following traffic. Intensity falls with the square of distance, with the emitter strength scaled by the square of the scene units per metre. Tail and stop share the red channel. Selecting reverse adds white light and extends the range. The signal on each side still adds its own colour. The existing visibility trace limits the range at a solid and the rain renderer uses the two lens positions independently.

### A person crossing ahead

For a walker moving mainly across the lane, the Integra and Sierra look up to 2.15 seconds ahead within the existing 23 m path limit. Each sample tests the swept front of the car. A second prediction allows the walker to pause for 0.55 seconds. A conflict found only in that second prediction sets the amber warning and leaves both pedals alone. The remaining samples still check for a braking conflict on the current trajectory. Both predictions use the same line of sight to the person's chest.

### Crown Avenue checkout

The occupied produce floor owns one shopping visit. The six public fruit bins and each register use the positions and rotations of the room furniture. The front edge, shopper distance and facing direction determine which action appears. Back-room crates stay outside the sale area. The same crop record supplies the overhead label, bin colours, selected fruit, unit price and register text.

Crossing the glass doorway preserves the furnished preview. Returning to the street clears the visit, even if the room stays visible through the doors. The paper bag first appears when the shopper picks fruit. The active register draws the total on a small canvas texture that updates on a change of fruit or payment. Payment appends the fruit and its market to the walking session. Taking the bag or turning away finishes the transaction. The room can then release its register and furniture. The outdoor bag and picnic use the session queue. Eating removes one item and leaving the seat releases its cut fruit mesh.

### Parallel parking on Central

The traffic fleet uses the vector `(cos heading, sin heading)`. On a street running along Z, the right-hand lane centre is at `streetX − directionZ × laneOffset`. Parked cars on the same side use that direction. Their lateral position uses half the width of the selected body and a small clearance from the curb. The parking seed, longitudinal coordinates and model sequence are unchanged. Rendering, collision and the sunlight blocker take the same position.

### Crown Avenue crossing and fountain terrace

Crown at Library uses the existing priority road crossing rules. All four corner slabs come from the same ramp profiles as the pedestrian collision survey. The visitor uses the outbound arm opposite Bay Produce on the way to the lift. The traffic reservation checks the occupied arm on both sides of a turn. [FHWA crossing visibility guidance](https://www.fhwa.dot.gov/innovation/everydaycounts/edc_4/step.cfm) informed the approach lighting, markings and signs.

Each seat is 460 mm high with a roughly 550 mm deep surface and room at the ends. The dimensions use [US Access Board section 903](https://www.access-board.gov/ada/chapter/ch09/#903-benches) as a reference. Planting and seating stay off the through sidewalk. [New York's public plaza provisions](https://zr.planning.nyc.gov/article-iii/chapter-7/37-741) informed the seating arrangement.

The two basins share one water mesh. Four parabolic jets per pool share the same shader as the surface. The shader reflects the eye ray in the moving water, intersects the planes of the three sculptures and shades the nearest ring. The ring centres, radius and cant match the bronze mesh. The water uses the city's weather clock, rainfall and lamp level. This avoids additional cameras and render targets.

## The fountain walk and lift

The nozzle positions, impact points and ring axes in `city/crown/visit.ts` drive the water model and the stereo sources. The procedural recordings combine spray with decaying bubble resonances. The references are [Minnaert on the sound of water](https://doi.org/10.1080/14786443309462277) and [Cornell’s bubble synthesis work](https://www.cs.cornell.edu/projects/Sound/bubbles/). The spectra and levels are artistic estimates.

The lift reads one motion state for the car, doors, passenger and indicator. The moving digits select a static glyph texture. The canopy footprint also controls visitor umbrellas and the rain mask.

## South Inlet and the A380 on runway 36

`city/aviation/farmGround.ts` owns the three lane curves, canal, bridge frames, farm pads and the triangular terrain grid. `fieldRise` samples the same diagonal used by Three.js so trees, building bases, pedestrians and terrain checks agree. The waterway, pond, outside edge and centre of the approach stay low. `lowlands.ts` applies a continuous land-use map and repeating surface grain. `steadings.ts` batches the structures and vegetation with the detailed homes in `farmhouse.ts`. The walking surface adds stepped porches and bridge decks. The porch bench uses the existing seating and picnic actions.

`a380.html?alder` starts manual practice at Port Alder. Adding `&final=36` starts on final. The widebody coordinates remain metres east and south. City X is south and Z is west, so convert with `[v,-u]` for the camera, obstacles and pavement. `widebody/airfield.ts` queries paved surfaces per wheel. The city entry loader prepares the shared world, sky, light, rain, vehicle view and collision field before the aircraft can move. Gannet Bay retains its original airport, apron and circuit. Changing airports loads the other scene separately.

References include [Airbus A380 aircraft characteristics, section 7](https://www.aircraft.airbus.com/sites/default/files/2025-12/AC_A380_20251201.pdf) for gear dimensions and [NPS Preservation Brief 20](https://www.nps.gov/orgs/1739/upload/preservation-brief-20-barns.pdf) for farm building forms and their relationship to the working landscape.

## Offline Android package

`android/Simulator.java` hosts the production game in one hardware-accelerated system WebView. It opens `/?city` at a private HTTPS origin and reads each local request from `assets/game`. Local module, font, GLB, audio and image responses carry the relevant MIME type. Requests to other origins, file access, content providers and mixed content are blocked. The package requests no Android permissions. There is no native JavaScript bridge.

Android keeps the same view through rotation, applies display cutout insets, pauses timers in the background and uses Back for page history. A renderer exit offers a fresh start. See [Android guidance on loading local content](https://developer.android.com/develop/ui/views/layout/webapps/load-local-content). The shell uses the platform request interception API and the reserved appassets host.

`android/package.sh` invokes aapt2, javac, D8, zipalign and apksigner. The temporary build tree contains the Vite output and compiled classes. The signing identity stays outside both the archive and Git.

## Orchard Walk and farm materials

The South Inlet terrain and its short connection to Southport occupy separate openings in `fieldSurface`. The two meshes merge into the same draw. The gate shares the valley UV scale, so the gravel shader can reconstruct metres along the entire walk. Each house uses the same local coordinates on both sides of the road. A vertex attribute blends the aerial survey into one 128 × 112 m yard map. A repeating texture carries ground variation and individual stones in its alpha channel. The surface follows the existing triangulated terrain and receives rain through the shared weather uniform.

The farm buildings stay in six batches by road and canal bank. A finish attribute selects clapboards, metal seams, slate, glass, brickwork, timber and shutters. The houses reuse porch trim and garden geometry. The windbreaks use instanced tree crowns and a shared sheet of painted leaf clusters, fruit, grasses and flowers. The near plant beds and wheat draw within 260 m, sections of the roadside verge within 178 m and small architectural details within 560 m.

### Finding Orchard Farm

`orchardParking` in the city plan marks an open curb space beside the last junction of Marina Way. The city map uses that point for fast travel and routes drivers to the appropriate lane for directions. Drivers on either side can arrive alongside the space. The same stop also serves walkers. For the driving route, `visitorBay` is measured from the first farmyard. `orchardRoute.ts` joins the last public lane to the gate and the pull-through loop. The projection onto each segment includes partial distances between bends. The return route joins the inbound lane at Southport. The driveway sign faces the first agricultural road and the short flanking fences sample the terrain at each post.

## The houses at South Inlet

Each yard defines a house level and a sign for the direction of its driveway. In house coordinates, the porch is at negative Z. `farmWalls.ts` cuts openings for the sashes, front door and passage into the kitchen. The cladding, plaster, collision boxes and glazing derive from the same openings. `farmRooms.ts` and `farmKitchen.ts` build the furniture and its contact shapes. The stair dimensions in `farmGround.ts` drive both the rendered treads and the walking height. On the landing, the previous walking height distinguishes the upper floor from the ground-floor passage directly below.

`farmInterior.ts` places one set of rooms at the nearest address within 72 m. At longer distances only the outside faces of the walls, closed door and painted windows are needed. Each address retains its own door angle, switch and fireplace. A moving door checks the projected walking radius against the next angle before rotating. `farmLighting.ts` shades the floor, brickwork, woodwork, lights and moving flames together with the city's cloud and time settings. The house adds no global lights or reflection cameras.

The city handles seating, coffee orders, rain shelter and returning to the vehicle through the existing walking session. The Orchard Farm entry in `inside/paths.ts` uses the first house's level at its garden gate. For a walking camera inside a farmhouse, `scenery.ts` limits distant city fittings and pavement to 360 m. The window view retains building shells, trees, lights, terrain and the full farm layer. The hall, stairs and kitchen remain in the shared outdoor scene, so the player can see through the windows and leave through the same door.

### Orchard Walk road and suspension

The road replaces a strip of the South Inlet terrain. Shorter triangles span the carriageway and tie back into the field grid outside the verges. `farmRoad` samples the same crown and ground elevation for collision and suspension. Both the walking camera and the car can cross the canal on the three bridge decks. Only `farmFloor` adds porch steps and the interior floors.

The crown follows the [FHWA Gravel Roads Construction and Maintenance Guide](https://www.fhwa.dot.gov/construction/pubs/ots15002.pdf) recommendation of approximately four percent. The lane width, taper and lower grip on loose stone are simulator tuning choices.

The apple stand shares the existing order timer and hand-held cup. The barrel stream reads `Service.progress` and follows the cup when an order appears on the shared road frame. Static parts share one batch plus a fascia. The stand disappears beyond 236 m.

### Garden paving and parking marks

The stand apron and porch approach share the same sandstone profile. The edges follow the elevation of the walk and bevel down into the joints. Each row belongs to its existing building batch. The parking stripes use the coordinates of `visitorBay` on the soil mesh, with a screen-space filter across the chalk edges. The eight-house yard texture carries no parking paint. The gravel material samples the same packed tile at two scales for the loose chips and grass blades.

### South Inlet apple rows

The tree list supplies the collision volumes, instance transforms and shade on the ground. The rows have their own low crowns and forked trunks. Sloping branches and bark share the existing foliage atlas. Planting follows the terrain height sampler. Grass and flowers beside the driveway use one local batch that sleeps beyond the fields.

The [University of Minnesota Extension apple guide](https://extension.umn.edu/fruit/growing-apples) informed mature tree height and spacing. The mixed heights and 5.85 m spacing up the drive leave room between crowns. Sections 1.16 and 2.2 of the [FHWA gravel road guide](https://www.fhwa.dot.gov/construction/pubs/ots15002.pdf) informed the mown shoulders and taller grass beyond the drainage line.

A two-channel map covers 512 × 256 m of the approach. One channel holds contact under trunks and structures. The second holds the projection from the city's daytime light direction. Cloud cover and the time transition suppress the direct component. Both channels use terrain coordinates in the main view and mirrors, so a camera move cannot separate the shade from its surface. The soil material owns and releases this texture.

### Round bales at South Inlet

The eight house lots each have seven rolls. `steadings.ts` uses the original seeded positions for collision and passes the same centres to `hayBales.ts`. Each instance uses a shared 24-sided mesh with two beveled rims, separate UVs for the cut ends and a flattened contact patch. The bottom sits 6 mm into the recessed field mesh. Test all 56 against `fieldRise` when changing the soil height.

The upper strip of the 768 × 640 texture follows the circumference from the underside around to the ground. Four courses of twine share that surface. The two lower cells hold different spirals of cut straw. The texture builder yields between groups of strokes. Each stack has independent camera bounds and shares the same geometry and material. The end-to-end arrangement of equal rolls follows the [University of Missouri Extension hay storage guide](https://extension.missouri.edu/publications/g4575). The existing spacing is preserved for vehicle clearance.

### Leaving Orchard Farm

Navigation and traffic share the Southport junction. Its three public arms still handle all scheduled routes. The private continuation of Marina Way supplies a fourth sight line for opposing left turns. It runs from the node to the north edge of the fields and uses the same lane offset as the route home. A driver approaching on the gravel can hold the turn at reservation time or before the car reaches its braking limit. Stopping behind the line releases that hold.

### Visibility along South Inlet

The apple rows and the red alders around Orchard Farm use separate instanced meshes with 32 m cells. The more distant windbreaks use 180 m cells. The box for each cell includes the transformed geometry of every tree in it. The city's existing view checks these boxes against the main and rear cameras together. On foot the check runs after the walking camera has moved.

The pasture trees follow [Oregon State's red alder description](https://landscapeplants.oregonstate.edu/plants/alnus-rubra) for the pale bark and spreading branches of an open-grown tree. The trunk rings share their bark coordinates and normals. Nine branches split into side shoots, with space for light underneath. The leaf clusters and wood share the orchard texture. The meadow hedge uses one seeded planting plan for its shoots, understory, ground contact and sun shadows. The two tire paths stay clear through its centre.

Visible cells share one instance buffer per species. Positions and foliage tints move together. A stationary view reuses its selection. A skipped render carries pending upload ranges forward to the next draw. The bounds for the complete valley remain valid when the camera turns. Collisions and the shade map always use the complete tree list.

### Sunflower Walk at Orchard Farm

`sunflowerPlot.ts` places the entrance, planted rows, walking aisle and grain field relative to the first homestead. The crop map, ground shader, root shadows, fence and plant instances use those same dimensions. The added rise enters the existing height grid before triangulation. Trees, wheat, wheels and footfalls sample the resulting triangles through `fieldRise`.

The 30 inch row spacing and 14.1 inch planting interval follow the low-density row in Table 9 of the [NDSU Extension Sunflower Production Guide](https://www.ndsu.edu/agriculture/extension/publications/sunflower-production-guide). Skipped plants and a four-row footpath break the grid. Near and distant meshes reuse the same head, leaf and stalk texture, instance positions and wind phase. Two camera batches account for the rear view and delayed walking camera.

`fieldGate.ts` registers a fixed pocket and one swept rectangle. Its contact callback tests the sliding panel in its current position. That position also offsets the rail and sign shadows in the existing ground material. A walker or the projected vehicle footprint can interrupt closing from either side. The gate stays open until someone closes it.

At night, `fieldLamps.ts` shares local positions and light falloff between the gate materials and the soil. The two post lanterns light the moving sign. The eight low lamps face into the path at six metre intervals. The shader evaluates the nearest path lamp and the two gate lanterns within the track boundary. Surface moisture adds view-dependent highlights that break up with the gravel texture. These lights use the farm's existing batches and add no scene-wide point lights.

### Crown Avenue fruit and planting

Bay Produce uses the same crop records and prices inside and on the street. A short ray from the walker to the stand chooses one price card. Walking away restores the normal entrance controls. The existing purchase queue supplies the bag and the picnic interactions.

The [Seattle street tree guidance](https://streetsillustrated.seattle.gov/design-standards/street-trees/) informed the open mulch area and 50 mm recess. Each planted opening measures 1.86 × 1.22 m. At a 4.12 m setback the narrow side of the bed leaves 3.44 m to the curb before other fixtures. See [NACTO sidewalk zones](https://nacto.org/publication/urban-street-design-guide/street-design-elements/sidewalks/sidewalk-zones/) for the distinction between furnishing and through zones. Beds and trunks share the city obstacle grid.

Small fittings follow the structural instances in each static tile. At street level a tile can stop drawing the trailing instances once both cameras are more than 460 m away. Overhead and unprepared views keep them. Rowing crews use the two river banks as occluders and sample the race clock when they come back into view.

### Orchard Farm driveway

The 71 m between the stone gate and the yard uses one set of surveyed heights. In `farmGround.ts`, `roadbed` stitches the drive into the valley mesh at the original grid stations. Extra samples resolve the two worn tracks, the shoulders and the low grass channels. One metre sections share a diagonal with `driveSurface` so the wheel probes, walkers and plants follow the actual triangles. The mesh has a 90 mm vertical offset in the world. The driveway table stores finished world heights and compensates for that offset when writing vertices.

The [FHWA gravel roads guide](https://www.fhwa.dot.gov/construction/pubs/ots15002.pdf#page=22) informed the 4% cross slope on undisturbed gravel. The crown flattens toward the courtyard. The 11 m bend takes the inside rear wheel around the end of the first drain and meets the straight tracks in the chalk bay. The ground shader draws the curve from the same centre in yard metres. It also uses the actual surface elevation under the harvest lamps when calculating wet highlights.

The parking arrow points toward positive X, the driver's left when entering from Orchard Walk. The parking board and apple panel use the same texture and draw as the entrance boards. The posts and board have collision volumes. The new planting uses the existing garden mesh, leaf sheet and soil shadow map.

On the way out, the double arrow faces the outbound lane across Orchard Walk, following [MUTCD section 2C.43](https://mutcd.fhwa.dot.gov/pdfs/11th_Edition/mutcd11thedition.pdf#page=220). This keeps the back of the sign clear of the pickup in the incoming chase view.

### Orchard Farm packing house

The first yard's original 32 × 16 m barn now has a shared frame in `aviation/barnFrame.ts`. The [National Park Service guide to historic barns](https://www.nps.gov/orgs/1739/upload/preservation-brief-20-barns.pdf) informed the wood cladding, exposed framing, center wagon doors and diagonal bracing. The other farm buildings retain their original batches.

Local +X faces the lane. `orchardBarn.ts` shares the door travel distance with the panels, the obstacle grid and the strip of daylight across the slab. A parked pickup can prevent closing even after the driver steps out. During a close the doors reverse for a late arrival. An occupied side track holds the opening motion. Walking and driving under the roof suppress the nearby rain effect and attenuate the sound.

The track runs beneath a standing seam hood. The moving steel hangers ride on the flat bar while the brackets sit behind it. The recessed grips clear the fixed jambs. The two banks of diffusing safety glass let light through without exposing the equipment behind a closed door. Board grain, wear and bracing shadows stay in the moving frame. The lamp pools use building coordinates. The [NPS introduction to barn rehabilitation](https://home.nps.gov/orgs/1739/upload/intro-barns.pdf) describes the siding and door openings that informed the facade.

[Bucher Unipektin's roller table](https://www.bucherunipektin.com/roller-table) illustrates turning fruit for inspection. Here the three lanes travel at 0.77 m/s. An apple turns once per four nominal diameters. The sleeve surface speed matches the translation plus the rotational speed at the bottom of the apple. The 82 roller instances in `rollerDrive.ts` share the equipment material. A sine and cosine pair turns their vertices and normals before placement. The roller angle wraps on a revolution, independently of the 66 apples recirculating under the hopper. Stop freezes both phases and blanks the lamp.

The workbench, cabinet, motor and bins share the fixed equipment mesh. The fruit phase also positions soft contact shadows in the room shader. Daylight uses the sun direction and the three south window frames, including the bars. The sample bin feeds the same purchase queue as Bay Produce. Only a nearby visitor sees the equipment and wall sign. The shell stays visible at flight distances.

The gable ends of the packing house are opaque, except for the front door. The room uses the camera positions in city metres after walking and mirror updates. The first opening motion reveals the room. Either camera clearing the side wall keeps the equipment visible through the windows. The sign, doors, collisions and roller phase continue to update when the interior is hidden.

### Southport Road and Orchard Walk

The junction at the east end of Marina Way has three public approaches. Its marked crossings share the pedestrian occupancy checks and turning rules used in the city. The farm road stays private. Its stop line uses the same setback as the city octagons. The eight sections in `orchardEntry.ts` set both the asphalt outline in `roadSurface.ts` and the matching cut in `farmGround.ts`. At the last section the sealed surface meets the 7.4 m gravel track. The benches and walk prompts share coordinates. When the walker steps off the road the raised landings take precedence over the field height.

The bottom row of the orchard foliage sheet packs verge grass, daisies, wheat and bark alongside one another. `fieldPlants.ts` paints the first three once at load. Separate tufts give the grain depth from the driver's seat. The vertex shader uses the weather clock and wind to bend just the upper corners of these plants. Root vertices, bark and instanced trees stay fixed. Local vertex positions hold the wave in place when the camera moves.

### Farmhouse entry lighting

`porchLights.ts` builds two wall lanterns and a larger pendant in the existing porch batch. Each has separate glass, caps, arms or a ceiling mount, and brass details. The facade owns the jambs and lintel in both distance models. The fourteen boards meet the 640 mm walking plane. Narrow gaps expose the recessed timber below.

`farmFinishes` uses the porch's local coordinates for the falloff of the three outdoor lamps. The door supplies its live pivot matrix to the material. This puts the moving panels in the same coordinate frame as the fixed porch and lets the light fall away as they swing inward. The lamps follow the evening setting independently of the interior switch. Only exterior surfaces use the porch projection. No shadow maps, additional textures or scene lights are allocated for the lanterns.

### Finding the farm

`farmGround.ts` supplies the canal, farm roads and cross lanes to the ground painter and dashboard. The dashboard follows the tyre surface on Orchard Walk. It draws the same quadratic bends as the driveway texture around the garden. The dashboard stores these paths in metres on the first visit. A closer view fades in over the last 116 m to the visitor space. Directions and the reverse camera still take precedence.

The cross aisle between sunflower rows 13 and 18 continues past the trees. The soil shader bends the path toward the third tractor track on the ridge, with two worn strips 1.3 m apart. That pattern uses the existing field texture samples and adds no overlapping pavement.

### A seat at each end of the trip

The last wheel track above the sunflowers, the distance hint and the ridge bench use one point in `aviation/farmGround.ts`. Each fence span and seat foot follows the triangulated field, accounting for the 90 mm offset of the visible soil. The cedar bench uses the existing timber shader. Wildflowers share the moving field material. The two lights follow the same dusk switch as the farm buildings. The soil carries the gravel clearing and light pools. The orchard shadow texture reaches 80 m farther into the windbreak at the original three samples per metre.

At Alder Fuel, `architecture/marketGarden.ts` places a pair of open pergolas. The four tables have a total of eight benches. A sitting position and its drink placement are calculated from the same table centre. The slats, lanterns and beds join the existing street geometry batches. `architecture/forecourt.ts` draws the paver joints and the slatted shadows in the existing wet apron surface. The last 1.2 m of the mesh and its wheel and walking samples rise 42 mm together.

Seat and tabletop dimensions draw on the [US Access Board guide to benches and dining surfaces](https://www.access-board.gov/ada/chapter/ch09/). The clear approach to the view follows the [outdoor viewing area guidance](https://www.access-board.gov/aba/guides/chapter-10-outdoor/). These are design references. The simulator does not measure regulatory compliance.

### The skyline from ground level

A district mesh stores fittings after the structural parts. Live door transforms use the absolute offset in the combined buffer even when a shorter draw hides them. From ground level the nearest point of the whole district has to pass 460 m before the draw can shorten. Elevated cameras retain the longer range. Collision geometry stays active.

The traffic light draw groups all three lenses of a head. It tests the current camera and mirror together, after the walking camera has settled, then writes visible heads in street order. A slot caches the head index and active colour separately. Looking back after a signal has changed uses the current traffic clock and held pedestrian crossings. Signal logic, waiting vehicles and wet reflection sources continue independently of the draw.

### Orchard Farm at walking distance

`aviation/orchardLeaves.ts` draws twigs first, then layers pointed leaves and small groups of fruit over them. The same sheet has two 512 px crown tiles and eight 256 px tiles for shoots, flowers, grass, wheat and bark. `foliage.ts` shares the tile rectangles between painting and mesh construction. Only the tips in the grass and grain tiles use the wind displacement. The tall trees above the ridge use a separate leaf pattern without apples.

The apple mesh has a tapered trunk, upper leader and five forked limbs. Fruit and the small twigs are illustrations on the leaf clusters. The [University of Minnesota apple guide](https://extension.umn.edu/fruit/growing-apples) describes the short spurs that bear the fruit. The orchard by the gate uses the same eighteen tree positions for the stems, solid trunks, planted fringes and shadow footprints. The soil shader reads the contact channel to place mulch around those trunks without adding a layer of ground polygons.

### Market Green behind Alder Market

The garden aisles continue across the block to Airport Road. The other paths meet Library Street, Union Square and the back of the shop. Each entrance rises 67 mm over 2.25 m. The four corners keep their existing sidewalk and curb geometry. The mesh, tire samples and walking heights all use the same rectangles. The 3.6 m paths and two level drinking areas draw on the US Access Board guidance for [walking surfaces](https://www.access-board.gov/ada/chapter/ch04/) and [drinking fountains](https://www.access-board.gov/ada/chapter/ch06/).

The compass, joint lines, edge bands, sun shadow and wetness are calculated on one surface in city metres. Each custom pavement shader has a separate program key. The octagonal roof uses the nearer of its straight and angled faces for the drip line, the sound fade and tire exposure. The four diagonal benches check approach and contact along their actual axes. Both fountains use the Central Avenue model and stream with a site name and floor height per instance.

The inner sidewalk circuit on Airport Road turns into the park at the Library Street garden path and returns at the Union Square path. Four tangent arcs connect the paths. The clock includes a short stop inside the roof. Strides and following distances use the distance walked, excluding time spent at rest. The same resident keeps their identity, cup or dog, and ability to yield on the whole walk. The roof depth controls umbrellas. The stopping point leaves space on the 3.625 m path for someone to pass, using the [US Access Board walking surface guidance](https://www.access-board.gov/ada/guides/chapter-4-accessible-routes/) as a reference.

### Orchard Farm well

The yard survey uses the existing longitudinal stations of the valley roadbed and a local half-metre cross section. A slight crown on the return lane falls toward grass channels between the tracks. The height sampler follows the same triangle diagonal as the rendered strip. This part of the strip has the opposite diagonal from the surrounding field grid. The two channels follow the [EPA description of grassed swales](https://www.epa.gov/green-infrastructure/types-green-infrastructure). Each planted clump shares its root position with the ground shade map. Screen derivatives filter the small stones before they disappear into the distance.

Four timber posts and the brake lamp share the tower mesh. Each lens has a vertex mask, leaving the rolled edge, socket and wire cage separate from the glow. The local transforms of the handle and moving rod put those parts in the same frame as the downlights. The ground uses the same five light positions for diffuse colour and wet highlights. Nearby straw and grass sample the light at their vertices. The [DarkSky and IES lighting principles](https://darksky.org/resources/guides-and-how-tos/lighting-principles/) informed the downward shields, warm tint and limited reach.

The steel tower is on a cutout in the wheat by the return bend. The garden instances share planting attributes, with a separate triangle list at the well. The two gravel wheel paths, tractor tread, chalk marks and worn approach to the lever share the soil mesh. The ground texture uses anisotropic filtering for oblique views. Only the local farm has a pump.

The planting pass and orchard shadow pass both call `millBorder` with the same seed. The renderer draws pairs of shoots flaring from the roots. The orchard map records their positions and heights in the existing contact and daylight channels. The soil shader uses those footprints to blend the verge into the gravel. The well pad and path take precedence over the plants.

The vane follows the shared weather vector. The head pivots independently to unload the sails. The control at the tower base furls the wheel and applies the brake. The arrangement follows the [Aermotor description of overspeed protection](https://aermotorwindmill.com/pages/frequently-asked-questions). A geared crank approximation converts three wheel revolutions into one 210 mm rod cycle. The frame and deck stay fixed while the wheel, head, rod and brake move.

### Picking row and the view from Orchard Farm

`farmGround.ts` supplies the six trees facing the yard and the sign position. Each tree has two low forks with three fruiting spurs apiece. The bark, grass and leaf sprays share the foliage atlas. The fruit uses the apple model from the packing house in a single instanced draw. Its skin takes an instance colour while the stem and leaf keep their own materials. The sign is attached to the lamp between the first two trees.

The nearest reachable spur in front of a walker offers **Pick apple**. Only a successful pick adds fruit to the existing bag. The player can carry the bag to a seat and eat there. The 480 ms motion starts with a lift and twist as described by [University of Minnesota Extension](https://extension.umn.edu/fruit/growing-apples). The fruit then leaves the branch. The last live instance fills the vacant slot and the count drops by one. The row keeps its state when a player walks away. The packing line and shop purchases use their existing collection actions.

`lowlands.ts` saves the first index of each farm as it appends buildings to the shared geometry. It computes a bounding box per parcel at build time. A camera update finds the first and last visible parcels across the main and mirror views and submits that range. This retains every close detail without allocating a material per property.

The distant backdrop keeps the original Port Alder terrain grid and seed. Cuts into the higher shoulders of the ridge lower its profile above the approaches. The [Mount Rainier vegetation zones](https://www.nps.gov/mora/learn/nature/plants.htm) informed the transition from forest to open meadow and exposed rock. Elevations are compressed for the fictional landscape. Surface slope and filtered noise break up the snow line. Haze thins above the valley in clear weather. The island beaches use their original surface calculation.

### Harbor Drive promenade and pier lighting

The promenade runs 579.5 m from the edge of Sailmakers Hall to the river. Three sloped sections share the height survey with the walkers. The centre section climbs to the pier deck. The stone texture follows a continuous coordinate across the joins. A single-channel strip adds contact shadows under the rails, lamp bases and bench feet. The curb ramps and clear path stay on their own grade.

A single list of 27 bench positions drives the slatted models, solids, shadows and seated poses. Bench seats measure 460 mm high and 550 mm deep. The approach and the space beside each bench follow the dimensional guidance in [US Access Board section 903](https://www.access-board.gov/ada/chapter/ch09/#903-benches). [Seattle’s street tree guidance](https://streetsillustrated.seattle.gov/design-standards/street-trees/) informed the low planting around the trunks. These are design references.

Harbor Pier and Sound Pier each have twelve rail lanterns. The lamp stations also locate their virtual images. For a lamp and observer at heights L and E above the water, the reflection lies L / (L + E) of the horizontal distance from lamp to observer. The vertex shader uses the rendering camera, including mirrors. The fragment shader breaks up that highlight with moving waves, broadens it in rain and masks it against the pier edge and seawall. The water shader measures grazing incidence against the surface normal, so looking up or down no longer changes the angle for a fixed patch.

Offscreen scullers, yachts and gulls keep their absolute motion clocks. Once the main camera and mirror are ready, the renderer packs visible groups into the front of their instance buffers. The bounds include each shell's trailing wake and each yacht's mast. The ferry still updates before the camera because it can carry the player.

### Wet tire spray

Each trailing wheel supplies the road elevation, grade and lamp contribution to the spray shader in the same three-float attribute. Positive values represent the red rear lights, with a higher value for braking. A reversing car trails its front axle and uses a negative value for white headlamp light. The vertex shader adds the horizon tint and the existing streetlight pools in city coordinates. It samples light along the droplet path and fades the vehicle’s contribution as the spray disperses. The player and traffic share one particle draw.

### Ridge Highway forest

The [Douglas-fir profile](https://www.conifers.org/pi/Pseudotsuga_menziesii.php) informed the tapered crowns and deeply furrowed bark. A single original texture holds two branch patterns, trunks, salal, grass and flowers. A stand keeps its instance transforms, collision anchors, material and whole-stand bounds as the camera moves. Beyond 340 m from the center of a 200 m stand, each fir switches from 76 triangles to 26. Main and mirror views share the visibility selection.

The terrain carries signed distance from the centerline in sixteenths of a metre. Five overlapping strips of a 1280 × 2048 two-channel texture record contact and daylight shade by station and cross-road distance. The daylight channel fades as lamps come on. The tire paths, edge paint and rumble bands use the same surveyed alignment.

### Cedar Pass trailhead

The 3.16 × 8.8 m bay on the uphill shoulder uses the signed road offset and station in the pavement shader. Corner strokes share the wet markings and headlight response. Dust on the last few metres samples the existing gravel and wheel track coordinates. The surface change, collision grade and first axle ruts keep their surveyed locations.

The trailhead follows the [National Park Service wayside guide](https://www.nps.gov/subjects/hfc/upload/Wayside-Guide-First-Edition.pdf) on orientation and prominent location markers. Facing the map, west is left. The illustrated line exaggerates the lateral bends while the distance labels integrate the three-dimensional road center at two-metre intervals. The map uses the same lamp level as the city and shares a 225 m visibility range with the bench, parking sign and split rail. The interaction checks the walker's elevation and approach side.

For narrow screens, the guide face also defines the width and distance used by the walking camera. When the player looks directly at the board, the lens opens enough to include a margin around both ends of the route. The effect falls away as the player turns or steps away. The driving, seat and flight cameras are unchanged.

### Visitor parking on Pine Avenue

The reservations in `architecture/pineLayout.ts` cover driveways, taxi stands and corner planting. They produce the white stall boundaries used by the pavement texture, the signs and the route planner. The approach direction chooses the row upstream of that curb’s taxi stand. The last 20 m of the map line curve toward the row. Passing the last stall replans via the next junction. The through route still uses the district stop.

For a parking arrival, `visitorGuide.ts` translates the rig to the body centre, projects the four corners onto the street axes and checks both dimensions within one stall. It reads speed even after the ordinary route movement threshold is no longer met. A full stop below 0.15 m/s completes the route. The signs share the existing street atlas. The green lettering follows the permissive parking examples in [MUTCD §2B.47](https://mutcd.fhwa.dot.gov/htm/2009/part2/part2b.htm#section2B47). The shelter slab fills a cut in the lawn and retains the sidewalk width.

### Orchard Farm workshop

The outbuilding beside the red packing house keeps the existing 20 × 13 m footprint and yard grade. The same location in `farmGround.ts` drives the map, walking hint and rain cover. The end and side walls have real openings. The glass and the vehicle collision boundary span each window. Reflections and the main camera share the room visibility check. The contents leave the scene beyond 164 m.

[Alpine Overhead Doors' guide to rolling doors](https://www.dasma.com/rolling-doors/) informed the curtain, guide channels, bottom bar and hood. The lower bar moves with the slats. Whole courses disappear behind the lintel by shortening the index range. The drive path opens after the lower edge clears 2.62 m. The shutter refuses to descend through the player or a parked vehicle and reopens on late entry. The interior uses the curtain height, daylight, cloud and switch state for local lighting. A single batch holds the trusses, tool wall, tires, shelving, carts, fixtures and concrete floor.

### Harbor Pier visitor parking

On Harbor Drive, the six white spaces, two approach signs, last turn on the dash, body fit check and exit onto the sidewalk share the same curb intervals. Each row is in travel order. The shop side follows the return taxi box. On the opposite side visitors park before the northbound taxi. The extra four rows of the existing curb texture occupy 8 KiB. The street shader draws the white ends in the pavement pass. The yellow ranks retain their original dispatch and drop-off locations.

The final cue on **Directions** uses the stopped vehicle's projected body, including the pickup bed behind the rig origin. Missing the row reroutes around the block. On **Harbor drive** a stop in a space or passing the end of the row advances to Ridge Highway. The walking chart projects the two actual ramp centrelines, curb spaces, pier, chowder stand, wheel and ferry gate. The bench shares the promenade seat geometry at sidewalk height.

The white boundary paint follows [FHWA parking space markings](https://mutcd.fhwa.dot.gov/htm/2009/part3/part3b.htm#section3B19). The [NACTO sidewalk zones guide](https://nacto.org/publication/urban-street-design-guide/street-design-elements/sidewalks/sidewalk-zones/) informed the clear path between the lamp posts and street furniture.

### Hay meadow and workshop approach

The plot west of the workshop uses a 42 × 36 grid in place of 7 × 6 original parcels. The four edges follow the original heights. Each square retains the original triangle diagonal. The renderer, tyre sampler, walking, hedge roots and bale placement use those faces. The soil sits 90 mm below the farm datum, as on the existing farm verge. The farm track clears the workshop pad and passes between the two trees flanking the opening.

Both ruts, the cut grass and the dark grass near the fence use metre coordinates on the existing ground material. Posts and planks share the farm building batch. Vegetation reuses the plant atlas and the same wind and lighting as the other yard borders. One instanced draw reuses the rolled hay model and straw map. The [University of Georgia guide to farm fences](https://extension.uga.edu/publications/detail.html?number=C774&title=fences-for-the-farm) and [Oklahoma State's round bale guide](https://extension.okstate.edu/fact-sheets/round-bale-hay-storage.html) informed the timber borders and harvest scene.

Each moving course in the workshop shutter has a continuous folded face and an interior skin. As the 13 mm fold falls below a pixel, its normal and paint approach the average for the panel. The larger 91 mm pattern fades separately using screen derivatives. The bottom bar, handles, moving collision and safety beam retain their original dimensions.

The valley terrain uses the same static triangle partitioner as the hillside interiors. Group by the first vertex, then bound all three vertices in city metres. A visible parcel is retained if the main camera or the rear lens sees it. Only a change in the visible set uploads a new index range. The valley floor remains a separate world inset beyond the distance at which small farm buildings disappear. No camera filter runs on the driving or walking height samplers.

### Mapping Orchard Farm

The soil painter and the navigation display share the vertices of the visitor loop, service loop and three gravel spurs. The work bay ends at the workshop. The chart clips the packing house spur at the barn so it cannot appear as a road through the building. Both door markings face the apron. The dashboard builds the fence and bale symbols once from the same post positions and roll centres as the yard. The twin line ends inside the field. It has no public traffic edges. The walking hint and local dashboard reading use a shared footprint at the gate.

### Alder Heights approach

The highway survey raises two wooded banks outside the gravel. The near bank returns to the level of Juniper Lodge before its boundary wall. The other ends before the Glasshouse motor gallery. The surveyed triangles feed terrain, tyres, walking and the base of every new trunk. The sign shares the road furniture mesh except for its reflective illustrated face. The posts and suspended panel have separate collision bounds.

The extra firs and stones join the existing stand and use independent random sequences. Clearance checks include the outside edge of the new sign. The sight test traces a low eye position to the lettering at four approach distances. The design follows the advice on grouping plants and keeping signs visible in the [WSDOT Design Manual](https://wsdot.wa.gov/publications/manuals/fulltext/M22-01/M22-012001MayComplete.pdf#page=729).

### Cut hay and wheel marks

The farm survey supplies the rake pitch, bend and offset to the ground shader, grass strips and instruments. The raised rows share the existing flower and fence verge draw. Each card rests on the same terrain sampled by the wheels. The clear strip ends beyond the shelterbelt. The low stubble and wheel spacing follow the field practices in [Penn State Extension's hay guidance](https://extension.psu.edu/mud-forages-and-livestock-health).

The moving car supplies four independent hub positions. A swept segment from each previous position gives continuous coverage between simulation frames. Stopping, getting out, changing vehicles or jumping farther than the wheel could travel breaks the stroke. The ground reads pressure from red. The stem tips read a wider band from green. The small map has one allocation on first use. Dirty row ranges normally update just the new path. The renderer uploads the whole image on first draw or after a long backlog out of sight.

### Kitchen garden

The kitchen wall and its new trim use the same window centres. The climbing plants use the existing garden atlas. The trellises, box brackets, hopper, drain, screen, stand and overflow join the shared near-house geometry. Each house has its own water balance and contact shapes. One set of moving parts follows the nearest barrel. Its handle, sight glass, stream and damp soil are all local to that house, including mirrored lots.

A 55 US gallon barrel has about 40 usable gallons after allowing for space under the outlet and above the overflow, following the [University of Maryland rainwater harvesting guide](https://extension.umd.edu/sites/extension.umd.edu/files/2021-03/FC-MGPub%20Rainwater%20Harvesting%20Rainscaping.pdf#page=8). The simulation assumes 14 mm/h in full rain, 85% collection and a 7.4 × 3.05 m plan area. The outlet flow falls with the square root of the available water depth. A watering session ends on manual shutoff, depletion or an 8 litre dose.

### Left turns at two-lane T junctions

[NYC DOT's turn calming guidance](https://www.nyc.gov/html/dot/downloads/pdf/pedestrian-safety-older-new-yorkers.pdf#page=31) informed the later, slower entry into a side street. The dimensions come from Port Alder. At a local T, through traffic turning left now travels another 5.65 m along the original lane before beginning a 7 m radius arc. This keeps the turning car out of the opposing queue at the mouth of the side street. The entry, radius and length use the same calculation for position, prediction and yielding.

The dry corner speed for this arc is about 4.58 m/s from a lateral acceleration target of 3 m/s². Surface grip scales the limit. Buses retain their larger sweep. Signalled intersections, median approaches and turns out of the side street keep their previous paths.

### Meadow Road gardens

The roadway axis selects the four-block residential strip through Union Square and Library. Existing lot seeds, street parking, path widths, trees and garage centres stay in place. Stone borders and clipped hedges share a 6.6 × 1.25 m footprint. The solid lip of a stone border rises 218 mm above the grass. The two shared iris meshes follow the [California Native Plant Society description of Pacific Coast irises](https://www.cnps.org/gardening/pacific-coast-native-iris/) with three drooping falls and three upright standards.

Pine and Meadow use adjacent 512 × 64 m regions of the same R8 contact map. The writer rejects a stamp that would cross a strip edge. The lawn shader selects the same strip from world position and fades contact over its last metre. The foliage shader checks the physical angle of a maple leaf spray before applying its cutout. This avoids stretching the tips into dark stripes while retaining the rounded normals used for sunlight.

### Kitchen garden walk

The flag edges, the grass border and the bedding beneath them use 31 stations along a single curve in farmhouse coordinates. The [garden path guidance published by the American Rhododendron Society](https://scholar.lib.vt.edu/ejournals/JARS/v51n2/v51n2-parks.htm) informed the width and planted edges. Each stone ends across the local tangent on either side of a joint. At Orchard Farm only the positions of the paving and lanterns follow the rising meadow. They use the same terrain faces as the walker. Other farmhouses share the flat version.

The [DarkSky and Illuminating Engineering Society principles](https://darksky.org/what-we-do/advancing-responsible-outdoor-lighting/) informed the lights' hoods, warm colour and short reach. The terrain shader transforms the four lamp locations into the same local frame as the paving. The lamps share one night control and add no shadow maps.

### Grass and wildflowers

[Oregon State’s grass guide](https://extension.oregonstate.edu/sites/default/files/documents/12281/grasses1nov8_0.pdf#page=54) informed the clusters of low fescue leaves and open seed heads. The pale and violet flowers draw on [showy fleabane at the Burke Herbarium](https://burkeherbarium.org/imagecollection/taxon.php?Taxon=Erigeron+speciosus). The grass tapers at the root and fans out at the tips. Only the two grass cells of the foliage atlas change shape. Wheat and tree branches keep their original proportions.

`frontBeds` and `fenceGrass` generate the same positions when drawing the plants and building the orchard shade texture. The first channel darkens the ground around each root. The second casts a shadow away from the midday sun. It fades as clouds move in. The kitchen extension, trellises, rain barrel and mailbox also contribute to both channels.

### Meadow Road crossings

At Central, Union and Library, `meadowJunctions` feeds the same collection that places crossing paint, warning signs, ramp landings and the occupied areas checked by traffic. The minor approaches retain their stop bars and the through streets retain priority. The [FHWA guidance on crossing visibility](https://highways.dot.gov/safety/proven-safety-countermeasures/crosswalk-visibility-enhancements) informed the combination of markings, approach lighting and signs. The first Library light already covers one approach. Eleven new lamps cover the rest.

The frontages use the garage centers from `houseLots` for both the drawn apron and the ground under the wheels. Each southbound entrance occupies the curb from 11.77 to 16.57 m before the center of the intersection. The sign and lamp share a column at 17.35 m. All six Meadow approaches use `meadowPost` for the pole, octagon and both street names. Traffic still stops at the painted line.

### Orchard Farm cider stand and picking path

The dispenser uses the existing café order clock. Each oak stave follows the same radius profile as the hoops. The lever angle and stream width follow the opening and closing of the tap. The liquid level rises inside a tapered cup. Its height fixes the bottom of the stream, with the top held at the nozzle. A ready order stays at the counter until the walker returns. The handoff still uses the shared takeaway cup.

The price-free fruit labels, barrel plate and stand fascia share one 1024 × 272 canvas. Timber, brasswork, lanterns and lattice join the stand mesh. Only the lever adds a draw at rest. The stand and the arbor use the farm finish shader. A pair of downward-facing lights at the counter uses the surfaces' normals to keep the bright fruit shaded on its lower half. The two lanterns on the arbor share their positions with the light on the stonework, foliage and gravel. These are local material effects.

The path follows a smooth bend to the picking aisle. The grass clumps are offset along its normal. Their roots and the uprights stamp the two existing shade channels. The collision grid records both side panels and the overhead rafters separately so feet can pass underneath. The walk ends within picking range of the first tree.

The farm frame pass partitions the occupied interior, the fixed stand and Orchard's individual planting and porch meshes into runs of 96 triangles. Keeping the original index order prevents surfaces at equal depth from changing color. Each box encloses the complete triangles, with an additional 11 cm for wind on planted beds. After the distance pass, the room bounds move with the active house and flip in Z on opposite-facing plots. Both the main and rear cameras retain detail. Only meshes with their own index buffer participate. Interaction volumes, picking state and moving hardware stay independent of this pass.

[Royal Horticultural Society guidance](https://www.rhs.org.uk/garden-features/pergolas) informed the post height, width and space for trailing stems. [Bellewood Farms](https://bellewoodfarms.com/) lists both Orin and Honeycrisp in its Washington farm store. The dispenser uses [oak barrel hardware](https://ucppromo.com/products/20-liter-oak-wood-barrel-with-black-hoops) as a visual reference. All geometry and lettering are generated locally.

### Picking row and picnic table

The picking row has six trees. Each reachable fruit hangs from its own spur and has an individual size, colour and orientation. Picking detaches the fruit and leaves the cluster of leaves behind. The purchase carries its size and colour into the picnic inventory. The picking basket uses a slatted shell and a single instanced fruit mesh for the next six apples. Market purchases still use the shop bag. The shared seat action consumes one item at a time.

The picnic table sits beside the pickets, clear of the path through the arbor. The approach determines the bench and the nearer end. All four positions use the ordinary sit and stand logic. The centre post, benches and table edges contribute separate footprints. The shade map includes the canopy and feet. The checked placemats fade to a woven average as the checks shrink below a pixel.

Each seat provides a place on the boards for the basket and a separate spot for the cup. As with the cup, the inverse camera rotation keeps the basket still as the walker looks around. A small contact shadow is visible only on the table. The fruit count changes when the walker takes an apple. The last bite leaves an empty basket in place until the walker gets up.

The canopy lamps share their radius and height with the light calculation for the basket, fruit and cut apple. The calculation transforms each bulb into view space and uses the material’s existing direct light response. The surrounding scene needs no additional point lights. The cut apple uses the original fruit’s size and skin tint. The same profile shapes the peel and the two cut surfaces around the stalk, with a separate core and seed chambers.

The rain shader and the soundscape read the same local dimensions for the eight-sided parasol, striped awning and porch. A world-space test removes streaks below the roofs. It leaves rain visible past the eaves even when the camera sits under cover. A single instanced draw animates 34 awning outlets and 24 parasol outlets. Each drop falls to its local ground height and breaks into three small droplets. The sound fades over the last portion of the walk under cover.

The barn and workshop use the farm pass to reject static equipment that both eyes miss. With the doors shut, each outside eye projects a box onto the wall between it and the equipment. Only a box whose projection misses every relevant window can be hidden this way. Structural timbers, the slab and boxes crossing the wall remain eligible to draw. Moving doors disable the window test. The conveyor load, pilot light and collision shapes continue to update separately.

[Virginia Tech Extension](https://pressbooks.lib.vt.edu/emgtraining/chapter/1/) describes the short shoots that bear fruit. [Apple Extension](https://apples.extension.org/what-is-a-strain-of-apple/) describes variation in colour and striping. The [U.S. Access Board outdoor guide](https://www.access-board.gov/files/aba/guides/outdoor/outdoor-guide.pdf#page=57) informed the approach space beside the benches.

### Climbing roses and farmhouse corners

`gardenLeaves` paints the two 256 px shrub tiles within the existing 1,024 px rural texture. Each bent cane carries small groups of three pointed leaflets. Different tints on each side of a leaflet catch the fold. The flowering tile adds paired pink blooms with five petals, cream centres and golden stamens. The forms draw on [NC State Extension’s climbing rose](https://plants.ces.ncsu.edu/plants/rosa-setigera/) and the [Royal Horticultural Society’s Kew Rambler](https://www.rhs.org.uk/plants/95898/rosa-kew-rambler-ra/details). The bark now has its own seed, so changing the number of flowers leaves the trunk pattern intact.

At the gables the siding spans the whole front and rear width. The plaster and skirting finish 180 mm short of each outer end, where the side wall returns. This keeps the lining behind the siding while closing the interior corners. Window, door and collision coordinates are unchanged.

### Unsignalized crossings at Harbor Pier and Southport

At Union Square and Library Street the two Harbor Drive approaches share one pair of lamp states per intersection. A visitor turning onto a landing or the player entering either ramp starts a 17 second warning. The time covers 16 m at 1.067 m/s plus a two second lead. A new arrival extends it. Occupancy keeps it going if the crossing takes longer. An active warning and a traffic reservation are separate. The minor approaches keep their stop signs.

Southport at Marina Way has the same warning on both sides of both approaches. A small lamp on each post faces the landing. The new visitor crosses from the garden side and turns through a 1.05 m radius on the flat landing to read the roadside end of the map. The through route between the bench and the gate stays clear. On the garden side, the last two metres of the sidewalk ease from its centre to the ramp centre. A walker can pass on either side of a returning or resting visitor. The stop assembly on the Marina approach is 480 mm behind the walk. The crossing uses +X along the stripes and Z across them. On Harbor the same clearance calculation uses −Z and X. Traffic checks the occupied arm on entry and exit, including turns from Marina Way.

The first sixteen values in `pierPeople` describe the four walkers. Each of the three junctions then stores phase, remaining time and detector bits. An older handoff with 18 numbers keeps its two Harbor clocks. With a 12-number handoff the receiver infers warnings from the three walkers. Both start the new visitor beside the garden. The rectangular lights use the 800 ms sequence in [MUTCD 4L.02 and 4L.03](https://mutcd.fhwa.dot.gov/pdfs/11th_Editionr1/part4r1.pdf#page=94). The [FHWA overview](https://highways.dot.gov/safety/proven-safety-countermeasures/rectangular-rapid-flashing-beacons-rrfb) describes the use of passive detection. A single instanced mesh draws only lit lenses. The housings, visors and unlit panels share the existing local boxes.

A person on the stripes estimates the room needed to pass a stationary vehicle by projecting both ends of the body and its radius onto the width of the crossing. The lateral step is limited to 1 m/s. The original collision clearance and the crossing reservation apply throughout the manoeuvre. An approaching driver can still prevent a walker from leaving the curb.

Through traffic on a priority approach can claim an intersection before reaching the stop line. At an unsignalized junction, a through vehicle stopped behind the player for at least 350 ms releases that claim when its speed falls below 0.02 m/s and its entire nose is still behind the line. While the player blocks that approach, the following vehicle cannot immediately reclaim it. The ordinary crossing and conflicting traffic checks run again before entry.

### Farmhouse entrance

The three treads and deck rise in 160 mm increments from the front walk. In `farmGround.ts`, `porchSteps` supplies the run, rise, half width and leading edge to the walking surface, masonry supports and trim. The newel posts sit within the existing side barriers. A downward ray from each side and the middle of all four levels checks the rendered surface against the walker.

The ring pull and brass plate share the hinged door leaf. The treads, handrails, mat, basket rims and trailing flowers belong to the shared porch geometry. The planter detail uses folded leaves and clusters of lobed flowers on stems. The coir pattern, shading under the porch roof and glints on the threshold stay in the existing materials. Both orientations of the house use local positions. The handrails, posts and spindles take cues from [NPS Preservation Brief 45](https://home.nps.gov/orgs/1739/upload/preservation-brief-45-wood-porches.pdf). The hanging plants draw on [NC State Extension’s ivy-leaved pelargonium](https://plants.ces.ncsu.edu/plants/pelargonium-peltatum/common-name/ivy-leaved-pelargonium/).

The porch and dormer roofs in `farmGables.ts` use the same pitch for their sheets, fascia and stepped mouldings. The two halves meet at a vertical cut along the ridge. Each sheet ends where its valley meets the larger roof. The gable seams follow the local roof slope. The vent casing uses a turned profile with five separately fitted slats. The [18 inch round gable vent drawing](https://pdf.lowes.com/productdocuments/3d0815e6-318c-4be6-b693-626bf8462b3b/05399895.pdf) provided a size and trim reference.

## Ridge Highway sight lines

Port Alder uses the greater of 460 m or 16 times the higher eye elevation for small street fittings and signal lenses. The distance test uses the nearest edge of each tile and the centre of each signal head. Wide or high views still include the street grid. Culling leaves structural geometry, door bindings, traffic timing and collisions intact.

During a drive with a rear feed, Three.js layers 10 and 11 identify the main and rear cameras. The existing layer zero stays enabled on both. Each static tile takes its mask from its box. A group of nearby props takes the union of its visible spheres’ masks. Neither camera needs to repack a shared buffer between draws. A single view uses layer zero again. See [Three.js layers](https://threejs.org/docs/pages/Layers.html) and [instanced meshes](https://threejs.org/docs/pages/InstancedMesh.html).

## The picking row at Orchard Farm

The orchard uses the central leader and wide branch angles described by [Utah State University Extension](https://extension.usu.edu/yardandgarden/research/training-and-pruning-apple-trees). In `appleCrown.ts`, trunk heights are fractions of tree height. The ends of seven primary limbs use the tree’s horizontal radius. The contact map projects the elbows, forks and tips with the same rotation and scale as the rendered instance. The low picking spurs and the harvest state remain independent.

The instanced apple geometry starts with the leader, primary forks and full leaf canopy. As soon as either camera comes within 204 m of a visible group, the same draw includes the smaller limbs as well. The grove keeps one matrix and tint per tree and restores the full index range on approach.

The grass beside the driveway uses the same list of trees as the scenery. A 19 m setback leaves the bend clear. The field shader uses the spacing of each row to place the mower tracks and the existing contact texture to break up the mulch edges. The root treatment draws on [University of Minnesota Extension’s apple-growing guide](https://extension.umn.edu/fruit/growing-apples).

The lamp, sign and crates share the wind pump’s existing geometry batch. Each stack supplies one footprint for collisions, the shadow map and close contact shading. Finish tags distinguish the lamp glass, posts and crate wood so the grain can fade at a distance without dimming the bulb.

Apple trees use 8 m cells. Each cell includes the full rotated bounds of its trees, even where a branch crosses the grid line. The well tower supplies its frame to `farmDetail` so 96-triangle runs of the static batch can leave the camera view independently. The wheel, pump rod and lever keep their own transforms. Light position, picking and collisions run independently of the visible triangles.

## Orchard Walk and the hay ridge

The last 60 m of the approach meet the tangent of the valley road at the first cross lane. The road mesh, tire and foot samples, fence layout, map and navigation use `orchardLane`. The near gravel shader uses the same fork position, approach length and slope. It draws the through tracks separately from the fainter turn marks. Small stones and tire ridges fade as they approach a pixel in size.

At both turns, the through road keeps its 4% crown. The two side roads meet the shoulder at grade, then develop their own crown between 4.65 and 34 m from the centerline. The extra stations and sections are part of the same triangulated ground. See [Figure 7 of the FHWA gravel roads guide](https://www.fhwa.dot.gov/construction/pubs/ots15002.pdf#page=42). The large double arrows face approaching drivers from across the through road, following [MUTCD guidance for T intersections](https://mutcd.fhwa.dot.gov/pdfs/11th_Edition/mutcd11thedition.pdf#page=220). The signs share a 512 px sheet and the street sign headlight response.

Each fence run supplies timber, ground shadows and collision segments. The contact test projects onto the nearest point of a bay so the corner stays clear. Both cut fields use the same terrain grid as walking and suspension. Each hay roll uses two slope samples on each axis to tilt its local frame. The shared roll centers feed both the daylight shadows and the obstacle grid.

### Port Alder from the fields

For large groups of city buildings, ground surfaces, street furniture and vegetation, `InstanceBatch.tile` tests smaller groups of consecutive transforms. This applies to eligible local and city batches from 180 instances, counting fittings. Split before adding an instance that would take either horizontal span beyond 192 m or the count over 48. A single larger building keeps its full extent. Split again at the boundary between structures and fittings so the latter can go out of range independently. Include 3 m of travel around a moving fixture.

Each update tests the groups against the main view and mirror. The mesh submits the union once per visible lens, in original order. The draw buffer holds a visible prefix and a hidden tail. Two arrays map original instance IDs to slots and back. They use 16 bits per index for up to 65,536 entries and 32 bits above that. Placing an instance in the prefix swaps the displaced transform and tint into the vacated slot. Stable groups stay in place. A garage shutter or garden gate follows its current slot even when invisible. A hidden group uploads its current pose on reappearance. Merging outstanding upload ranges before the next render preserves changes across skipped frames.

The map and the garden guide each register an opaque rectangle 25 mm inside their timber backing. At reading distance, the renderer can skip a group at least 160 m away when all its corners fit behind a single rectangle. Each camera checks this independently. A rectangle that meets the near plane, the gap beneath a sign and the space between signs cannot mask the city. The opaque fronts draw before foliage cutouts so the depth test can also reject hidden fragments. See [Arm’s guidance on draw order](https://developer.arm.com/community/arm-community-blogs/b/mobile-graphics-and-gaming-blog/posts/mali-performance-5-an-application-s-performance-responsibilities).

### Orchard Farm entrance

The two inner piers, rose beds, cast shadows, collision volumes and lights use the same opening on Orchard Walk. The gate and advance panels share one anisotropic texture with four painted faces. The camera sees the city emblem on the way out. The cedar frame, sandstone footings, mailbox and returns share the roadside timber mesh. The two lamp pools use the distance to the nearer post and the existing wet-gravel reflection model. Light on the flowers is evaluated at the vertices. No new shadow map or scene light is needed.

The driveway sits inside a dense section of the South Inlet surface. Only this corner uses 32 m visibility cells. Bounds contain whole triangles, including boards and terrain edges that cross cells. Hedges use 10 m cells, bridge furniture uses 48 m cells and the nearby windbreak uses 32 m groups. The ridge bales share one instance buffer filtered against both lenses. The soil shader takes derivatives before branching so the driveway can skip the garden and airfield samplers without unstable mip levels at the transition.

### The kitchen addition

Move the shared room mesh into the active farmhouse before filtering the index buffer. Walking can defer this step until after camera motion. Driving and flight may filter immediately. Both paths now see the current address and its Z orientation, even on the first frame after a move.

The addition shares a wall with the dining room. Only the part inside the extension receives plaster, green paneling and a lined opening. Shelves, jars, appliqué trim, tile and clock all belong to the existing room batch. The shader follows the 152.4 × 76.2 mm tile module in local wall coordinates. Its clock uses the simulation timer with a 10:10 start, independent of the wall light switch and the sky preset.

### Seaport Garden and the garage approaches

The park occupies the corner between the two sidewalks and the north face of Seaport Terrace. The curb ramps, paths and planting strips share the junction coordinates. Separate slabs meet at their edges. The survey records each walkable top. The two entrances reach a single bench pad with space beside the seat. The paver material places contact shadows under the feet at the same coordinates as the bench.

The world-space plinth, plaques in the parking sign atlas, collision rectangle and reading spots share the casting position. The marine sculpture uses the garden visibility groups. A trunk in a raised bed starts at the soil height. Its canopy width is independent of its height so the branches stay outside the parking decks. The foliage and flowers use the existing tree and garden instance batches.

### Scenery shared between the road and rear cameras

Large static paving, vegetation, column and light batches use the same selection as distant buildings. Each run contains up to 48 consecutive instances in a 192 m box. The two cameras share one packed list and every visible run contributes its camera mask. The selection preserves construction order, colors and pending upload ranges even when a frame is skipped. Short-range detail uses its own distance filters. Batches with moving parts keep stable indices.

The cutoff is 180 instances. Below it the whole batch still uses a single box test. The garden, the car and the engineering view keep their original close geometry.

### The bend past Orchard Farm

The entrance and Orchard Walk set the endpoints of the two roadside sunflower beds. Both beds share the existing flower sheet, near and far geometry and per-camera selection with the original sunflower rows. A separate random stream places the roadside flowers so the original garden and wheat retain their plant positions. The same seed rows mark the aerial map and shade mask. The soil shader follows the road curve, keeps a pair of tire tracks clear of the seed drills and blends back into the valley texture before the next driveway.

The additional 100 m of verge uses the existing planted strips. A gap aligns with the tractor aisle. Both windbreaks use the field height sampler and the existing tree collision and visibility rules.

### Row visibility at the orchard bend

The ridge wheat shares the deferred farm camera selection. Each 8 m cell includes the full extents of its indexed triangles and 12 cm of motion allowance. Each frame restores the distance eligibility before culling, including turns that only show the field in the mirror. The windmill, foliage and vehicle simulation remain independent of this selection.

Within 9 m the sunflower uses a twelve-sided cup and two leaf sprays. Farther away it keeps its rim, seed and petal texture coordinates, wind motion, color, stem and lighting normals. A single diagonal joins the four outer corners. Alpha testing now rejects transparent texels before shading the backs of the flowers.

### Hay ridge and the oak

`farmGround.ts` places the sunflower aisle, tractor lane, island and oak seat in one coordinate system. The approach moves sideways 9.4 m as it climbs. Two 60° bends of radius 9.15 m join a 300° arc at tangency. `cutFields.ts` uses distances to those arcs for the tyre paths and to keep standing stems out of them. The field material draws the wheel marks, grass and cut rows directly on the existing hillside. Each end of a spray samples the grade independently. The meadow behind the workshop still has its own live wheel marks.

`pastureOak.ts` uses the branch ends for the leaf clusters and the shadow on the grass. The bark covers one tile per section. The four bench feet follow the slope separately under a level seat. The bench uses the farm fence draw, the oak and hay share the existing foliage atlas, and the picnic interaction uses the usual sit and stand transitions.

`farmDashboard.ts` reuses the split, radius, oak centre and baler approach from the field. The map projects world coordinates as (−z, x). A cubic with horizontal tangents and controls at one and two thirds of the approach gives the same lateral motion as the smoothstep in the terrain. The driver map zooms toward the closer of the visitor loop and oak.

The oak is clipped in 2 m cells against the union of the main and rear views. The apple trees share an indexed mesh with three draw ranges. At 700 m or more, all leaves and the exposed part of the trunk remain. Inside 700 m the upper leader and four main limbs return. Inside 204 m all the forks return. The nearest visible group in either lens sets the range for the whole batch.

### Woodland around the hay turn

`steadings.ts` marks the windbreak along the crest and across the field ends. `foliage.ts` uses an alder for trees at least 7 m tall and a young cedar for the shorter trees. Both keep the existing tree centres, height, spread and collision volumes. The renderer groups each species into 6 m cells. Cedar twigs return within 13 m of a visible cell and alder forks within 22 m. Alder roots and main limbs remain to 380 m. At greater distances the renderer keeps the exposed trunk and the outline of the crown. The main and rear cameras share this decision.

`shelterPlants` generates the same planting points for the ground shading and the visible undergrowth. It excludes the cut rows, the turning circle, a strip 3.48 m either side of the tractor path and 9.2 m either side of the road centre. Grass, shrubs and individual fallen leaves follow `fieldRise` per vertex. The soil shader uses the existing contact texture to vary the ground beneath them. These plants have no collision volumes.

Shrubs and leaf litter use 4 m cells out to 96 m. Each sword fern shares a 14-frond mesh and one procedural 128 × 512 texture. Within 36 m of either camera the city instance batch tests each fern against both views. This also covers the first frame after switching to the driver camera.

### Scenery in the windshield and mirrors

The two cameras share the tree detail decision but have separate lists of visible trees. When both cameras see a species, `instancedTrees` allocates a second set of instance matrices and tints on first use. The lists retain the full grove bounds and reference the same mesh geometry and material. A change in one lens only moves the affected range in that list. A single camera uses the original list.

For static terrain and understory, `cameraPartition` orders the index buffer by which camera can see each cell. Cells visible only ahead come first, followed by cells in both views and then cells visible only behind. Each lens draws one continuous range. The rear mesh inherits the parent transform and shares every vertex attribute and the index buffer. This keeps an overlapping triangle available to both views without a second copy or an upload between camera passes.

`coastalView` tests the mountains in city coordinates after the camera has settled. Cells measure 432 m across the coast and 144 m below the South Inlet inset. While both eyes are inside that inset and 0.35–9 m above the field, cells wholly inside it and entirely below −4 m are hidden under the opaque soil. Edge cells stay eligible. The backing also stays available for high, underground and unknown viewpoints, including the transition to flight.

### Blueberries along Orchard Walk

The eighteen beds beyond the alders follow the curve of Orchard Walk. `berryPlot` sets the row spacing and length in metres. Each row has 54 planting positions, with four left open in the middle. The soil shader uses the same gap for a grassy path across the beds. The bed centres are 3.048 m apart, with plants every 1.2192 m along the field. The height of the plants, posts, tyres and walker all come from `fieldRise`.

`blueberryPlants` supplies the same seeded positions to the canopy builder and the two channels of the orchard shade map. The two leaf patterns, numbered plates, timber and lit entrance sign share a 1024 × 896 canvas. The static mesh uses 8 × 7 m cells and separate camera ranges to 135 m. Farther away, planting strips remain on the soil. The numbered posts have collision boxes. The canes are soft scenery.

Within 6 m of either eye, `berrySprays.ts` adds a pair of branched shoots with folded leaves and clusters of individual fruit to each visible plant. The shoots share a single geometry, material and instance list. Outside the field the builder skips the distance checks when neither camera can see the field bounds within that depth.

`berryBay` sets the centre, shoulder width and taper used by the gravel shader, planting exclusions and parking hint. The shoulder uses the same sloping mesh and tyre height samples as Orchard Walk. Keeping the original random draw order in `farmGarden` leaves the rest of the hedge unchanged.

`berryStop.ts` places the painted board at the outside edge of the gravel. Its timber and two shielded downlights use the existing field mesh. The sign face and ground use the city lamp level to shade the lettering and the grass in front of the posts. The housings and diffusers occupy a narrow strip beside the wood pattern. The spill follows the board orientation. Neither lamp requires a scene light or a new shadow map.

### Dairy pasture

`grassBank` raises the terrain grid between Orchard Walk and the wheat. `pasturePoint` measures a point from the curve of the road and samples the visible ground 9 cm below `fieldRise`. The road, walking surface, trees, fence and herd all use the same terrain triangles. The soil shader blends clover, wheel paths and exposed earth into that mesh. A shared list of fence stations supplies the sloped rails, collision spans and ground shadows. The double gate stays closed.

`cattle.ts` constructs the body and limbs from cross sections. Each instance uses a tangent frame on the bank. The position of the animal seeds the coat pattern and the timing of its movements. Vertex rotations around the neck, poll, ears and tail also rotate surface normals. Neither camera changes the phase. Each animal belongs to at most one of two instanced draws. The close mesh includes tags, split hooves, eyes and nostrils. The smaller mesh retains the outline and moving joints. The camera and mirror share the selection within 19 m and 164 m respectively for the two meshes.

`pastureFence.ts` puts the hand valve within reach from the public side. The float stops flow at 1,080 L. A 2 L/s supply and a starting deficit of 60 L give a half-minute fill at normal simulation speed. The tank keeps filling off camera. Depth follows volume divided by the tank area. A shader centres the wave rings on the outlet. The two lamp positions drive the spill on the grass, cedar rails and cattle. The gate notice and coat pattern use one texture each.

Scale references include the mature Holsteins in [Ontario's dairy cow measurements](https://www.ontario.ca/page/dairy-cow-comfort-free-stall-dimensions) and the water supply and access considerations in [Penn State Extension's watering facilities guide](https://extension.psu.edu/an-introduction-to-watering-facilities). The 1.52 m rump height, 0.64 m hip width and 2.6 m length are nominal dimensions. Stocking, spacing and flow rates are design choices for this scene.

### Alder Valley roads and greenhouses

`valleyLanes.ts` samples three road offsets and the nearest property frame at terrain vertices. The soil shader uses metres for tyre paths, shoulders, paint, gravel, mulch and bed shadows. It fades fine lines with the pixel footprint. All of this uses the existing valley mesh. The loop around each group of greenhouses has 11 m corner radii. The two gravel lanes together span 6.54 m. The central paved road keeps the existing 11 m platform and narrows near the bridge. The broken yellow line follows a 3.048 m stripe and 9.144 m gap. References include the [FHWA gravel road guide](https://www.fhwa.dot.gov/construction/pubs/ots15002.pdf) and the [MUTCD, Part 3](https://mutcd.fhwa.dot.gov/pdfs/11th_Edition/mutcd11thedition.pdf).

`farmGround.ts` places four houses on each of five level grower yards. In `highTunnels.ts`, a shared 11.2 × 61 m curved shell has a physical opening at each end, a permeable strip above the side rail and separate collision boxes around the six beds. Frames, signs, foliage and ripe fruit have separate visibility ranges for both cameras. Local coordinates drive the shading on the stretched film and the pool of light below each fitting. `orchardCover.ts` uses the same elliptical section to shelter raindrops and attenuate rainfall inside.

The training wires, ventilation and double-sided access draw on [Penn State Extension](https://extension.psu.edu/high-tunnel-production) and [Missouri Extension's high tunnel tomato guide](https://extension.missouri.edu/media/wysiwyg/Extensiondata/Pub/pdf/manuals/m00170.pdf). Plant spacing of 0.75 m and the wider centre aisle are scene choices. `tomatoRows.ts` paints compound leaves and blossoms once. Every second plant along each side of the main aisle has an individual tomato. Picking removes that instance and passes its tint and size into the existing basket and picnic system.

### Alder Canal and the valley crossings

The three original road functions in `farmGround.ts` establish a crossing point and a tangent for each route. The mapped centreline eases onto that tangent between 106 and 53 m from the centre. The last 51 m on either side consist of a 20 m vertical transition and half the 62 m span. The grade peaks at 3.86%. The end slopes are zero. Each metre of the ramp samples the same curve used by `farmRoad`. Heights use the existing farm datum, 90 mm above the field mesh. Vehicle collision samples pass the body's clearance radius into the rail test. A walking sample reserves 30 cm. The sealed road and bridge aprons use paved grip and tyre sound while open-air weather keeps the full valley boundary.

The field grid now replaces the cells under the channel with continuous banks, an 8.6 m half-width water surface and flat transitions into the tide gate and pond. Each edge reuses the row above it when the channel changes column. Both banks inherit field UVs. `canalStation` interpolates the same section centres for vegetation, bank shading and the water boundary. The field shader combines scrolling wave samples with the sky colour and the viewing angle. The deck casts an approximate shadow on the canal. Reeds and stones use camera range and frustum checks in stretches of up to 186 m.

`canalBridge.ts` shares the span, fixings and sign artwork across three placements. `canalDeck.ts` uses bridge coordinates for aggregate, paint, rail shadows, joints, drain inlets and wet highlights from the paired lamps. The rail proportions draw on the Oregon two-tube barrier in [WSDOT's bridge design manual](https://wsdot.wa.gov/publications/manuals/fulltext/M23-50/M23-50.03revision.pdf#page=170). The 305 × 914 mm end markers slope toward the clear opening following [FHWA Type 3 object markers](https://mutcd.fhwa.dot.gov/pdfs/11th_Edition/mutcd11thedition.pdf#page=239). Dimensions and lighting are estimates for the simulator.

### Visibility on the canal banks

Within each 186 m stretch, `canalBanks.ts` sorts triangles by side and 9 m section. `cameraPartition` checks the complete bounds of each group against both lenses. It pads the bounds for leaves by 80 mm to cover up to 56 mm of wind movement. The rock groups use their measured bounds. The two cameras share positions and one dynamic index buffer. Only the triangles needed by both lenses are in both drawing ranges. The outer range test still evaluates the full stretch. No stems, flowers or stones were removed.

### Alder Ridge on Orchard Walk

The climb beyond Orchard Bridge rises 20.30 m to the existing house pad. `farmGround.ts` replaces 17 × 12 original cells with four longitudinal and two transverse subdivisions apiece. Each edge joins the old grid by splitting only the adjacent triangles. The tyres, walker, fence posts and vines sample the same triangles with the existing 90 mm clearance above the rendered ground. A 32 m vertical curve at each end eases into the sustained grade. The crossfall returns to zero before the house.

The downhill warning rounds the measured grade to 10%. The reference is the [FHWA guidance for hill warning signs](https://mutcd.fhwa.dot.gov/pdfs/11th_Editionr1/Chapter2cr1.pdf#page=23), which includes a 9% descent longer than 500 ft. The in-game road is a fictional gravel lane. Its slopes and sign placement are game design choices.

The 56 rows in `vineyardLayout.ts` use 10 ft spacing and four 6 ft planting intervals between trellis posts. [Oregon State University Extension, Growing table grapes](https://extension.oregonstate.edu/catalog/ec-1639-growing-table-grapes) describes typical single canopy spacing and the dependence of in-row distance on cultivar. The service aisle takes the space of four additional rows. The parking area, driver map, row collisions, plant geometry and soil use the same plot coordinates. The orchard shadow map reserves a rotated 90 × 304 m strip for the new road at three samples per metre.

`grapeHarvest.ts` keeps each bunch attached to a particular side of a row. Selection checks the walker's elevation, reach, aim and side. Picking removes only that bunch, leaving its stem and leaves. The vineyard, mixed picking basket and picnic animation share the same grape geometry and fruit colour. The basket shares a material with the tomatoes.

### Vineyard visibility

Both driving cameras test sections two rows wide and one trellis span long. Each camera retains the whole triangle if its group crosses the view boundary. The 9 mm wires and 33 mm vine arms share a 21 m range. Trunks reach 45 m, while the posts and leaf curtains reach 186 m. The original fruiting shoots and bunches still appear within 7 m. The ground mesh uses smaller visibility cells along the hill as well as around the orchard.

The two leaf tiles use the upper 176 units of their 244-unit painted span. Moving the bottom vertices up the original slope by 68/244 and interpolating the endpoint tint keeps the same projection on each side. The field shader skips the vineyard bed pattern through the inner 6.2 m of the road. The parking taper starts at the edge of that band.

### Grape leaves and field lighting

Eight lobed leaf shapes occupy a 960 × 120 pixel strip below the painted vines on the existing 2048 × 1024 vineyard sheet. Each has a stalk notch and five branching veins. A common drawing supplies both the distant panels and each close group of six shoots with six folded leaves apiece. Stems carry a separate UV value. After sampling the sheet, the fragment shader restores the vertex paint for a stem so even a subpixel edge stays solid. The canes meet the fruiting wire at its interpolated height between posts. A picked bunch keeps the same berry shading in the basket.

The canopy attribute stores the horizontal lean and remaining height of each lower corner. The other two values describe the depth inside the block and the number of rows toward the edge. Negative depth identifies mustard. At a low viewing angle the vertex shader raises the hidden bottom of a distant strip along its own edge, interpolating colour and texture coordinates by the same fraction. Both lenses compute this using their own eye positions in field metres. The upper corners of grape panels have a negative height attribute. Within five horizontal metres the two sides come inward and darken behind the folded leaves. The lower edge rises to expose the fruiting wire. The nearest blades cover the top edge at walking height.

### Picking at Alder Ridge

The two enamel digits on each end post come from the unused strip below the second leaf panel. The number comes from the row's index in the planted rows. The four missing positions at the service aisle are skipped in both the rendering and the picking prompt. The 7.3152 m post spacing falls in the 21–28 ft range described in [University of Minnesota Extension's guide to grape trellises](https://extension.umn.edu/agriculture/specialty-crops/commercial-fruit-production/vineyard-production-and-grape-farming/trellises-for-grapes). The stem notch and radiating veins follow [the University of Wisconsin's Vitis reference](https://store.botany.wisc.edu/botany_130/trees/Vitis.html). The artwork is procedural.

The trellis, wire fittings and tapering trunks share one material. The grain uses the bark tile on the existing tree texture. Its contrast fades with the screen footprint. The wire fittings and number plates share a 21 m viewing limit. The clumps of grass under the trellis use the verge material and a 12 m limit. Root shadows and both end posts use the valley's existing contact texture.

The walking camera reads the height of the actual cluster from the encounter. With a level view aimed within about 30 degrees of the target, it eases down after a 0.2 s stop. The offset leaves the underlying movement direction intact. Starting a camera drag transfers the offset to the manual pose. Picking, stepping or turning eases the view back when the camera is still under automatic control.

The soil shader keeps the common road survey, shadow lookup and screen derivatives available across the valley. It skips the original orchard's beds, yards and gravel calculations beyond the end of the road blend at X = 1575 m. This leaves lighting and detail on the shared valley floor in the same draw.

All valley soil triangles face up, including transition strips. Front-face rendering skips their undersides. The farm materials keep the existing list of spotlights, skipping dark sources in a uniform branch without changing the number of lamps when the brake pedal moves. The shader uses Three's original projector, attenuation and shadow code, falling back to the original lighting chunk if its loop cannot be located.

### Barn walls and the Alder Ridge flatbed

`steadings.ts` builds the roofs of the solid barns and sheds past the edge of the gable and out to the gutters. `barnBoards.ts` splits each wall vertically at the skirt and the eaves, then shades the vertices after `farmFinishes` assigns the material IDs. The boards keep their grain and joints without a second surface in front of the wall. Windows, sills, flashing and door hardware use the existing farm batch. The open packing shed and workshop at Orchard Farm have their own walls and doors.

Each of the six groups of farm buildings uses 20 m cells. A cell's bounds include the full triangles assigned to it, even along the roof and long fences. `cameraPartition` keeps separate index ranges for a driver looking ahead and a mirror looking back. The Alder Ridge truck faces the opposite way from the truck at Orchard Farm. Its bumper, wheels and contact shadows follow the yard coordinates. Both lenses share one visible truck, with rounded panels, crate boards and wheel details if either eye is within 83 m. The distant version keeps the cab, load and six tyres.

### Farmhouse porches in the mirrors

The seven lots beyond Orchard Farm share the vertex attributes for each porch and garden. They keep separate index buffers so hiding one yard cannot hide a second one. The shared option in `farmDetail` groups 96 consecutive triangles at a time, expands the plant bounds by 110 mm for wind, and reflects local Z for plots on the opposite side of the road. Each camera then sees the range of triangles that intersects its own view. The distance check still runs first. The first farmhouse keeps its individually graded path and raised planting. Indoor furnishings retain the original triangle order.

## Sightlines and shelter at the farmhouses

The road cameras share a 14 km clear range. Rain and fog can shorten that range once the sky has blended to the haze colour at the horizon. The projection interpolates inverse distance, ending at 3.25 optical depths. In Three's exponential squared fog that leaves about 0.0026% of the surface colour. The earlier 2.65-depth district check still applies to individual tiles. Both vehicle lenses update before the city collects visibility. The dome reaches the edge of clip space even with a short range. Flight cameras retain their original range.

Each rain pass locates the house within reach of its 27 m drop volume in metres from the current camera. A single vector carries the house origin, ground level and orientation. The two pitched roofs and veranda screen drops below their individual slopes. The outdoor storm continues across the threshold while room audio stays attenuated. The indexing of the streak quad shares two corner vertices across its triangles.

The farmhouse sashes share one transparent material. Wet detail uses local metres on each plane, so moving the camera cannot drag a drop across a window. Rain controls the moving trails. Residual wetness controls the smaller stationary beads, and the pixel footprint filters distant highlights. The door and downstairs glazing behind the deep veranda stay dry. This is a visual approximation. The [study of wind-driven rain on window glass](https://www.sciencedirect.com/science/article/pii/S036013231400359X) informed the distinction between runoff and drying.

## Kitchen garden walk

The seven level sites use a 2.82 m post spacing across the path and 2.48 m between the front and rear posts. The [RHS guidance on pergolas](https://www.rhs.org.uk/garden-features/pergolas) informed the proportions and clearance under trailing flowers. The rain barrel sets the path centre. The existing garden and porch batches carry the planting, flags, timber, lamps and bench. The walker can pass between the posts under the elevated roof contacts. Sitting reuses the normal picnic seat and saves the standing position. Local positive Z points toward the back, so reversing the site orientation reverses the view toward the kitchen.

At the first orchard the hayfield fence and rising ground occupy that space. Its index ranges stop before the rose walk and the custom grading only moves its earlier stone path and lanterns. The first house retains the meadow entrance and its original barrel.

The on-foot directory keeps the original orchard entrance and a separate Rose Walk listing at the second farmhouse. The latter uses the barrel centre plus 1.82 m along the garden path. The house sets its elevation and direction. Standard walking and seating handle the remaining eight metres and the return journey.

The canopy casts a patterned daylight shadow onto the existing grass and flagstone materials. Both use the same slat spacing, height and sun direction. The sign of the yard coverage attribute carries the road orientation. Its magnitude still fades the yard into the field. The porch mesh takes its orientation from the model matrix.

For a road view out in the fields, `ruralSigns` checks canvas-backed flat panels in the outside group. It projects the panel bounds back into city metres and suppresses only ordinary single-layer panels of radius up to eight metres that are at least 1.4 km away and at least 500 radii away. Buildings, terrain, large graphics, custom layers and instanced objects keep their own visibility rules. The check repeats after 32 m of travel or a second for moving signs. Returning to town restores the masked faces at once.

### Orchard Farm arrival

The chase camera uses the road obstacle grid. A marked wall shortens a requested orbit before the lens enters the siding. A camera-only wall uses a contact callback that always returns false. Beam tracing skips it, so barn windows and walkable thresholds can keep their own rules. Each packing-house leaf carries a camera wall along its 3.18 m track, within the grid’s 5 m allowance. The workshop curtain exposes the current height to rays while the physical test waits for 2.62 m of clearance. Under either shed the boom stays below the lintel. The frame restores the user’s orbit and lens afterwards.

The service loop and visitor lane use the same local coordinates in the soil survey, dashboard and visitor map. The clipped lawn, rails, pickets, root beds and collision segments follow the short fence wing at the turn. The flower wagon’s steel tyres sit on the yard surface. The wagon joins the farmyard geometry and its blooms share the verge leaves. The contact patches and cast shadow use the existing shade map.

The visitor sign uses one opaque texture and four triangles across its two faces. Its timber, metalwork and strip lights join the rail batch. The parking face follows [Cornell Cooperative Extension’s visitor guidance](https://monroe.cce.cornell.edu/resources/getting-started-in-agritourism#page=8) on contrast and locating signs at decisions. The [National Park Service wayside worksheet](https://www.nps.gov/subjects/hfc/upload/Wayside-Map-Plannign-Worksheet.pdf#page=3) informed the orientation. On the bay side, decreasing X is up and decreasing Z is right. The map stretches the cross aisles for legibility. A portrait walk lens eases wider when the viewer faces the board from either side.

For a driver with a live rear feed, the farm detail pass splits triangle runs into front, shared and rear ranges. The two views share the index array, positions, vertex normals and materials. The common range appears at the end of the front draw and the start of the rear draw. The single-camera pass resumes when leaving the seat.

### Wheel tracks and reflected lamps at South Inlet

The courtyard map stores its colour survey in RGB. Alpha records the gravel lane and the two tyre paths offset 0.92 m from its centre. Each width is stroked once across all the curves. A crossing therefore has the same depth as a single rut. Sampling the existing mip chain with the footprint of the yard keeps this channel aligned with the bends in the road. The orchard entrance, service apron, windmill loop and valley lanes also supply their local wear values.

The terrain shader distinguishes loose stone from the compacted bands. Moisture darkens the low patches, reduces roughness and admits a broken image of the sky. The lamp calculation uses the direction and colour of each spotlight after its optical map and range attenuation. The view ray and surface normal determine which part of the image catches the eye. This works on the rising lane, at the village and in the mirror. Flat street reflections stop at the edge of the gravel. Only near the boundary can the same vehicle contribute to both receivers.

The low beam narrows its centre on rays that fall more than 79 mm per metre. The shallow part retains its cutoff and right shoulder lift. That lets lens spacing and lamp height determine the footprint. [UMTRI’s U.S. low-beam measurements](https://deepblue.lib.umich.edu/bitstream/handle/2027.42/154777/UMTRI-2019-5.pdf?sequence=1) informed the distribution. The [FHWA Lighting Handbook, section 2.1.6](https://highways.dot.gov/sites/fhwa.dot.gov/files/2023-05/FHWA-Lighting-Handbook_0.pdf#page=43) and [Gravel Roads Construction and Maintenance Guide](https://www.fhwa.dot.gov/construction/pubs/ots15002.pdf#page=35) informed the distinction between broad dry illumination and directional highlights on rutted, wet ground.

At night the two reference vehicles scatter a small amount of light around the active lenses. A single transparent mesh sits in the fixed trim group under the suspension transform. The Integra uses the same four stations in each headlight for its curved optical surfaces and the scatter centres. The Sierra shares the lateral positions of its two projectors. The vertex shader turns the perceived light down for a camera facing away from the lens, keeps the footprint in world units after the body transform and suppresses unlit circuits. Depth testing lets the bodywork and intervening objects obscure the effect. The additive material is excluded from the sun pass.

### Orchard Farm front walk

The fence, collision bounds, lanterns and their shadows use the same two post locations in the farmhouse frame. Each light sits 1.585 m above the path. The opening is centred on the porch. The collision columns rise to the top of the finials at 1.893 m. Closed picket tips show their cut edges and back faces from the garden.

Eleven courses of bevelled sandstone and 44 edge bricks fit the existing walk between the apple stand and the steps. The stand converts its last stones to house coordinates before evaluating the two lights. Damp paving darkens and takes a separate highlight from each lantern as the viewer moves. Daylight projects the posts onto the stones using the same sun direction as the grass. The direction accounts for houses facing the opposite way across the road.

The trim batch carries the fixtures and stonework. The verge and flower beds share a shader program with a uniform that selects the coordinate frame. The lights follow the outdoor dusk control independently of the hall switch. They use local shading on nearby materials and add no scene lights or shadow passes.

The [Belgard modular paving guide](https://www.belgard.com/product/avalon-slate/) informed the staggered stone sizes and contrasting border. The hoods and downward falloff follow [DarkSky and IES guidance on outdoor light](https://darksky.org/app/uploads/2023/09/Five-Lighting-Principles-5.5x8.5inchbleed-08-2023.pdf#page=1).

### Recovering road detail on a capped display

The road renderer opts into a second recovery path in `sceneResolution`. After a slow stretch the fast path still restores detail at 42 of 48 intervals below 22 ms for three successive windows. A display paced at 30 FPS can never report those intervals. On that display, three windows with at least 46 of 48 intervals at or below 34 ms now allow a step of up to 0.5 in pixel ratio. The extra detail is limited to the screen density, 2× and 691,200 pixels. The limit only applies to this recovery path. A phone that already sustains full resolution retains it.

The controller remembers the previous moving scale. Each late interval counts one against the trial and an on-time interval cancels one. At five outstanding late frames it rolls back one step and waits 30 seconds before another bounded trial. The early check also covers the normal warmup period. Rotating the device preserves the cooldown and recomputes the pixel limit. The walker can still study a stationary view independently. The aircraft, inspection studio and manual settings keep their existing resolution rules.

The [Android frame pacing guidance](https://developer.android.com/games/sdk/frame-pacing) explains why presentation cadence alone cannot show available rendering time. [Epic's dynamic resolution guide](https://dev.epicgames.com/documentation/en-us/unreal-engine/dynamic-resolution-in-unreal-engine) discusses spacing changes to avoid oscillation. Our controller times animation callbacks and tests a limited increase in resolution. It has no GPU time query.

### Farmhouse mailboxes

Each farmhouse has a separate outgoing card and pickup flag. The hollow rolled shell, post, trim and painted fruit belong to the porch batch. The door, flag and postcard each share geometry across the eight sites. The house transform mirrors the opening toward the lane. The signal changes sides too, keeping it on the right when facing the hatch. The moving parts pass their own local matrices into the existing gate lighting.

The 1.066 m hinge height follows [USPS mailbox height guidance](https://www.usps.com/manage/mailboxes.htm). The right-hand red signal and its use for outgoing mail follow [USPS-STD-7C, sections 3.7 and 3.9](https://about.usps.com/publications/engineering-standards-specifications/spusps-std-7c.pdf#page=6). The valley illustration uses coloured geometry.

The door requires room to swing toward the visitor. The collision grid reserves that space from the start of opening through the end of closing. The postcard slides back before the tray folds up. Walking away closes the box and leaves the flag in the appropriate position. Returning to a loaded property restores its contents. Views on foot use the existing glance toward a low object when the visitor stops facing it. A drag takes over immediately.

### From the visitor lane to the pickets

The close garden geometry in `farmFlowers.ts` uses two local frames. The 29 groups along the fence and path are level with the porch. A single flower mesh moves between the eight farmhouse sites, reversing depth with the porch on the other side of the road. The closest two homes are 294 m apart, so the 82 m visibility regions cannot overlap. The 24 groups at the edges of the visitor drive use yard coordinates. Every vertex there follows `fieldRise`, including in the two drainage hollows. Camera culling uses 1 m cells at the fence and 2 m cells along the gravel. The short ground cover stays in the larger garden and verge batches.

The stone edging and the soil under it share a curved boundary in house metres. The 83 fieldstones use the existing flagstone finish and porch batch. The field shader mixes bark into the ground and uses the filtered stone grain to break up its edges. The orchard contact map gives a footprint even to a pebble centred between four texels. This keeps the ground continuous in the rear view and avoids adding a layer of overlapping faces.

The [RHS lupine description](https://www.rhs.org.uk/plants/10573/lupinus-polyphyllus/details) informed the 12 cm leaflets and flower spikes up to 39.4 cm long. The [NC State California poppy](https://plants.ces.ncsu.edu/plants/eschscholzia-californica/common-name/california-poppy/) informed the four cupped petals. The model uses independently angled stalks, folded leaves and pale upper petals on the open lupines. All sample the existing rural sheet.

The double row beyond the wheat follows the [USDA field windbreak guidance](https://www.nrcs.usda.gov/conservation-basics/land/forests/agroforestry-systems/field-windbreak). It keeps the 21 original planting positions, with red alders and a new instanced Douglas-fir form. [Oregon State's Douglas-fir description](https://landscapeplants.oregonstate.edu/plants/pseudotsuga-menziesii) informed the drooping older branches and rising tips of young trees. The full, middle and distant forms share one geometry. The height limit accounts for local ground level and the runway-facing edge of each crown. A test transforms the full fir bounds into world space against the 1 in 50 approach to runway 36.

### Resolving a garden from either camera

Each of the 29 flower clumps by the house and the 24 along the drains has one bounding box and three sets of triangle indices. The close view uses the original geometry. The intermediate view connects the tips of each whorl and leaves some of the light petals visible. At a distance, four tiers follow each spike, and the low poppies still have open cups. A cluster moves between levels as one piece, including its stem. All three levels share the same vertex attributes, including the surveyed height under each drain.

The distance test follows the zoom and hysteresis principle in [Three.js LOD](https://threejs.org/docs/#LOD). The unit is the distance in city metres to the closest point of a cluster in a 72° vertical lens. A narrower lens holds the original detail farther away. Leaving a bed, the two changes occur at 6.7 and 13.2 m. Returning, they occur at 12 and 6.1 m. These separate thresholds keep suspension movement and walking bob from repeatedly switching levels.

Only lenses with a view of the cluster influence the choice. If both see it, the closer apparent view wins. The camera partition stores the front-only, shared and mirror-only indices in one buffer. Each pass takes a continuous range. A mask or detail change updates the indices without adding mesh objects for individual flowers. The existing transform for a house on the opposite side of the valley also applies to its bounds.

### Shadows from a vehicle left behind

On foot the road sun follows the player and the 64-unit shadow camera can still enclose the parked vehicle. The renderer tests static vehicle parts just before the main walking view. It takes each part’s current world bounds after the wheels, doors and other panels have moved. The camera frustum faces inward. A part can be omitted from the shadow pass if all its corners are outside a plane and the shadow travels parallel to or farther away from that plane. In particular a low sun behind the player can project a vehicle shadow into the shot even when the vehicle is out of view.

The test allows 0.375 scene units, or six shadow texels, for normal bias and filtered lookups. The road sun uses a 1,024 px map, Three.js PCF filtering and 0.035 normal bias. Parts without suitable static bounds, instanced parts and custom depth passes keep the standard behaviour. The renderer restores every changed castShadow flag in a finally block, including on an interrupted draw. No visibility flag or geometry is changed. Driving, mirror rendering and engineering inspection use the original shadow path.

### Orchard Farm visitor guide

The parking panel and visitor map share one 1024 × 1024 canvas and one mesh. The guide faces the parking bay. Decreasing world X is ahead and decreasing world Z is to the right. The drawing follows the National Park Service [Wayside Map Standards](https://www.nps.gov/subjects/hfc/upload/map-standards.pdf#page=8) guidance on orienting a local map from its viewing position. Original illustrations distinguish the house, workshop, barn, cider counter, picking row, field gate and wind pump. The cross aisles are exaggerated to fit the board.

`yardMap.ts` uses yard metres, including the real lane polylines and curved path beneath the arbor. The mill route rounds the end of the visitor bay, clear of the two reference vehicles and the lamp at the edge of the grass. The routes finish within reach of a hanging apple and the brake lever. The red spot denotes the board. The walker stands in front of the spot, clear of the planter. The visitor encounter requires being on that side, facing the board and near ground level. Looking away, leaving or switching to the car clears a selection. Only a change of route repaints the lower half and invalidates the texture. No per-frame canvas work or screen overlay is needed.

`visitorLens` retains the pass-by view while moving. The same stop that triggers a glance at a low object can ease into the reading view. The target derives from the panel dimensions, distance and aspect ratio. The projection leaves room above and below the guide. Manual look keeps control of the camera.

Road Auto can remember a successful step from 1× when a temporary oversized layout reduces the ratio to 1×. The step expires after three seconds. An eligible returning view uses at most its own pixel allowance. A pause, display with no headroom, change of quality or sustained late frames while away cancels the saved step. Existing controls on trial cost and cooldown still apply.

### Orchard Farm harvest lane

The two rows beside the drive share the planting coordinates in `farmGround.ts`. Their low branches and hanging fruit use the garden picking row’s coordinate frame. Each side can be approached on foot. The garden and lane keep separate harvest lists so walking from one patch to the next cannot restore an apple. The visible sets, including mirrors, can change while the player lifts a fruit. The animation retains the selected apple until it is removed from the harvest list. The same size and tint go into the basket.

`pickingRow.ts` grows folded leaves along thin twigs at the height of the player’s eyes. Each tree has one box and three index lists. The middle and far levels remove the smaller folds, retaining every leaf, its attachment, its tip and the woody structure. The picking sockets have their own random stream. Changing leaf placement cannot move an interaction. Farther into the crowns, `orchardLeaves.ts` still draws small fruit and shaded foliage into the shared sheet.

`harvestLane.ts` locates the tripods, field bins and hooded work lights from the planting pitch and ground height. The obstacle registry, shadow stamps and gaps in the ground cover use these same positions. Each of the two full bins has a recessed fill and 117 individual top apples. Three levels reuse the same vertices, which preserves their position, colour and tilt across camera changes. Each lamp supplies one light position in yard metres to the fruit, leaves, wood, soil and wet glints. The lamps use the existing light batches. Gravel, tread, moisture and grass are blended on the existing terrain, including at the transition to the public road.

References used for the scene include [OSHA’s tripod orchard ladder guide](https://www.osha.gov/sites/default/files/publications/OSHA3728.pdf), [field bin sizes](https://www.iwiproducts.com/products/agricultural/fruit-nut-field-bins.htm), [Penn State Extension’s apple production guide](https://extension.psu.edu/apple-production), [Extension’s fruiting spur description](https://apples.extension.org/what-are-fruiting-spurs-on-apple-trees-and-why-do-some-cultivars-have-more-than-others/) and [Oregon State Extension’s guidance on orchard floor vegetation](https://extension.oregonstate.edu/es/node/169326/printable/print).

### Framing an apple after stopping

Both orchard encounters now supply `pickHeight` from the selected fruit’s centre, in world metres. The centre adds the same row origin that positions the mesh. This feeds the walking camera’s existing delayed glance, including its distance and heading checks. Movement, looking away or manual input retains the ordinary walking behaviour. The view follows a new selection or relaxes when there is no fruit in reach. The picking range, ordering, lifting animation and basket use the original selection.

### Apple trees and the walking aisles

The terrain material uses the actual first tree in each row to end the mulch short of the curve on Orchard Walk. `orchardSoil` draws the approximately 1.7 m wood chip strip, mown alleys, wheel wear and gaps in the canopy shadow in farm metres. It samples the existing grain map with world derivatives. The strips sit in the original ground surface, so they stay attached to the slope across changes of camera and distance.

`orchardEdges` builds one indexed mesh on the garden leaf sheet. The two cameras can use different visible sections. At the far setting each section retains the taller fringe. Closer in, it gains roots and loose leaves. The nearest setting adds clover and cut grass. The six trees at the visitor sign keep their existing roots. The lower shoots on the other side of the drive also grow from the branch coordinates in `appleCrown`. The extra instances use the same tree transforms and tints, with separate entry and exit distances to avoid switching repeatedly under camera bob.

Each side of the drive has six shielded lanterns, staggered along the edges of the first grass aisle. `orchardLights` shares the placement between posts, collisions, glow and the surface shaders. The light fades before the next fixture on the same side takes over. Trees, ground cover, fruit, timber and wet grass share the same warm falloff. The two picking station lamps now also reach the instanced trees.

The strip width and mulch follow [University of Vermont orchard floor guidance](https://www.uvm.edu/~orchard/fruit/treefruit/tf_horticulture/AppleHortBasics/groundcovermanagement.html). The lower shoots use the alternate arrangement and size range in [NC State Extension’s apple description](https://plants.ces.ncsu.edu/plants/malus-domestica/). The hood, warm colour and limited coverage draw on [DarkSky and IES guidance](https://darksky.org/app/uploads/2023/09/Five-Lighting-Principles-5.5x8.5inch-08-2023.pdf).

### Apple branches in the windshield and mirror

Each of the four low boughs has two sprays of folded leaves. `appleShoots` measures each spray from its final indexed vertices. At construction, `instancedTrees` transforms the eight boxes per tree with the same float32 data as the shader. Each has a 13 mm margin. Their union also enlarges the parent bounds.

Only nearby cells test those boxes. Each camera starts showing this detail within 7.4 m of the cell and keeps it until 8.6 m. If any spray can be seen, the tree contributes all eight sprays to that camera. When the visible trees match, both lenses share a draw list. When they differ, the mirror gets a separate set of instance transforms and tints while the two views still share a single vertex and index buffer. Camera changes clear the old counts before the next render.

### Lavender Hill on Orchard Walk

The gap at x = 931.5 m connects to a level gravel loop around an alder. The two shoulders and the drive meet in the existing roadbed mesh. A 47 by 15 grid of heights shapes the slope beside the loop. The two middle bands along the path share their lateral height so the grade runs in the direction of travel. `fieldRise` interpolates on the same diagonals as the terrain triangles. Wheels, feet, trees, flower crowns and bench legs use that survey. The footpath and mulch live in the ground material to avoid an extra pavement layer.

`lavenderLayout` supplies the planted rows to the 3D model, ground material and dashboard. Plants are 1.04 m apart with 2.28 m between rows, within [Penn State Extension’s recommended ranges](https://extension.psu.edu/agritourism-diversification-lavender-production). The field visit and farm shop at [Jardin du Soleil in Sequim](https://www.jardindusoleil.com/) informed the walk from the shed into the rows. The site layout, signs, bouquets and flower textures are original.

The drying rack uses elapsed simulator time. Both ropes lengthen by the same distance the bar drops. The crank turns through the corresponding angle on a 71 mm drum. Reversing the action halfway preserves the current position. The seat at the top uses the same picnic and drink interactions as the farm’s other benches.

### Flower detail from the road and the counter

The drying shed and suspended rack use `bunchGroups` to supply the farm’s existing per-camera detail selection. Each bunch retains all stems, leaves and ties. The nearby version shows four individual whorls on each spike. The middle and far versions reuse vertices from those same whorls to span two or four at a time, keeping each spike’s root and tip. Bounding boxes for the hanging bundles cover the full 758 mm of travel. Both lenses can see a moving bundle without duplicating its position buffer.

The ground shader rejects points outside each planting block’s mulch margin before finding the nearest row. It compares squared distances and takes one square root where a bed reaches the pixel. The shed and handwheel use the same checks as the farm for headlight and taillight contributions.

### Meadow Trail between Marina Way and Lavender Hill

The western Southport sidewalk ends at the edge of a level bench landing. `trailhead` and `fenceReturns` describe the adjoining slab, gap and rail spans. The slab drops 150 mm over 3.24 m from the top of the city curb to the recessed farm surface. The paving lookup and the rendered slab share a longitudinal grade. The fence, hedge, contact shadows and obstacles leave the same opening.

The city plan defines `orchardGate` for the 31 m between the Southport pavement and the full valley grid. The terrain cut, rain reflections, road surface and district lookup share that rectangle. The separate parking and crossing designation on Marina Way remains narrow on the city side.

Four bends in `meadowTrail.ts` set the centre of the gravel, the setbacks of plants and lamps, and the dotted line on the dashboard. The shader evaluates each cubic and its slope. Dividing the lateral distance by the secant keeps the path from narrowing around a bend. The two edges of the climb lie on the same graded triangles used by the lavender beds. The gradual ascent levels off before the seat. The original drying shed route still reaches its front.

The raised ground under the alders shares the first fourteen stations of the farm road mesh. It begins four rows behind the front of the hill mesh to keep the entire walking width level across the bends. The wheel and foot samplers interpolate the same diagonal as the lane mesh. Ray checks cover the join between the wooded spur and the lavender beds.

The arch, hive boxes and cabinet use the split rail batch. The ground shader shades the viewing area and the lamp pools in place. The grass shares the rural leaf texture. Lupine spikes and open poppies use the garden flower builder at surveyed heights, with a separate set of visible triangles for each lens. The hive labels and comb share one original canvas. The shutters travel along opposite tracks with continuous easing. One instanced model draws the moving workers while the comb is exposed and the camera is close. The interaction targets the actual window height. Stopping to look lets the walking camera settle on the frames. A drag still gives the player control.

[U.S. Access Board guidance on outdoor routes](https://www.access-board.gov/files/aba/guides/outdoor-guide.pdf) informed the width and surfacing. [Oregon State Extension’s guide to pollinator plants](https://extension.oregonstate.edu/catalog/pub/em-9363-native-plant-picks-bees) and [the University of Florida’s guide to observation hives](https://ask.ifas.ufl.edu/publication/mg320) informed the meadow and viewing cabinet. These are visual and dimensional references for the game.

### Orchard Walk stone and sight lines into town

The road and Meadow Trail share a 512 × 512 texture generated in `roadStone.ts`. The red and green channels store two components of the slope of the cut stone. Blue carries light and dark chips and the shadow at each edge. Alpha controls how much the grey stone changes the colour of the underlying sand. The 2.56 m tile wraps at each edge. A second scale gives the walking path finer stone without a second texture. The road court, canal and fields retain their existing finishes.

The shader samples the tile with derivatives of the continuous terrain position. At grazing angles it fades to the measured channel averages. The small slopes are rotated back into view space for sunlight and headlamps. A film of water softens the relief. Packing, uneven road margins and the rain film share the existing road survey. The crowned mesh, tyre contacts and driveway openings are unchanged. The [FHWA gravel roads guide](https://www.fhwa.dot.gov/construction/pubs/ots15002.pdf) describes crown drainage and how the wheels redistribute loose gravel. The chip sizes and colours are artistic choices for this road.

The [Three.js renderer](https://threejs.org/docs/pages/WebGLRenderer.html) uses logarithmic depth in this simulator. A hidden surface can still cost fragment work. The city now registers the uninterrupted commercial shells as they are built. `buildingScreen.ts` projects an inset face of a nearby shell into four edge slopes for each perspective camera. To drop a distant batch, its entire box must project inside a single wall in every lens that sees the box. The projection checks both ends of the depth interval. It excludes clipped faces, houses with door cutouts and the open storey beneath an elevated facade.

Occlusion runs after the walking camera settles. The street renderer packs surviving static rows in their original order. It restores the complete structural prefix when moving doors and other fittings come into range. Each open garage keeps a box around the roof, street entrance and exterior decks, including clearance for gate travel. The garage still processes lifts, tickets and collisions every step. Visibility does not change the decision to load the full decks on approach.

### Giving way on the exit side of a crossing

`occupiedCrossing` reports the street arm a person has actually entered. A person walking along the sidewalk leaves the arm open. `cityTraffic` still checks that arm before admitting a motorist. When someone steps out after a driver has already entered, the driver first looks for room at the approach line. If that line is behind the front bumper and the occupied arm is the exit, the driver measures the remaining wheel travel along the junction arc. The target is 1.25 m before the inner edge of the zebra stripes. Through traffic follows the same calculation with a straight path.

The vehicle keeps its junction reservation while yielding. Once the bumper is on the exit crossing, the existing check against the actual person controls braking. The collision shape and the walker's radius stay the same. The [Washington crossing rule](https://app.leg.wa.gov/RCW/default.aspx?cite=46.61.235) informed the yielding behaviour. The buffer is a simulator setting.

### Marina Gardens at the Southport crossing

`marinaWalk` owns the 88 × 53 m corner between the two original park walks and the sidewalk. It tiles that area once with grass, a straight sandstone path and two recessed seating pads. The path rises 89 mm in 2.225 m, starting at the 60 mm sidewalk. The mesh rotates around the top of the slab. The walker and tyre samples use the same rise along Z. The paving joints keep their phase across the join. Both arbors have 450 mm from the centre of the nearest post to the path edge. Neither bench takes space out of the 2.7 m walkway.

`marinaGardens` uses the same city seed as the previous release for surrounding houses and traffic. The new trees have fixed colours. The flowers use a local seed and a 1024 × 512 texture sheet. The atlas contains spikes of six-pointed camas flowers, yellow Oregon sunshine, low white strawberry flowers, grasses, two types of climbing sprays and the bark and stone textures. Selected flowers also have raised petals on individual stalks. The planting follows the curves of the beds. Lanterns use the same baked light pools as the street. The turf contact map has a third strip at Marina Way for tree trunks, lamp bases and the edge of the beds.

The two outward faces of the garden guide and the map at the farm entrance share one opaque mesh and a 1024 × 1024 texture with 4× anisotropic filtering. A 16 px gap separates the 320 px garden panel from the 640 px trail illustration. Each board has a separate visibility box. When the road between them is in view and neither board is visible, the renderer skips the mesh. If only one is visible it draws just that range of the shared index buffer. It renders before the cutouts, so hidden flowers can fail the depth test. The flowers retain all eight 256 px tiles with trilinear filtering. The shader samples the two-metre city lighting map at the vertices and interpolates the tree shadows and lamp pools. Direct light still follows the sun and vehicle beams. Each short section keeps at least one spray per plant, adds stones and a second spray at medium range, then adds low tufts and folded flowers within about nine metres. The nearer lens determines the level of detail when the mirror and the main view overlap.

The bottom 48 rows hold cedar grain and stone courses. `guideFrame` maps the strip along the eight faces of each beveled shaft and base. The end faces sit inside caps or footings. The illustration and two columns on each side of the road share one index range. Only the painted area gets the full reading light. The kiosk roof pitches back toward the grass. The overhang, flashing and timber construction draw on [the Forest Service trailhead guide](https://www.fs.usda.gov/sites/default/files/fs_media/fs_document/CDT_trailhead_guidelines_0.pdf#page=100).

The trail kiosk faces the reader coming from the crossing. On the map, the arch is to the left, just as it is on the ground. The line samples `trailZ` at half-metre intervals to the hill bench. The hive and gate markers use their world coordinates. The chart follows [National Park Service wayside guidance](https://www.nps.gov/features/hfc/guidelines/) on orienting visitors in the landscape. The close-range text action requires the reader to face the panel. Turning to the path or the bench releases it.

`trailBeds` provides the masonry outlines, collision boxes and soil levels for both lantern planters. The same flower mesh continues under the map on the recessed grass. The tree trunks start 90 mm below street datum. Each new gate light has a metal backplate, cage, cover and warm lens in the existing rail batch. The farm material evaluates the spill on the timber in the gate's fixed coordinate frame. The city lighting map carries it across the sloped pavement.

The planting scheme draws on [Oregon State University Extension's guide to native garden plants](https://extension.oregonstate.edu/news/native-plants-offer-beauty-support-pollinators-thrive-pnw-gardens), [Benton Soil and Water Conservation District's sunny pollinator garden](https://www.bentonswcd.org/garden-plan-sunny-pollinator-garden) and the [USDA description of common camas](https://www.nrcs.usda.gov/plantmaterials/orpmcpg13212.pdf). All geometry and illustration are generated locally.

### Parked vehicles in the road view

The parked companion is a fixed assembly attached to a moving parent. The drive environment requests the grouped version from `buildParkedPlane`. At build time it transforms the visible opaque parts into the parent’s coordinates and uses `mergeParts` to combine compatible triangle lists. Each group shares its material, attributes, shadow flags, layer mask and rendering order. Glass still sorts separately. Parts with children, reflected transforms, partial draw ranges or animated geometry stay independent. The camera, position updates and 1.5 km visibility rule still apply to the parent. The original separate assembly and the interactive flight model use their existing paths.

### Orchard Farm utility tractor

The red and gray utility tractor is an original model. The [8N dimensions published by TractorData](https://tractordata.com/farm-tractors/000/2/2/223-ford-8n-dimensions.html) supply the 70 in wheelbase and a reference for the overall envelope. The [Ford Fordson Collectors Association](https://fordtractorcollectors.com/need-help/faqs/) describes the side distributor, steering linkage, paint and radius rods. The Alder name, instruments, casting shapes and lighting are interpretations.

The tractor sits on the flat strip between two planted drains. Its front points down local −X. `tractorSite.ts` supplies the same yaw, wheel centres and ground reference to the model, collision checks and gravel shader. Three rotated contact regions let a visitor approach a footboard without going through a rear wheel. The normal seat system keeps the return pose and the selected road vehicle. The elevated pan uses a per-seat eye height above the walking surface.

The two lenses, tail lens, badges and dashboard share an atlas. Their colours use a dynamic buffer because city setup compacts static colours before the first upload. Turning on the lamps updates the panel, lenses and a boolean in the existing soil material. Two spreading lobes illuminate the gravel. The reflected view direction controls the glint when wet. Tyre contact stays dark as cloud cover reduces the cast shadow.

### Walking around the Glasshouse

The room becomes eligible 136 m from the house so that a visitor can see in through the windows. Its two vanity mirrors share a reflector restricted to layer 12. The house keeps suite furnishings behind the observer available to that reflector. The outdoor scene can use the final walking camera even while the room is eligible. Finishing the deferred view with that camera lets the field batches test the actual eye distance before uploading their instances. The plants, pickable fruit and nearby canopy retain their original meshes.

### Orchard Farm entrance

The sash bars in `farmWalls.ts` share the depth of the pane they divide. The upper and lower sashes sit 53 mm apart. The exterior shader blends a sky and treeline tint with the view into the room. The inward face keeps its low opacity. The near and far models use the same six-over-six divisions.

The [National Park Service porch guide](https://www.nps.gov/orgs/1739/upload/preservation-brief-45-wood-porches.pdf) informed the beam, curved brackets and beadboard ceiling. The [guide to leaded glass](https://www.nps.gov/orgs/1739/upload/preservation-brief-33-stained-leaded-glass.pdf) informed the apple panel. Its original design uses one 960 × 1,090 RGBA texture. The glass and stops turn with the same hinge as the door collision. Only the nearest house uses that hinge. When it moves to a different plot, the ordinary divided door becomes visible in place of the apple panel.

The porch index starts with the Orchard chairs, continues through the shared building, then ends with the other farms' level garden path. Orchard takes the first two sections. Other farms take the last two. The chairs follow the proportions of a [low Adirondack chair](https://www.polywood.com/products/classic-adirondack-chair-ad4030). Both seats share one lantern switch per world. Its shader uses the lamp centre in house coordinates to light the table, woodwork and decking within the porch batch.

### Planting beside the farmhouse steps

`frontBeds` lays out both the low foliage and its ground shade. Moving the sprays into the raised soil keeps the random sequence for the vegetables behind the house intact. `hydrangeas` builds one group for each shrub in the existing cottage flower mesh. The paired leaves and rounded clusters follow [Oregon State's description of bigleaf hydrangeas](https://landscapeplants.oregonstate.edu/plants/hydrangea-macrophylla). Each of the sixty heads has nineteen individual four-sepal flowers. The middle and distant silhouettes rise to the same upper petal. The driver and mirror choose their own sets of visible groups.

`porchBorder` fits two staggered courses of split stone and a hooded lamp on either side of the stairs. They share the porch draw and mirror with the house. The glass, plant vertices, stone and ground use the same bulb locations in house coordinates. The dusk control drives the pair. The copper lip cuts the light above the glass and the wet stone picks up a view-dependent highlight.

### Lawn below the veranda

The yard plan in `farmSoil.ts` spans 128 × 112 metres at eight texels per metre. Its planter footprint now ends at the outer face of the retaining wall. `lawn.ts` shades the existing terrain with a second scale of detail, a seamless 1.44 m tile of bent blades and broken bark. The two layers occupy the red and green channels of one 512 × 512 texture. The shader measures the footprint of a pixel on the field before branching, uses the same gradients through the garden and fades the fine detail as the footprint expands. The original yard colour, shade and visible gravel continue under the approach from the car.

[University of Minnesota mowing guidance](https://extension.umn.edu/garden-and-home/yard-and-garden/lawns-and-landscapes-in-minnesota/mowing-practices-for-healthy-lawns) informed the cut height. Longer shoots remain under the pickets and along the wall. Small clusters of [white clover](https://extension.umn.edu/weeds/dutch-white-clover) break up those edges. Sixteen short strips share the flower mesh, so the porch, the windscreen and the mirrors can select their own visible triangles without another layer of ground geometry.

### Orchard Farm cider stand

The counter uses one local frame for the awning, end trusses, copper shades, barrel and crates. `standJoinery` supplies the positions of the end panels, enamel badges and bulbs. `standSigns` puts all eight faces on one 1,536 × 768 sheet. The same farm shader that shades the oak staves lights the side panels. The sides use the counter's existing collision footprint.

Each tray holds five rows of eight apples. `appleTrays` rotates the slats and fruit about the same axis. The lowest vertex of each scaled apple touches its slat. The small and large mesh share instance transforms, tints, variety flags and a two-part skin texture. The stand switches to full fruit near 6 m and drops the fruit draw beyond 94 m. A single slot lifts out of its row. When it clears the lip, the last visible instance takes that buffer slot without moving on the tray. The basket keeps the variety, size and tint. Apples from the picking row still use the original red skin.

The [Penn State farm market guide](https://extension.psu.edu/developing-a-roadside-farm-market) informed the signs and displays. The colour references were [Apple University on Orin](https://www.ringodaigaku.com/english/hinsyu/hinsyu_ourin.html) and the [Canadian Food Inspection Agency on Honeycrisp](https://active.inspection.gc.ca/english/plaveg/pbrpov/cropreport/app/app00000085e.shtml).

### Picnic ground and cut flowers

`picnicVerge` follows the bend from the last paving stone to the first picking aisle. It reads the lawn and bark texture with the ground's screen derivatives and uses the foot traffic and gravel masks already cut into the soil. The first tree strip keeps its own mulch. The planting pattern follows [Washington State University's description of mown orchard alleys](https://treefruit.wsu.edu/weed-control/weed-biology/). Long leaves and dry litter sit away from the worn approaches to the two benches. These patches use the apple rows' existing geometry, lighting and camera ranges. A single falloff function relates the blades and soil to the four lamps at the tips of the parasol.

`tableSunflowers` fits the folded rays, seed discs and leaves to the existing stems. See [NC State Extension on Helianthus](https://plants.ces.ncsu.edu/plants/helianthus/common-name/sunflower/). The jug bands, cloth weave and woven border use the table's local coordinates so the weave follows the cloth over the edge. Fine stripes fade as they approach the size of a pixel.

### Sierra wheel hardware

In the active Sierra the hub carrier holds the rotating wheel and the fixed caliper. Only the front carriers steer. Each rim, rotor and hub shares its finish with the matching spokes, lugs or caps on that wheel. `assemble` applies the local transforms once per finish. The tread uses its existing instances. The casing and four sidewall rings keep separate meshes because their material switches to 22% opacity when the powertrain opens. See the Three.js guides to [transparency](https://threejs.org/manual/pages/transparency.html) and [merging geometry](https://threejs.org/manual/pages/optimize-lots-of-objects.html). The wheel itself remains a single target for suspension travel, annotation and differential speed.

### Port Alder 18/36 and remote stand W1

`aircraft/flight.ts` keeps the 36 threshold at X = 60 and the 18 threshold at X = −1,680. Between thresholds the white edges are at ±30 m and jet wheels can use paved shoulders to ±37.5 m. The visitor spawn and walking exit use the same car park in `city/plan.ts`.

The south stopway ends at X = 120 and the north at X = −1,728. Each is 60 m wide. The three pavement rectangles share a mesh, one 8,192 × 512 texture, the wet shader and matching openings in the field. The yellow chevrons use the 15 m spacing in [FAA AC 150/5340-1M, Fig. A-9](https://www.faa.gov/documentLibrary/media/Advisory_Circular/150-5340-1M-Chg-1-Airport-Markings.pdf#page=127). The flush red edges and end rows face the roll direction as in [Aerodrome Standards §5.3.14](https://www.icao.int/safety/fsix/Library/Manual%20Aerodrome%20Stds.pdf#page=98). The two green thresholds, approach guidance and centreline light stations stay fixed.

`onRunwaySurface` covers the continuous 60 m strip for rolling friction. The 738 tests each wheel group and the A380 tests contacting axles for the stopway advisory and voluntary tow. Planned taxi clearance uses `taxiPavement`, which excludes the stopways. The Skyhawk still reports an off-runway touchdown there. The city circuit checks both pads for ground incursions, leaving the roads beyond clear.

`aircraft/alderStand.ts` supplies the flared pavement outline, paint and both paths on D. The taxiway is 30 m wide with a 20 m shoulder on each side. The main gear follows a 46 m quarter circle onto the 128 m apron. The outboard engine sweeps closest to the pavement edge near the back of its cowl. `widebody/alderTaxi.ts` blends the pilot's lateral and heading errors into that path and checks stopping and turning room before accepting. The stop uses the 30.03 m from the main gear pivot to the nose axle. The common flight controls can release inbound guidance and resume it from a compatible pose.

The wider stand, tapered edges and taxiway shoulders add 2,590 m² of pavement. The 8 m service lanes start 52 m either side of the centreline, beyond the 39.875 m half-span. The four light masts use the city's collision grid. Their light on the apron uses the existing wet surface shader and the runway lighting schedule. Taxi lights and the two runway lead lines follow the same pair of arcs as the main trucks.

At W1 the pilot must be stopped on the mark with the parking brake set, thrust idle and reversers stowed. Preparing runway 18 keeps the same `Circuit`, engines, brake temperatures, airframe and clock. After shutdown the simulator sets the selected 20 t dispatch load. The tug couples at the nose axle, pushes back at up to 2 m/s and stops with the tail 3 m short of the holding bar. The pilot checks the runway and commands entry. The mirrored arc ends at X = −1,546 m on heading 180°. The tractor continues straight for another 74 m to X = −1,620 m, leaving 22.27 m from the tail to the threshold. The inbound taxi still stops at the original W1 station. The outbound route, flight plan and full panel use the release point on the extension of the same curve. After disconnecting, the tractor drives forward to the 12 m bend and returns along D to its box. The return time scales with path length to keep peak ground speed below 6.6 m/s. Once clear, the four-engine start sequence and extension to flaps 2 lead back to manual control with the brake on.

The separate wheel, engine and wingtip sweeps follow the planning approach in the [Airbus A380 airport planning manual, §4-3-0](https://www.airbus.com/sites/g/files/jlcbta136/files/2021-11/Airbus-Aircraft-AC-A380.pdf#page=143). The hold follows the stop before runway entry in [FAA AC 00-65, p. 7](https://www.faa.gov/documentLibrary/media/Advisory_Circular/AC%2000-65.pdf#page=7). The simulated tow uses a fixed path and a pilot confirmation.

Scale references include the [Airbus A380 aircraft characteristics for airport planning](https://mediaassets.airbus.com/pm_38_947_947448-2ahmdopq8d.pdf?fileName=airbus-commercial-aircraft-ac-a380-dec-2026.pdf#page=34) and [FAA AC 150/5340-1M, table 2-2](https://www.faa.gov/documentLibrary/media/Advisory_Circular/150-5340-1M-Chg-1-Airport-Markings.pdf#page=45) for 16 threshold stripes on a 200 ft class runway. The simulated runway length and turn fit the existing city grid. Actual aircraft performance limits and airport certification are outside this model.

### Travel lanes between Harbor Drive and Airport Road

`plan.ts` selects the downtown sections of Depot Road, Central Avenue, Exchange Street, Terminal Road and Alder Boulevard from the waterfront. Northbank Drive and Riverwalk Drive start at the first bridge, Ferry Boulevard. All seven wider sections end at Airport Road. Each 16 m cross section has two 3.35 m lanes each way with centres at ±1.85 m and ±5.20 m. Each side has 1.125 m left for the verge and drainage. The [NACTO lane width guidance](https://nacto.org/publication/urban-street-design-guide/street-design-elements/lane-width/) discusses urban lane widths and truck clearance. The 3 m white stripes and 9 m gaps follow the broken-line ratio in the [FHWA MUTCD 11th edition, Part 3](https://mutcd.fhwa.dot.gov/pdfs/11th_Edition/mutcd11thedition.pdf#page=578).

A route edge still represents a direction on a single block. Its optional outer lane shares the signal, pedestrian crossing and street name. `travelLanes.ts` carries the entry lane into the next block. Traffic holds its lane through a junction, enters an inside lane after a left turn and keeps to the curb on a right. A necessary lane change starts 18 m from the last intersection centre, takes 38 m and ends parallel to the next queue. Vehicle headings, turn indicators, wheel travel and steering follow this transition. `mobility.ts` distinguishes the two queues and accounts for the shared space while changing. The existing six-float flight handoff uses bit 21 for the entry lane.

At Ferry Boulevard the two through lanes narrow to one in the direction of Harbor Drive. `assignedTrack` leaves the choice open on a through movement only when both lanes continue. Otherwise it returns the required lane centre. Traffic and riders use that result for the early lane change. A booked cab reserves both queues during the merge. The map adds a point in the inside lane before the intersection.

When both lanes send vehicles straight into the same block, the second driver reserves room to merge before entering the intersection. `mobility.ts` keeps that gap as the faster driver crosses. If the first vehicle enters the next block during the same simulation step, the distance includes the remaining intersection path. A stopped vehicle still waiting for permission in the other lane leaves the through lane free.

The fourth component of the pavement approach attribute holds the number of travel lanes on the block. `architecture/streetPaint.ts` uses it for parking guides, white lanes, tyre paths, reflective edges, the stop bar and both STOP words. At T junctions each lane has its own turn arrow. Crosswalk length and signal timing stay unchanged because all four lanes fit inside the existing curbs.

`curbLaneEnds` checks the straight exit for a single receiving lane. The two approaches to Ferry Boulevard have signals. The two approaches to Airport Road have stop signs. All four use two right arrows, the ONLY word sampled from the existing left-turn pocket texture and a wide dotted line on the approach side. The stop-controlled approaches also keep both STOP words. Each reflective RIGHT LANE MUST TURN RIGHT sign sits 62 m before the intersection centre, on the right of the mandatory turn lane. See [MUTCD lane lines](https://mutcd.fhwa.dot.gov/pdfs/11th_Editionr1/part3r1.pdf#page=24), [lane-use arrows](https://mutcd.fhwa.dot.gov/pdfs/11th_Edition/mutcd11thedition.pdf#page=618) and [R3-7 movement signs](https://mutcd.fhwa.dot.gov/pdfs/11th_Edition/Chapter2b.pdf#page=29).

`streetNames.currentStreet` checks each physical road segment against the car's position. At an intersection the absolute heading selects the matching axis. The dashboard and close map use the same reading, with district fallback away from the road. Guidance, ferry and walking views retain their own labels. The vehicle access lane continues beyond the traffic graph at Terminal Road, so the approach to the gate has both STOP words and no compulsory turn arrows.

## Airfield visitor parking

The public lane graph ends at `airfieldJunction`. The driving destination **Airfield** accepts any incoming edge at that junction. The taxi destination **Airfield gate** keeps its stand on Airport Road. Cars leaving the lot choose a route through one of the three public exits before reversing. The first lane stays fixed through the manoeuvre, so rotating in the aisle cannot send the displayed route through a fence.

`aviation/visitorDrive.ts` supplies the private leg to the street planner, dashboard and map. Bay arrival uses the vehicle centre offset, the extents of the rotated body on both axes and absolute speed. Keep updating the final leg while the vehicle stops, even when its position changes by less than the street planner's movement threshold.

`roadSurface.ts` fills the 30 m between the intersection patch and the apron in the existing road draw. The private arm has a stop line, a crossing, two-way paint and no parking tees. `aviation/visitorEntrance.ts` draws the rest of the approach directly into the apron texture and batches the five signs into one reflective mesh. The two 3.4 × 7.1 m bays share their dimensions with guidance. The sidewalks use the same pavement height survey as the rest of the city.

The stop line leaves a clear 1.3 m from its leading edge to the crosswalk. The [FHWA marking guidance](https://mutcd.fhwa.dot.gov/pdfs/11th_Edition/mutcd11theditionhl.pdf#page=613) recommends at least four feet. The red boundary is a local warning for players. The white service markings and aircraft markings have different roles in the [FAA guide to ground vehicle operations](https://www.faa.gov/airports/runway_safety/publications/FAA-Guide-Ground-Vehicle-Operations.pdf).

## Airport Road

The public road graph carries the outer lane on every block along `airportAxis` between Northpoint Road and Southport Road. Each half of the existing 16 m pavement has lane centres 1.85 and 5.20 m from the axis and a white edge 6.875 m out. The [NACTO lane width guide](https://nacto.org/publication/urban-street-design-guide/street-design-elements/lane-width/) gives a reference for the 3.35 m lanes on this bus and truck route and the 2.325 m parking width.

`airportBays.ts` describes nine curb openings. Four each serve a visitor space and a taxi stand, two serve the airfield taxi stands and three hold the parked cars near Terminal Road. The 1.2 m extension to the road and the cut into the footpath use the same intervals as the ground height survey and the street name lookup. At the bays the remaining city sidewalk is 1.30 m wide. On the airfield side the path extends 0.40 m farther back to keep 1.40 m. The [US Access Board pedestrian route guidance](https://www.access-board.gov/prowag/complete.html#r302-pedestrian-access-routes) gives 1.22 m as a clear width reference. These dimensions describe the simulation.

The two visitor rows per destination use the same approach, arrival test and parking signs as the other signed curbs. The outer lane leads to the stall centre 8.0375 m from the axis. Each bay is 8.5 m long. The approach begins 19 m before the centre and the parking sign stands 2 m farther upstream so a pickup's front corner can clear it. Taxis stop 14 m past the visitor centre. The walk transition checks the full recessed curb before searching nearby block edges, including the gap between the stall and the stand. This keeps pickup and route selection on the parked side of the street.

An assigned cab moves to the outer lane before pulling in. On departure the planner excludes an immediate left across the next lane. Where the itinerary confirms the cab will stay in its lane on the next block, `receivingLeader` scans the queue from the rear for a vehicle in that lane. A vehicle changing lanes occupies both until its tail clears the taper. Ordinary traffic draws the following turn only when it crosses the junction and keeps the conservative gap.

A driver at a side stop can share an intersection with a vehicle going straight on the opposite half of the avenue. The reservation checks the reverse edge and the through exit in both arrival orders. The [Oregon Driver Manual on turns and intersections](https://www.oregon.gov/odot/dmv/pages/online_manual/study-section_2.aspx) informs the turn into the nearest lane. The stop, yield to the near stream, occupied crossings and space beyond the junction remain independent checks.
