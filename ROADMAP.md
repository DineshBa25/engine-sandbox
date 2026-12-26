# Engine Sandbox roadmap

Start each checkpoint with the open defects and the latest measured results. Keep the existing mechanical models, inspection views and shared Port Alder world intact.

## P0 · Reliable entry and input

- [x] Restore Linux clean install, test discovery and production build.
- [x] Share common test code on disk, isolate simultaneous test runs and verify exact timing for traffic messages.
- [x] Exercise every simulator at 320 × 568 and 568 × 320. Fix inaccessible primary actions, obstruction of the stage and stuck inputs first.
- [x] Check WebGL startup failures and lost contexts. Give the player a way back into the simulator.
- [x] Keep manual jet entry, Skyhawk controls and driving available when Web Audio fails. Give both aircraft a retry action.
- [x] Let drivers start and stop the engine without lifting a pedal. Check the compact ignition, expanded instrument strip and accelerator lockout after shutdown.
- [x] Keep a finger on the brake through Tab and arrow keys. Suppress repeated throttle keys after stopping the engine, and test a fresh press.
- [x] Release latched gas and reject old accelerator movements after Stop engine. Keep steering and braking active and require a new command for power.
- [x] Brake automatically while reading the road map or changing driving controls. Discard held commands and require new input after closing.
- [x] Restore the full-size Port Alder chart in Drive. Verify category controls and destination selection after scrolling on short screens.
- [x] Keep the car above the shifter, signals and horn in the default chase view. Check the small layouts with larger controls, manual shifting and a seat change.
- [x] Make gear changes register while braking or holding the clutch. Keep steering live while using indicators, the horn and the compact camera switch.
- [x] Preserve steering, pedals, signals and transmission controls when closing the vehicle toolbar. Check held gestures and the space above the map.
- [x] Use spare landscape width for turn signals and manual shifts. Keep both pads and the chosen distance from the edges intact.
- [x] Enlarge portrait gear and signal buttons on automatic and manual vehicles. Keep the clutch, gear display and steering clear and distinguish the two button groups.
- [x] Enlarge manual shifts in Road view, keep pedal and wheel space and check turns and shifts with other controls held.
- [x] Give vehicles with only R, N and D two rows for signals and gears on short screens. Preserve pedal width, steering, both hand preferences and edge settings.
- [x] Share the space below the signals with the shifter on short screens. Widen the individual gear buttons without reducing the brake or accelerator area.
- [x] Keep the steering wheel, clutch, shifter, pedals and signals reachable in short landscape layouts with either hand preference and control size.
- [x] Fit Skyhawk controls below the runway and separate jet pedals from route buttons on short phones. Check both yoke positions, the hangars and compact gamepad mode.
- [x] Keep the parked jet’s fin and wheels clear of both rows of tools. Check manual zoom, rotation and returning from inspection on both aircraft.
- [x] Keep the Skyhawk in view across phone and tablet size changes. Check the parking brake on the expanded panel with standard and large targets.
- [x] Make Skyhawk hangar controls collapsible on short phones. Keep throttle steady as RPM rises and reveal the yoke when tilt or a gamepad is enabled.
- [x] Frame the Skyhawk between the hangar controls in Orbit and Side. Keep manual zoom through rotation and clear the adjustment in the cockpit and engine views.
- [x] Fit the Skyhawk on a 320 × 480 screen without scrolling. Keep the Map and Open cowling actions separate and leave space for jet route buttons on tall tablets.
- [x] Keep Back in control during the first city draw and a delayed click. Exercise a held finger, a cancelled touch and an immediate return.
- [x] Split the longest measured Glasshouse balcony step and reuse rose geometry. Compare every mesh and obstacle and leave during construction.
- [x] Allow Back while painting the airfield. Compare every grass and runway pixel and the mountain geometry with the previous city.
- [x] Yield between groups of hotel fittings. Reuse repeated parts and compare the meshes, transforms and colors of all four lobbies.
- [x] Reuse identical lobby and suite artwork within each city. Compare the canvas pixels, UVs, transforms and texture settings for every placement.
- [x] Defer painting the 16 levels hidden by the parking facades. Compare the first frame on arrival, partway through the approach and after preparation, including occupied bays.
- [x] Show the first visit to Port Alder loading in each simulator, cancel on immediate exit and offer recovery after a failed build.
- [x] Read vertical speed and altitude on the same small-screen instrument strip. Check both manual approaches, long values, edges and the center of the runway.
- [x] Adjust Skyhawk mixture from Flight view with the yoke and rudder held. Show fuel flow and RPM and verify the throttle and mixture tracks stay visible.
- [x] Recover from Skyhawk mixture cutoff in the hangar and both flight panels. Preserve the existing throttle, brake and separate ignition command.
- [x] Let the pilot pause and resume the Skyhawk from the flight header or with Space. Keep camera access and discard held commands when flight pauses.
- [x] Warn before a gear-up landing and show actual gear travel on both jet panels. Verify the alert order, re-extension, approach failure and retry.
- [x] Keep the failed landing and Try again in view while changing cameras or pressing Space. Stop repeated scene draws until the view changes or the next attempt begins.
- [x] Lock jet thrust, parking brake, switches and guidance during pause. Allow camera changes, Resume and explicit route changes.
- [x] Pause the Skyhawk while its map covers the flight view. Clear held commands and verify returning to the flight or choosing a new destination.
- [x] Put 738 engine gauges behind a single button on short phones while retaining both switches and the thrust lever. Test the full readings down to 320 × 320.
- [x] Start both aircraft with a second contact while holding the wheel brake. Check the compact controls, Full panel, Skyhawk shutdown and 738 start conditions.
- [x] Show both 738 core speeds during starter rotation and both fan speeds after light-off. Keep the view clear and return to Release park at idle.
- [x] Preserve the engine switches when starting a manual jet flight from the hangar. Verify stopped, starting and idle engines on the runway with touch input.
- [x] Preserve the selected vehicle paint when switching to flight and back.
- [x] Stop the vehicle while the engineering drawer covers the driving controls. Keep the road in view and allow deliberate pedal input. Verify closure, steering recovery and reverse.
- [x] Reuse the parked studio image after the car, effects and camera settle. Measure WebGL activity, compare the pixels and check that the scene updates as soon as controls move.
- [x] Switch inspection modes, page through readings and enter Drive while holding the studio controls. Check release and drag cancellation.
- [x] Give studio transmission buttons at least 44 × 44 CSS pixels and verify simultaneous clutch and shift input in the Integra and Miata.
- [x] Keep the five manual cars clear of the studio shifter. Check the projected body at four camera presets, then verify gear changes, hiding tools and entering the city.
- [x] Give the live model and open studio controls separate space on small screens. Check full pedal travel, advanced settings and restoring the closed view.
- [x] Give the engineering panel progressive throttle and brake controls. Preserve pressure when another finger lifts, clear inputs on interruption and keep the main driving brake holds in effect.
- [x] Keep an idling or moving car braked when the browser loses focus. Verify the hold with panels open and after the page returns.
- [x] Protect live sessions against accidental taps on the current simulator and recover from denied full screen requests.
- [x] Keep arrow key changes on focused flight sliders. Protect jet guidance when adjusting volume and leave Space available for active flights.
- [x] Cancel pending button presses on phone rotation. Check Reverse, Skyhawk ignition and 738 parking, and keep deliberate taps through small toolbar changes.
- [x] Cancel walking and looking during rotation and aircraft selection. Check the map and aircraft chooser independently and verify a fresh press can resume walking.
- [x] Stop on foot when the city map opens. Clear movement and looking gestures, block walk and return shortcuts behind the map and require a new press to move again.
- [x] Accept Walk with the brake held. Keep the street visible when the header appears or disappears, clear old contacts and block exit at driving speed.
- [x] Open the map and driving controls while holding a pedal. Retain steering through Vehicle tools and Road view. Clear old rudder and throttle input when the Skyhawk map opens.
- [x] Open and close the aircraft selector with the yoke and rudder or a pedal held. Release the old contacts without reapplying power or deflecting the yoke.
- [x] Pause the current flight or apply the brakes when opening the aircraft selector. Close it without losing a manual pause or restarting a pedal.
- [x] Keep both aircraft at their last position during browser interruptions. Preserve intentional pauses and reset elapsed time on return.

