# Known issues and outstanding checks

- On a short phone in landscape, you may need to scroll the map to reach time and weather. Scroll back to the top to see the whole chart. On narrow screens the chart lives under **All**. The compact overview still has closely spaced bus and station markers. Use the magnifier near your position.

- Narrow driving views use icons for the tools, map, camera and ignition. They retain accessible names. Walking uses 44 px action buttons, with extra rows at narrow widths or near long building names. The Pine Hills checks cover browser mouse and emulated touch input. Check actual touch reach, rotation and system insets on Android hardware. The remaining panels, garage and aircraft still need a cross-platform review.

- Central Avenue and Market Green share one active drinking fountain at a time. Using another outlet transfers the flow to that bowl. Other walkers do not queue for a drink. The dimensions draw on accessibility guidance and have no formal compliance assessment.

- The layered garden trees cover the residential blocks around Central in Pine Hills. Distant blocks still use simpler crowns. The mailboxes and wheeled carts on Pine Avenue are fixed scenery. Their footprints block movement, and house numbers can be read on foot. Postal deliveries and collection rounds are outside this pass.

- The Crown Center pools reflect their own ring sculptures against a simplified sky. They omit reflections of moving traffic, people and the surrounding towers. The fountain spray is decorative. The raised rims block entry into the pools.

- Bay Produce and Lemon Grove sell a single piece of fruit per transaction. Leaving the floor cancels an unpaid selection. The bag holds paid fruit for the current session. A full reload or a switch to another simulator page clears it. There is no persistent wallet or stock count. The flowers and juice remain displays.

- Salt & Fin serves one bowl at the counter. Walking away clears the tray. There is no takeaway or payment. The kitchen equipment is scenery. Fish tacos are on the painted sign but cannot be ordered. The other stands offer coffee and boarding directions. Board the wheel at the gate beside the red rails.

- Crown Green has five separate paths to Willow Street. The paths lead through individual blocks. Cross at the street corners to continue between gardens. Background pedestrians still use the outer sidewalks.

- The nearest crossings to the Runway Overlook are at Central Avenue. There is no midblock crossing at the shelter. The roof blocks falling rain in the renderer. The concrete still uses the shared sidewalk wetness, and the mesh fence remains visible from both seats.

- Crosswalks, stop bars and STOP lettering share the wet asphalt and headlight response. The two yellow lines on local streets are now filtered across the road. Check distant markings and reflective studs on physical phones.

- Vista, Birch, both ends of the Depot Road sidewalk and the Harbor Drive crossings at Union Square and Library Street have no protected pedestrian phase. Traffic approaching the marked crossings yields to the player on foot. Check moving vehicles before stepping out, especially where a turning driver has already entered the crossing. Two visitors use the crossings facing Harbor Pier. The other waterfront pedestrians still follow their sidewalk and boardwalk circuits.

- The lamps and fence on Depot Road stop either side of the runway approach. The sidewalk continues across this darker stretch. There is no pedestrian route through the airfield to the terminal. Follow the fence around to Airport Road.

- Parking follows actual curb use on Pine Avenue, on Central Avenue between Pine and Birch and along the airfield side of the Birch overlook block. Other local streets still use repeating parking guides. The sloped driveway entrances cover both sides of Pine Avenue. Planting protects the ends of the parking strip only where the driveway leaves room. The original crosswalk length and signal timing remain in use. The eight parked cars on Central face with traffic and use their individual body widths. The spaces and occupants stay fixed between sessions. The simulator does not yet show residents arriving or pulling out of those spaces.