## P1 · Touch controls

- [x] Replace four driving buttons with proportional steering and separate gas and brake levers. Support simultaneous fingers, release on interruption, configurable pedal return, left-hand layouts and saved preferences.
- [x] Give both flight decks a common, adjustable two-axis control, proportional rudder and wheel brakes, and reachable engine controls. Test takeoff, landing and shutdown.
- [x] Add session-only motion steering and flight with calibration, response tuning, touch takeover and recentering. Check denied and missing sensors, screen rotation and signal loss in browser emulation.
- [x] Add a standard gamepad mapping for driving and manual flight. Check disconnection, focus changes, touch priority, neutral activation and guided flight safety in emulation.
- [x] Go directly to available settings in the three simulators and vehicle tuning. Check short dialogs, opening the picker by touch and keyboard, and switching between mouse and touch layouts.
- [x] Add a saved compact gamepad layout and an immediate return to touch. Check reachability, panel height and controller loss.
- [x] Honor fine thrust in the 738 hangar and engine cutaway. Keep the five workshop actions and seven stages accessible on a small touchscreen.
- [x] Include ignition, gear, spoiler, reverse and parking actions in Larger flight controls. Check target edges, simultaneous braking and the clear view in both aircraft.
- [x] Extend the direct power control to 44 CSS pixels tall with Larger flight controls. Test both edges with yoke and rudder held and a fourth finger on camera selection.
- [x] Cancel active flight lever drags on tab changes without altering the pilot’s last setting. Exercise real focus changes with touch and mouse input.
- [x] Keep direct thrust, throttle, mixture and trim at the last setting when rotating during a drag. Verify fresh touch, focus and keyboard steps after the turn.
- [x] Let pilots adjust the flight power, mixture and pitch trim levers from the existing setting. Preserve direct slider control by default and test simultaneous yoke input with either contact order.
- [x] Offer a full-screen rear camera in Driver view. Restore the previous look and zoom after manual and automatic shifts. Check braking and camera switches at phone sizes.
- [x] Pinch to zoom without turning the driver’s head, drag to look around and double-tap to reset. Check all three seat cameras and simultaneous steering.
- [x] Tune the touch rudder dead zone and sensitivity independently from the yoke. Check neutral release, full travel, storage, resets and both aircraft panels.
- [x] Keep the wheels straight when a pilot holds neutral rudder with the yoke banked. Let pilots center the rudder at first touch independently of the yoke in both aircraft.
- [x] Cancel captured steering, pedals and flight axes on rotation. Test stale movement and new contacts, including pedals configured to stay down after release.
- [x] Add optional steering and yoke centering at first touch. Check both ends of the available travel, simultaneous pedals and interruption.
- [x] Make steering response, wheel return, throttle and brake tuning accessible from the driving controls. Save adjustments separately for each vehicle and synchronize the engineering panel.
- [x] Offer vibration for touch stops and centering where supported. Check opt-in, denial, missing browser support and reset with simulated input.
- [x] Share an optional larger control size between the Skyhawk and jet. Keep either yoke position and the central camera controls reachable.
- [x] Offer a saved two-axis driving joystick with independent steering and pedal takeover, including manual shifting in both hand layouts.
- [x] Open the shared Port Alder chart from either 738 panel. Zoom to the aircraft, keep a manually paused flight still and visit the ridge, harbor, airfield and guided final.
- [x] Offer a repeatable short final in the Skyhawk map and verify a touch-only flare, landing, stop and shutdown.
- [x] Verify two-finger driving in both contact orders and indicate when a pedal has taken control of acceleration.
- [x] Add progressive clutch travel to the manual cars and check simultaneous steering, throttle and gear selection.
- [x] Save the distance of the steering wheel, joystick and pedals from the screen edges. Preserve the shifter, signal buttons and pedal travel in either hand layout.
- [x] Offer translucent backgrounds behind touch controls in driving and Flight view. Keep the labels, moving indicators and flight warnings legible. Test multi-touch and Reset defaults.
- [x] Give drivers the option to hide tools while retaining speed, gear, ignition, the wheel or joystick, shifter and pedals. Check returning without losing input.
- [x] Uncover the Skyhawk engine, preserve the full deck behind Controls and check the projected cylinder badges against the model on small screens.
- [x] Operate the engine switches, inspect both engines and launch from the hangar with a finger on the power lever. Verify the 738 retains a stopped engine on the runway.
- [x] Select tools, settings and destinations in both flight menus with the yoke and rudder held. Check drag cancellation and a single action per tap.
- [x] Restore tools and pause either aircraft while holding the yoke and rudder. Keep flight inputs when tools return and clear them on pause.
- [x] Let pilots hide menus and camera tools while retaining the flight controls and instruments. Verify saved settings, live yoke gestures, both hangars and simulated safe areas.
- [x] Set roll and pitch travel separately for motion flight. Center either axis independently and keep the other input live. Migrate saved tilt preferences.
- [x] Let Skyhawk pilots move controls in from the screen edge. Keep the chosen hand on the yoke in both flight layouts and test the throttle with the yoke and rudder held.
- [x] Add a saved edge margin for the jet. Limit it around camera controls and protect simultaneous yoke and rudder input.
- [x] Make flight fill the screen. Keep the horizon clear in both cockpits with simultaneous yoke and rudder input, including 400 × 320 and 320 × 480.
- [x] Add a Nose camera to each aircraft with an unobstructed forward view. Support touch look, zoom and double-tap reset.
- [x] Restore the 738 side view of the ground from the captain’s seat. Check both side windows at the runway and in flight without moving the pilot or changing the forward lens.
- [x] Adjust the forward cockpit lens for wide flight decks. Keep the level horizon steady, verify the WebGL projection and preserve free look and inspection presets.
- [x] Remember Auto, Nose, Cockpit or Chase for manual runway starts across the two aircraft.
- [x] Detect a third finger on the flaps and trim controls while holding the yoke and rudder. Keep brake pressure through the 738 rollout and verify the expanded flight controls.
- [x] Operate flaps and pitch trim from the compact instruments on each aircraft. Keep the horizon clear and the primary controls active.
- [x] Give both Skyhawk layouts the same flare height. Show the manual 738 flare cue and touchdown rate in both panels and retain access to the wheel brake, spoilers and reverse.
- [x] Offer optional 738 flare help with an immediate manual override. Verify the approach, idle thrust, touchdown rate, braking and reset with touch.
- [x] Keep the runway clear when changing cameras, looking around the cockpit or choosing a 738 seat. Check the controls with two fingers already on the flight pads.
- [x] Fly the Skyhawk short final, flare, brake, park and shut down from the compact flight controls. Remove the rotation prompt on rollout in both aircraft.
- [x] Prevent a press on Gear from activating reverse after touchdown or a press on Rev from applying Park below 3 kt. Test one and two contacts and fresh actions after both changes.
- [x] Keep spoilers, reverse, wheel brakes and parking within reach on the jet landing roll. Preserve the Nose camera on manual takeover.
- [x] Keep both aircraft clear of the large touch controls in Chase. Check the wingtips and tail through ordinary bank angles and after rotating the phone.
- [x] Open the camera picker and change views with the yoke and rudder held. Check cockpit glances against the WebGL camera, including the return to Forward.
- [x] Retain the compact flight view, yoke and quick adjustments when hiding the menu and camera tools.
- Check compact controls and thumb reach on real phones.
- [x] Test the primary controls, settings and Show controls with simulated cutouts, home indicators and orientation changes.
- [x] Keep the Skyhawk fuel quantity and rate in view. Show both jet engines’ fan speed, core speed, temperature, fuel flow and thrust on short phones.
- [x] Show all seven jet flight readings on narrow screens. Verify long values, live flight and stable instrument positions without increasing console height.
- [x] Show the direction of travel in Neutral and when rolling against the selected gear. Refresh gear changes without waiting for the next speed sample.
- [x] Show live RPM next to speed and gear below 460 px. Check a manual shift, a held pedal, rear view, the parking brake and rolling direction at 320 px.
- [x] Keep whole drivetrain readings and the manual selector usable on short phones. Verify touch paging, swiping and restoring the instrument strip.
- Verify on physical iOS and Android devices. Include device rotation, notches, edge gestures and interrupted input.