- The 41 m turn pockets can hold two large vehicles. Longer queues still reach into the shared lane. A bus keeps the centre to itself while turning. In rain the longest bus wait was 75 seconds at Library and Market. A wider set of 168 approaches had 1.4% fewer exits in rain. Bus mileage and queue lengths vary as drivers choose routes. The comparisons in PERFORMANCE.md separate the ordinary simulation from a run with the same sequence of route choices per driver.
- Small touch layouts down to 320 × 568 and 568 × 320 have been exercised in Chromium. Chromium also exercised simulated cutouts and home indicators in both orientations. Check real iOS and Android safe areas, edge gestures, changing browser toolbars and accessibility settings.
- In the Skyhawk, tap the question mark in the hangar or flight menu. In Full panel the guide is in Flight control settings. Opening the guide suspends the flight. Tilt and controller input reset when it closes. Verify controller recentering and scrolling on phones.
- A fresh Skyhawk begins with the crank at 90°. After manual stepping or engine shutdown the propeller can stop in front of the pilot. The crank retains the actual final angle. Nose view gives a clear forward view at any propeller position.
- With Larger flight controls enabled, taps just outside the visible Flight menu, camera and pause icons can reach the button. Start an orbit or pinch farther from the top controls. Check phone case clearance, notches and screen edges on real hardware.
- The larger option in Flight view makes the row above power 44 CSS pixels high, including the landing buttons. At 320 px wide, each rollout button has 44 px of width. Check separation and labels on phones with enlarged system text.
- In Flight view, Larger flight controls extends the direct throttle or thrust slider over the power readout. A touch there sets power immediately. The height was checked with Chromium touch events. After rotating during a direct lever drag, lift and touch again to adjust the last setting. Verify native slider behavior and thumb placement in Safari and Firefox on hardware.
- The 738 runway starter requires exact idle. A reading of <1% means a small command remains. Slide left to reach 0%. This uses the first step above zero on the control. Verify small lever movements and the spoken value with a phone.
- Fine lever control starts a drag at the current setting. Lift and drag again near a screen edge. The 738 hangar and cutaway honor the same setting as flight. On a short cutaway screen use the stage picker and Details for the selected part and live readings. Browser touch thresholds can delay the start of a short movement. Check small trim corrections and full travel with real hands.
- Shift softens keyboard input in the 738. A higher wheel brake request from touch or a controller still takes priority. Check Bluetooth and USB controller triggers with a hardware keyboard. The pedal sliders show the pilot’s request. Parking, automatic nosewheel steering and the delay before a control surface moves are independent. Verify keyboard and screen reader feedback with real hardware.
- Brake at half travel changes the touch wheel brake in all three aircraft. The readout is applied pressure. At 25% the halfway mark gives gentler braking, so slide farther to stop in the same distance. Check the feel of the slider and the ability to hold rudder with a second finger on physical phones.
- Rudder response in Flight controls changes the touch slider on all three aircraft. It has its own dead zone. Physical gamepad pedals and keyboard steps keep their existing response. At maximum sensitivity a small movement past the dead zone produces a large correction. Check taxi steering and crosswind corrections on real phones.
- With Center rudder on touch enabled, touching anywhere on the rudder starts at neutral. Lift to restore yoke steering on the ground. Thumb travel shrinks at the screen edges. Verify simultaneous bank and steering on physical phones.
- Enable tilt steering to see Compact tilt controls. Center sets the current angle as neutral. Wheel or Stick leaves tilt steering. A screen rotation recalibrates at the first valid sample. Check real phone grip changes and simultaneous pedal holds.
- With Hide separate pedals enabled, using a pedal during a tilt or controller handoff keeps both pedals on screen. Open and close Driving controls to clear that state. Pedal hold settings apply only to the separate pedals. Verify thumb reach and pressure feedback on physical phones.
- The joystick gas and brake dead zone uses a percentage of the available thumb travel. A touch very close to a screen edge has less room to move. Increasing the setting helps avoid small inputs but leaves less travel for fine adjustments. Check thumb reach on physical phones.
- Drag from current gas pressure starts at the road pedal’s own value. A new touch takes control from joystick or controller acceleration. The gesture shortens near an edge so the driver can reach both stops. Test reach and accidental system gestures on physical phones. Brake always responds directly to the touch position.
- Gas at half travel and Brake at half travel change the touch pedals in Road view. The bar reports applied pressure, so its top may sit above or below the fingertip. Check the feel of small inputs on physical phones. The split pressure marks are 3 CSS pixels wide on each side at 400 × 320. Check visibility against bright backgrounds with translucent controls on physical devices.
- Translucent controls can lose contrast against bright scenery. Turn the option off in Driving controls or Flight control settings to restore the standard backgrounds. The flight setting changes Flight view. Full panel retains its usual instrument backgrounds.
- Hiding the entire jet interface cancels a held thrust drag. Show controls brings back the same power setting. Use a fresh press to move it. Keep flight controls visible leaves the flight controls in place while hiding the tools. Verify multi-touch restoration on physical phones.
- Opening a modal dialog during a thrust drag keeps the current setting and ends the drag. Lift and touch the lever again after closing the dialog. Check dialog focus and simultaneous contacts on physical mobile browsers.
- After leaving a tab during throttle, thrust, mixture or trim input, lift and start a fresh drag. Chromium exercised real tab changes with touch and mouse. Check app switching, screen lock and restoring a suspended page on physical phones.
- After rotating the phone, lift and touch active controls again. If you were pressing a button such as Reverse or Release park, tap it again. A small same-orientation toolbar resize can still complete a press. A gesture still in progress is canceled, including on pedals set to hold after release. With Center on first touch, starting near a screen edge shortens travel in that direction. Check fine steering and pitch control near system gesture areas on physical phones.
- Raise flight controls moves the manual yoke, pedals and power lever in Flight view. Full panel keeps its existing layout. Short screens reserve space for the runway and alerts. At 320 px high only 1 extra pixel was available in the tested layouts. A home indicator can remove that extra space. Verify grip, edge gestures and control reach on real phones.
- The Skyhawk and jet store separate edge distances. The Skyhawk keeps the yoke on the same side of the throttle in both views. Pilots who used the opposite full-panel layout can switch sides in Flight control settings. The requested distance can shrink to zero when the instruments and levers need the width. Check three-finger operation and gesture clearance on hardware.
- The jet’s edge setting is independent of the car. The requested inset shrinks as needed to protect touch surfaces and leave space for the view selectors. In Full panel the pads still share the bottom corners of the jet view with the instrument panel.
- Raise road controls applies to the touch layout in Road view. A request for 64 px allowed about 21 px at 400 × 320 and 37 px at 320 × 480 with standard controls. A home indicator or larger pads can reduce that distance further. Check thumb comfort and browser toolbar changes on physical phones.
- Distance from edges is a requested extra margin. At 400 × 320 the shifter and pedals use all available width. At 320 px portrait the tested layout allowed 12 extra pixels on each side. Check grip and system gestures on physical handsets.
- One-thumb driving always centers on contact. After using a pedal, lift the stick and touch again to accelerate with it. A finger still touching the gas pedal can continue to set power while the stick steers. Released pedal holds clear on a new stick drag. Check the vertical dead zone, simultaneous brake reach and thumb clearance with real hands, especially on the shortest screens.
- A swipe started while holding a control can continue when the control finger lifts. Rotation, losing focus, closing the list or adding a second finger within the list still cancels the swipe. Verify transitions between single and multiple touches in mobile Safari and Android Chrome.
- Multi-touch opening of Go to needs the browser’s select.showPicker support and a current user gesture. Where it is unsupported, release the first finger and open the list with a single tap or scroll to the section. Check phone popup selection and screen readers on hardware.
- The Go to list uses the browser’s native picker. Its appearance, spoken feedback and keyboard behavior can vary. Check the iOS and Android pickers and phone screen readers on hardware. With a mouse and no touchscreen the desktop driving list omits touch-only settings. Rear camera remains available.
- Touch vibration appears on secure pages when the browser exposes the Vibration API and reports a coarse pointer. A successful request can still be silent on a device without a motor or with vibration disabled by the OS. Verify intensity and comfort on hardware.
- The cornering model blends a parking path into axle slip at low speeds. It uses the front wheel projections to limit front-drive yaw. This constrains grip and preserves the mean driven wheel speed. It does not model individual tire temperatures, wear, or loose gravel moving under a tire. Check changing grip across ruts with a physical controller.
- Neutral coasting follows the sampled road grade. Rolling resistance tapers toward zero at rest. Very slight slopes can start a slow roll. All five manual drivetrains now support rollback and uphill starts. With the engine running, an automatic can roll against idle creep. Hold the brake on slopes. The selector permits an opposing gear at or below 0.65 m/s. Engaging a gear at that speed preserves the existing momentum. Above the threshold, brake before shifting. The torque converter uses its stall torque ratio during rollback. With an automatic, selecting a direction does not secure a car with the engine off or starting. Once the city opens, brake or park on a slope. A stopped manual with the clutch engaged still has a simplified hold. While stopped, use the circled P to park. Red means engaged. Release it and press the accelerator again to drive. Parking relies on rear tire grip. Facing downhill unloads the rear axle. If Sliding appears while parked, hold the foot brake and move to flatter ground when safe. The grip calculation assumes both rear tires share one surface. Leaving for the studio clears the brake. Converter temperature is not modeled.
- In Driving controls, go to Driver cameras and turn on Clear driver view to hide the body, dashboard, wipers and mirrors while in the seat. Reverse uses the full-screen rear lens. Turning off the option restores the cabin and the previous rear camera preference. Check the sightline when parking on actual phones.
- Enable Rear camera in Reverse in Driving controls to see the full view behind the car when reversing in Driver view. The image is mirrored. In Driving controls, select Driver cameras, enable the rear camera or Clear driver view and turn on Parking guides. The lines estimate the bumper path for the current steering angle on the local road plane. They do not account for future grade changes, tire slip or obstacles. In Road view, Stop replaces Rear when traffic overlaps the 2.6 m strip directly behind the car or a person or dog is close behind. Cross warns of approaching traffic or someone close to the side. These alerts do not brake for you. They include active traffic, waiting taxis and parked cars on the current floor. Walls, posts, curbs and other fixed scenery are outside this check. The warning also covers the turning bumper path for the first 2.6 m. It can warn a few centimeters early at an angle and stays active for obstacles directly behind even when steering away. Switch out of Reverse to look forward. Reset defaults restores the standard dashboard behavior.
- At most 420 px tall with at least 380 px of available width, Road view splits the gauges across the top corners. A motion warning widens the speed reading. Check glances between instruments and sight lines in bright light on physical phones. With the garage map open, the map occupies part of the world until closed. Choosing another parking floor while braking needs native select.showPicker support. Check real phones, including the one-finger fallback after parking.
- In Road view below 460 px, gear and RPM share the right side of the instrument strip. At 320 px the RPM number uses 11 CSS pixels. Check legibility on a physical phone at arm’s length, including glare and text scaling.
- Forward and Backward appear when the indicated speed reaches 1 mph and the gear alone does not describe the motion. The steering wheel or controls can cover the 3D cluster in Driver view. The road display repeats the direction above the windshield.
- Manual cars still have an anti-stall and shift assist. The clutch uses a smooth coupling curve. It does not model heat, wear, stalls or the different forces of real pedals. Check the upward thumb movement and feedback on hardware.
- The browser remembers the latest model and finish together. Storage restrictions can prevent a cross-page return from restoring a custom finish. A fleet link with an explicit vehicle and no color requests stock paint.
- Full screen depends on browser and embedding permissions. Retry can fail again if the browser keeps denying the request. Verify system exits, orientation changes and announcements on physical phones.
- Returning to a visible, focused flight resumes the simulation after one stationary frame. A map or manual pause still holds. Check screen locks, call interruptions, audio recovery and browser history restoration on phones. The browser can discard a tab under memory pressure.
- A seat pinch scales the view about the line of sight up to each camera’s existing zoom limits. Chromium tests held a pedal or the wheel while zooming. Check three-finger tracking and OS accessibility gestures on physical devices.
- The Driver view zooms inward to 40% of its normal field angle and stops at the default on zoom out. Double-tap the scene to recenter the seat and reset zoom. Check pinch gestures, rapid taps and simultaneous steering on physical phones.
- With steady power in the 738 hangar, gauge updates follow the displayed precision of the instruments. The rotors, sound and simulation still advance. Check the analog pointers and the return from Engine details with a hardware keyboard and a phone screen reader.
- The Skyhawk hangar keeps sampling input when the engine is off. The instrument panel can reuse its last reading until a control, engine or aircraft value changes. Idle React commit counts do not measure power use. Check the effect on battery life and instrument response with physical devices.
- On screens up to 960 × 700, use Controls in the Skyhawk hangar to reach mixture, trim, flaps and the yoke. The engine and flow icons operate the cowling and exhaust visualization. Starting tilt or a gamepad opens the controls. The choice lasts until leaving the page.
- In the Skyhawk Engine view on compact screens, Controls opens the full instrument deck. Close it for more room around the engine. Enlarging the deck, orbiting the camera or zooming in can put the model behind the tools. Verify fine labels and gestures on physical displays.
- During a guided flight, changing a switch or a flight control still takes over. A gear command on the runway, reverse above it or a step beyond full flaps or trim leaves the current guidance and speed active. Verify the shortcuts on external mobile keyboards.
- After taking control in the 738, lift a finger that was moving the camera before starting a new gesture. Check real multi-touch browser behavior, including delayed map downloads and the return from the guide. The guide holds the flight while open. Take controls continues the current guided flight. Back to flight preserves a manual pause. Check the text, scrolling and handoff with real fingers and a gamepad.
- The flight menu may scroll with larger controls on a very short screen or with display cutouts. Check reaching the last row with two other fingers held on physical iOS and Android devices.
- The 738 freezes on the last frame of a failed approach. The speed reading is the speed at impact. Camera, lighting and layout changes can still redraw the scene. Verify retry timing, audio and power use on physical phones.
- The parked Skyhawk fits between its toolbars at the default Orbit and Side angles. At 710 × 581 the folded controls leave 332 px of height. Opening the full deck reduces the space available for the plane. Custom orbits, zoom and larger system text can move parts behind the buttons.
- Outside a residential bay the chase camera rises and may widen its angle when the selected orbit intersects the roof. Close to the threshold the existing indoor view takes over. At oblique angles and near adjoining buildings, check the transition on real devices. In a close overhead view the camera cuts through roof trim and can show sliced posts. The roof should clear the top of the car. Check transitions under other awnings on physical phones. The obstruction checks cover selected static buildings and containers. They do not handle every tree, vehicle, street fixture or custom building. At a building corner the view can change abruptly as the line of sight clears.
- In the short touch layouts, the chase camera widens the view and shifts the vehicle above the controls. The normal rear view follows the incline with a small delay and a limit of 0.16 radians. Abrupt crests, manual zoom, custom orbits and garage walls can still put the car or the road behind the controls. Reset view returns to the standard angle.
- Road view puts the full header, radio and engineering controls behind Vehicle tools in the upper left. Tap Road view in the expanded header to return. Short route labels can truncate long destinations. The map retains the full route.
- In Road view, Larger controls extends the tap areas for Vehicle tools, map, parking brake, camera and ignition beyond their visible edges. Start camera gestures away from these buttons. Check thumb clearance near the map and the two sides of the speed display on real phones.
- If a button disappears or a dialog opens over it while a finger is down, tap again after restoring it. The interruption test used emulated Chromium touch. Check simultaneous ignition and parking brake input on iOS and Android.
- Closing the vehicle tools during a drive keeps the wheel, pedals, shifter and signals active. By default Hide UI clears the touch controls. Enable Keep driving controls visible in Driving controls to retain the wheel, pedals, shifter, ignition and speed. Tap Show tools to restore the menus. The map, route cue, horn, signals and camera switch are hidden in this view. Check accidental touches and screen edge clearance on hardware.
- The studio can reuse its last image and readings while the vehicle is stationary with the engine off. The simulation and controls still run. Street activity can change independently of the drivetrain, so the road display keeps sampling. Check power consumption, background restoration and camera response on phones. WebGL call counts alone do not establish battery life.
- Studio inspection actions accept another finger while holding throttle and clutch. Drive clears the studio throttle. Check multi-finger drag cancellation during a real gear change on iOS and Android.
- Short vehicle displays show one, two or four readings at a time. Check the small labels at speed, real thumb swipes, large system text and longer suspension readings over uneven terrain.
- A vertical drag in settings can move the list even with fingers still on the old controls. Start between sliders to avoid changing a value. The dialog maintains its own brake hold or flight pause. Verify three-finger gestures with system accessibility shortcuts enabled on a phone.
- While Driving controls or Vehicle tuning is open the car applies full braking. After closing the dialog, lift and touch the pedal again to brake. Verify slider drags, scrolling and second-finger button presses on physical phones.
- The single row of vehicle inspection buttons is 44 CSS pixels tall. On a 320 px phone, some buttons are about 35 px wide. Check the adjacent icons with a thumb and test vertical scrolling beside the tuning sliders in Android WebView. Emulated touch and cutouts can check the layout but cannot establish physical comfort.
- Check thumb reach to the horn above the turn signals on wide landscape phones. Verify motion permission prompts with a paired controller on Android. If the browser loses focus during a prompt, the existing input safety reset can still disconnect the controller.
- Hold the brake or clutch with one finger and tap the shifter with another. Sliding more than 14 CSS pixels cancels the tap. Test this tolerance and independent finger releases on physical iOS and Android devices.
- At 400 × 320 with the transmission switch in Road view, automatic and manual gear buttons and all three signals measure 44 × 44 CSS pixels with the default controls. Up to 496 px of stage width in this layout, Driving controls sits above the left pad. The change costs 1.6 percentage points of clear area at 400 × 320. At 320 px portrait the manual shift buttons measure 44 × 44 px, signals are 36 px wide and automatic gear buttons are 40 px wide. Larger controls and custom edge distances can leave less room. Full panel keeps its local gear readout, which can narrow the shifter. Check thumb accuracy, cutouts and system gesture areas on real phones. The landscape sweep starts at 400 × 320.
- In the 738 hangar up to 499 × 580, Gauges opens the full engine readings. Below 400 px width, the smaller panel also hides fan speeds. Engine on the camera strip opens the cutaway. Manual zoom and orbit can move parts of the plane under the controls.
- Short landscape jet hangars use a taller engine panel to show both sets of readings. On the tested 500 × 320 and 568 × 320 screens it used 84 px. Check the dial size, simulated cutouts and starting both engines in quick succession on hardware.
- With a native slider focused, all four arrow keys adjust that slider. Move focus to the scene to use the arrows for flight. Test with external keyboards and screen readers on phones and tablets.
- The 738 ground model uses estimated yaw inertia and damping. An engine cut can pull it off the runway. Engine warnings identify switch positions, missing fuel or a restart below idle. The simulator has no certified engine-out performance model.
- Gear UP and Gear DN show the selected position. While the wheels move, the amber line shows how far they have extended. The jet checks for unsafe gear during a descent over 0.5 m/s at or below 500 ft above the runway. This simplified cue uses runway elevation. Terrain height, warning horns and the full airliner alert logic are outside this check.
- In the jet’s compact view, the gear row switches to Spoilers and Rev after touchdown at low thrust. Below 3 kt, Stow retracts active spoilers and reverse. When the command under a finger changes, lift and tap the new command. Verify touch release across touchdown and parking in Safari and Android browsers on physical phones. During manual flight, tap Spoilers beside Gear to deploy or stow them. Before liftoff, return to idle above 20 kt for the stopping controls. The pilot remains responsible for disengaging reverse during the landing roll.
- Camera, quality, reset and dismissal buttons in flight settings support a third finger. After closing settings, lift and touch the yoke and rudder again. Test the native Go to picker and system gestures on physical phones.
- Flight menu actions accept a third finger when the browser delivers independent touches. Device gestures can take priority. Check menu scrolling, screen reader gestures and full screen permission prompts on physical devices.
- The adjustment panel and camera choices stay open during new yoke, pedal and power slider touches. Tap the same toolbar button or the scene to dismiss them. Four simultaneous contacts worked in touch Chromium. Check OS gestures and physical reach on phones and tablets.
- At 620 CSS pixels wide and below, Flight view stacks altitude over vertical speed. A minus sign means descent. The unit labels use 8 px text. Verify readability in daylight and with phone text enlargement.
- On screens up to 400 CSS pixels high an active flight warning can move just above the power control when opening the camera, landing controls or mixture. The browser checks use Lower gear and Go around. Check longer notices, thumb placement and sunlight on physical phones.
- Flight view shows the selected flap setting and a travel bar at the upper right. Tap Trim or the instrument strip for pitch trim. Close the camera, menu or mixture controls to restore these buttons. On a guided 738 flight, changing flaps or trim takes manual control. Opening Trim alone keeps guidance on. Verify multi-touch and reach on physical phones with the larger controls enabled.
- Use the wheel brakes while rolling. Both aircraft accept Park below 3 kt on the ground. Once set it can always be released. Verify controller engagement near the speed threshold on real hardware.
- Below 3 kt on the ground with Park off and the engine stopped, Park and the engine action share a row. The largest control setting protects a 44 px target on a 320 px phone. Verify glove and thumb reach on physical phones. The full panel keeps its separate parking control.
- The Skyhawk flight menu shows the mixture percentage. Tap it to adjust mixture and see RPM and fuel flow. The temporary control can cover distant scenery on short screens. Close it with the X or tap the scene. Set full rich restores 100% after cutoff. Press Start engine separately to start it. An empty tank cannot be restarted with this control. Check the native slider and three-finger input on physical devices.
- The Runway camera setting takes effect on the next manual start. Use the camera button to change the current view. On the 738, return from the engine cutaway to Orbit to reach Flight control settings. Browser storage must be available to keep the selection between pages.
- The camera picker accepts a separate touch while steering. The 738 side windows now follow the cockpit sill. The frames, instrument panel and other seat still limit sight lines. Use Nose for an unobstructed view.
- On wide screens, the forward cockpit preset gives the runway more space. It shows less of the sides and dashboard. Choose Panel for instruments or pinch to change the zoom. Forward or a double tap restores the fitted lens. Manual panning and zoom remain in effect across rotations until reset.
- Nose is a fixed camera on the aircraft. It follows bank and pitch, including steep attitudes. Double-tap the scene to recenter after looking around. The cockpit camera remains available for the panel and side views.
- The chooser uses static pictures of the aircraft, rendered from the simulator. Regenerate them after updating a model or its livery. The model names and engine descriptions remain available while the images load.
- On the 738, open Flight menu and tap Map. In Full panel use Map in the route row. Close the map to resume the same flight or keep an existing pause. Choosing a place starts a new flight. Runway 36 final starts with guidance on and the Nose camera selected. The chart can include an approaching aircraft beyond the city streets, up to the mapped region’s outer limits. Verify slow or interrupted loading on cellular connections.
- Switching to the jet from the city starts its standard flyover. It does not transfer the Skyhawk attitude, location or airspeed to the airliner. Select Runway from the flight menu for a parked start. Audio requires a pilot action after loading.
- The Chase fit covers the normal rear angle with the large pads, tested at level and about 30° of bank either way. Steeper turns, extreme pitch, manual orbit and zoom can put a wing or the tail behind a control. Reset view restores the normal angle.
- On the driving map, opening an aircraft in a second tab leaves the map and its brake hold in place. The flight loads a second 3D scene. Browser background throttling and available memory can affect paired play on phones.
- Opening the aircraft selector holds the flight or brakes the car. After closing the selector, release and reapply held keys, pedals and flight controls. Confirm multi-finger link handling and new-tab permissions on physical phones. The previous manual pause remains in effect.
- Flight view is the default in flight. The menu opens Full panel for the detailed controls. That choice persists between aircraft. Return with the flight icon in the upper left. At 580 px high and below the camera button temporarily replaces the scene controls with the camera and seat choices. Close the choices to restore routes and the jet pause button. The expanded layout still devotes more of the screen to the instruments. Check the camera button and seat choices with real thumbs.
- The expanded flight deck checks include 320 × 480 and tall tablets up to 960 × 1440. On the shortest phones the smallest gauge labels are 8 CSS pixels. Check daylight legibility, browser toolbar changes, large system text, safe areas and thumb clearance on real devices. The jet displays all seven flight readings at the tested lengths. The strip can still scroll if the browser enlarges the text or a longer value appears.
- Keep flight controls visible applies to the Skyhawk and manual jet flight. With the tools hidden, use the eye at the top left in Flight view or Show tools at the top right in Full panel. The full deck stays expanded if already selected. Practice and route prompts can be hidden. While holding the yoke and rudder, a third touch can restore the tools or pause the flight. Pause cancels the current inputs. Check reach and three-finger OS gestures on physical phones.
- In Full panel, larger flight controls adapt to the available space. At 400 × 320 the yoke gains only two pixels of height and each pedal gains one. The jet thrust slider keeps its normal height below 480 pixels. Check grip and simultaneous finger clearance on hardware.
- Use a second finger to start or select a gear while pressing the studio brake. Verify touch handling during shifts on a real device.
- Both engineering pedals spring back on release. A pedal can override the studio throttle. The marker shows the requested pressure and the number follows the engine response. The main driving controls have separate hold preferences. On small phones, opening the studio panel hides the main toolbar and instrument strip. Close the panel to restore both. The remaining model view can be as short as 98 px at 400 × 320. Studio gear buttons are at least 44 × 44 CSS pixels at the tested sizes. Check holding the clutch during thumb shifts on physical phones. The studio fits the five cars that have a shifter around its buttons in Orbit, Front, Side and Rear. Zooming in or dragging the camera can still move the body behind a button. Reset view restores the fit. Verify scrolling and fine inspection on hardware.
- On a touch screen, a second finger can open or close the engineering drawer with a pedal held. Start a fresh pedal gesture after either switch. On a touch screen or a narrow window the open drawer engages the brakes until you operate a panel pedal. Lifting both applies the brake again. The car still needs stopping distance. Close the drawer to steer or shift normally. Screen rotation preserves the hold. Mouse-only wide windows keep the driving controls alongside the panel.
- A Shift shortcut uses the number, comma or period key’s physical code if the browser emits a different symbol. A directly typed gear label still takes precedence. Check international layouts on hardware, especially devices that omit physical key codes.
- A brake key pressed and released between simulation updates cancels stored throttle. Hold the key for sustained brake pressure. With keyboard focus on a pedal, arrow keys adjust that slider. S still commands the driving brake.
- Fine driving now tracks both Shift keys when the browser distinguishes them. A keyboard reporting only a generic Shift cannot distinguish the two sides. The on-screen controls show the command sent to the drivetrain. Actual engine speed and brake response can lag behind a change in command. Check keyboard and assistive technology feedback on real devices.
- A finger on a pedal takes priority over keys for that slider. Release it before making a keyboard adjustment. When using a keyboard alone, moving focus releases a spring-loaded pedal. Check mixed input with a physical keyboard on tablets.
- Contact preserves active brake input and allows the driver to move away. A moving obstacle that reaches an already stopped car can hold it in both directions until it moves clear. The collision response stops the car at the last accepted pose and does not simulate crash damage.
- Both driving ignition buttons accept a second contact during a pedal press. Stop engine cuts power and cancels startup. It does not engage a parking brake. Use the brakes to stop, then lift and press the accelerator again for power. Controller trigger tests use simulated hardware. Check rapid ignition cycling and starter sound on a physical device.
- The compact conversation layout fits the two coffee stand recommendations with the walking pad visible. The arrow spacing stays fixed when replies change. Still check longer lines, translated text, display zoom and physical phone cutouts.
- Walking accepts a touch and a physical key or two touches on the same direction. Check Bluetooth keyboard handoff and nearby finger recognition on physical phones. A pedestrian or vehicle can still prevent a return along the same path.
- Opening the map or choosing an aircraft on foot ends walking and looking input. After closing either panel or rotating the phone, lift and press again to walk. Traffic and other people continue moving.
- The city and floor directories clear walking and camera inputs. Lift and press again to resume. Check real phone search keyboards, scrolling at a doorway and use of the cabin shuttle with multiple fingers.
- On short screens, swipe up in the Glasshouse guide to reach the room list. The numbered markers can be small, especially for Gardens. The list offers larger targets for every destination. Check scrolling and tap accuracy on real phones.
- Walk becomes available below 0.65 m/s. The car stays braked while the driver is away. On re-entry a running automatic can creep unless the driver set the parking brake. A change to the view size may stretch the previous frame until the next draw. Check the transition with real browser toolbars and display cutouts.
- Use a second finger to open the map or Driving controls. Closing the panel requires fresh input for power. The brake hold uses the normal brakes. A moving car needs stopping distance, particularly in poor grip. The automatic can creep again after the driving window regains focus and all panels close. Verify app switching, interrupted gestures, steep descents and wet trails on hardware.
- On a short phone the street map can cover the vehicle instruments. Close the map to use the instruments. The layout uses CSS size containers and needs verification with physical cutouts and browser toolbars.
- Use the magnifier for the streets around your current position. It has one closer scale in each region, follows your marker and returns to the overview on close or category change. It does not offer free panning. When an aircraft flies off the drawn map, only the overview is available. Destination names and distances are also in the scrollable list.
- Tuning is saved by model on this browser. If site storage is blocked, changes last until the simulator remounts. Gear ratios, shift timing and audio settings remain separate from vehicle tuning.
- Chromium supports the test extension for deliberate WebGL context loss. Check real backgrounding and GPU eviction on iOS and Android. A manual reload from the recovery screen restarts the simulator.
- The first close view of a Market Loop bus and a change of stop or boarding state now paint the stop display. Check frame times on a physical phone during those transitions. The display stays attached until scene cleanup.
- The grass pattern still repeats every 1,350 m. Adjacent parcels continue across the edges but the shapes can recur in high altitude views. Check the fine furrows on a physical phone in motion.
- WebGL requested two channels for Glasshouse lighting in Chromium. The source canvas still stores four. Driver allocation, color conversion and upload times need measurement on real phones.
- Pedestrian checks cover crowd visibility and nearby actions on Market Street. Verify fast camera turns among cyclists and dogs and test the viewing distance for conversations at the festival on a physical phone.
- Reflectors model the appearance of the paint and lenses without wheel impacts. They use the headlight map and an approximate angular response. The custom effect applies to the city asphalt atlas. Mountain road meshes and the runway use separate materials.
- The tire mix uses one pair of stereo sources, a common suspension resonance and an estimate of cabin insulation. Stone impacts are synthesized for the trail. The level tests isolate the engine and wheel signals from other traffic and ambient weather. Check the full mix on phone speakers and headphones.
- The Integra exhaust grouping follows the L15CA design. Opening angles, hot-gas speed, effective port and coil lengths, valve lift, starter gearing, manifold resonances and recirculation noise remain estimates. The Sierra crossover mixes both banks without a measured transfer function. The recordings used for listening context were from related engines, without calibrated microphones or matching vehicle trims. The exact Sierra and Integra still need field comparison. The spatial mix models direction and level. Both tips share one muffler signal. The direct path on foot uses static solids and residential shutters. Custom collision shapes, moving traffic and glass transmission can differ from the rendered scene. Sound travel time to the listener, head shadow, diffraction and reflected sound remain open. The 530 Hz filter and wall loss are estimates. Only the Integra has a hinged hood on the street.
- The V8 and inline-four cutaways scale the bore and stroke. Rod length, valve and cam profiles, torque between published peaks and pipe acoustics are approximate. The V8 runs on all eight cylinders. The 2.7 L retains its earlier six-ratio simulation. The synth integrates smoothed RPM without sample-level phase lock to the visual crank. The Integra CVT uses estimated load thresholds, pulley ratios and converter lockup. Paddle control and the factory shift map remain open. Compare each voice on actual phone speakers.
- Minor approaches check a 3.2 s gap to the line. Left turns also check for oncoming traffic within 5.5 s of the intersection. These estimates only consider the adjacent approaches and a short history of the driver's velocity. The driver is responsible for observing signs. Signalized crossings retain their crossing phases. Painting a side street crossing does not add pedestrian trips across it.
- Navigation targets the Library Street entrance even when Union Square is closer. Both driveways are open in both directions. Drivers need to yield to people on the sidewalk.
- Forward pedestrian braking is a low-speed simulation for the Integra and Sierra only, with a 27 m search radius and a 25 mph upper threshold. It estimates walking speed and tests fixed obstacles. The new amber warning allows for a brief hesitation. The Harbor Drive runs had a clear view of the crossing. Visibility behind a tall parked vehicle still needs a separate driving check. The system cannot guarantee a stop or model all occlusion, animals, bicycles or other cars. The pedal display reports the driver's command. Automatic pressure has its own brake indication by the gear.
- The two long airfield fences stop short of the runway ends. Access is open through the taxi and terminal walkways and the main apron road. The overlook benches are static.
- The Harbor drive counts entry into Alder Fuel as a visit. Filling is optional. The dashboard shows the next leg and the stage number appears on the route cue. Very long street or destination names can still end in an ellipsis. The remaining distance has separate space. Under 360 px the street name is available to screen readers. The Integra in night rain and the Sierra in clear daylight reached all five stops with live traffic on a stepped browser clock. Hardware frame pacing and transitions during a drive remain open.
- Fog lamps are fitted to the two reference cars. Automatic lighting follows weather and ambient light. The driver switches high beams manually. A first fog selection can compile new shader variants. Check the cost on mobile hardware.
- Horn pitches and envelopes are modeled estimates. The offline render isolates the horn at unity street gain. Cabin filtering does not simulate glass position or local reflections.
- Nearby walls, posts, pump equipment and vehicles cast approximate shadows on selected ground surfaces. The horizontal rays use the lamp height and fade between 18 and 26 m. Slopes, low barriers, very thin edges and a shutter in motion can show errors. Other surfaces retain a center ray per lamp. People, bicycles and wet glints do not contribute to the depth map. Reverse light shares the rear projector. Only the Integra and Sierra have manually fitted lens positions.
- Alder Fuel uses a fictional price and a single grade. Only the Integra and short-box Sierra tank capacities have manufacturer references. Fuel use approximates shaft load and idle. The store has a walk-in doorway and shelves. It has no checkout service yet.
- The two-way street cross sections share the original 16 m paved width. The striped center buffer still protects the Market Street rail columns. The 68 left-turn lanes on Library Street, Grand Avenue and Ferry Boulevard share the through signal. Drivers can cross the paint. Local shoulder markings leave cyclists in mixed traffic. Four-lane arterials still need work.
- Wet streaks on Ridge Highway follow the surveyed pavement. The renderer still estimates their location from the light and the observer. It can miss occlusion across a crest and cannot reproduce individual puddle depths. The shoulder grooves affect tire audio and appearance. Individual cuts do not move the suspension. The gravel transition near Cedar Pass still needs a detailed turnout.
- The 12 timber gateways mark pedestrian paths between residential streets. Look both ways at each sidewalk. The path signs give no priority across Library Street. The game does not route cars down these paths or simulate runoff on their sloped aprons.
- The in-car elevation and grade readings use the surveyed road center and the car's heading. They exclude suspension bounce and individual wheel ruts. When reversing, the rear camera takes over. The in-car map simplifies buildings and access drives and omits parking levels.
- The traffic rendering check covers cars and pickups, including parked vehicles and the workshop lift. Buses and cyclists use separate models. Verify quick camera turns in busy parking areas and the workshop on a physical phone.
- Walking near the Glasshouse keeps street tiles, shop displays, fire escapes and rooftop fixtures in every direction for the reflection camera. Measure the frame time there and on a busy downtown street on a physical phone.
- After rebuilding, serve tests from an immutable build directory. Replacing files under live pages can cause transient requests for missing models.
- The shared car or Skyhawk keeps its last position when the other tab closes. Both camera directions and the 100 m shadow margin have regression coverage. Check fast passes between two live tabs, especially at the edge of a mirror, on physical devices.
- The street benchmark checks the driver’s view and the full-screen rear view at one parked position. Mirror crops share one 512 × 224 render target. Check rapid head turns in motion, narrow garage entrances and roadside shadows on mobile GPUs.
- The road scene and mirrors can wait up to 250 ms between updates while stopped under a map or settings or away from the page. The drivetrain and city continue to run when the browser supplies animation frames. Check phone power use and tab restoration on hardware.
- Both aircraft hold the last stationary view behind settings, the aircraft chooser, the flight map or the jet guide. The scene redraws after a size, quality, camera or lighting change. Covered lighting transitions still run at up to four frames a second. Pavement drying alone can wait until the next active frame. Resume before adjusting the aircraft. Choosing a new route leaves pause. Check graphics restoration, dialog scrolling and power use on hardware.
- City resolution can only reduce supersampling above 1×. A CPU bottleneck, a slow 1× device or a frame interval above one second will need other improvements. Check resolution changes in motion and battery use on high-density phones.
- Vite warns about large shared bundles. Measure execution and GPU costs separately from transfer size.
- A clean rebuild once reversed the order of the pilotLook and companions stylesheet links in the jet page. Both stylesheet files and all other assets matched. Check stylesheet order if a future shared control looks different between builds.
- Both aircraft can retry unavailable sound. If road or engine sound fails to start, open Vehicle tools, tap Mute and then Unmute to try again. A device denying sound can still leave the drive silent. Check actual sound, device changes and phone interruptions on hardware. A running browser audio context alone cannot verify speaker output.
- After rotating a phone, hold it steady to let the accelerometer establish a fresh center if orientation events stop. Check the delay and sensor polarity on physical phones.
- On phones that send orientation changes only, holding a steady turn now needs matching acceleration data. If that signal is missing or disagrees with the last tilt, the controls can still return to neutral after 1.8 seconds. Check real iOS and Android update rates, sensor noise and hand movement.
- Compact tilt controls appear in Flight view while tilt is active. Center sets both axes to the current angle and Yoke switches to touch. The Skyhawk indicator follows control surface movement, which settles gradually. Check rapid taps, comfort and grip changes on a physical phone.
- Closing Choose aircraft sets the current phone angle as neutral when flight tilt is active. The browser checks use simulated orientation readings. Verify the first sample after closing and changing grip on physical phones.
- The tilt meters report normalized sensor input before the yoke dead zone and response curves. Rotation resets both neutral positions. The simulator saves sensitivity preferences and discards the live neutral pose. Verify single-axis centering in different real grips.
- Tilt requires HTTPS or a trusted local origin and permission where the browser requests it. A device that stops reporting for 1.8 seconds returns to touch. Check stationary phones, rapid orientation changes and backgrounding on hardware. The accelerometer fallback can react to movement of the entire phone and needs an upward-facing screen for calibration.
- The settings checks use synthetic orientation events and a simulated gamepad in Chromium. Verify motion permission, label taps and multitouch while connected to a physical gamepad on iOS and Android. The browser and operating system can reserve gestures or require other fingers to be lifted.
- On the road, B or circle sets the parking brake at or below 0.15 m/s. Brake first on an incline. Holding the button until the car stops will not retry a rejected request. To accelerate after parking, lift and press the gas trigger again. Check actual controller button placement and trigger release on hardware.
- Gamepad stick dead zone is available when connected, including while the simulator waits for the sticks to center. A controller can feel more sensitive now that it skips the additional touch setting. A wider zone can mask drift but leaves less range for precise input. Check small corrections with actual thumbsticks. Trigger dead zone is independent of stick calibration. Use the smallest value that clears a resting trigger. The default is 4%. The wheel brake on A or × retains its own threshold. Check the trigger springs on physical controllers.
- For shifts or flaps, release the first shoulder before pressing the opposite one. Overlapping buttons keep the last accepted command. Verify fast shifts and flap steps with physical Bluetooth and USB controllers.
- After the driving map, aircraft selector or compact engineering panel, center steering and release both triggers, the shoulder buttons and the gamepad buttons for parking (B or circle), Neutral (X or square) and ignition (Y or triangle). If you were already braking with the gamepad when you opened the map, you can keep that trigger down provided all other controls are centered on return. Lift and squeeze the accelerator again after starting. Driving ignores the vertical axes and the aircraft wheel brake. Both flight modes still require these controls to be centered. Tilt uses the current phone angle as neutral. Walk keeps the selected gamepad but stops tilt. Center the pad on return. A full reset, fast travel, hiding all controls or switching away from the page can end the session. Check Bluetooth and motion permissions on physical devices.
- D-pad up trims nose up and D-pad down trims nose down, including with inverted pitch. Release both directions after a pause or selector visit. The mapping appears only for standard gamepads reporting both buttons. Check Bluetooth and USB hardware on real phones.
- During manual 738 flight, Map, Guide and Pause keep the selected device. On return, center the gamepad or hold the phone at your preferred neutral angle. Lost focus or a disconnected device can still end the session. Verify Bluetooth and motion permissions on phones.
- If the gamepad was active when you opened Choose aircraft, center the sticks and release the triggers and buttons to resume control. Test trigger rest positions and controller drift on physical hardware.
- After changing flight power on a slider, return the right gamepad stick to its dead zone to use it again. The left stick, rudder triggers, brake and buttons stay active. This applies to a change in value, including a keyboard adjustment of the slider. Verify center detection on hardware.
- Gamepad checks inject a standard device into the browser. Verify USB and Bluetooth hardware, stick drift and button layouts on real devices. Wheels, flight sticks and controllers that report a nonstandard layout are unsupported. Pairing and wake-up happen on the device before connecting in simulator settings.
- Verify switching back to touch on a real phone during a Bluetooth interruption. The compact gamepad setting hides only the wheel or yoke and pedals. Flaps, throttle levers, engine switches, gear selection and other independent actions remain available.
- The Cedar Pass survey checks branch tips on trees rooted within 54 m of the road edge. It does not prove clearance of every point on a triangle or of distant forest against steep cliffs. A camera can still pass through foliage when orbiting off road.
- The longest Cedar Pass geometry step can still exceed the city loading budget. A yield gives the browser a chance to respond between steps. Geometry uploads and normal calculation for one tile can still delay the next frame. Check entry times and Back responsiveness on phones.
- Glasshouse artwork still occupies 25,141,920 bytes of canvas pixels before GPU upload. Dividing painting into smaller steps reduces work between opportunities to yield. It does not cap the duration of a frame, especially during the first upload.
- The Skyhawk still has separate meshes for the moving parts, structure and cabin. Reusing surfaces saves buffer space and leaves the number of placements unchanged. Measure GPU allocations and frame time on hardware before drawing conclusions about rendering speed.
- The parked Skyhawk skips the internal inspection engine and rotating disc. The fuselage, cabin and instrument panel still take time to build and can delay input during driving entry. The hangar constructs the plane synchronously. Check cold entry and memory on real devices.
- Building Alder FC still paints the entire grass surface in one step. A stadium step reached 125 ms in the isolated browser test. Recheck on phones, particularly under memory pressure. Reusing designs reduces source canvases while texture counts depend on which boards are on screen.
- Loading transit can still take several frames. The bus body, cabin, stop signs, shelters and window displays now give the browser more chances to handle Back. The first full scene draw can still block input. Check a cold start on physical phones.
- Roof garden construction now checks the loading budget between planters, groups of stones and other assemblies. The longest piece can still take more than 12 ms. Verify whether Back responds promptly during cold entry on a phone.
- Building the Glasshouse balcony can still exceed the 12 ms scheduling budget in a single step, especially when merging geometry. Test cancellation and frame times during a cold start on mobile hardware.
- The airfield now yields during painting. Uploading the finished 8,192 × 512 runway texture and compiling shaders can still stall the first draw. The number of paint operations per step alone does not predict a device’s frame time.
- Reusing hotel fittings shortened the longest steps in most trials. Cold total CPU time varied significantly on a busy host. The isolated benchmark excludes canvas painting and shader compilation. Measure these in a cold visit on a phone.
- A direct visit to a garage can finish the entrance signs during the first draw. Preparation and first view can take longer on a busy device. Every entrance remains painted after visiting it. Check the sign timing on physical phones.
- City entry can leave an unvisited lobby’s art unpainted. The approach prepares one image per update when nearby and below 95 m. A direct arrival finishes every image in any visible room, so a first visit may take longer. Images remain resident after the visit. Check fast travel and memory on physical phones.
- The lobby artwork comparison sums raw RGBA bytes from distinct canvases. Browser backing stores, GPU texture storage and mipmaps vary by device. Check peak memory and repeated city entry on a phone.
- Direct travel to a parking structure may finish several sign textures in the first frame. The approach spreads painting across updates, but allocating a full canvas can still be expensive. Recheck driving, flying low, fast travel and memory after visiting all three garages on mobile hardware.
- Median city construction time improved after the builder stopped duplicating unused data, but downtown steps still exceeded 400 ms. Measure the first draw and player input separately before making phone loading estimates.
- A traffic model can still take longer than the 12 ms loading budget. Building its geometry and preparing instances now have separate opportunities to yield. The two downloaded vehicles still register on arrival. Verify CPU time, memory and a cold entry on phones.
- Grouping flat triangles reduces temporary geometry work. The timing fixture excludes canvas painting, network requests, shader compilation and WebGL uploads. Check cold phone entry and total memory on hardware.
- Batching painted boxes reduced city construction time in isolated runs. The runs with concurrent browser checks had mixed results and higher median peak memory. Repeat cold entry on real phones and track long frames before estimating player wait times.
- Painted city models can reuse adjacent vertices when positions and normals match exactly. The savings refer to static geometry in the offline scene. They exclude texture storage, WebGL driver overhead and two streamed traffic models. Confirm device memory and entry time on phones.
- Port Alder remains resident for fast re-entry. Identical static triangle lists, mesh positions and packed normals can share buffers within each city. The latest three-visit drive check retained 343.17 MB of Chromium backing storage on return to the studio. The same test measured 352.11 MB before sharing positions and normals. This remains substantial for mobile. Check pressure, upload cost and graphics context loss on phones. The conversion adds work during first entry and has not reduced peak construction memory in the median offline run.
- A pending WebGL fence can add frames before texture upload. The loader polls without blocking for up to five seconds and can leave early. Whole entry time varied on the shared host. Large uploads and the first city draw can still block the browser. The dialog remains open for an extra callback to catch delayed contacts. Test input delivery on mobile GPUs.
- First visits prepare visible materials, check shader diagnostics and upload textures in batches. Shaders needed only by the final draw still initialize there. Yielding between programs can add frames to the load. One shader compilation, texture upload or draw can still take longer than the 12 ms budget. Back waits for the browser to deliver input after the first draw. The completed city stays resident if the player leaves during uploads. Verify held touches, delivery delays and compatibility clicks on iOS and Android.
- The opening view is a fixed sunset over Crown Center rendered from the production city. It does not follow the active time, weather or camera. Regenerate it when the skyline changes. Back to studio, Back to hangar or Escape cancels loading.
- The first drive or flight needs an additional download for Port Alder. Loading city files can take longer on a slow network. Back leaves the world closed even if the download finishes later. Reload simulator retries after a failed request and discards unsaved session state.
- Port Alder builds in stages. Checks against the 12 ms budget now include individual downtown lobbies, the spa terrace, the sky lounge and Lake Alder. The median longest step fell by 26.3% in six paired samples. Total construction work rose by 6.8% at the median in that comparison. Computing scenery boxes directly now saves CPU in isolation. Reusing repeated shapes also reduces CPU time for the lake shore and bouquets in isolation. Lake Alder now checks the loading budget between groups of rocks and trees. Large trees and final mesh assembly can still exceed 12 ms. In particular, loading callbacks measured during concurrent browser tests still took seconds in some cases. The impact on total time to the first playable frame on phones remains unmeasured. Large models and the first draw can still block input for over a second in Chromium on the test host. Leaving during a build discards unfinished work. A failed build offers a page reload, which loses unsaved session state. A tab terminated by the operating system cannot show that recovery screen. Measure phone startup before setting a load-time target.
- With a finger on a pedal, use a second finger to scroll the map, set directions or start a trip. Moving more than 14 CSS px cancels a tap. A vertical drag moves the list while in contact and has no added momentum. A new trip can discard the earlier pedal gesture. Check native scrolling and the system’s long-press link menu on physical phones.
- The Skyhawk chart pauses this aircraft only. Opening the chart can cover the inactive deck. Closing the chart or hiding the tools preserves a manual pause. Selecting a new location, resetting a flight or retrying an approach starts the new flight unpaused. Flight view keeps Pause and Resume available with Keep flight controls visible. In Full panel, restore hidden tools to reach Resume. Verify the transition with real motion sensors, external controllers and a screen reader.
- The Skyhawk ignition and the 738 runway starter accept a second touch with the wheel brake held. The 738 still requires Park, fuel and idle forward thrust. Check independent fingers and the transition to taxi on hardware.
- In Flight view the 738 shows N2 for both engines until both have lit, then N1 until both fans reach 19%. Values appear left engine first. Full panel keeps its existing gauges. Check legibility and contrast in sunlight on a phone.
- Manual jet departures from the hangar preserve the engine switches. Starting a new scenario resets fan speed, temperatures, fuel and the thrust lever to the scenario defaults. Engines that were off begin cold. The starter models spool dynamics and light-off. An electrical or pneumatic startup checklist is outside the current simulation.
- On short screens the approach lights can occupy only a few pixels per lamp. The color test uses clear weather at 763 m from the lights. At greater distances, haze, screen size and the spacing of the lights limit visibility.
- At long range, the glide path lights use a minimum apparent spacing. The nearest light to the runway stays anchored. Check whether red and white remain distinguishable in real daylight, haze and glare on phone displays. Lens colors were measured in Chromium against a controlled background.
- The jet’s tire model assumes a uniform runway and a friction circle for all wheels together. Full braking leaves less grip for steering. It estimates turning limits without simulating individual tire slip, anti-skid cycles, wind loads on the tires or hydroplaning. Compare taxi and rollout response on real controllers.
- A simulated 738 that loses ground contact clears the reverse switch. The lever becomes available immediately and forward thrust builds after the reverser doors stow. The simulator requires a new reverse command on returning to the runway. Verify the transition with real touch hardware.
- Before the first liftoff, Flight view offers 738 spoilers and reverse above 20 kt with thrust at 10% or less. Returning to idle reveals the controls. It does not deploy anything automatically. Once either device is selected the controls stay available down to Park and Stow below 3 kt. Test the changeover and braking gestures on real devices.
- The 738 checks the track, lateral position and remaining runway on a descending manual final from 100 ft. From 50 ft it also checks for coming up short. Go around requires fuel and at least one running engine. The simulation checks the current position and leaves the recovery to the player. It does not predict obstacles, stopping distance or terrain clearance. Verify warning timing on physical phones.
- Flare assist depends on timely idle thrust and a stable approach. A late power reduction still produced a firm landing in simulation. The aid does not align the aircraft, control power or operate the brakes. Check the time available to reduce thrust and the feel of the override on a physical phone.
- The open camera picker leaves the center clear in the tested compact layouts. With Larger flight controls, cockpit directions and seats are 44 CSS pixels high at 400 × 320. The main camera row is about 39 px there. In short square windows below 375 px wide, a third row can reduce the height of direction and seat buttons to about 36 px. Check thumb reach and drag gestures with both hands on an actual phone.
- Skyhawk landing practice gives a Go around cue when the aircraft misses the strip and power is available. The check uses position and direction at the current instant. It does not predict the touchdown point, check obstacles or fly a missed approach. Landing surface is sampled at the aircraft center.
- Practice wind is a steady 6 kt from the west or east during manual flight. Flight view shows the selected wind below heading. The Skyhawk fades drift within 3 m of the ground. Its assisted climb and fresh guided 738 flights use calm air. The 738 carries wind from hand flight through a guided go-around and into the landing roll. Gusts, crosswind loads on tires and weather-driven changes remain open. The flare cue checks current ground track and runway position. It cannot predict a landing or steer the aircraft.
- Skyhawk landing practice uses the normal flight model. It gives height cues and leaves alignment, throttle, flare and braking to the pilot. The reference run used clear weather and default control response. Check wet-runway stopping distances and phone tilt during the flare. Below 560 × 352 CSS pixels, scroll past the chart to reach Runway 36 final.
- Physical phones, motion sensors, hardware gamepads, haptics, sustained frame rates and long-session memory are unverified. Browser emulation cannot establish those results.
- Vite can vary the order of shared stylesheet links on the aircraft pages. All three builds produced identical measurements for the 260 compact flight layouts. Recheck when adding selectors shared between camera controls and instruments.