## P2 · Product and performance

- [x] Show the two aircraft with model previews and the current selection. Load the pictures only when needed.
- [x] From the city, start either aircraft in Chase over Port Alder. From the studio, go to the chosen hangar.
- [x] Offer a closer chart around the current position. Verify centering on the car, the pedestrian, the Skyhawk and Ridge Highway, and restore the overview after closing.
- [x] Fit the full street map in the initial view on a short screen. Use the usable width for the two-column layout and keep the destinations reachable after scrolling.
- [x] Offer both aircraft on the Port Alder driving map, with the option to keep the map open in a separate tab.
- [x] Clear the camera and seat rows in Full panel on short screens for both aircraft. Keep the touch pads stationary when the camera selector opens.
- [x] Group Skyhawk and Alder Air under Aircraft. Share a compact menu, camera selector, instrument strip and flight controls. Keep Full panel available.
- [x] Keep the simulator panel toggle clear of conversations while walking. Verify access to nearby actions, walking, map, panels and return to car in short and narrow views.
- [x] Tilt the chase camera with the road in both directions and preserve the driver's chosen zoom. Check the road against the speed display on Ridge Highway.
- [x] Keep the street clear with both transmissions. Use a small road overlay by default and put the complete engineering tools one tap away. Verify held pedals and route directions.
- [x] Reuse petals, flower centers, lake shore and campsite shapes during construction. Check all expanded triangle positions, normals and colors against the previous city.
- [x] Compute the exact box around each scenery tile from the packed transforms. Compare every tile against Three and repeat fixed street views at eight sizes.
- [x] Reduce peak memory during scenery construction and verify instance data against the original.
- [x] Skip hidden city transforms and exercise repeated visits from the studio and both hangars.
- [x] Reduce retained geometry memory while preserving painted triangle data, lamp updates and room visibility.
- [x] Reuse flat mesh templates safely and avoid copying parts created exclusively for one model.
- [x] Skip stationary 3D redraws under flight dialogs. Redraw on resize, quality, camera and lighting changes, then resume on the first active frame.
- Profile cold and warm entry, frame intervals, draw calls, geometry and memory over repeated scene changes. Target 60 fps on capable hardware and stable 30 fps on lower-powered phones.
- [x] Adapt city resolution to sustained frame intervals. Share Auto, Performance and High across all three simulators.
- [x] Skip idle frames during jet pause. Respond to orbit, cockpit look, position changes, lighting, weather and graphics resets.
- [x] Limit repeated redraws behind flight settings, the Skyhawk chart and the jet guide. Keep quality changes and the first frame back responsive.
- [x] Reduce camera and mirror redraws while stopped under the road map or driving settings. Check that the drivetrain, city and contact handling still run.
- [x] Share matching static positions and packed normals independently. Check animated parts and lamp colors, the complete city mesh, street pixels and retained storage across three driving visits.
- [x] Reuse matching static triangle lists during city construction. Check complete geometry, street frames, room visibility and storage over three visits.
- [x] Reduce the memory used by city normals and paint. Check geometry, quantization error, rendered lighting and retained storage after three visits in each simulator.
- [x] Reuse painted box corners, normals and triangle order during city construction. Compare CPU time and the complete expanded city geometry.
- [x] Split rock, tree and aquatic plant construction at Lake Alder into smaller steps. Check cancellation, the shape and color of both banks and the cost of each step.
- [x] Yield during the first build of detailed lobbies, the pool deck, sky lounge and Lake Alder. Check the geometry, cancellation and time spent in each piece.
- [x] Split the city build at district, garage, terrain, fleet and lighting boundaries. Check progress, mid-build cancellation, geometry and warm return in all three simulators.
- [x] Give the first city visit a shared full-screen preview, a single exit and no active touch controls behind it. Test the transition to the road and both cockpits.
- [x] Defer Port Alder downloads until driving or flying. Test slow connections, leaving before the response, re-entry and recovery from a failed request.
- [x] Prepare visible materials and textures ahead of the first draw. Test a held touch across closely spaced callbacks, cancel the upload and return to a completed city.
- [x] Write mixed painted city mesh attributes once. Check shared models, winding and street captures.
- [x] Batch consecutive painted boxes and check the whole city mesh, street images, aircraft and a large mixed geometry fixture.
- Profile district loading and asset disposal before changing scene detail.

## P3–P5 · Simulation, city and art

- [x] Preserve all four glide path signals at the 738’s final approach distance. Verify the colors on both reciprocal approaches by day and by night and compare the city view.
- [x] Check the four glide path lights for Runways 18 and 36 at three approach angles in daylight and darkness.
- [x] Keep the wheels turning when engaging Drive or Reverse against a slow coast. Check both directions, all vehicle models and the existing shift lockout.
- [x] Let a stopped car in Neutral roll downhill regardless of the last gear. Check wheel speed, braking, shifter lockout and downhill movement on Ridge Highway.
- [x] Prevent wheel motion during the first city load and allow an automatic to roll against the selected gear after entry, including during engine start.
- [x] Check rear parking grip in both orientations on the same wet slope. Warn of a slide at low speed. Compare flat stops on dry pavement, wet pavement and wet dirt.
- [x] Park a stopped car with a second touch. Test both directions on a hill, both transmissions, grip limits and a held accelerator during release.
- [x] Let gravity overcome automatic creep on a steep hill. Preserve the selected gear and reverse shaft rotation during rollback. Verify uphill acceleration in Drive and Reverse.
- [x] Let the disengaged manual car roll downhill, then drive uphill in first or reverse. Check brake hold, shaft rotation and shifts during rollback.
- Compare vehicle acceleration, braking, incline starts and tire contact across drivetrains. Test wind, ground effect, engine response, approach guidance and touchdown handling.
- Improve routes and cross-mode activity in Port Alder. Prioritize safe road joins and terrain contact, then destinations, airport operations and estate exploration.
- Review materials, architecture, cockpit lighting and weather in motion. Preserve detailed models and verify asset rights.

## Checkpoint verification

Run `npm ci` on a clean install, `npm test` and `npm run build`. Serve the generated multi-page site, test relevant gameplay and transitions, and inspect screenshots on narrow and standard portrait, landscape, tablet and desktop. Log browser errors, hardware limitations and measurements in the project records. Revisit earlier priorities when a regression appears.