## Shopping at Alder Market

The four front cup holders in the Integra and Sierra use estimated dimensions. The driver uses one well and the other stays empty. The container follows the console and the sip animation. There is no liquid or loose-object simulation.

Two open cold cases and both self checkouts work. The eight outer cases still use painted shelf displays. You can hold one can at a time and the shelf restocks when you leave or finish it. Walking out or going back to the car before payment cancels the selection. Checkout prices are fictional. Payment is simulated without a wallet balance, tax or a persistent receipt. The ventilation grille and meter are scenery. The two-way door sensors follow the active walker and the shared pedestrian pose from the driving session. The doors do not yet respond to passing NPCs or luggage. The belt drive, seals and fan noise are synthesized for a listener on foot. The entrance attenuates the rain and passing tyre noise. The model does not calculate reverberation or sound reflected by the aisle walls. Wind-driven spray and glass drying are approximated with the existing shop window effect. Refuelling and payment estimates still happen at the pumps. The two roof masks keep the shop and pump islands free of falling rain. The approach and pump pad use an estimated wet fringe inside each roof. The player’s tyres leave temporary wet tracks on the covered pad. Traffic does not deposit tracks. The marks restart when the city reloads and do not affect grip on a subsequent pass. Water loss and drying are estimates. Drainage flow is not simulated. The grates and joints trigger tyre sound but remain level with the surface. Drain and tyre pitches are estimates. The model has no separate impulse through the suspension. The active car masks overhead reflections approximately. Panel reflections use a projected footprint, an estimated roughness spread and a soft mask across the shop frontage. This treats the shop as solid. Passing traffic and pump columns can still leave visible glints.

## Door clearance at the pumps

An occupied door swing can force an exit on the passenger side. If both sides are blocked the car stays occupied until there is room. Entry and exit switch the camera immediately. The player can operate the door separately on foot. The Sierra and Integra use modelled handle positions. Other fleet cars use approximate clearance. Vehicle streetlamp exposure uses three visibility samples, one at each axle and one near roof height. A thin post can briefly change one sample. The lighting covers the player car and uses estimated spread and colour. Storefronts and other traffic use their existing materials. The canopy panels and courtesy lights approximate light spread and reflections. They do not trace individual shadows through seats or glass. The Sierra’s 18-second courtesy delay is an artistic setting. Only the Integra and Sierra have door-triggered lighting and the added window light. Daylight uses broad directions and a cabin mask. It accounts for weather, the garage ramp and the pump canopy. Individual passing buildings and trees do not cast moving window patterns on the seats. The soft contact shadow uses one plane per player car. It fades on uneven wheel contacts, can clip at a sharp kerb, and does not follow the vertical face of a step. Only the most open door casts a separate soft shadow during a change of door.

## Rear lamp detail

Emitter spacing and brightness are estimates. The clear inserts on the Sierra’s center housing are cosmetic. There is no cargo lamp switch. Distant traffic uses simplified light geometry.

## Driveway crossings

The sidewalk detour covers a stopped nose with enough free pavement on the lot side. Dog walkers keep their original path to preserve leash clearance. A vehicle parked across the entire walkway or a crowd blocking the only safe detour can still make people wait. Keep the walkway clear when entering and leaving the station.

The dispenser readout is local to the current drive. The saved tank level survives reloads. The handsets, hoses, card reader and grade button remain static. There is no payment account or credit card processing.

The yield sign art is a simulation reference. The face uses a fixed texture brightness, so its white background cannot respond to a headlight like retroreflective sheeting. The crossing uses an approximate light pool and estimated fixture output. Visibility changes with distance, rain, the windshield and the camera. No field illuminance or sign compliance has been measured.

## Turning across a moving driver

The second check covers the player approaching along the opposite lane. A car already too far into the turn to stop will continue through. A late swerve, sudden launch or deliberately driving into queued traffic can still produce a collision. The projected gap is a simulation estimate.

## Signed corridors

**Airfield** directions take drivers to either visitor bay by the yellow scope. Taxis still serve **Airfield gate** on Airport Road. The parking instructions assume an unobstructed aisle. The turn back toward town is a suggestion for a head-in departure. Check mirrors and yield to people before backing out. The red boundary marks the aircraft area. Service vehicles and aircraft still need the open corridor and there is no physical gate across it.

Two lanes run each way on 22 blocks of Airport Road, 55 blocks between Harbor Drive and Airport Road on five cross streets and 20 blocks along the riverbanks. The last two blocks by the harbor, one on each bank, retain local parking. Depot Road and Alder Boulevard narrow at Airport Road. The right lanes turn onto Airport Road and the inside lanes also serve through traffic. Drivers yield for a gap before a turn, taxi stop or lane change. Free overtaking and automatic changes around an obstruction remain open work. Queues depend on the signals. At one of the three clock offsets, both streets had longer waits in both directions. Across all three trials, fewer vehicles left westbound Depot blocks despite a shorter total wait.

Taxis leaving a recessed stop on Airport Road may go around a block to avoid an immediate left turn across the other lane. The 832 m ride from Alder Motors to the opposite curb at Paws Park took 186 to 260 seconds in three traffic simulations. A queue on the near side or a blocked exit can still delay right turns. The Sierra has about 12 cm to spare on each side when centred in a visitor bay. Approach slowly from the right lane and finish parallel to the curb.

The limits cover Library Street on the downtown side of the airport and Harbor Drive. Other streets retain the previous cruise model. The simulated sign finish has a small brightness floor and a limited peak to keep the lettering readable. Real sheeting performance and local legal compliance have not been measured. A bus or tall truck can temporarily hide the far-side arrow.

## Promenade and street lighting

The new rails cover the two stretches adjoining Harbor Pier. They do not extend around the entire shoreline. The pickets are a visual effect, with collision at the rail. Lamp colour and output are artistic estimates. The baked pools do not account for moving shadows cast by people. Screen brightness measurements do not establish real illuminance or lighting compliance.

The [Integra catalog](https://acura.oempartsonline.com/v/2024/acura/integra/electrical--horn) lists high and low horns. The synthesized pairs use representative nominal pitches from the [HELLA horn catalog](https://www.hella.com/forvia-us/assets/documents/HELLA_Horn_Catalog_USA_EN_2024.pdf#page=8). Actual factory pitch, release time and in-car sound pressure remain unmeasured. The listening checks used browser renders and have yet to be repeated on phone speakers.

The guided circuit and its handoff to manual flight are simulator behavior. The lever positions follow the [737 Operations Manual, Flight Controls](https://toulouse747.com/wp-content/uploads/2018/12/Boeing-B737-700-800-900-Operations-Manual.pdf#page=773). The handoff does not model the disconnect logic of a transport aircraft. Flaps and trim are hidden when the HUD is hidden, a menu covers the controls or flight is paused. The guided checks used Chromium touch emulation.

## Ridge Highway traffic and visibility

Ordinary motorists drive to Cedar Pass and turn back on the paved apron. Forest Road 8 beyond the turnaround remains a player route. Buses, taxis, couriers and response vehicles stay on city streets. A stopped vehicle can hold a queue on the two-lane grade. Drivers wait for it to move. The stop layout draws on [FHWA guidance for minor roads](https://mutcd.fhwa.dot.gov/pdfs/11th_Editionr1/part2r1.pdf#page=36) and the lamps on [pedestrian visibility guidance](https://highways.dot.gov/safety/pedestrian-bicyclist/step/step-pedestrians-night). The gap time is a gameplay estimate. The brightness comparison uses rendered pixels and cannot establish illuminance at the crossing.

The four lamp highlights fade out between 115 and 220 m. They use camera-facing shapes and the scene depth buffer. Wet reflections have a shorter range and an approximate road-height profile. Passing traffic still lacks a complete beam and shadow for every light. The vegetation survey covers selected approach positions and the board surface. It does not test legibility in fog or the view past other vehicles.

## Brake pressure and wheel slip

The [Bosch ABS description](https://www.bosch-mobility.com/en/solutions/braking-systems/antilock-braking-system/) informs the pressure feedback. The simulator uses one equivalent wheel across a uniform surface. Left and right tires cannot encounter different friction coefficients yet. The slip curve, wheel inertia, valve times and synthesized pump sound are estimates. The stopping distances describe gameplay only.

## Highway signs and light measurements

The [FHWA warning sign guidance](https://mutcd.fhwa.dot.gov/pdfs/11th_Edition/chapter2c.pdf) informs the symbols. Positions and sizes fit Port Alder’s terrain and sight lines. The hill plaque reports the steepest part of the descent. The 25 and 35 mph limits are posted for the driver. The game does not enforce them automatically.

The [IIHS headlight tests](https://www.iihs.org/ratings/about-our-tests/headlights) cover straight roads and bends. The game uses a shared beam pattern and custom sign response. Screen brightness depends on exposure, viewing angle and weather. The pixel comparison cannot establish real headlamp range or compliance. Text on the small plaques can be difficult to read at a distance on a narrow phone.

## Engine sound and workshop load

The [2024 Sierra specifications](https://www.gmc.com/content/dam/gmc/na/us/english/index/about/download-brochures/2024-models/new/GMTR23CT3002024SIERRALDFYO_032224_FINAL.pdf#page=18) and [2025 Integra specifications](https://www.acura.com/-/media/Files/Vehicles/INTEGRA/2025/Acura_2025_Integra_Fact_Sheet.pdf#page=7) give peak ratings. Intermediate torque, inlet flow, exhaust resonances and shift intervention are estimates. Recordings use procedural synthesis. The comparison does not establish an acoustic match to either factory car.

The load percentage measures simulated positive crank torque relative to rated peak torque. It excludes accessories and idle compensation. A zero reading can coexist with idle fuel use. The cylinder glow illustrates combustion timing and may be hard to see at full speed. Use slow motion to follow one cylinder.

## Library Street gardens

The hydrants are solid scenery. Fire crews cannot connect hoses yet. The blue lenses are only 118 mm across and can disappear at a distance on narrow screens. Detailed firs currently cover the residential stretch along Library Street. Other streets retain their existing tree models.

## Crossing Pine Avenue

The sloped corners cover the signalized stretch of Pine Avenue and 18 intersections on Market Street. The two Market Street bridgeheads need a different design for the narrow decks. Other districts still have full-height curbs at many crossings. The slope and flares affect wheel contact, while the individual tactile dots use a shader. The measurements are simulation checks and do not certify accessibility.

Drivers turning left allow three seconds for a stopped player to start on green. After that they judge the gap using movement. A late launch can still conflict with a car already in the turn. Three rainy views from the new walking route also submitted more geometry. Check those views on physical phones.

People on sidewalk circuits check the nearby crowd before changing sides. They can still wait in a narrow space, especially with a dog. The crossing logic estimates a short stretch of movement. A sudden change in direction can still make two walkers stop close together.

## Street drainage

Runoff is a visual approximation. Water follows the nearest grate, without a drainage network, catchment volumes or simulated flooding. The frame is flush and the contact test uses the middle of the tread. A tire brushing the edge may stay quiet. The sound belongs to the player vehicle.

## Automatic wipers

Blade speed, sensor sensitivity, microphone perspective and the motor sounds are simulation choices. The two reference vehicles have automatic operation in the game regardless of factory options. Light rain occurs during weather transitions and near roof edges. The windshield samples the two Alder Fuel roofs and underground garage depth. Other overhangs can still admit rain. No separate wiper stalk or washer control is available.

The underground ramp dries with depth. The simulator does not track water carried through the ticket gate, a clogged drain or standing water on B1. Open parking structures still use the outdoor weather on lower floors. The spray follows the player's grade and assumes level pavement for background traffic.

## Engine listening conditions

Crossover delay, the transfer through the turbine and the compressor speed response are acoustic estimates. The comparison uses synthesized sound. Filtering below 180 Hz helps isolate the higher harmonics, but loudspeaker distortion, enclosure resonance, automatic gain control and cabin acoustics vary. A physical speaker comparison against the two real vehicles remains open.

The starter uses estimated tooth counts, reductions and acoustic resonances. The gear model affects the sound. Battery voltage, winding temperature and the force required to turn a cold engine are outside this calculation.

## Signal timing

The pedestrian interval runs every cycle even at quiet corners. A late vehicle can delay **Walk** by up to nine seconds without reducing clearance. If the exit stays blocked longer, there may be less time to start. The audible indication follows the crossing the player is facing. It has no real-world sound level calibration or directional speakers on individual poles.

Cars, vans, Route 7 buses and cyclists can wait beyond the line for a left turn. A blocked exit or a late arrival can still cost another green. Port Alder has no separate protected arrow phase. The bus follows a circular centre path. Wheel steering follows curvature but the simulation does not solve tire slip or suspension loads for traffic.

Cyclists use the same lanes as motor traffic. Hand signals, the check over the shoulder and the speed of the push-off are estimates. The bicycle lamps project directional reflections onto wet pavement. They do not light walls or cast shadows.

The Integra and Sierra each reflect two white reversing lenses. Other playable cars still share the existing white spill behind the car. Each side combines brake, turn and reverse illumination in one short cone. Wet reflections use separate lens positions. The brightest overlapping colours can wash out. The wet surface estimates brightness and spread and does not reproduce a particular road material. At the distance where traffic switches to simplified models, the indicator reflections also stop.

## Library Street lobbies

The new glass wraps ten regular corner lobbies between the shopping district and the wider blocks toward the harbor. The alley faces, parking structures and hotel driveways keep their earlier finishes. The glazing shows the room and the street through it. The glass has no live mirror image of passing traffic. The planters sit on fixed sills. Use the front or back door to enter.

The roof check affects falling rain at ground level. The exterior drip line, runoff, wind-driven rain, the sound of a shower through each wall and the change in grip under individual lobby awnings remain unmodeled. The street-facing print uses the same design as the print in the room. Adjacent Cassia buildings repeat that design.

## Beacon Studio street display

Paint samples preview a finish on the B4 display car during the current city session. The active car on the street keeps its own finish. Collecting a display car can advance the studio to another colour. The five wheels are display pieces. The inspection strips and painted surfaces use estimated highlights, so use the window for a visual comparison only. The sidewalk controls select colour by where you stand, and the car model is selected downstairs.

Jumping the test clock with a vehicle parked across a sidewalk can put a pedestrian in the car’s path and stop it. A continuous run cleared the ticket lane.

## Wet pavement at underground entrances

The reflection correction covers the first ramp of the ten public underground garages. It uses the opening and depth of the ramp to estimate how far rain and streetlights reach. The private uphill estate and above-ground parkades use different layouts and need separate checks. The entrance drive was tested in a browser with the car already facing the garage.

## 738 guided circuit

The short clean segment is still a local flight at about 1,165 ft above runway level. The city leg uses estimated speeds for the simulated weight and a fixed distance to slow before base. The separate Gannet Bay flight adds a short regional cruise and a second destination.

The flight equations, cockpit strings and actuator motion have been checked in isolation. The first guidance checkpoint passed its Vercel check. A full browser flight pass remains open. Check the cabin wings, cockpit, mobile travel meter and manual takeover during retraction before production.

## 738 go-around

The guided maneuver supports runway 36 and Gannet Bay 09L with both engines operating. It does not provide single-engine guidance. Manual controls remain available outside the supported handoff conditions. A request below 200 ft from manual flight or 75 ft under guidance is ignored. A go-around from manual flight retains the practice wind.

Chromium exercised a guided go-around in rain at night, followed by landing and taxi back to J1. Terrain checks still cover only sampled paths. Physical device behavior remains unverified.

## 738 model review

The flap travel, fairing profiles, gear linkage and cockpit dimensions are approximations. The gear braces interpolate between the fittings. The lower display shows simulated values and the existing mode strip shows current readings. Neither reproduces a certified avionics suite. The wing clearance sweep sampled discrete poses and excluded the intended contact of the rail with each housing.

Chromium now covers the pilot and side views, all four window seats on final, gear movement from below and a rainy night go-around. The new guide positions, plate thicknesses and clearances are visual estimates. The clearance sweep checks each axle against its two guide slots at sampled angles. Intersections between other features within the same mesh remain possible. Review instrument readability and shadow bias at low sun angles on physical devices.

## Port Alder runway lighting

The runway at 450 ft on final spans only a few pixels on a small screen. Lamp size, fog attenuation, flash duration and the spread of reflections on wet pavement are visual estimates. Minification can merge the touchdown bars into the side rows. The model spreads the four PAPI indications on screen when they would otherwise overlap. Ground reflections cover the runway only and fade with height and distance. Verify brightness, glare and motion on phone hardware, particularly in rain. Port Alder has streets on the extended centerline. It has no full approach gantry or certified low-visibility capability.

## 738 leading edge

The slat profiles, hinge angles, track paths, cylinder dimensions and timing are estimates. All eight cylinders share one travel state. The gear also uses a common position. Asymmetric faults and individual downlocks are outside this simulation. The lightweight aircraft omits the tracks and cylinders. The sampled cylinder clearance check excludes the pin joints and cannot rule out contact between samples or elsewhere in the wing.

The sound uses fitted frequencies, two source positions per system and an estimate of motion from the hinge. It has no measured cabin transfer function or recorded 737 reference levels. Check the balance on phone speakers and headphones.

The inboard flap's 136° swing, 29° nose fold, hinge count and sliding tie rod mounts are visual approximations. The actuators follow the shared leading edge state. The two pointers share one trailing edge angle. Independent hydraulic pressure, asymmetry, jams and load relief remain open. The 121-position check sampled separate assemblies and excluded intentional pin contacts. It cannot rule out intersections between samples or within a single batch.

The full 738 has four trailing edge drives per wing. The inboard case, screw length, link geometry, bearings and rib layout are fitted to the simulator. The root drive follows flap movement without separate torque, wear or backlash. The cabin and flight views keep the cladding fitted.

The jacks in **Flaps → Root** and **Gear** are visual supports. The hangar switches directly to the raised position. The door linkage and tire seal are fitted estimates. The seal is rigid, the diagonal braces telescope and both legs use one gear command and one compression value. Independent hydraulics and downlocks remain open. The lighter aircraft omits the visible pushrods and bellcrank but uses the same door angles. The sweep checks discrete poses and allows contact at fittings. In the stowed view 2.24% of the sampled leg channel still shows the well ceiling through seams. Compare the wing-body joint with close underside photos.

The 738 estimates wheel spin by axle group. The four main tires share a tread speed with separate inside and outside travel in a turn. The two nose tires share one speed. Spin-up changes tire motion and sound. The existing aircraft braking and steering forces still use runway grip separately. The model omits wheel lock, anti-skid valve cycling, tire flex, wheel inertia feedback and hydroplaning. The nose touches at a pitch threshold. Retraction brake strength, snubber friction and the sound balance need comparison with recordings. The new tread and rim profiles are approximations.

## 738 windshield

The windshield air grilles are fixed. The simulator does not yet model defogging, condensation or the two air valves. Check the lower corners on a real phone during a turn and at night. The pilot view still shows the nose beyond the lower frame with the wipers parked.

The outline, arm linkage, blade clearance and water rates are estimates. Rain on the modeled glass appears in the pilot view. Droplets shade the surface without refracting the scene. Adjacent beads do not merge or pool along the rubber. Automatic mode is a crew aid. Manual changes, including wiping dry glass, take effect on leaving the selector view. The probe heat switches between the dials are fixed. The continuous speeds, rain impacts and motor sounds are estimates. Very long frames can combine multiple changes of direction into one audible knock. The first officer’s seat still obstructs part of a far rearward glance to the right.

## 738 guidance panel

The two F/D switches and the primary displays respond to cockpit taps. The speed, course, heading and altitude windows follow preset routes. The knobs and mode buttons still lack independent selection, including vertical speed. Automatic thrust follows guided flight. The F/D bars use the simulator’s route and lift controller, with no real flight computer certification or pilot-selected interception modes. Sightseeing flyovers have no programmed flight director path.

Taking control preserves the primary and map presets from either seat. Free-look panning can clear a preset. The handoff then uses the forward cockpit. Choose Forward before the flare if you are still looking down at an instrument.

At small sizes use Flight control settings for the switches or tap the display to read it closely. Browser tests use emulated touch and a simulated gamepad. Physical control travel, switch reach and screen legibility in sunlight need device testing.

## 738 passenger sight lines

Check passenger camera rotation, zoom and the glance back into the cabin on actual devices. The projection test uses a geometric approximation of the texture cutouts. It checks framing and visible surfaces before overlays, glass, texture filtering and browser effects. The clearance sweep tests sampled poses and omits intentional rail contacts. It cannot certify continuous motion or contact between faces inside a single mesh.

## 738 pedestal

The two flight computers support three simulator presets. Route changes require a stopped aircraft with Park set. The hold on A allows editing during guidance. The close-up pauses flight and the lower rows can fall outside short screens. The alphanumeric keys, climb and descent programming, procedural departures, arbitrary waypoints and independent autopilot modes are still unavailable. LEGS shows direct distances. PROG estimates the two preset crossings to the runway threshold, excluding flare, rollout and taxi. Distance follows the planned path. Estimates assume the normal two-engine profile and steady wind. Detours, unusual flap settings and changes in power or weather can alter actual results. Predictions clear for an engine shutdown and the progress display returns to engine data during a go-around, beyond one nautical mile off track or when heading more than 60° away. The internal clock uses elapsed simulator time. The 1,800 kg crossing minimum is a game setting. Check the line keys and EXEC with physical touch hardware.

The armed speed brake uses one touchdown event with ground speed as a wheel speed proxy. Separate wheel sensors, right strut logic, automatic deployment from reverse alone and hydraulic failures remain open. The radio windows follow the selected destination with fictional channels. Radio tuning, communications, transponder, trim and fire controls on the aft panel are visual only. Gate spacing, trim wheel gearing, trim indication speed and lever dimensions are visual estimates. The active controls still use the existing flight inputs.

The clearance sweep excludes intentional mount contacts and does not cover arbitrary combinations of control positions. Confirm yoke clearance in turns, legibility of the scales, throttle motion and the nighttime brightness from the pilot seat in a live browser. The pedestal behind the start levers still needs radio and fire panel detail.

## 738 map and pedals

The 738 map is a track-up display of the active preset route. The two range selectors work independently. At large ranges the simulated crossing occupies very little of the display and nearby symbols are suppressed as they converge. The airport names refer to the fictional world. The top of descent follows the planned profile even after an early manual descent. The circuit is a reference for the local director. Roll-in, energy and final corrections can carry the actual path away from the drawn arcs. The trend assumes coordinated flight at constant bank and ground speed. Wind is the simulator’s lateral component. The map retains the simulator’s zero magnetic variation. The runway has a minimum display width of five pixels.

The two go-around routes are fictional right-hand circuits. Distances measure straight lines to the next turn or runway. The displayed arcs do not predict wind drift, obstacle clearance or the exact flight path through each turn. The crossing estimate ends when a go-around starts. The captain’s automatic zoom is a simulator aid. Turning the range selector overrides it for that flight. The other pilot’s selection is independent.

The two sets of pedals share rudder and both toe brakes respond to one command. Independent left and right wheel braking and rudder adjustment are outside the current model. Check pedal visibility behind the column, map readability and wind indications during live flight. A view of the isolated footwell omits the pressure vessel.

## 738 nose gear

The nose bay uses a simplified door linkage, telescoping supports and visual snubbers. The two nose tires coast until the gear reaches the snubbers. They share one wheel speed. Independent hydraulic lock failures are unmodeled. The collision sweep excludes intentional hinge, axle, piston and bracket contacts. It checks sampled positions of separate meshes. Check hinge seams and light aim under night taxi and landing conditions in a browser.

## 738 main wheels

Opening radii, the retraction stop, seals and the fairing around each leg are estimates. The seals are rigid. At the upper stop, omitting covered hub hardware changed three edge pixels in one 440 × 273 oblique software view. Check for a flash of rim detail during the first and last frames of travel, especially at night. Verify the new wing-root cuts, lighting, loading time and frame cost on physical devices before release.

## 738 side consoles

The tiller follows the existing blended ground steering input. It has no separate input axis or hydraulic override. The 78° limit applies at rest. The speed schedule and handwheel response are estimates. The marker travel, panel widths and storage recesses are estimates. The latch, mask stowage, chart tray, air outlet and light knobs are fixed. The sight lines and clearances were checked at selected positions. Phone hardware and off-axis viewing still need review.

## Port Alder jet taxi

J1 offers a cold engine start and a scripted pushback. A fresh Stand J1 start has the tug attached. The crew, bypass pin and radio exchanges are implicit. The wheels and towbar follow the nose gear with simplified steering. Both engines must wait for the tug to clear in this version. Aircraft electrical power is available at spawn. For a repeat tow, park within 2 m laterally and 1.5 m longitudinally of the nose wheel mark, within about 7.5° of the stand heading. Stow reverse and spoilers, close thrust and shut down both engines. The tractor carries a rigid towbar and follows a prescribed path. Crew signals, chocks, the actual pin and obstacle detection during dispatch remain unmodeled. Taxi below 25 kt and slow to walking pace for the corners. Ground clearance uses wheel footprints and selected wingtip, nose and tail points near the occupied row. It does not track collisions with individual vehicles or people. There is no ground controller or automatic taxi clearance.

Taxi A, Depart 36 and Taxi to J1 are optional gameplay assists for the local circuit. The steering preview, taxi speeds, hold margin and 600 kg departure fuel threshold are estimates. A manual arrival must stop aligned within 3 m of the runway centerline before the lead-off at C, with Park set, reverse off and both engines at idle. If the jet passes the turn, the pilot must taxi manually. Guided departures start in calm air. If the pilot takes over with practice wind enabled and requests a go-around, the wind continues through the next approach.

### J1 passenger route

On a cold **Stand J1** start or after shutdown at the stop mark, choose **Enter terminal**. The stairs and door operate on an accelerated eight-second cycle. The simulated single hinge, sliding guard, support legs and passenger route are estimates. There is no manual stair driving or cabin walk-through. A cold start keeps the tug attached. An arrival keeps the tug away until called.

Follow the marked route or choose **Walk to bags** and **Walk to exit**. The J1 walk ends at the Airport Road curb. The taxi sign identifies the pickup point. A ride from that curb, unrestricted city walking, departures upstairs and persistent luggage remain open. Use **Walk to J1** and **Board 738** to resume. Physical touchscreens and controllers still need testing.

## Gannet Bay

The 41 NM outbound crossing is the first regional flight. Guided arrivals use 09L. The other strip supports wheels, with no guided arrival or taxi service. Taxi to B2 needs a stop before the E2 turn on 09L, aligned and within 3 m of the centerline, with Park set, reverse off and engines idling. Passing the exit leaves manual control available. Selecting Gannet Bay in the hangar or away from the hold starts a new flight from Port Alder.

To keep the current aircraft at B2, shut both engines down and call the tug with Park set. **Stand B2** starts a fresh cold aircraft with 6,450 kg of fuel and a tug already attached. The guided departure follows E4 to 27R. A manual departure from elsewhere on the apron requires manual taxi. The return uses a fixed approach through South Inlet. Full gate-to-gate hand flying still needs verification.

Quay Street and Ferry Pier are accessible from Terminal B. The downtown grid beyond the quay is distant scenery. The north ridge follows its mesh and the city uses building volumes for the aircraft position check. This does not cover the entire wingspan or small rooftop equipment, foliage and individual crane parts. Airport ground equipment and the smaller islands still lack detailed collision checks. Only gate B2 has a moving bridge. Ground crews, the remaining gates and the city street network still need work. Guided flight uses calm air even in the rain preset. The chart shows a schematic route and the airport, without a missed approach overlay. The 1,800 kg minimum at the hold is a game safeguard. There is no dispatch calculation for alternates, winds or required reserves.

### B2 terminal

Choose **Enter terminal** after shutdown or at a cold B2 stand. A camera transition places the passenger just outside the forward door. Boarding returns control after the bridge retracts. Free walking inside the 738, a continuous door swing and an adjustable bridge slope remain open. The airport walking area ends at the pickup curb. Choose **Taxi to pier** there to cross the sound. At the waterfront, **Walk to taxi** leads to the pickup point for **Taxi to B2**.

A passenger may collect one nearby case per visit. The case leaves the carousel and the walking display records the pickup. There is no checked baggage inventory across visits. Walkers collide with walls, doors and fixed furniture. Other travelers have no collision response. The rain mask approximates the bridge and canopy with rectangles. Physical phone and controller testing remains open.

### Quay Street and Ferry Pier

**Take wheel** allows accelerating, braking and steering within the taxi lane. The car follows the road curvature and assists with speed limits, lane edges and the final 9 m at each stop. Free driving, reversing into parking spaces and using a personal car in Gannet Bay are future work. The return route includes both turning loops, making it longer than the outward ride. Oncoming vehicles follow predetermined routes. There is no passing or crash response.

Bay Roasters is open on the promenade. The other market buildings and the ferry are exterior models. The café uses an accelerated six-second brew. The cup appears on the drip tray and at the window. Carrying and drinking use passenger state without hand animation. The drink lasts for one terminal visit. There is no payment or simulated café staff.

Boarding the ferry and walking into other districts remain open. Light pools on the road approximate beam spread and wet reflections. The hybrid sound is synthesized from speed, acceleration and slope without a battery charge or power split simulation.

The distant B2 shadow assumes the aircraft and service equipment stay parked during a passenger visit. If new ground operations move equipment through the aircraft's shadow area while the player is away, refresh the depth map for that motion. Pixel comparisons cover the two existing ride directions and return to the aircraft. Device-specific context recovery remains unverified.

## 738 landing indications

The simulated receiver automatically selects 36 or 09L and uses height above the runway. Real frequencies, surveyed obstacles, antenna interference, published decision heights, coupled autoland and a second independent receiver are outside this implementation. Use the runway visually for the flare. A hollow diamond is off scale and LOC alone gives no vertical guidance. The 137 kt manual reference uses the existing fixed approach speed.

Manual capture requires a descent within four nautical miles, above 100 ft, near centerline and within the glide scale at 120–165 kt. The initial tests used Chromium with emulated touch. Check physical phones, irregular frame pacing, wet crosswinds and full hand-flown departures separately.

The 738 clock counters use flight and elapsed time in the simulator. The two EFIS panels share the flight path vector switch. Flight control settings also offers a larger touch target. The rising runway uses simulated height above runway level as a radio height estimate. The flight path marker shows instantaneous velocity and cannot predict where the jet will land. The range knobs work. The other rotary selectors, the center traffic switches, the clock buttons and the fire warning switch are visual details. The master caution follows four simulated groups and clears as the fault resolves. Fire detection, acknowledgement and recall logic remain open.

The 738 roll mixer models panel motion. Wheel travel, deflection limits, actuator dimensions and rigging are estimates. Lift loss, disturbed wake and roll authority are estimates based on the two banks of flight spoilers and the ground pairs. Individual panel pressures, failures and hydraulic circuits remain unmodelled. Sampled piston clearance does not cover every possible intersection between wing parts.

The 738 uses the published approximate winglet angles as references. Section slopes, the 1.65 Hz first-mode frequency, damping, roll contribution and load limits are estimates. The pylon and inner wing box stay rigid. Aerodynamic loads drive the visual response in one direction. Flex does not feed back into lift, drag or flutter. The near-ground wing surface and position lens still need an in-person mobile review.

The 738 lamp positions follow the NG layout. The flash shape, intensity, viewing angles, automatic activation thresholds and reflected colours are estimates. The light on the fin, wing and engine cowls comes from fitted surface weights. Other aircraft, ground crew and nearby buildings do not receive this spill. The wing and logo lights follow ambient darkness when selected. The ten independent switches simplify the actual NG layout, which has a combined position and strobe selector. Opening the simulator overhead pauses time. Manual selections last until Auto all or a new flight. The tug lock and automatic schedule are gameplay choices. Reduced motion trades the flashing pattern for steady markers.

The divide and surrounding coastal hills are visual scenery. Only the existing drivable valley has a matching physical height surface. The corridor checks sample the guided routes in still air. They do not guarantee terrain clearance for a hand-flown turn or a different wind. The distant outline still has angular peaks and the forest colours represent canopy cover. Individual trees are limited to the more detailed areas.

The 738 forward lamps use fitted cones on airport pavement. Wet glints are local estimates. Only the short-range nose spotlight also illuminates ordinary city geometry. There is no separate occlusion map for the wing lamps, no retractable landing light pair and no scattering through rain or fog. The captain can see closer pavement while taxiing, but on the two tightest turns on C the paint still passes under the nose. The APRON board gives the next turn direction. Use Nose or Orbit to inspect the ground in these turns.

### Android package

The APK requires a current Android System WebView and hardware WebGL 2 support. Closing the game, a renderer restart or memory pressure can end an unsaved drive or flight. A physical Android installation, rotation around camera cutouts, audio focus, Bluetooth input, thermal behavior and sustained frame rate remain unverified. App storage is separate from the browser. Install a higher-version APK signed with the original key to update in place.

### South Inlet farms

Sunflower Walk is at the first house, beyond the two rows of hay. The sliding gate is local to the current visit. It will reopen if a player or the car occupies its track. Stand back from the opening to close it. The crop sways in a repeating breeze. Walking through the plants leaves them intact, and the rows cannot be harvested. At altitude the field uses strips of colour in the valley map.

The round bales are fixed obstacles on all eight house lots. Their positions and clearance still match the original loop. The individual soil shadows and cut grass along the wheel track are specific to Orchard Farm.

Southport traffic has priority. The driver turning left from Marina Way checks the gravel drive again after starting out, while there is still room to brake. Wait for a vehicle already swinging across the junction to finish the turn.

The orchard casts a fixed daytime pattern on the ground. It fades with cloud cover and at dusk. The shade underneath the trunks stays in place. Individual leaves do not cast moving shadows on a passing car. Only the low apples by the picking sign can be harvested. Fresh cider is available at the stand.

Orchard Walk, the bridge decks, porches and both farmhouse floors are accessible on foot. The front door, hall switch, fireplace, coffee machine and selected seats work. The windows are fixed and most other furnishings are decorative. Light, door and fire settings are local to each house for the current visit to the simulation. **Orchard Farm** routes cars to the garden. **South Inlet** still ends at the Marina Way curb. The Buildings directory offers direct walking travel to the garden gate. Traffic crosses the entrance on Southport but does not circulate on the farm lanes. Driving beyond the visitor route is free exploration. Directions use the Orchard Walk entrance and do not plan detours around the canal. The gravel grip setting is an estimate. The stand serves cider. The labeled crates are for display. Follow the path under the arbor to pick apples from the trees. The barrel uses the two-second counter timer. It does not track remaining cider or take fruit from your bag. The eight residential farms share a floor plan and yard layout. Distant houses use painted panes. Glazing and the furnished rooms appear within 72 m. The close crops, garden beds and porch trim disappear at distance. The gravel, ditches and wheel tracks use the rolling terrain material. The ruts have no collision depth. Water levels are fixed. The flight obstacle grid covers buildings and windbreaks but omits small equipment, parapets and pump gates.

### 738 flap inspection

The six carriages and two root drives use estimated dimensions and a fixed 24 mm lead. **Nut** illustrates a single circuit and uses one orange ball to make the direction visible. Counts, groove shape, running clearance and speed are estimates. The model omits contact forces, preload, slip, hydraulic pressure, drive loads and jams. The root drives use a separate shoe and link. The lighter aircraft used as scenery retain closed covers.

All six detailed covers share a hardware layout scaled to each bay. The lower inspection catches are fixed. The roller checks cover travel at 0.1° intervals. The other surveys sample the cover against the skins and the bearing path against the section at its reference angle. These checks cannot establish clearance between every part under load or tolerances on a real aircraft. Manual orbit can put parts behind buttons. Physical phone performance and visibility still need verification.

### 738 standby instruments

The standby display reads the same aircraft state, heading and approach receiver as the main instruments. There are no independent pitot, static or inertial faults, battery depletion, startup alignment or magnetic variation. RST blanks the attitude for ten simulated seconds and then reacquires it. Pressure uses standard atmosphere and both airports use zero field elevation. BCRS demonstrates reverse sensing on the available front course. Neither airport broadcasts a separate back course. After a go-around, localizer indications can return during the climb while the transmitter is still ahead.

Use **Cockpit → Standby** or **K** for the close view. In flight the small BARO targets require precision on short landscape screens. Comma and period turn the selector when focused. Hardware touch and legibility checks are still open.

### 738 passenger map

The map redraws at most twice per simulated second during uninterrupted flight. It uses simplified shorelines and relief. The flight information page reads the aircraft's atmospheric model and the speed of the reference point. The estimated time is available on valid regional approaches and crossings. It excludes taxi time. A local circuit, go-around or off-route flight can have no estimate.

Only the window seats in rows 10 and 24 have an interactive display. Other displays show a common welcome image. The port, socket and button shapes below the screen are fixed. The recording uses Chromium touch emulation and software WebGL. Screen readability and sustained frame rate on actual phones need checking.

### 738 rear service area

The centre trolley responds to taps, M and the cabin control. The other four trolleys, appliances, rear doors, lockers and lavatory fronts are fixed details. Use L1 for boarding and leaving the aircraft. In flight the camera can inspect the galley and the cart remains secured.

Cart dimensions use an ATLAS half cart as a reference. The brake linkage, travel, operating times and cabinet design are estimates. The cabin layout does not change passenger payload or centre of gravity. The two rear pairs of windows remain in the skin behind partitions. No evacuation, loading or certification claims follow from these dimensions.

### 738 cabin illumination

All 30 rows have overhead fittings. The four available window positions can operate the twelve lamps in rows 10 and 24. Other rows, air outlets, the blue crew-call switch and the volume keys are visual details. A new aircraft starts with the reading lights off. Light settings persist while changing cameras on the same flight.

Panel dimensions, colour, brightness and beam spread are estimates. The cabin calculation lights the seat materials and nearby trim. It has no electrical load model, moving shadow map or certification photometry. Very short displays can show some perspective distortion at the edge of Look in. Use Screen to read the passenger display straight on.

### 738 cockpit dimmers

The P1 and P3 controls use one brightness shaft per display. The simulator does not model the separate inner weather radar and terrain contrast knobs or electrical bus faults. Minimum brightness keeps the flight data readable. City lighting provides one ambient input in place of individual light sensors. The floodlights approximate local falloff and surface direction without casting new shadows. The colour and intensity are artistic estimates. Physical phone brightness, glare and sustained rendering speed remain unmeasured.

### 738 control wheels

The 87.5° roll, 8° forward and 11° aft travel are estimates. Both trim switches move together on each command. Split switch failures, trim motor timing, force feedback, microphone controls and the autopilot disconnect horn remain unmodeled. The reminder drums are local to the current aircraft session. The printed checklist uses the simulator’s fixed speeds. It is for gameplay only.

Wheel inspection deliberately lowers the camera. Use Forward or Home to fly with the runway and approach cues in view. The drag and simultaneous tap checks used emulated Chromium touch input. Real phones and mobile Safari still need testing.

### A380-class circuit and manual flight

- Port Alder 18/36 is 1,740 × 60 m with two 7.5 m shoulders. The 20 t fuel start is a sandbox short-field exercise. A heavy departure or late landing can run out of runway. These simulated clearances give no real-world operating approval. For W1, slow to under 10 m/s in the second half of runway 36, well before the turn 226 m from the end. Keep the nose aligned, reduce to idle and stow reverse. Guidance declines late or misaligned turns. B3, guided circuits, automatic landing and the choice of exits remain at Gannet Bay. Changing airports starts a new flight.
- W1 has a single outbound tow to runway 18 with 1,680 m remaining. The service action sets 20 t of fuel after shutdown and restarts the fuel-used counter. The fuel exchange is instantaneous. The service lanes are marked but have no fuel trucks. The pilot checks for traffic at the hold. There is no tower clearance or automated runway reservation.
- The 60 m south stopway leaves 30 m to the centre of Alder Boulevard. The 48 m north stopway leaves 22 m to the centre of Depot Road. They provide emergency braking space only. In a simulated wet abort on 18 at 20 t fuel, a half-second delay at 134 kt left 26 m ahead of the nose. After 0.8 s the nose wheels reached grass. These short clearances are specific to the game.

- Wing bending estimates load from flight motion. The nominal 1.85 m tip rise, panel deflections, actuator rates, strut paths and hydraulic sounds are approximations. The model omits independent hydraulic failures. Tire compression and structural vibration are estimates. The synthesized fan and exhaust mix has no measured Trent 900 sound calibration. Check fan aliasing, fine panel seams and audio levels on physical phones. Sampled tire clearances and coplanar faces do not cover every contact or view angle.
- The A380 uses estimated track stations, rotation angles and lateral load response. The clearance check uses a level runway, fixed strut length, zero bank and a rotation about the aft axle. It does not cover uneven pavement, tire compression, lateral drift or the whole aircraft at every attitude. The exterior camera follows wing displacement with conservative boxes. Light seen through an open flap slot is intentional.
- The A380 uses approximate blade profiles, starter thresholds, thermal response and shaft acceleration. The short start omits pneumatic supply limits, faults and FADEC protections. Shading smooths passing blades at speed. The spinner can still appear to reverse or slow down when a display samples near a multiple of its speed.
- A380 wheel speeds are independent per axle. Paired tires share an axle speed. Strut travel, damping, truck pitch and touchdown sounds are estimates for a flat runway. The first tires can touch slightly above the indicated zero, which represents the loaded stance. The flight model still computes braking for the whole aircraft. Individual anti-skid valves, tread wear and hydroplaning remain open. Grouping the main wheels can submit off-camera tires in a close wing view.

- The 380 supports a guided B3 to B3 circuit. **New flight** resets the session after docking. The tug appears on reset. After takeover you can resume taxi guidance to B3 from a suitable straight. You cannot resume the guided airborne circuit. At B3, **Enter terminal** moves the player from the selected view to the bridge threshold. You can walk back inside either vestibule. The jumpseat bulkhead ends that walk. **Board A380** restores the flight view. A continuous walk through the seat rows, moving door leaves and stairs between decks remain open.
- Manual handling uses the current fuel mass, simplified lift and drag, assisted pitch and bank, and selectable east-west or north-south wind. It does not simulate the manufacturer's control laws, engine failures, full ground effect or certified limits. Terrain and structure checks near the centre do not cover every wingtip or nacelle. Ground handling includes the grass on the Gannet Bay airport island.
- Each cabin represents a 12.15 m section with one aisle and one window viewpoint. The cabin geometry is visible from passenger views. Exterior windows still use a lit surface. There is no path through the bulkhead curtains yet. Bins, trays and reading lights are fixed. The passenger map is schematic and the audio filtering is an estimate.
- Engine starts, sounds, aircraft contours, tug movement, gear folding, flap travel and airspeeds are estimates. The guided approach does not respond to wind. Surface moisture increases the distance to slow to taxi speed. Because the aircraft then spends less time at low speed before the same exit, the wet demonstration can finish sooner. Checking wheel paths does not establish clearance against every obstruction or certify the fictional airfield.
- Free orbit can pass through nearby equipment. The parked aircraft at B3 uses a fixed ground shadow in the other flights. The views do not exchange live traffic between tabs. Lantern Point is currently flight scenery.

- The 380 panel shows simulated speed, height above field and guidance state. The manual speed readout uses air-relative speed without instrument calibration. It does not compute air data or barometric altitude. The screen layout and pilot eye height use Airbus references. The remaining station measurements, simplified page artwork and audio filters are estimates. The autopilot knobs, sidesticks and most switches are visual only. The wipers follow precipitation without clearing a simulated water film. Pilot views hide the exterior shell, including its shadow.
- B3 uses the guided aircraft position for closing distance and stop cues. There is no independent sensor or manual docking mode. The arrivals gallery passengers, baggage carts and cones are static. The islands have flight terrain but no settlements or ground routes yet. Turbine speeds vary by shaft and ignore local wind. The obstacle boxes approximate the swept volume.

## Sound Landing

The 380 window shows the wheel only briefly during the climb. Individual struts are thinner than one pixel from the far side of the airport. The wheel uses a solid collision envelope for flight, including the openings between cables. Check those clearances and the change in detail on a physical phone.

The ride starts from the 738 at B2 or the 380 at B3 in Gannet Bay. Passengers transfer directly between the marked boarding points and the ferry or cabin. The ferry follows a scheduled path with simplified water motion. Its position belongs to the current session. Starting a separate 380 flight does not carry a passenger or a sailing in progress across tabs.

## Camera clearance and surface stability

The 380 exterior guard approximates the fuselage, tail, wings and nacelles. Very close views can still intersect ground equipment, landing gear or structures elsewhere. The triangle scan catches matching corners, including mirrored panels. It cannot identify every crossing triangle, moving joint, shadow artifact or thin detail that shimmers below one pixel. The Skyhawk glass deliberately shares the frame shape and passes a strict depth comparison only at the cutouts.

Logarithmic depth can increase fragment processing cost. Check sustained frame rate and temperature on phones. Browser emulation has not established either.

The partial overlap check finds pairs of flat triangles with a common plane. It skips very small faces, shader displacement and deliberate strict-depth glazing. Its counts include plates that touch back to back, even when the contact is entirely inside a part. Intersections at an angle, shadow aliasing and subpixel highlights need separate inspection.

### Checking motion in the city

A scan of an unplaced scene can report buses, lifts and balloons stacked at their local origins before the first update. It can also report distant lights whose vertices are positioned by shaders. Check an updated scene at the relevant position and review actual frames. Exact triangle matching cannot establish clearance between crossing panels, subpixel shimmer, transparency ordering or depth on another GPU. The latest street checks used Chromium with emulated touch.

### Gannet Bay ground surfaces

The overlap check still finds adjoining objects with facing end plates and matching paint at intersections. Examples include the roofs on shore, the B2 gallery and crossing yellow stripes. These results include internal interfaces. Movement near thin railings, lighting, shadows, transparent glass and the limits of streamed detail still needs checks on mobile GPUs.

### Passenger sound

Footsteps and environmental sound are synthesized from the simulation. The airport hall has no measured reverberation. Motor and water sounds are estimates for fictional vehicles. Sound changes at the transition into walking mode. A full mix of passing aircraft, crowds and other moving traffic remains open. Headphones, speakers and mobile audio focus need physical testing.

### A380 wheel detail

The footprint uses nominal tire size. The circular tread stays rigid under load and the pavement contact shadow is an approximation. The B3 visitor retains the rim and hub geometry with simpler sidewall paint. The A380 clearance sweep samples a conservative tire envelope against the bay, doors and airframe. Hydraulic hoses, steering linkages and the tow fitting still need a separate clearance check.

### A380 lift dumping and air noise

Lift dumping uses aircraft speed, power, reverse, braking and main truck contact. Timing and angles are estimates. Actual Airbus control computers also consider system availability, validated wheel speeds and other interlocks. The simulated airplane has no individual hydraulic faults. The flap and spoiler sound spectrum needs comparison with calibrated A380 recordings and physical headphone and phone output.

### A380 high lift

The angles use the Airbus briefing schedule. The flight model uses simulator airspeed for configuration changes. Transit time, rail shape, aerodynamic coefficients, slat lock and load relief margins are estimates. Cruise inhibition, drive failures, asymmetric extension and the hydraulic supply network remain open. The geometry sweep checks slat shells against the fixed wing at sampled loads. The rails intentionally enter the spar. Internal rack teeth and rollers are outside this clearance check. The new drive sounds use synthesis and need physical speaker testing.

### A380 reverse thrust

The two sleeves move together. The simulator estimates the travel, number of vanes and doors, fan rundown threshold, power curve, acoustic levels and braking force. It omits asymmetric failures, electrical control logic, oil and temperature limits, gas recirculation and crosswind effects on the reverse jets. The guided ground path still controls its own deceleration. Manual braking integrates the reverse force. The mesh checks sample travel at fixed intervals and exclude deliberate fixed attachments.

### A380 takeoff sound

Fan-face velocity, pulse variation, directionality and the transition into supersonic flow are estimates. The calculation uses standard temperature with height above the simulator runway and ignores pressure recovery and actual weather temperature. The recordings compare simulator revisions. There is no calibration to measured Trent 900 sound pressure or physical phone speakers.

### A380 inspection lights

Beam spread, fixture stations and brightness are visual estimates. The lights affect the aircraft locally. They do not calculate ice accumulation, self-shadowing from each pylon or light scattering by individual drops. A pilot can force the lights on at the stand. Auxiliary electrical buses are not simulated.

### A380 signal lights

Flash widths, beam angles, reflections and intensities are estimates for the flight cameras. The beacon and strobe logic is automatic. There is no electrical fault or lamp failure simulation. The static city aircraft carries unlit lenses. The daylight comparison covers the inlet and the inboard spar, leaving other possible shadow artifacts outside that comparison.

### A380 gear acoustics

The left and right mechanisms of each main gear group share one sound source. The spectra, impact response, transmission through the cabin and hydraulic hiss are approximations. The comparisons use simulated approaches and software audio rendering. No A380 sound-pressure measurements or phone speaker tests have been made.

### A380 powered gear doors

The mounting stations, cylinder dimensions and rib spacing are estimates. The model follows gear travel without simulating hydraulic pressure or leaks. The work light is a visual aid in the Gear bay camera. It does not represent an aircraft lamp switched on in flight. Clearance checks use discrete poses and stepped tire profiles. They cannot rule out every intersection under load.

### A380 spoiler drives

The cylinders, attachment points and plumbing are visual estimates. Each panel has a modeled drive. The simulator does not model the separate backup electrical systems or hydraulic supply failures. The geometry sweep covers the cylinder assemblies and selected skins. It does not establish clearance between every bracket and fitting.

The full mesh remains in memory when stowed. Opening even one bank updates the hardware on both wings. Check the first motion after a long cruise on physical mobile GPUs.

### A380 spoiler airflow

The spectral balance, turbulence and directivity are listening estimates. The research describes generic spoiler geometries. The simulator recordings do not establish aircraft sound pressure levels. Eight projected panel sources on each side share a stereo position, so individual vortices cannot be isolated by moving the camera.

### A380 flap geometry

Track stations, clearances, lever lengths and fairing travel are estimates. The inboard support uses a simplified local actuator. The fitted panel path represents the rear constraint without a separate rear-link solve. The geometry checks sample a finite set of poses and exclude the intended pin and mount contacts. They cannot certify clearance under every load.

### A380 drive sound

The shaft pitch, roller resonance and propagation through the cabin are synthesized estimates. All six supports on a wing contribute to a single stereo position. The model does not simulate individual hydraulic motor failures or trace reflections through the structure. The level readings are digital signal levels, with no physical sound pressure calibration.

### A380 buffer layout

The wing deformation loop expects packed floating point XYZ positions and normals. If the wing builder or wheel-well cutter changes to interleaved or compressed attributes, update the loop and rerun the parked and active pose comparisons.

### A380 roll control

The simulator uses the published sub-300 kt aileron ratios throughout its flight envelope. High-Mach retuning is unresolved. Maximum angles, selection of strong roll demand, hinge positions, local profiles, and the contribution of each control to wing bend are estimates. The model does not reproduce the full Airbus control laws or servo hydraulics. The manual bank controller still uses the pilot's roll demand.

### A380 turbine acoustics

Air turbine gearing, spin-down time, combustion levels and directivity are estimates. The sound is synthesized and has no absolute sound pressure calibration. A shared cabin filter represents insulation. Structural vibration, propagation delay and reflections from the ramp and terminal are unresolved. The B3 start still uses accelerated timing.

### A380 fan exposure

The airfoils, fasteners and liner are visual approximations. Exposure approximates the combined reflections of the moving blade faces. The spinner can still appear to turn slowly or backwards at low frame rates. Pausing reveals the actual simulated angular position. The lip uses the scene's environment lighting and an approximate horizon tint.

### A380 gust response

Gusts change wing loads, flex, surface deflections and the resulting spoiler sound. The aircraft centre of mass still follows the manual or guided flight model without a gust disturbance. Only positive load relief is modeled. The stationary weather field, near-ground fade, low-speed and landing inhibits are simulator choices. The motion traces measure this model and cannot establish aircraft certification limits.

### A380 strakes and cowl finish

The fins change the silhouette only. Airflow around the strakes is not resolved. Panel locations, warning symbols and catches are visual estimates. The two sides share a mirrored finish. Access covers stay shut while the inboard reverse sleeves move. At close range the parked aircraft submits more offscreen geometry than it did when each part drew separately.

### A380 flyby

The propagation estimate assumes locally straight subsonic motion. It updates engine pitch and spatial cues using the current engine state, without replaying earlier throttle changes. Gear impacts retain their own delay. Reflections, masking by buildings and Doppler shift for all airframe sounds remain open. The observer can cut to a new position during a turn and does not check all terrain for obstruction.

Separately, while inspecting the parked widebody from the 738 at B2, zooming Orbit out could put the 738 camera behind the terminal facade. Dragging the view restored visibility.

### A380 pitch control limits

The 1.25°/s trim rate, pitch response and guided trim schedule are estimates. Manual flight retains the sandbox trim adjustment. It does not reproduce Airbus flight control laws, hydraulic channel failures or elevator asymmetry.

### Auxiliary power

The PW980A sequence is automatic at B3. Door geometry, motor speed, exhaust details, free-turbine acceleration, compressor loading and sound frequencies are estimates. Generator bus, pack, fuel and bleed pressure networks, faults and manual overhead controls are outside this model. The main engine start schedule still uses the shortened B3 demonstration timing.

### Wing seat and pavement response

The aft window uses a repositioned upper cabin section. The aisle is local to that section. The two asphalt profiles, axle weight shares, joint heights and structural resonances are estimated. The apron uses the painted grid, while the runway response approximates roughness below the visible surface. Small tip excursions at taxi speed can be hard to see in a wide shot.

### A380 rudder

Both leaves share the yaw actuator and the full mechanical travel at all speeds. Rudder travel limitation with airspeed, yaw damper and independent hydraulic faults remain open. The hinge line, fairing, recess, seals and dischargers have estimated dimensions.

### A380 cabin acoustics and fresh air

The cabin model assumes working electric fans, a normal automatic start with a common manifold, and an external ground air unit at B3. Relative flows, the timing of valve motion, engine bleed availability and transmission from wing to seats are estimates. It omits thermal control, pressure control, zone faults, individual vents and manual overhead operation. Audio recordings are synthetic. A mobile viewport in a desktop browser cannot establish phone audio latency, loudness or battery use.

### A380 Flyby acoustics

The delayed engine state assumes locally straight motion and uniform air at the current altitude. The buffer clamps to the oldest available state on a fresh start or at an extreme closing speed. Engine propagation uses simulation seconds, while Web Audio envelopes use real seconds. The delayed states cover engines and tire contact. Airframe mechanisms and the APU still use current control states. Ground reflections and atmospheric absorption remain unmodelled.

### A380 outer wing

Wing rise comes from a damped load model. The outer sections twist and the fuel load is symmetric. Independent tank distribution, elastic deformation of each hinge and structural failures remain open. Fence dimensions, lamp internals, the airline colours and discharge wick spacing are visual estimates. Tiny fittings may disappear at distance. The camera follows the centre of the aileron group, so a large bank can move the edges behind controls.

### A380 landing cues

The partial command fractions and surface rates are estimates. Tire puffs represent a pair of wheels on one axle and wet spray represents a whole truck. Density and spread are visual approximations. The simulation has no measured water depth, crosswind transport of mist or engine ingestion. The nose and mains are separate sound sources, with the four main trucks mixed at a common station.

### A380 forward lighting

The automatic schedule approximates crew selection for the circuit. It does not model independent switch positions, lamp warm-up or failures. Lamp placement, beam widths and output are estimates. The two landing reflectors at each root share one projected beam, as do the three takeoff reflectors on the nose gear. The detailed footprints and wet reflections apply to registered airfield surfaces. Other scenery receives only the weaker forward spill.

### A380 elastic wing

The coupling gives about 2° of washout at 1.85 m of tip rise. It is an estimate for the visual and audio model. It does not solve an independent torsional vibration mode or feed the local angle back into the lift calculation. Timing and mobile views have only been checked on the host and in browser emulation.

### A380 rotor sound and response

The gas path uses estimated response times, rotor trims, temperature and acoustic levels. The fan diameter, blade count and shaft speed references constrain the frequencies. The model has no proprietary engine maps or calibrated in-cabin measurements. The comparisons used rendered stereo audio and digital signal analysis. Physical phone speakers, headphones and cockpit sound-pressure levels remain unverified.

### A380 visible wake

Rain approximates air close to saturation. The simulator estimates intensity from incidence, flap extension, wing loading and spoiler deployment. It lacks a measured humidity profile and cannot predict wake separation distances. The 1.38 s visual history represents short-lived condensation only. Atmospheric circulation can last much longer.

### Engine strake condensation

The streamlines are visual approximations of the attached vortices over the leading edge. Rain stands in for high humidity. The model estimates the local pressure drop from wing loading and incidence. It does not predict icing or calculate the change in stall margin.

### A380 windscreen

The manual slow and fast rates come from the aircraft training manual. Auto is a simulator aid. It uses airspeed, current rain and a fade from 640 to 980 m, and parks above 255 kt. The drop pattern, motor timbre, wipe paths and drying times are approximations. Parked scenery aircraft have fixed blades. Switches live in the flight menu.

### Four-engine approach sound

The model estimates part-load trim and inlet noise. The NASA research describes general fan behaviour. It provides no Trent 900 recording or aircraft-specific gains. Relative beat strength is a diagnostic for these simulator renders. The effect varies with camera position, engine power, wind and speakers.

### A380 pylon dynamics

The inner and outer responses (3.6 and 3.05 Hz), thrust moments, damping, travel and service panel layout are visual estimates. They lack measured A380 modal data. The pitch mode affects rendering, sound location and condensation. It adds no thrust or lift to the flight model. Sampled clearances cover the sleeve and leading edge only.

### Fan appearance

The blade count follows the [Rolls-Royce Trent 900](https://www.rolls-royce.com/products-and-services/civil-aerospace/widebody/trent-900.aspx). Blade profiles, paint geometry, angular exposure and the response of the metal to light remain estimates. A real camera can show different aliasing with shutter speed. The simulator retains true shaft angle and restores the full geometry on pause.

### Landing sound limits

The strut resonances, airframe transmission and contact gain are estimates. Contacts on a leg between two audio frames combine into one response. Wing and body legs share the main gear propagation delay on flyby. The sample comparisons are matched procedural renders, with no measured A380 sound-pressure calibration.

### Bypass outlet sound

The fan spectrum uses a research fan as a starting point. Exact Trent 900 spectra, levels, liner attenuation and directivity remain uncalibrated. In-browser measurements do not predict a physical phone’s speaker or audio-thread limits. Delivery through the production host requires a separate public bundle check after the Git push.

### A380 wing hardware

The rib, access cover and motor package dimensions are estimates. The backup pumps are visual details. The collision sweep checks the spoiler upper skin and flap panels at sampled loads and angles, excludes intentional flap lug and carriage yoke contacts, and does not cover the whole aircraft.

### A380 hydraulic model

Full travel takes 1.16 s out and 1.45 s back at the published maximum rates. The simulation uses those rates under normal hydraulic power and approximates the linkage. Hydraulic pressure losses, backup-mode transitions and individual fault behavior remain outside this model. Valve spectra and levels are procedural estimates.

### A380 outlet harmonics

The NASA fan test informs the direction and relative emphasis of the second harmonic. The sideband levels, blade phases and spectra remain estimates. The audio samples are procedural Chromium renders at 44.1 kHz. The comparison does not establish real Trent 900 sound levels or phone speaker response.

### A380 night inspection

The wing inspection light is a virtual viewing aid with approximate falloff. It adds no shadow maps and does not simulate an extra airframe lamp. Tests used Chromium with software WebGL and emulated touch. The sampled areas cannot rule out flicker elsewhere on the aircraft or on physical phones.

### A380 fairing clearance

The lower hinge, seal profile, crown clearance and access panel locations are estimates. The swept checks cover selected component pairs at two loads and discrete settings. They exclude intentional mounts and the seal's shared edges. The first support at the wing root still needs a closer look at how it meets the belly fairing. The close underside comparisons use a repositioned inspection camera.

### A380 door dimensions

The wing gear leaf boundaries, auxiliary fold ratio, root fairing sections and inspection panel markings are visual estimates. The body gear centre and auxiliary doors still use simplified linked panels. Clearance checks cover sampled poses and allow actual attachment points. Physical phone GPU and speaker checks remain open.

### A380 gear audio calibration

The recordings use original synthesis in Chromium. Layer balances and cavity resonances are estimates. Each assembly has a single moving acoustic centre. The microphone position and playback device affect the contribution below 120 Hz. No in-aircraft recording or physical phone was used for calibration.

### A380 slat geometry

The station layout and panel count are based on Airbus material. Track section, aperture size, seals and cover spacing are estimates. The visible running faces follow the movement, with no internal pinion teeth or roller bearings. The sweep checks the slats and rails against the fixed wing, leaving intentional attachment contacts between each rail and its own slat.

### A380 mechanism recordings

The slat gear orders, wind bands and transmission through the cabin are procedural approximations. The sound field uses the 24 simulated track positions. It combines the tracks on each side, with one pitch and pan per wing. The laboratory recordings use fixed inputs and an offline audio clock. Device speakers, live frame pacing and the acoustic response of an actual aircraft remain unmeasured.

### A380 inboard leading edge

The exposed sleeve is a geometric approximation. It shows the closed upper joint, lower seal and two end ribs. The internal rotary actuator, hinged arms and link geometry remain unmodelled. Four wing loads and 21 configurations were sampled for clearance. This does not establish clearance for the entire aircraft.

### A380 rear axle estimates

Airbus documents the brake locations and steering function. Pin dimensions, exposed piston travel, brake stack details and linkage geometry are visual estimates. Brake torque and temperature are still aggregate approximations. The upper leg and centre beam need more separation at the end of retraction.

### Body gear clearance

The raised journal supersedes the centre beam overlap noted above. The two-link stay models the geometric lock point. Its pin stations and throwing angles are estimates. Hydraulic pressure, internal latch travel and load limits are not simulated. The large front body doors still hang open with gear down in this checkpoint.

### Limits of the body door check

The two main panels are divided into front and rear mesh sections to fit the curved belly. The centre jack uses fitted geometry and the fairing follows a prescribed path. Pin seats and cylinder mounts have intentional contact. Sampled sweeps can miss contact between frames. The 37 mm relief above the inner rear tire is a local clearance correction for the simulated suspension. Neither that profile nor the valve and latch sounds have been measured on an aircraft.

### A380 aileron model limits

The outer wing has one extra torsional mode per side. Stiffness, speed response, moment distribution, bearing dimensions and audio levels are estimates. The mode follows flight loads and moves the rendered wing, lamps, vapor and sound origins. The manual roll model uses an estimated loss in local incidence from twist. Only one active hydraulic drive per aileron is represented acoustically. The standby actuators and hydraulic failure modes remain outside the sound model.

### Flap markings

The width and color of the forward band, fastener spacing and inspection hatches are estimates. Red tips are an Alder Air finish based on a photographed A380. Paint can differ between aircraft. At passenger distance, some detail blends into the base color through texture filtering.

### A380 Controls view

The camera is attached to the airframe, so the horizon banks with it. Default framing is tuned for the right wing. A manual pan around the wing or a close zoom can still move a panel behind the controls. The work light is a viewing aid. Its reach is an estimate and turning the wing lights off disables it.

### A380 flap drive limits

The support stations, dimensions of the pins, link lengths and local cut section are approximations. The mechanism follows the commanded panel angle with no free play, asymmetric jamming or elastic strut deformation. The interference sweep checked selected linkage, beam and cover pairs in the unloaded frame. It cannot rule out every contact under flex. The cutaway is available on the active aircraft. Touch results are browser emulation. Physical phone performance remains unverified.

### Flap acoustics

The fourth support stands in for the common shaft speed. The stereo image combines the other carriages per wing, so it cannot resolve an individual bearing failure. Sound pressure, spectral balance and engagement transients are synthesized. The listening comparison uses a virtual observer at the drive position for both builds, including the earlier one without that camera.

### A380 intake reference limits

The conical cap, panel joints and blade finish use estimated dimensions. The daylight reflection uses the sky and viewing direction. It does not trace nearby objects in the blade surface. At high speed the fan surface integrates blade motion over an estimated shutter interval. Pause to see the individual blades. The turbulent bands and fan harmonics use procedural sound without a calibrated Trent 900 recording.

### A380 aft cover profiles

The fairing profiles, deployed hinge angles and outlet dimensions are visual estimates. The two outlets move with their covers. They have no fuel discharge controls or fluid simulation. The three outer covers are visible on the tested short landscape approach. The nearer covers can still disappear behind the window frame or centre controls, especially with a manual pan. Use Controls for a full-span view.

### A380 approach condensation

Rain estimates humidity below 1,020 m. The upper wing effect models short-lived droplets and omits wake ice and cruise contrails. The density field is sampled at the wing and projected using soft flattened shapes. Individual droplets, local pressure taps and light transport in the cloud are outside this approximation.

### A380 cabin sound

Passenger filtering and the first lateral reflection approximate seating effects. The model has no measured A380 impulse responses. Reverse uses fan speed to estimate bypass jet velocity. The recorded levels describe digital output in Chromium at a fixed gain. Speaker response, physical cabin sound pressure and mobile audio processing remain unmeasured.

### A380 outer bending estimates

The support station, inertia, aerodynamic weights, response frequencies and damping are estimates. This models local motion for the wing, its equipment and wake. It does not predict flutter or feed extra forces back into the flight path. The wing seat shows only a few pixels of additional movement during landing at phone resolution.

### A380 sleeve drive and wet wake limits

The visible glands, collars, channel angles and feet use estimated dimensions. The motor, flexible shafts and internal ball screws are not visible. Both sleeves take the same travel command. Separate fan speeds can produce different sound and spray on the two sides. The water sheets use soft particles and estimated momentum. Local puddle depth, fluid ingestion and jet interaction with nearby vehicles are unmodelled.

### A380 wing surface and flow estimates

The two noise regions approximate the exposed side edge of the last flap. The model omits separate sources at the narrow internal joints. The roll recordings use synthetic broadband noise. Their levels are relative to the preceding simulator build. The panel film uses estimated drainage, an approximate sky reflection and an averaged texture at distance. It does not change lift or simulate icing. Parked background copies retain their original paint.

### A380 inlet estimates

The simulator uses lower-layer rain as a humidity proxy. Intake axial speed, ground vortex strength and optical density are estimates. Dry-air distortion still affects the sound. The inlet spectra are procedural and the captured levels are relative digital levels. No calibrated Trent recording, physical handset or crosswind ingestion test was used. References include [inlet cooling, fig. 13.3](https://link.springer.com/chapter/10.1007/978-981-16-8028-1_13), [ground vortices](https://doi.org/10.3390/aerospace11090699), [static fan noise](https://ntrs.nasa.gov/citations/19800021654) and [shaft-order noise](https://doi.org/10.1260/147547207780440785).

### A380 wing loading on the runway

The [NASA lift equation](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/lift-equation/) and Airbus Safety First articles on [rotation](https://safetyfirst.airbus.com/a-focus-on-the-takeoff-rotation/) and [flare](https://safetyfirst.airbus.com/a-focus-on-the-landing-flare/) informed the motion checks. Mass, coefficients, bending response and transition lengths remain estimates. The guide prescribes a local circuit with an approximately 50 ft threshold crossing in the simulator’s height convention. It does not model the offset from a real aircraft’s glideslope antenna to each wheel.

### A380 tire response

The [Airbus aircraft characteristics manual](https://www.aircraft.airbus.com/sites/g/files/jlcbta126/files/2023-12/ac_a380_1223.pdf#page=288) gives the selected sizes. [Bridgestone radial specifications](https://www.bridgestone.com/products/aircraft/products/applications/pdf/BS_AC_Manual_2025_p100-107.pdf#page=4) give grown static loaded radius ranges for APR06912 and APR07011. Their midpoints bound the visual deformation here. Service load, effective rolling radius, time response and sidewall profile are estimates. Tire pressure and temperature are fixed. Each axle pair shares vertical loading and has independent rotation through turns. Handset rendering and hardware frame times remain unchecked.

### A380 tire sound and runway deposits

[SAE 2009-01-2104](https://saemobilus.sae.org/articles/modeling-experimental-investigation-tire-cavity-noise-generation-mechanisms-a-rolling-tire-2009-01-2104) and [Michelin, Acoustic Comfort](https://docenti.ing.unipi.it/guiggiani-m/Michelin_Tire_Noise.pdf#page=85) describe tire cavity resonance. The frequencies, damping and transmission here are estimates. There is no calibration against recorded A380 levels.

The [Airfield Marking Handbook, §4.2.3.1](https://www.icao.int/SAM/Documents/2012/VISUALAIDS.11/Airfield%20Marking%20Handbook.pdf#page=50) describes rubber buildup. The simulator retains the last pair of spin-up marks per axle until a new practice run. Wet tracks are fainter. Marks have no effect on runway friction.

### A380 passenger windows in rain

[Airbus](https://safetyfirst.airbus.com/under-the-spotlights/) describes the window assembly and the [AAIB report on G-OATW, p. 5](https://assets.publishing.service.gov.uk/media/661e3918d4a839725cbd3d78/Airbus_A321-253NX_G-OATW_06-24.pdf#page=5) illustrates a vent on an A321. The A380 cross section and wet glazing are approximations. Drop adhesion, slip and individual taps are procedural. The effect omits optical refraction and ice.

### A380 wing response and seated passengers

[NASA's transport seat experiments](https://ntrs.nasa.gov/citations/19750017510) and [cabin measurements](https://ntrs.nasa.gov/citations/19750020964) inform the distinction between floor input and seat response. The simulated compliance, damping, sidewall sound and eye travel are estimates. Agreement between simulation rates does not validate absolute wing deflections. The reduced-motion preference affects the passenger eye only. The aircraft and control surfaces keep moving.

### A380 exhaust and low-pressure turbine

[Airbus AC A380, figure 2-12-0-991-009-A01](https://www.aircraft.airbus.com/sites/default/files/2025-12/AC_A380_20251201.pdf#page=112) gives the nacelle outline and 2.19 m dimension. [EASA E.012](https://www.easa.europa.eu/en/downloads/7779/en#page=8) describes the shaft arrangement. The visible fifth-stage count of 98, vane sections, internal clearances, heat staining and timing of highlight blur are model estimates. Only the last turbine stage is visible. The [NASA turbine study](https://ntrs.nasa.gov/citations/20100015634) informs the synthesis approach. Confirm pitch and level against identified Trent 900 recordings before treating them as measured data. Mobile checks use browser emulation.

The wider inspection view fits the full nozzle at default zoom. Manual close-up zoom still permits partial views. The fixed on-screen controls cover the lower edge of the cowling on short landscape screens.

### A380 manual turns

The 33° neutral hold, approach envelope, roll damping, aerodynamic weights and speed schedule are simulator estimates. A commanded roll takes time to stop. To level out of a sustained turn, apply opposite stick. Near the runway the permitted bank narrows automatically. The hard bank limit and heading coordination remain simplified. Guided turns still follow the prescribed circuit. Panel markings, cover placement and airflow levels are illustrative. The sound comparison measures the simulator and has no calibration against a real A380 cabin.

The A380 still draws the matching drive on the opposite wing during an asymmetric roll. Keeping the left and right drives together allows one contiguous geometry upload and one draw. Fully enclosed pairs closer to the fuselage are skipped until their blades move.

### A380 elevator actuation

The two inner leaves move together, as do the two outer leaves. The model estimates their 56°/s and 59°/s travel rates, acceleration, pitch authority and damping. Trim remains under pilot control in manual flight. It omits independent failures, control law reconfiguration and actuator pressure networks. The valve spectra, trim sounds, markings and access panels are illustrative. The local inspection light in the Elevators view is a camera aid. The aircraft's wing lamps do not physically light the tailplane.

### A380 rudder response

Both leaves move together. The model estimates the 72°/s rate, acceleration limit, 0.21 s yaw response time and sound spectra. It approximates the contribution to heading and omits sideslip dynamics, individual actuator failures and the aircraft’s full rudder travel schedule. The on-screen pedal shows pilot demand. The rudder indicator on the systems page shows achieved travel.

### A380 exhaust heat and noise

The visible plume covers only the near field. It approximates refraction from a moving density field and samples the current screen. A foreground edge close to a displaced pixel may bleed slightly. Overlapping jets share the same background. The effect omits offscreen imagery, crosswind drift and long-range thermal transport. Do not use the visible length as a jet blast clearance.

The stream velocities, source offset, spectra and pressure are estimates. The stereo comparisons use the simulator's procedural sounds. They do not establish real aircraft sound levels. Check the GPU cost of copying the scene on physical tile-based mobile hardware.

### Engine start and shutdown at B3

The four initial blade positions are chosen for the model. The spool-down constants approximate a ground stop in still air. They exclude crosswind rotation, damage and a midair restart. The guided camera changes to the paired inlets when shutting down at the pier. A manual close-up remains selected until the player changes views.

The covered depth correction applies to the A380 structure and parked model. Check other aircraft and scenery separately for narrow faces leaking through their neighbours at grazing angles. The taxiway correction targets Gannet Bay.

### A380 flap fit and airflow

The wing uses a rigid cross section at each rib and a small clearance when stowed. It omits compressible seals. The fit checks sample the flap, linkage and surrounding fixed skin at selected bends. They cannot rule out every grazing contact or depth artifact elsewhere on the aircraft.

Each wing combines the openings into one spatial sound with a separate voice for the flap edge. A listener very close to a drive may hear less local variation than on a real wing. The levels, spoiler shielding and frequency response still need comparison with recordings at known speeds and flap settings.

### A380 drive timing

The slat and flap acceleration times of 0.23 and 0.32 seconds are tuning estimates. The model assumes normal power and one transmission per system. It omits hydraulic loss, individual motor failures, shaft windup and asymmetric jams. Headphones or speakers with bass extension make the pitch change easier to hear during reversal.

### A380 leading edge measurements

The slat profile, pivot depth and gap ratios are estimates. [Airbus ground clearances](https://www.aircraft.airbus.com/sites/default/files/2025-12/AC_A380_20251201.pdf#page=38) describe the extended aircraft and do not give an internal rail drawing. Ground checks cover three dispatch masses on a level runway. Passing between the 300 t and maximum ramp weight heights at each station does not validate the effects of fuel distribution, tyre pressure, strut compression or centre of gravity. The sound uses a weighted mean opening for each wing. No calibrated A380 microphone recording or physical phone was used for this comparison.

### A380 takeoff assumptions

Airbus describes [thrust stabilization](https://safetyfirst.airbus.com/engine-thrust-management-thrust-setting-at-takeoff/) and [rotation technique](https://safetyfirst.airbus.com/a-focus-on-the-takeoff-rotation/). The guided Gannet Bay circuit uses an estimated intermediate fan speed near 50% N1 and reduced takeoff power near 85% N1. Rotation speed, spring rates and runway distances are specific to this simulator load. Manual pilots can still select full thrust. The guided climb follows a prescribed route and speed schedule.

### A380 interior noise

[FAA AC 150/5380-9, chapter 2](https://www.faa.gov/documentLibrary/media/Advisory_Circular/150_5380_9.pdf) discusses the relationship between runway profile and aircraft response. The wavelength mix, deck resonances and transmission through the structure are estimates. The recordings measure relative changes at fixed listening positions. No calibrated A380 cabin levels or handset speaker measurements are available.

### A380 brake model limits

Wheel allocation and spin-down follow [Airbus AC A380 §2-9-0](https://www.aircraft.airbus.com/sites/default/files/2025-12/AC_A380_20251201.pdf#page=72). The simulator pairs the wheels on each axle. It estimates adhesion from load, slip and weather and does not model individual hydraulic faults. The 2.0 and 1.53 m/s² guided targets are tuning values for this circuit. The combined WHEEL / F CTL display condenses the indications for legibility.

See Airbus on [braking and DECEL](https://safetyfirst.airbus.com/is-it-a-loss-of-braking/) and [heat and reverse thrust](https://safetyfirst.airbus.com/take-care-of-your-brakes/). Heat capacity, cooling and sensor delay are estimates. [NASA's landing gear dynamics review](https://ntrs.nasa.gov/citations/19990047095) describes brake vibration modes. The sound frequencies and levels are procedural estimates. These simulations cannot establish real landing distances or brake limits.

### A380 wheel references

The wheel installation follows [Airbus airport planning data](https://www.aircraft.airbus.com/sites/default/files/2025-12/AC_A380_20251201.pdf#page=72). The [nose wheel](https://commons.wikimedia.org/wiki/File:British_Airways_Airbus_A380-841_F-WWSK_PAS_2013_11_Nose_landing_gear.jpg), [body truck](https://commons.wikimedia.org/wiki/File:British_Airways_Airbus_A380-841_F-WWSK_PAS_2013_08_main_landing_gear.jpg) and [hydraulic hardware](https://commons.wikimedia.org/wiki/File:A6-EEV_Main_Gear_Emirates_Airbus_A380-861_@_Berlin_Airshow_ILA_-_24.05.2014_(15826288106).jpg) were visual references. No photographs ship with the model. Paint, hardware dimensions, bolt patterns, hose routing and installed valve positions are approximations. Tires on the aircraft parked at B3 use a lower resolution version of the tread artwork.

### A380 control check

The pilot stroke and hold times, control dimensions and combined F/CTL page are approximations. The check can finish on the first taxi straight if the player requests taxi early. Manual takeover cancels the remaining steps. The simulation does not diagnose hydraulic failures or require a checklist acknowledgement. The first officer's separate stick stays at rest. Mobile checks used browser emulation.

### A380 hydraulic and lighting estimates

The pump gear ratio, nine piston ripple, flow weights and sound levels are estimates. The sound combines the pair of pumps on each engine and represents normal operation. Fluid pressure, leaks, individual pump failures and changes in control authority remain unmodelled. The reflector dimensions and fairing contours are estimates. Each wing combines the two landing lamps into one projected beam.

### A380 ground recovery

Grass resistance and bump strength are gameplay estimates. The airport island is flat and does not simulate sinking in mud. Rolling into the bay stops motion and offers Back to runway. Gear-up landings, hard impacts and strikes still end the attempt. The 737 and Skyhawk retain their own ground handling.

The grass sound and dry dust are procedural estimates. Grass uses a shared bump profile for the gear and cabin. Soil type, grass height, wheel ruts and discrete debris are not simulated.

### A380 speed brakes

The travel cap, handle rate, pitch compensation and automatic stow margins are simulator estimates. Automatic stow checks the lift available at the trim limit, bank and thrust. A steep descent, high bank or late flare can still produce a hard landing. The two HUD bars show mean left and right panel angles as fractions of full deployment. The handle percentage on the flight control display shows the pilot's selection.

The A380 selector angles, hand speed and latch sounds are estimates. The camera is positioned for reading the pedestal scales. Small touch targets are easier to reach with a drag from the grip. The flight HUD retains the flap step buttons and the separate Spoilers button. The four physical thrust handles display power and reverse position. Set thrust with the power slider, keys or a controller.

### A380 taxi assistance

For a runway exit, line up on the northern strip, 27R or 09L. The aircraft needs a usable turn ahead, gear down, reverse stowed, thrust at or below 13%, speed at or below 12 m/s (23 kt), and a heading within about 11° of the runway, within 17 m of the centreline. These limits affect the offer only. You can still drive on grass or use Back to runway. The southern runway has no paved link to B3. Guidance follows a fixed path and does not provide traffic separation.

After leaving the runway you can resume on straight portions leading to B3. An offer may disappear on a bend, at excessive speed or too close to a turn. Continue steering manually until the next straight. On the stand, choose **Park at B3** while there is room for the aircraft to align. For a fully manual stop, **Secure B3** appears within 18 cm fore or aft and 12 cm laterally of the nominal bogie position, facing the terminal within about 0.18°. This tolerance protects the fixed bridge positions. It has no effect on the ability to drive.

### A380 fuel loads

Loading is an instant practice setup at B3 or at rest before departure with the thrust levers at idle. The fuel panel shows one common supply, four metered flows and a separate APU estimate. The wing diagram shows the engine feeds. Individual tanks, pumps, crossfeed logic, fuel transfer, jettison and moving centre of gravity remain open. Initial weight, the shaft-to-thrust relationship, altitude correction, sound levels, bending stiffness and rotation speeds are simulator estimates. The short guided training circuit permits an overweight return at the 180 t setting. ABOVE MLW flags this on the fuel page. Real-world takeoff or landing performance cannot be inferred from these examples.

### A380 crosswind practice

Select N or S before starting Final 27R for alignment assistance. Selecting wind in midair only changes the wind. The assistance will not fly the flare or manage thrust. Moving the yoke sideways or touching the rudder takes over for the rest of the approach. The 40 ft trigger, roll and yaw response, tire loads and wind drift are simulation estimates. The exercise assumes steady wind with no gusts or shear. The airfield, guided flight and other aircraft do not inherit this local north-south wind. Tire scrub is subtle in the full exterior mix.

### Gannet Bay wind indicators

Windsock curvature, flutter, illumination, mast positions and ground markings are modeled approximations. The sleeves share a single wind field with no local shielding. Their lightweight masts do not stop an aircraft crossing the grass. The 738 supplies airborne drift and reports zero wind on the ground. HUD ground speed on the A380 is labeled GS and uses knots. A headwind can still register airspeed on the primary flight display with the brakes set.

### A380 retry boundaries

Rewind flight is an optional practice aid. It restores roughly 15 to 16 simulated seconds, less on a fresh handoff. The oldest point can already be off the runway if the aircraft has been on the grass that long. Steering and the optional Back to runway tow still work. Rewinding does not restore old weather settings or other traffic. The controls have been exercised in Chromium emulation. Multitouch release, controller rearming and audio transitions still need physical device checks.

### 738 field limits

Outside the airport pavement masks the rolling model approximates clear land as turf, including distant roads and fields. It does not model mud depth, rutting or damage from soil ingestion. In the 738 you can steer back or choose Back to runway. After water contact or an obstacle hit on grass the same option appears alongside Try again with the gear down. Occupied stands, strikes and damaging landings can still end the flight. Rewind flight remains specific to the A380.

### Grass contact at Gannet

The A380 can roll and steer on firm grass. The estimated dry and wet grip limits are unsuitable for real landing calculations. Soil depth, bogging, tire damage and asymmetric yaw from split braking are outside this model. Steering stays under pilot control. Marks show the trailing tire pair on each truck, retain up to 160 rows each and clear on rewind. The nose and main wheel audio uses synthesized noise. No physical phone, speaker or pedal tests were performed.

### Runway bearing

The 738 and A380 grass cues point toward the closest runway relative to the nose. Check for obstacles before steering. A rear-facing camera reverses the apparent left and right sides. The shortcut at rest requires idle or near-idle thrust with park and reverse released. The flight menu also offers the tow. At Gannet the 738 tow goes to the northern runway for access to B2 even if the southern runway is closer. Both aircraft move instantly. There is no animated recovery vehicle.

### A380 field ride

The published gear footprint establishes the wheel locations. Soil compliance, grip, damping and tread pickup are estimates for gameplay. Each beam uses a local plane, with residual differences taken up by the tires. The grass mesh stays at one height beneath the track marks. Tight turns along taxiway fillets can still produce a quicker step than a crossing of the main runway shoulder. These infield runs provide no operational guidance for a real aircraft.

### Pavement edge sound

The short tire and strut response is synthetic. The level is easier to hear from the main deck during a low-power return than beside four engines accelerating at full thrust. Simultaneous contacts on one truck can blend together, especially at low frame rates.

### A380 exit selection

Brake to Vacate is an optional aid on manual approaches to 27R and 09L. Its distances and braking rates are gameplay estimates. Only these two directions connect to B3. The menu offers two exits in each direction. A late touchdown, too much speed or poor grip can put an exit out of reach. Brake manually if the selected turn is too close. The simulator does not provide certified runway overrun protection, a stopping-distance guarantee or a complete Airbus airport navigation system.

### Touch flight visibility and A380 reverse

Raise flight controls can stop short of the requested height on a small phone. Turning the phone recalculates the limit. Transparent controls still capture touches anywhere inside their outlines. Start a camera gesture in the open area between them. On bright scenery a label can blend into an instrument. Turn off Translucent controls to restore filled pads. Older mobile profiles start with both new defaults because older saves did not distinguish a deliberate choice from the previous defaults.

The A380 sleeve motion and motor sounds are estimates. The two halves of each nacelle share a drive. Individual screw failures and electrical bus faults are outside this model.

### A380 flare assistance

The optional pitch aid assumes a stable approach. Reducing thrust at 10 ft leaves too little time to arrest a steep descent. A centered yoke can reengage the aid after a correction. The pilot still manages speed, alignment and rollout. The two jets share this preference, including a saved selection from the 738.

Low heights use the runway elevation across the airport. The simulator has no terrain-following radio altimeter. The elevator gains, heights chosen for speech and synthesized voice are approximations. The cockpit and Nose views play only the latest crossing if fast playback skips several. A missing or undecodable voice file leaves the display, engines and other sounds working.

### Gannet Bay landing aids

The simulator selects a course from position and track. It omits frequency selection, radio propagation and terrain screening of the radio signal. These cues provide practice guidance only. The glide slope uses wheel height. The red and white lamps respond to camera height, so an outside view or a different aircraft on the same runway can give a different indication. Use the cockpit view for the visual approach. The spacing of distant lights is exaggerated on small screens.

Lamp intensity, rain attenuation and installation stations are estimates. Reduced motion is read when the airport loads. Reload after changing the operating system preference. Guided A380 departures and returns use 09L and 27R. The parallel runway has approach cues only. Choose the departure end before pushback. New flight restores 27R.

### A380 go-around envelope

Automatic recovery covers both ends of the north runway at Gannet Bay with all four engines running and over 4,000 kg of fuel. It requires a stable track, landing gear down and at least 25° of actual flap travel at setting 3 or FULL. High sink rates and extended spoilers raise the minimum engagement height above 75 ft. This still leaves a short descent after engagement while the engines accelerate and the elevators move.

The return uses a simplified speed and pitch controller and left turns on 09L or right turns on 27R. It omits engine-out guidance, published missed-approach procedures and air traffic separation. A new manual rewind history starts at Take controls. The guided return chooses E3 on 09L and E2 on 27R. A pilot taking over on the next final can cancel or change that brake plan. Physical phone grip, latency and screen glare still need hands-on checks.

### Practice wind on the A380

The first guided flight models a steady, uniform wind around Gannet Bay. The first calm 27R demonstration remains scripted, so its timing and exact touchdown point can differ. The measured 27R landings used a wind chosen before takeoff, a stable aircraft and no steering after handoff. A late wind change, a pilot correction or holding power into the flare can move the touchdown point substantially. Manual flare assist is optional and starts off. Taking control on a windy final keeps the selected brake plan armed until changed or overridden. The 09L circuit uses the free-flight model even in calm air. The wind is steady across the ridge and water. Terrain clearance checks cover sampled paths around the simulated airport. They cannot predict a manually flown turn.

### Touch targets in Full panel

The enlarged jet controls use the space left by the header and instruments. Flight view gives more room on the shortest screens. The Skyhawk Full panel keeps the yoke and pedals within its instrument console. At 568 × 320 its pedal targets are still 34 CSS pixels high. The transparent option clears the pad backgrounds and retains labels and travel guides. The instrument console itself stays opaque. Physical grip, latency and readability in sunlight remain unverified.

### A380 guided landing

Guide landing is a simulator aid for Gannet Bay's north runway. The other strip has no connected return to B3. The guide requires a configured aircraft on a stable inbound track between 200 and 1,000 ft. A disabled action gives a short reason. Steep approaches, large alignment errors and engine failures require pilot intervention. Landing guidance never engages automatically during manual flight. A change of pilot clears the previous rewind history. Wind changes and intervention close to the ground can change the outcome.

### Thumb travel on short screens

In Flight view the larger transparent pads have to share space with the flap and trim row and the home indicator. With a simulated 21 px bottom inset on an 812 × 375 screen, the yoke is 192 CSS pixels high. Without insets it reaches 225. User-selected offsets can bring a guide line into the scenery. Physical thumb reach, touch latency and readability in glare still need device measurements.

### Gannet Bay visual approach

The height group and runway stations are design choices for the fictional airport. The receiver still uses wheel height with aircraft-specific offsets. Antenna locations and terrain effects are approximate. Outside cameras can see a different light pattern from the pilot. Cross the threshold looking down the runway, since the close lights can change during the flare. The 738 now needs about 75 m more runway before the E2 turn on the guided arrival.

### Port Alder landing practice

The 738 practice trim is tuned for the starting fuel load in calm air. Hand flying still requires power changes, corrections and a flare. The default guided approach crosses the threshold with about 39 ft under the wheel reference. The earlier touchdown adds about 76 m of taxi to exit C. The narrow space between the strip and its parallel taxiway limits the lateral clearance of the four lights. Only runway 36 has a 738 instrument approach here.

### Rain at Gannet Bay

The reflected light represents a thin film of water on rough pavement. The model uses the airport plan and depth testing. It does not trace a ray to find intervening vehicles, calculate puddle depth or mirror the aircraft. The alternating green and yellow paths cover the six painted bends off the north runway. The south runway retains straight crossings. Lamp brightness and the extent of each glint are visual estimates.

### A380 exterior cameras

The views are full screen. The simulated angles, lens widths and low-light exposure are estimates. The fin camera shows the wing roots, runway and turns, with the tips outside the image on narrow screens. The taxi camera shows the nose wheels and the marking under them. The main bogies trace a different arc, so use the wider view for wing and corner clearance.

### Checking Pine Avenue traffic

At the T where Central meets Birch, wait behind the stop line and check both crossings. Cars now take a tighter left into Central. Buses need the wider turn. Pulling past the crosswalk can still obstruct them.

The right-turn clearance check uses the player’s current position, vehicle shape and lateral velocity. A sudden change of direction still requires a fresh traffic step. Check the pickup and longer buses on tight corners on a hardware GPU. At very low frame rates the city limits simulation catch-up per frame.

### Orchard performance

A software render of just the farm takes longer on the driveway and above the house after planting the rows. The camera filter reduces submitted triangles but the remaining leaves still cover a large fraction of the screen. See PERFORMANCE.md for the five matched views. Physical Android frame times remain unmeasured.

### Orchard Farm driveway

The channels beside the driveway darken in the rain. They have a fixed shape and do not simulate water flow or erosion. The tyre marks on this road are part of the gravel surface. Only the hay meadow records new tracks as you drive. The grass outside the drive retains the valley's 90 mm allowance for vegetation.

### Orchard Farm packing house

The fruit line is a demonstration. The hopper recirculates fruit, and taking a sample leaves the supply unchanged. The shaft and fruit speeds are coupled, with a scripted drop into the bin. The simulation does not model jams or grade fruit. The orchard flatbed is a parked scenery vehicle. The rollers and doors return to their initial state if you reload the city. The Android package needs installation and sustained frame pacing checks on a physical device.

### Orchard Walk

The Southport crossings are unsignalized. Check both directions, particularly when traffic turns out of Marina Way. The paths on the farm side end at the benches. People continue along the gravel shoulder to reach the house. The wheat uses intersecting groups of stalks and can look flat when the camera pushes into a plant. The wind bends the tops as a group. Walking or driving over a stalk leaves it standing.

The porch lanterns use a fixed pattern on the siding, door and deck. A visitor passing underneath does not cast a moving shadow across that light. The glass is shaded to look ribbed and does not refract the scene behind it.

The brass ring, kick plate and lock follow the front door. The ring is decorative. Use **Open door** or **Close door** from the landing. The top of the doormat and the small ridges on the threshold share the deck’s walking height. The round louvres above the entrance are fixed.

The daytime return test waited 108 simulated seconds at Southport. The repeat in night rain waited 23 seconds. Those figures include the automated driver's conservative gap selection. At busy times a stopped car on Southport can move as soon as a pedestrian or a turning vehicle clears its lane.

The dashboard shows the main farm lanes and the turning loop. It omits footpaths and individual field entrances. Turn guidance covers the visitor route. The minor lanes across the canal are visible for orientation and have no automatic turn guidance.

### Wheat ridge and market gardens

The timber beams over the garden tables are open to the sky. Expect rain between the slats. The stripes on the pavers follow the daytime sun direction and fade as the lamps come on. The lamps have fixed pools of light. They do not project a moving visitor's shadow onto the ground.

The bench above Orchard Farm looks back toward the city. The wheat is tall enough to obscure parts of the path from the seated viewpoint. The fence runs only along the edge of the rest area. Walk around either end to reach the pasture. The trees in the windbreak have individual trunk collisions.

The six trees by the picking sign each carry six individual apples on the side facing the yard. Picking is local to the current world session. Reloading the simulator restores the crop. The higher canopy and the more distant rows use clusters of leaves and fruit on angled surfaces. A cluster can look thin seen edge on. The packing line in the red barn also offers fruit.

The picking basket shows up to six apples at a time. Eat one to make room for the next. The fruit shares the same queue as market purchases, so an earlier purchase is served first. Only the picnic table has fixed spots for the basket. On the porch the walker keeps it in hand. The parasol and awning shed drops in rain. The splashes do not accumulate into puddles.

The wind pump models visible motion. The gearing, governor response and stroke are illustrative. There is no groundwater reservoir or irrigation simulation. The tower and delivery pipe block movement. The maintenance ladder is scenery. The five local lights affect the mill, posts, straw, picking row, verge and gravel. They do not light passing cars or cast moving shadows. The channels have a real grade and darken in rain. Water depth and flow are not simulated.

The pavilion casts a fixed daytime shadow on the walk. Rain falls through the adjacent open pergolas. The corner benches and lanterns are fixed, and the public garden has no reserved parking.

### Waterfront

The rippled reflections cover the rail lanterns at Harbor Pier and Sound Pier. They fade with distance and altitude. They approximate the light on the water and do not mirror the wheel, ferry or city skyline. From a bench the guardrail cuts across the lower field of view. Step up to the rail for a clearer view of the water. Planting and seat clearances have been checked with the game’s pedestrian radius. Physical accessibility remains unverified.

### Road spray

The mist responds to the sky, fixed streetlights and its own vehicle’s lamps. Headlights on passing vehicles do not yet illuminate another car’s spray.

### Ridge Highway forest

The forest shade uses a fixed daylight direction with adjustable intensity. It covers a 64 m strip either side of the road. The roadside foliage costs more texture memory and increased software rendering time from some ground-level views. Check fine branch shimmer, time to load, sustained frame time and texture pressure on Android hardware.

### Cedar Pass turnout

The guide shows distances along the road and exaggerates the lateral bends for legibility. Treat it as a route diagram. Its illuminated face helps with reading in the dark. It does not cast a pool of light over the ground. The marked space is a player pull-off. Highway traffic still loops at the painted island.

### Pine Hills arrival

Standalone directions finish in the signed bays. The arrival check uses the vehicle body without mirrors. Parking is manual. The taxi stands stay reserved. Fast travel and the first stop of Harbor drive still use the through lane, so a driver continuing toward Central does not have to stop.

### Orchard Farm workshop

The shutter and shop lights respond to visitors on foot. The equipment is scenery. The workshop does not yet offer vehicle repairs. A safety beam watches the opening and the vehicle footprint. The clearance threshold is shared by all cars. The lights and door state last for this visit. The other farmsteads retain their closed sheds. The side and end glazing transmits the outside view, with tinted panes at a distance.

### Harbor Pier parking

The green P marks public spaces on the approach side. The chart at Maple Place gives walking directions to the pier. Parking is manual. The driver must check for passing vehicles, pedestrians and other obstructions. The map does not track live occupancy. Selecting **Harbor Pier** under Directions keeps asking you to park if you pass the spaces. The five-stop **Harbor drive** continues automatically.

### Hay meadow

Tree trunks and hay rolls are solid. The small shrubs, roots and blades of grass are visual details. The leafy ends of the branches use intersecting textured surfaces. They can look thin from directly underneath.

The four wheel marks last for the current visit to the shared world. Reloading clears them. Only the player's car bends the cut hay. The effect changes the vegetation and the colour of the ground. It leaves the road height and the suspension surface intact.

The timber openings remain fixed. The hay rolls are solid scenery. There is no baler, lifting equipment or simulated harvest. The twin tracks on the dashboard end in the back field. City directions still end at visitor parking. Active route guidance or the reversing camera can cover the local map. Mobile frame rate, glare and thermal performance still need a physical phone check.

### Ridge Highway crest

The Alder Heights sign marks a neighborhood. Its distance on foot is to the Juniper Lodge gate. There is no parking bay at the sign. The wide shoulders are part of a live two-way road and the slope can roll a stopped vehicle backward. Engage the parking brake before leaving the vehicle.

### Kitchen garden

The garden path is a walking route. Its individual joints do not move the wheels or feet. The lanterns use short pools of light drawn on the terrain and paving. A walker passing through one does not cast a moving shadow from the lantern.

The grasses bend in the wind. Their shadows follow the roots and stay still as the blades move. The climbing roses and shrubs use intersecting textured planes. You can still see a thin edge or a repeated cluster of blooms at very close range. The other farmhouses share the planting and paths, while the detailed ground shadows follow the layout at Orchard Farm.

The gauge and prompt show the water available above the tap. The barrels start with 96 litres each when the city is loaded. The soil darkens after watering and dries over time. The plants have no growth or harvest cycle. Rainfall and the collection rate are estimates.

### Meadow Road on foot

The three new marked crossings are unsignalized. Approaching traffic checks for a player in the crossing. A car already too close to stop may still pass, so look both ways. The crowd simulation still schedules its crossing trips at signalized intersections.

### Crossing Harbor Drive

The amber beacons warn of a crossing in use or a person approaching it. They do not grant a protected walk interval. A vehicle already committed may continue through. If you stop across the stripes and leave too little space, the visitor will wait. Check behind you before making room. At low frame rates individual 50 ms flashes may be missed. The timing has been checked in simulation and needs an on-device check in traffic.

A person on the ramp can still wait for vehicles already in the intersection to clear. A driver stopping too close to the crossing can keep the visitor on the sidewalk even if the next car has yielded.

At the city overlook, distant street furniture can change at a tile boundary. The software-rendered comparison covers saved starts and short runs in both directions. Check the full hill at speed on a phone, especially a pan through the side windows and a descent in rain.

## Orchard harvest

Harvest crates and the fruit inside them are scenery. The reachable low apples on the six trees remain the picking targets. Higher leaves use layered, cutout branches, which can appear flat when looking straight up from inside the canopy. The soft ground shadows follow a fixed daylight direction. Physical Android installation and thermal performance remain untested.

Recheck frame pacing on a handset near the picking lamp in rain and looking back out of the driveway. Offscreen geometry now leaves the draw there, but software WebGL times varied widely, and the latter view still submits more triangles than before the tree changes.

## Orchard Walk

The high-detail surface covers the city approach, first cross lane and visitor driveway. Farther into the valley the gravel fades back to the lower-resolution field map. The signs provide visual guidance. The farm does not simulate autonomous cross traffic or enforce a stop at these two private-road approaches. The new ridge and side road have been checked in software WebGL. Physical Android performance in the rain remains unverified.

The city still shares one instance list per building shape between the main camera and the mirror. When both see different parts of town, a group visible in one can still draw in the other. The new bounds save the most work when the view cuts across the outskirts. Recheck the city edge, the distant skyline and the mirror on a handset.

### Orchard Farm gate

The hooded lights use local shading on the gravel, fence and plants. They do not cast moving shadows across a passing vehicle. The signpost and carrier flag are scenery. Confirm the wet highlights at oblique angles on Android. In one software-rendered night run, the first chase frame had a much larger JavaScript heap than the remaining four captures.

### Farmhouse kitchen

The kitchen clock measures elapsed time in the current simulation. It does not tell the phone's local time. The stove, kettle and preserves are decorative. The coffee machine works at the rear window.

### Seaport Terrace

Salmon Run is a fixed sculpture. The ribbons and ripples are cast metal. The garden gets its night lighting from the city's baked light pools. The shrubs are permeable ground cover. Only the trunks, hedge, plinth, bench, bollards and raised planters block travel. Recheck the lamp falloff and bronze highlights on physical phones.

### Static scenery selection

A run can include some instances just outside the visible region, especially along a long straight. The renderer keeps the whole run when it intersects either camera. Recheck frame pacing and memory use on a physical phone during turns with the rearview mirror visible.

### The bend past Orchard Farm

The roadside crop sways in the wind. It has no individual collision bodies or persistent crop damage. The pair of tractor tracks is a soil detail. The interactive wheel marks remain in the hay meadow. The newly extended gravel shading uses the original terrain and tire samples through the bend.

### Orchard Walk performance

The close sunflower beds put more leaves and stems on screen than the old bare field. The reduction in submitted geometry was verified with software WebGL. Check frame pacing, plant edges and the change between close and distant heads on a physical handset.

### Orchard Walk across from the sunflowers

The two tracks on the slope are left by the baler. Only the separate meadow behind the workshop records fresh tyre marks. The seat and oak are solid. Individual cut stems and wildflowers bend in the breeze and have no collision bodies. Physical Android frame pacing, touch precision near the seat and wet tyre behaviour on a handset still need checking.

The Hay Ridge loop appears on the dashboard as a farm track. Public turn guidance stays on Orchard Walk. The windbreak has solid tree trunks. Low shrubs and ferns are scenery and the fern fronds stay still in the wind.

The sign and numbered markers in the blueberry field are solid. You can move through the bushes and the fruit stays on the plants. There is no blueberry harvest activity yet. The fields farther up the valley still have stretches of bare ground.

The gravel pull-off has no painted bays. The walking hint changes to **Blueberries · Parking** on the extra gravel. The strip of grass between the sign and the first row can show the farmhouse distance instead. The two lamps light the sign face and ground. They do not cast dynamic shadows on visitors.

The Dairy Pasture gate is fixed. The cattle graze in place. Their bodies and feet cast fixed ground shadows, so moving heads and tails have no matching moving shadow. The sign and trough lamps use local shading. Once full, the trough stays full for the rest of the visit. Reloading the city restores the initial water level.

At Alder Valley, the open doors and roll-up sides stay fixed. The white film diffuses light using surface shading. You can see through the open sections. Only the individual ripe tomatoes beside the centre aisle can be picked. The small clusters and flowers are part of the leaves. Picked fruit stays off the vine for the current session. The gravel and asphalt detail stops at the existing concrete bridge decks.

Android build 1798749193 includes the windbreak, per-camera visibility changes, blueberry rows and lit pull-off. Check frame pacing, foliage detail and the number plates on a physical phone. At the December 31 production check Vercel still served `d2b3197` during the deployment cooldown. The farm in this APK is ahead of the website.

Android build 1798751328 also includes the dairy pasture. Browser tests used emulated touch. Android hardware, sustained mobile frame times and thermal behaviour remain unverified. Performance mode can still soften text and distant foliage on a high-density screen. High resolves more detail at a higher rendering cost.

### Alder Canal

The canal has sloping banks, reeds and a recessed water surface. Ripples reflect the sky colour and the bridge shadows are approximations. Trees, vehicles and people have no mirrored image in the water. The reeds and stones are scenery. The bank lip blocks entry into the water. The open rail leaves a narrow shoulder to walk along and there is no separate footway. The static map shows the three roads but turn guidance still ends at the visitor route.

Build 1798757457 keeps both banks but changes which triangles each camera submits. Of 31 matching fixed camera captures, one differed at a single pixel beside the bridge. The sunset phone views and the long drive in the comparison use the first canal build, 1798755615. The Android wrapper and signing certificate are unchanged. Test native Android performance on a phone before using these frame measurements to choose a default resolution.

### Alder Ridge Vineyard

The grape rows use leaf panels at road distance. Within 7 m of either camera, individual bunches and folded leaves appear around the canes. This change can be visible when walking down an aisle. The small stems, flowers and canopy disappear at different ranges. The fields seen from high above use the underlying soil patterns. The vineyard harvest lasts for the current visit to the loaded world. Reloading restores the crop. The pick action accepts fruit only on the side of the trellis facing the walker.

Build 1798760956 changes distance filtering on the road and in the rows. Small differences are most visible along distant trellises in the downhill view. In the sunset comparison, opening the graphics panel released the simulated brake until the gamepad was centred again. The pickup rolled back slightly on the incline. The two sunset frames at each stop therefore have a small position difference.

At the same mid-climb Sierra stop, the median 1280 × 720 frame with readback on software WebGL took 49.5% longer than the original hill. A repeat with the build loading order reversed measured an 8.7% increase. Isolated scenery was slower in most pairs at both the overlook and road height. The size of the regression on a phone is unknown. Keep the vineyard out of the scheduled production rollout until the cause is understood and addressed.

### Looking into the vineyard at walking height

In build 1798763495 the folded leaves use the new leaf pattern. Parts of the underlying vine curtain can still soften when a leaf fills much of the 390 × 844 view. At the default walking angle the prompt can appear before the player looks down at the fruit. The mid-climb and picking measurements in PERFORMANCE.md come from software WebGL. The package signature and contents have been checked. Installation, thermal behaviour and sustained frame times on a physical Android device still need verification.

The second optimization reduced median full-frame time slightly compared with the previous vineyard. Total time still exceeded the pre-vineyard scene in 15 of 24 pairs in the latest Sierra comparison. The APK is available for local testing. The scheduled deployment check still targets the earlier canal revision.

### Storage barns at Alder Ridge

The gates on the gravel drive are open. The hay barn and shed at the top are solid buildings. Their sliding door handles and tracks are exterior details. The green flatbed is parked scenery. To use a working barn door, return to the packing shed at Orchard Farm. The painted contact shadows under the parked trucks stay in place as the sun moves.

The porch and garden visibility pass saves the most work as the car passes a house. Both models remain in full view at the gate. The camera change does not address the earlier uphill frame time increase. The first heap sample on the optimized drive reached 803 MiB, then dropped below 500 MiB with the Sierra farther up the drive. The cause of this transient peak is unconfirmed. Check startup and heap pressure on an Android device before rollout.

### Picking at Alder Ridge in 1798767962

The centered view now follows the selected bunch when the walker pauses facing it from a level view. Moving or looking around takes priority. If you approach sideways, look toward the row or tilt down to see the fruit. The prompt can remain available when you deliberately look away. On the 320 px portrait screen the prompt covers part of the basket until the prompt clears.

The trellis still has a textured layer behind the new individual leaves. A leaf can look soft when very close, especially at 1× resolution. On high-density screens, Driving controls → City graphics → High helps the edges of the leaves, wires and posts. Sustaining that setting can cost more power and frame time. The phone comparisons used Chromium emulation. The Android package still needs testing on physical hardware.

The 24-round desktop comparison in PERFORMANCE.md still places the current uphill median 18.2% above the original hill. The measurements are noisy and the isolated soil change preserved all 16 tested views. Keep the release check on the pre-vineyard canal checkpoint while investigating the complete scene.

### First turn toward town from the farmhouse

The earlier night delay occurred while turning toward the windows with the lights still on. Changing the lamps afterwards left the texture count unchanged. In 1798771025 the rain view adds three textures to the 19 already in use. The clear view still reaches 69 textures and submits about 731,000 triangles. The first clear turn can pause for a long time on software WebGL. Check that turn, the uphill drive and the change from fog to clear weather on a physical Android device before estimating smoothness.

The rose walk is at the seven level houses, including the one opposite Alder Ridge Vineyard. The back of the original Orchard Farm is a fenced slope. Its rain barrel still waters the kitchen herbs. The pergola shadow approximates gaps in the foliage, and the glass shader simulates rain on the panes without tracing individual drops from the roof.

Use build 1798772577 or later to reach the garden directly from **Walk → Buildings → Rose Walk**. In 60 paired stationary renders of the day hall, the median time ratio for the garden build versus 1798767962 was 1.101. The earlier vineyard climb also needs review before a web release. The captures used Chromium emulation. A physical Android check remains open.

### Orchard Farm visitor loop

The map is a schematic seen from the parking space. Turn around to follow the dotted walk past the cider stand. The east service track is wide enough to pass the fence in the Sierra. The loop is a slow single-file farm track. The parked flatbed stays on the packing-house side.

The chase camera shortens near marked buildings and can look steeply down at the roof when very close to a wall. The first frame in the old approach showed only a wall. Restoring the sightline brings the yard and vehicle back into that frame, so its triangle count rises. The phone layouts here use Chromium with simulated input. Installation over an existing save, thermal behavior and sustained frame rates still need a physical Android device.

### South Inlet after rain

Wheel paths and low spots affect the appearance of the surface. They do not change the collision mesh or simulate flowing water. The tracks show wear from prior traffic and stay in place between visits. The gravel uses the actual beam direction and the local ground normal. It can reflect a lamp without producing a mirror image of the entire vehicle. Narrow obstructions beyond the first solid on the light axis can still give an approximate shadow edge.

Projector spacing follows the car models. Beam shape and brightness are visual approximations. They have not been calibrated against individual photometric files for the Integra and Sierra.

### Farmhouse gate lighting

The pools of light reach the paving, pickets, flowers and ground. The long horizontal rails belong to the distant fence model and receive only the general scene lighting. The lanterns do not cast moving shadows of people or vehicles. The caps and bases share a simplified 31 cm square collision column at each post. Check the edges of wet stones in motion on Android hardware, especially at grazing angles.

### Auto resolution on phones and farm post

Auto measures the time between browser callbacks. A stable 30 FPS cadence can hide the actual cost of extra pixels, so the road renderer may briefly slow down before it reduces the resolution. The controlled replay exercises this response. Physical phone frame pacing, heat and battery use still need measurement.

Postcards stay in the current game session. A player can leave and collect a card at each farmhouse. There is no mail carrier or offline delivery. The roadside mailbox at the entrance to Orchard Walk is separate from the working one at the farmhouse gate.

### Farm flowers and windbreak

The individual blooms draw within 82 m of a house and 89 m of the Orchard Farm yard. At the edge of these ranges, a cluster of tall flowers can disappear together. The low planting and ground colour continue farther out. The small bedding stones have visual footprints only. The gateposts, mailbox and tree trunks still have collisions.

The custom windbreak covers the row beyond the Orchard Farm wheat field. Other farms share the cottage border and retain their own tree lines. The tree-height check covers the Port Alder approach slope. It does not simulate wind or growth.

At 844 × 390, repeated rainy views toward the visitor bay took about 10–12% longer on average with the original garden update in software rendering. Since build 1798787480, distant flowers use simpler shapes. The change is per clump, so the nearest tip can keep a few small leaves on the far side at full detail. The wider and narrower bands for walking away and walking back prevent rapid toggling. They do not blend the shapes. A steady zoom or slow walk across a boundary can reveal a slight change in the tiny pale petals.

### View changes at the farm

In the 1798788343 replay Auto held 463 × 759 over a 320 × 524 walking area at the gate. Resizing the same window through desktop and tablet sizes removed the extra resolution. When the test returned to phone landscape the next few shots, including the one by the lantern, used 844 × 346 until the view settled again. In motion, on a slower device or after a change of display size, the path and distant lettering can still look soft.

The parked car optimisation affects the directional shadow pass on foot. It cannot save work on a visible car in the driving view. It keeps uncertain casters, including dynamic wiper geometry. The margin assumes the current road sun and PCF radius. If the light size, filter or bias changes, check the edge of the cast shadow again at low sun.

### Reading the Orchard Farm map

The guide is a diagram for visitors standing on the parking side. The marked walks assume the car is inside the visitor stripes. Parking across the end of the bay, an open door, or another obstruction can require walking around it. The path is printed on the board and disappears when you turn away. It does not steer the walker. Leave a couple of paces in front of the planter to see the entire board.

Auto can intentionally drop to one drawing pixel per layout pixel. Fast changes of window size have a three-second grace period for a previously successful step. Devices under continuing pressure, paused views and long stays on a larger display still require fresh timing samples. Fine lettering at a distance can remain soft, particularly in rain. Physical Android frame pacing, screen glare and thermal throttling remain unmeasured.

### Harvest lane

Pick the low individual apples on the trees beside the driveway. The small fruit in the higher foliage and the contents of the bins are scenery. The ladders and lights are fixed. Branches stay bare after a pick during the current visit, with no saved harvest between sessions. At close range the outer shoots have folded leaves. The denser parts of the crown still use crossed sheets, which can look flat along their edges. The distant hills and the small sign lettering can also soften when Auto reduces resolution.

The tire tracks show wear and wetness on the existing surface. They do not cut new trenches in the terrain or change the tire physics. The two work lights use local falloff on farm surfaces and do not cast moving shadows across the whole orchard.

### Picking near the edge of the screen

When walking past a low apple, its prompt can appear while the fruit is near the bottom of the screen. Face the tree and stop for a moment to let the camera settle. An existing manual look or a fruit far to the side can prevent the automatic glance. The interaction remains available while the fruit is in reach.

### Walking between the apple rows

The tall central foliage still uses textured surfaces. You can see individual folded leaves on the lower shoots, especially near the ladder. Some of the inner foliage can still look flat when seen edge on. The clover and fallen leaves simplify with distance. The worn mower tracks and mulch are part of the ground material and have no effect on suspension travel.

Path lighting covers the first visitor aisle on each side of the drive. Rows farther out remain dark. The foliage lighting uses local shading and cannot reproduce every branch shadow. The lamp posts and bases are solid. Walk along the cut grass to pass them.

The renderer now checks the eight lower sprays against each camera. It still draws all eight for a tree when part of one spray enters the picture. This keeps nearby leaves together at the edge of a turn. The distance changeover can still be visible on a long, straight view between the trees. The motion captures sample particular points on the drive. They cannot rule out a one-frame flicker on a phone.

### Lavender Hill

The rows use intersecting textured surfaces drawn from original flower and leaf patterns. At arm’s length, particularly looking straight down a row in rain, some stems still look flat. The drying shed has individually modeled bouquets. Its crank operates the rack, while the bottles on the counter are scenery. There is no purchase interaction here.

Orchard Walk shows the turn on the dashboard map. The loop shares the entrance in both directions. Check for another vehicle before pulling back onto the road. The simulated hill and the turn have not been tested on a physical phone.

The cockpit, chase and walking captures use controlled inputs and software rendering. A full camera approach and return restores the original close detail in automated checks. How noticeable the distance transitions are while driving on a real phone still needs review.

### Meadow Trail

South Inlet on the city map leads to the parking bay on Marina Way. Cross Southport Road on the marked crossing and turn toward the arch beside the bench. The amber lamps warn drivers about pedestrians. The small lamps on the back of the posts confirm that the warning is active. They offer no protected crossing interval. The illustrated map is fixed to the kiosk and shows the path from the gate to the hill bench. The seven outdoor boxes are scenery. The display with green shutters opens from the path. Stepping more than nine metres away closes it. Some bees are painted into the honeycomb. Only the foreground workers move. The display does not simulate a colony.

Cars queue at the stop line beside the parking bay. The bay has no reserved gap for pulling out. Wait for an opening in traffic before steering back onto Marina Way. Southport traffic has priority. Stop before the crossing and check for traffic in both directions. Physical Android installation and sustained performance on this route still need checking.

On the cloud renderer, the parked Sierra view toward Southport took 9.7% more time in the median of 48 paired samples. Individual results varied widely. The comparison file keeps full-resolution PNGs and needs about 60 MiB of storage. On a phone with limited memory the individual screenshots are easier to load.

### Orchard Walk surfaces

The lights pick out individual stones close to the camera. Farther away they merge into the road colour. The small chips affect shading, while the tyre contact surface follows the underlying road crown. Check for shimmer along the margins on a moving phone. The new ten-view comparison is about 35 MiB. Its actual-size control shows the recorded pixels.

Marina Gardens now occupies the lawn beside the last parking bay. Use the curb ramp at Southport to continue to the farm.

### Crossing Southport from the parking bay

Stay on the stripes and look both ways before stepping out. A vehicle that has already reached the stripes can still be crossing. The extra exit check in 1798814745 applies when the front bumper is still short of that crossing. A walker waiting on the sidewalk does not hold up the street. The through road has no pedestrian phase here.

### Marina Gardens on a phone

In a narrow portrait view, the edges of the map can extend beyond the screen at arm’s length. Take a step back to see both ends or choose **Read trail map** for directions. The new roof slopes toward the flower bed. Rain passes through the overhang because the weather effect does not simulate shelter at the kiosk.

The garden is on the parking side of Southport Road. Choose South Inlet for the parking bay and Orchard Farm for the farmhouse. The beds use overlapping leaf sprays, with additional stalks and raised petals nearby. Viewed from directly above, the canopy of the small plants can look thin. The street lights use baked pools on the ground, so shadows from individual leaves do not move within those pools.

The signed package passed the Android file, signature and permission checks. The driving and walking captures use Chromium with the packaged game files. Installation, sustained frame times and the appearance of the fine foliage in motion on a physical phone remain unverified.

A repeated software WebGL measurement at the parking bay in 1798818070 found a 23.9% median paired slowdown facing the sign. Keep this build out of production until the view has been profiled. Earlier garden drafts and the standalone signed APK remain available for comparison.

The phone replay used a controlled 50 ms to 33.3 ms transition, a device pixel ratio of 2 and Auto graphics. In build 1798820595 the farmhouse recovered sharply on arrival and stayed sharp after rotation. A device that remains under load may run at lower resolution. Check the gate on physical hardware before claiming sustained performance.

The guide and plant revision reduced the paired median time at the parking bay, with a wide spread and some extra cost relative to the empty lawn. The next profile includes the parked companion, visible in this direction from Marina Way.

In build 1798822009 the populated garden at the Sierra bay took 12.1% longer than the original lawn in the median paired software WebGL sample. Grouping the companion cut 351 draws from this view but used about 3.25 MiB more geometry storage. The phone check at the farmhouse still recovered a 640 × 1048 scene on the 320 px layout. Android installation, hardware frame times and thermal behaviour need physical verification.

### Orchard Farm tractor

The tractor is a parked exhibit. Choose **Walk** at Orchard Farm, turn away from the house and cross the gravel toward the windmill. Stand beside the tractor to **Climb on**. Switch on the lights and choose **Stand up** to see them from outside. The switch holds its state during the visit. The engine stays off and the gauges show resting values. The light pools are local to the yard surface. They do not cast new dynamic shadows through passing vehicles.

### Headlamp visibility

The light patterns and the response of the road are visual approximations. Screenshot brightness measures the displayed pixels. It cannot establish real illumination in lux or a safe stopping distance. The city and highway use a short depth fan for nearby obstructions. The farm gravel uses the centre ray of each projector, so a narrow off-axis object can still miss the shadow. Check glare, rain and visibility on a phone at its normal brightness.

### Distant crops in the walking view

Walking near the Glasshouse previously made detail batches in South Inlet ignore the eye position. Build 1798832686 restores camera filtering. The reduction in submitted geometry was measured at the Alder Heights stop. Actual improvement in frame pacing or Auto resolution on Android remains unmeasured.

### Farmhouse glass and seating

Daylight on the outer window panes uses a sky and tree tint. Cars and people passing the house do not appear in that reflection. The table lantern lights nearby porch furniture and boards. It does not cast moving shadows or light objects inside the house. The switch keeps its setting during the visit and resets on a new world load. Test the chair prompts, glass and stair edges on a physical Android phone.

The hydrangeas keep their summer colours in all weather. Only the nearest homestead has individual flower heads, within 82 m of its centre. The two low garden lights use a fixed falloff. They light the planting, stone, grass and adjacent porch surfaces, with no moving shadows from people. Check the transition between the flower silhouettes on a physical phone.

The farmhouse lawns combine individual tufts with a repeating texture. The stems and leaves keep their shapes when a visitor walks over them. Footsteps do not permanently flatten the grass. Test the small clover heads and the angled view along the fence on Android with automatic resolution.

### Cider stand

The two trays hold 40 apples apiece. They stay picked while that world is loaded. A new world restocks both trays. The basket shows the first six pieces of picked fruit at a time. The side lamps light the timber and signs locally. A walking visitor does not cast a moving shadow across the panels.

The small print on the side sign is softer in Performance mode at 320 CSS pixels. The large word **Cider** and both tray names remained legible in the test images. The worn paths around the picnic table are fixed and do not widen with use.

### Looking back at the Sierra

The view along the garden fence includes the truck, trees, cider stand and the city beyond. Grouping the wheel hardware reduces draw calls when a whole wheel is visible. At the edge of the screen, one visible spoke can bring in the entire alloy rim. Draw counts alone do not predict phone frame rate.
