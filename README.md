# Engine Sandbox

Drive through Port Alder or see it from the Skyhawk, Alder Air 738 or four-engine A380. Use **Aircraft** to choose a plane.

In Port Alder, **Vehicle tools** and **Map** are on the left. Use **Road view** to return from the tools. On the right, **Driver** or **Chase** shows where the camera will move when you press it. The ignition button shows **Start engine** or **Stop engine**. Narrow windows use the same icons in the same order.

Stop the car and choose **Walk**. The map stays on the left. Use **Back to car** to return. On a keyboard, **F** switches between the car and walking, **C** changes the driving camera and **U** opens the building guide on foot.

For a drive from your current position, open **Map → Directions** and choose **Harbor drive** under **All** or **City**. **Fast travel** moves the car to a selected stop. The map and driving settings show **Brakes on** while they hold the car. Close either with **×** or **Esc**.

Between Airport Road and Harbor Drive, **Terminal Road**, **Exchange Street** and **Central Avenue** carry two lanes each way. Both lanes continue through intermediate junctions. Take the inside lane to turn left or the curb lane to turn right. Stop before the crosswalk at each end. From Terminal Road you can also continue across Airport Road to reach the two white visitor bays. The short white parking guides still mark local streets in Pine Hills.

**Depot Road** and **Alder Boulevard** also have two lanes each way from Harbor Drive to Airport Road. Approaching the airport from downtown, the curb lane must turn right. Use the inside lane to go straight or turn left. Stop at the white bar in either lane. Beyond Airport Road each street narrows to one lane each way alongside the airfield.

**Northbank Drive** and **Riverwalk Drive** carry two lanes each way between Airport Road and Ferry Boulevard. Heading toward the harbor, follow the dotted divider. The curb lane turns right at Ferry Boulevard. Use the inside lane to cross the light or turn left. The last block to Harbor Drive has a single travel lane and parking on each side.

**Airport Road** has two lanes each way from Northpoint Road to Southport Road. For parking, choose **Map → City → Directions → Paws Park** or **Alder Motors**. Move into the right lane early. Pull into the white bay before the striped gap and the taxi stand, straighten the car and stop fully inside the lines. When **Arrived** appears, set the parking brake, stop the engine and choose **Walk**. If the entrance is across the street, use the crossing at the corner.

At a yellow stand, choose **Taxi** (T) and pick a stop by distance and fare. Each side of Airport Road has its own pickup. The list scrolls below the departure name. During the ride, the meter shows the current street, the destination and how far you have left. **Passenger seat** and **Chase view** (C) switch cameras. Open **Map** to see the full route, or choose **Chat** to ask Maya about your stop. Select **Step out** (E) at the curb.

For the runway lookout choose **Map → City → Directions → Airfield**. Follow the blue **Visitors** sign through the opening in the fence. After the double yellow line ends, follow the dotted curve to the left. Stop fully inside either white bay, set the parking brake and choose **Walk → Follow aircraft**. To drive back, use **Leave → Back to car** and select a city destination. Check behind you before reversing, turn on the open pavement and follow **City exit**. Stop before the marked crossing on Airport Road.

To check which street you are on, open **Map → Zoom in on my position**. The dashboard shows the same street name when no route is active. At a junction the label follows the direction of the car. Off the street grid the map shows the surrounding area.

In Road view the first line shows the next maneuver and how far away it is. At 360 px of road view width and up, the street name appears alongside it. The second line shows the destination and the distance remaining on this leg. On Harbor drive **2/5** means you are heading to the second stop.

On wide screens you can browse destinations beside the chart. On a narrow phone, choose **All** to bring back the chart, time and weather after filtering. Scroll down for more stops and the aircraft selector. Closing the selector takes you back to the same button. Reopening the map takes you to the top of the selected category.

Open **Driving controls → Go to → Vehicle tuning** and press **Vehicle tuning**. The car stays braked while you adjust it. **Back** returns to the same spot in Driving controls. **Done** closes both panels. **Reset tuning** restores the current car's defaults and leaves your touch layout alone.

The same sliders appear under **Vehicle tools → Show panels → Advanced settings**. They use the same order and units on desktop, mobile web and Android. Changes apply immediately and are saved separately for each car on that device.

### Gamepad and tilt

In **Driving controls** or during manual flight in **Flight control settings**, use **Go to → Gamepad**. Wake your controller with any button and choose **Connect**. Center the sticks and release the triggers and buttons. Raise **Stick dead zone** if the stick drifts or **Trigger dead zone** if a released trigger still gives input.

On a phone, use **Go to → Tilt**. Hold the phone at your usual angle and press **Enable tilt**. When the status reads **Active**, use **Recenter** to set a new neutral position. If you cancel or deny motion access, the simulator keeps your gamepad selected while the page has focus.

On wide landscape phones the horn sits beside Driving controls, just above the turn signals. **H** still sounds the horn on a keyboard.

## Run the simulator

For a built copy, unzip the site and open a terminal in the folder containing `index.html`. Serve it over local HTTP so the browser can load the modules and models.

```sh
python -m http.server 4173 --bind 127.0.0.1
```

For a source checkout, use Node.js and npm from the project root. The test runner has been exercised on Node 24.

```sh
npm ci
npm test
npm run build
npm run preview -- --host 127.0.0.1 --port 4173
```

Open [Engine Sandbox](http://127.0.0.1:4173/) in a browser with WebGL 2. For development, `npm run dev` prints its own address.

| Start here | What opens |
| --- | --- |
| [Drive](http://127.0.0.1:4173/?city) | Port Alder in Road view |
| [Skyhawk](http://127.0.0.1:4173/aircraft.html) | Hangar with Runway and Take off actions |
| [Alder Air 738](http://127.0.0.1:4173/jet.html) | Hangar with Fly manually and Board flight actions |
| [Skyhawk flyover](http://127.0.0.1:4173/aircraft.html?city) · [738 flyover](http://127.0.0.1:4173/jet.html?city) | Chase camera above the city |
| [Alder Air 380 at Port Alder](http://127.0.0.1:4173/a380.html?alder) · [Final 36](http://127.0.0.1:4173/a380.html?alder&final=36) | Start on the runway or fly in over South Inlet |
| [Alder Air 380 at Gannet Bay](http://127.0.0.1:4173/a380.html) | Stand B3, manual flying and guided circuits |

## Android download and build

Open the signed APK on an Android 8 or newer device with a current Android System WebView and hardware WebGL 2 support. If Android asks, allow the app opening this download to install it. You can revoke that permission after installation. Start **Engine Sandbox** to open Port Alder. The app includes the game files for offline play. It stores progress separately from the browser and needs a new APK to update.

To build on Linux, install a JDK with the compiler and keytool (tested on 21), Android SDK Platform 36, Build Tools 36.0.0, OpenSSL and zip. Set `ANDROID_HOME` to the SDK directory. Run `npm ci` followed by `npm run build:apk`. The output is `.android-local/Engine-Sandbox.apk`. The script compiles the web game, packages it, signs it and verifies the signature and alignment.

Keep the signing key and password in `.android-local/` private and back them up securely. Only distribute the APK. An in-place update needs the same signing key and a higher version code. The default uses Unix time in seconds. Set `APK_VERSION_CODE` and `APK_VERSION_NAME` for explicit versioning, or `APK_OUTPUT` for another output path.

## From the city to South Inlet

If the gravel and lettering look soft on a high-density phone, open **Driving controls → City graphics → High** before getting out. The setting keeps the 3D view at its highest supported resolution, up to twice the screen's CSS dimensions. **Auto** adjusts to frame times. On a high-density phone, pause for a moment on foot to let Auto sharpen the view if the device has enough capacity. Moving or turning restores the usual setting. Use **Performance** if you need smoother steering on a slower device.

In Road view, use the upper-left menu to open **Vehicle tools → Aircraft → Alder Air 380**. You can also use **Map → Choose aircraft**. From Gannet Bay, use **Flight menu → Port Alder · 36**.

Port Alder has a 1,740 × 60 m runway with another 7.5 m of paved shoulder on each side. This is a short-field challenge with a light 20 t fuel load. For departure use full thrust and rotate at the displayed speed. To approach over the farms, choose **Flight menu → Final 36**. Try **Flare assist** in flight control settings. Bring thrust to idle at 40 ft and brake promptly on touchdown.

To park, stay near the centreline and stop before the turn onto D. Leave thrust at idle and stow reverse. Choose **Taxi D to W1** to follow the lead-off to the widebody apron. Guidance stops the nose wheels at the mark and sets the parking brake. By car, **Airfield** takes you to visitor parking beside the terminal access lane.

To depart again from W1 in the same flight, keep the brake set and thrust at zero.

1. Select **Prepare 18 · 20 t**. The engines shut down, the fuel load changes to 20 tonnes and the tug connects. You can use **Playback speed** during ground handling.
2. Choose **Push back**. The tow stops short of the runway. Check both directions before selecting **Enter 18**. Once lined up, the tug backs the aircraft another 74 m along the centreline. The distance counts down to release.
3. Once the tug clears, choose **Start engines**. Wait for all four engines to reach idle and the flaps to reach 2. At **Release park**, tap **Park** and apply full thrust. Rotate at the indicated speed. The tow leaves 1,680 m for takeoff on 18. Allow for a longer stop on wet pavement.

The **yellow chevrons** beyond either end mark emergency stopping pavement. Keep takeoffs, landings and taxi turns between the white thresholds. If you overrun in the simulator, the tyres still grip the next 60 m going south on 18 or 48 m going north on 36. Both jets keep you in control. Stop, set idle and stow reverse to use **Back to runway** without restarting your flight. With the parking brake set, use the same action in the flight menu.

For a guided circuit choose **Gannet Bay · B3**. Switching airports begins a new flight.

For a short visit, park, choose **Walk → Buildings** and search for **Orchard Farm**. Select **Orchard Farm / South Inlet** to arrive just outside the garden gate. Your vehicle stays where you parked it. Choose **Back to car** to return.

To find the **blueberry field**, follow Orchard Walk past the roadside sunflowers with the flowers on your right. Look left just beyond the alders for the blue **Blueberries** sign. Wait for oncoming traffic to clear, then turn into the widened gravel and park parallel to the road. Two small lamps light the sign after dark.

Stop the engine and choose **Walk**. Follow the timber markers uphill to **08**. Turn into the grass lane between rows 08 and 09 and walk about 34 m to the broad path across the beds. Turn uphill for a view back toward the red barn and the city. Walk back to the sign, choose **Back to car** and restart to continue along Orchard Walk.

For the **Dairy Pasture**, continue about 30 m past the blueberry sign and pull onto the gravel on the right. Choose **Walk** and go to the red handle beside the metal trough. Tap **Fill trough** to start the water. Tap **Close valve** to stop it yourself or wait for the float to shut it off. Look uphill from the fence to see the herd grazing among the alders. The two lamps mark the trough and gate at night.

To visit **Alder Valley**, continue about 380 m past the trough on Orchard Walk. Turn left at the **Vine Tomatoes** sign and follow the trees to four greenhouses on the right. Stop beside the red truck, turn off the engine and choose **Walk**. Enter either end of a greenhouse. Face a ripe red tomato at waist height beside the centre aisle and tap **Pick tomato**. You can carry it in the same basket as your apples and eat it at a picnic seat. The gravel drive loops around all four houses and leads back to the sign.

To reach **Alder Canal**, keep going along Orchard Walk for about 670 m past the Vine Tomatoes turn. The green waterway sign and striped markers lead onto **Orchard Bridge**. Look through the rails for the reeds and sloping banks. The paved road across the middle of the valley crosses **Valley Bridge**. The other gravel road uses **Meadow Bridge**.

For **Alder Ridge Vineyard**, stay on the gravel for about 290 m past the middle of Orchard Bridge. Climb between the yellow mustard field and the grape rows. Pull into the gravel bay on the right at the purple **U-pick** sign, opposite the farmhouse entrance. Stop the engine, choose **Walk**, then face a purple bunch near the bottom of the leaves and choose **Pick grapes**. The basket holds grapes alongside apples and tomatoes. To head back toward the city, follow the yellow downhill sign toward the bridge.

To go straight to the **rose walk**, park, stop the engine and choose **Walk → Buildings**. Search for **Rose Walk** and tap **Alder Ridge Farm / Rose Walk**. You arrive by the rain barrel, facing the garden. Walk straight under the roses and choose **Sit in garden** by the bench. **Stand up** returns you to the path. **Back to car** returns you to your vehicle.

To drive there, take the driveway opposite the vineyard. Park past the barn, stop the engine and choose **Walk**. Follow the curved path around the house to the rain barrel. To watch a shower from inside, set **Night** and **Rain** on the map, go in the front door and walk through the hall to the kitchen. Look out over the espresso machine.

To water the kitchen garden, start on the workshop side of the red farmhouse. Follow the flagstones around the pink climbing roses to the rain barrel between the kitchen windows. Four low lanterns mark the way after dark. Stand at the end of the path and choose **Water herbs**. Watch the red handle turn and the soil darken. Choose **Close tap** to stop early or let it deliver up to eight litres. Rain fills the barrel through the downspout.

For a view back toward the workshop, follow the white fence past the mailbox. The pale and violet flowers continue on the far side of the house along the pasture fence. The gap in the rails leads out to the mown rows.

For the **hay meadow**, approach the green workshop door from the gravel yard. Turn left at the twin tracks before the yellow parking lines. Drive between the amber posts. Follow the grass lane up the first rise and through the gap between the red alders. The bales are solid, so leave room for the truck bed when turning back.

Continue straight beyond the trees at walking speed. Look back from the far rise to see where the wheels crossed the rows of cut hay. You can also set the parking brake, stop the engine and choose **Walk** to follow your tracks back to the farm.

In **Driver** view, the light tan loop on the dashboard returns to Orchard Walk. The darker track leads to the service buildings. The two yellow bars mark the doors. Follow the double line through the gaps in the fence and hedge. Gold dots mark the hay bales. The label changes to **Hay Meadow** as you cross the fence line.

For the full drive into **Orchard Farm**, turn off **Orchard Walk** between the two lanterns. Follow the wheel tracks uphill through the apple trees. Slow down as the road dips by the wheat. Look for the painted apples on the barn to your right and follow the **Parking** arrow left toward the farmhouse. Park between the chalk lines and walk around the map board to choose a trail. Fast travel to **Orchard Farm** starts you at the visitor bay.

The **workshop** is the cream building with a green shutter beside the red packing house at Orchard Farm. Walk past the parked flatbed and tap **Open workshop** near the shutter. The yellow lines lead into the vehicle bay. The light switch is by the tools on the back wall. To close the shutter, move yourself and both bumpers clear of the opening.

At **Orchard Farm**, choose **Walk** and look across the gravel toward the windmill. The red and gray **utility tractor** is parked between the two rows of wildflowers. Approach either footboard and choose **Climb on**. Try **Lights on**, then **Stand up** and walk around the nose to see the two beams. The tractor stays parked and your car stays in the visitor bay.

To visit the **packing house**, choose **Map → City → Fast travel → Orchard Farm**, stop the engine and choose **Walk**. Follow the gravel toward the red barn by the loaded flatbed. At night look for the eight glowing panes below the apple sign. Choose **Open barn doors** and let both panels slide past. Step clear of the track before closing them from either side.

In the barn, follow the green conveyor to the raised controls. Choose **Start rollers**. The strip above the buttons turns green. Watch the keyed shafts turn below the yellow rail as the fruit travels to the collection bin near the door. **Stop rollers** freezes the line where it is. Choose **Take apple** at the bin. Take the path beside the cider stand to the farmhouse porch, sit down and eat the apple. You can also carry the bag back to your car.

To visit the red farmhouse from the parking space, walk through the white gate beside the mailbox. Turn onto the lawn just before the steps. Drag up to look down at the white clover and longer grass along the pickets. The two garden lamps light the hydrangeas and stone borders at dusk.

Follow the stone path past the terracotta planters and up between the wooden handrails. Look for the red apple in the glass above the brass knocker. At the woven mat, choose **Open door**. Step back onto the porch before closing the door behind you on the way out.

For a view of the garden, turn right at the top of the steps and walk along the rail. Choose **Sit in chair** beside either green chair. Tap **Lantern on** to light the table. Choose **Stand up** to return to the boards. The other chair controls the same lantern.

Inside, pass the stairs and turn right into the dining room. Look to your left for the checkered kitchen floor. Choose **Brew coffee** beneath the window. Turn around to see the shelves of preserves and the kitchen clock.

To **pick your own apples**, follow the gravel under the rose arbor beside the cider stand. Look for the green **Pick your own APPLES** sign under a lantern. The stacked crates mark the start of the picking aisle. Face a low red apple in the first row of six trees and step within arm’s reach. Tap **Pick apple** and watch it drop into the wooden basket. You can carry several apples and see up to six at once.

Look for the green and cream parasol beside the white fence. Walk up to either bench and choose **Sit at table**. The basket rests on the table as you look around. Choose **Eat apple** to take one, then **Stand up** to carry the rest back to the path. One side looks toward the barn and the other faces the orchard. You can also take the apples through the gate, climb the steps and choose **Sit on porch**.

For the **wind pump**, walk around the bend at the end of the visitor parking bay. At night, follow the shaded lanterns past the hay bales. The path to the left leads to the steel tower in the wheat. Stand a step back from the red handle and choose **Stop windmill**. The handle swings down, the wheel turns sideways and the pump stops. **Release brake** turns it back into the breeze and starts the rod moving again. On the way back, follow the bales to the field gate for the sunflower walk.

To see the new roadside fields, follow **Orchard Walk** past the farm driveway. The sunflowers are on the right, opposite the hay rolls. The two beds leave a gap in line with the end of the roadside fence. For a walk through the garden, park in the visitor bay before you get out.

For the **Sunflower Walk**, use **Map → City → Fast travel → Orchard Farm**. Stop the engine, choose **Walk** and follow the gravel past the visitor sign. Look between the hay rolls and the apple trees for a green gate. Choose **Open field gate**, walk through and step away from the track before closing it. Turn left along the fence to find the path between the flowers. At night, follow the low lights on the posts.

Turn right between the sunflowers. At the last row, follow the worn path as it curves left between the trees. Walk along the wheel tracks through the wheat. At the top, look for the two lanterns on the fence. Choose **Sit on bench** to look back over the barn toward Port Alder. If you brought cider, choose **Take a seat** and then **Sip cider**. Choose **Stand up** to return to the path.

To drive to the front garden, open **Map → City → Directions** and select **Orchard Farm**. At Southport Road, stop and look for cross traffic. Follow the right-hand pair of tracks past the apple trees. Stay on Orchard Walk past the yellow side-road warning. At the green **Orchard Farm** board, look for a right turn about 25 m ahead. Turn between the stone posts beside the red mailbox. At night, look for two amber lanterns. Follow the low apple trees up the slope, pass between the wheat plots and turn left before the parked flatbed. Look for the red apple on the cream **Visitors** sign. Park between the chalk lines, stop the engine and choose **Walk**.

Walk up to the parking side of the sign. The red dot on the map shows where you are. The dotted path leads to the house on the left and the cider stand, apple trees and sunflower gate behind you. For a slow drive around the yard, follow the gravel between the white fence and the flower wagon. Come back past the parked flatbed.

For the **orchard walk**, take the gravel drive back toward the stone entrance posts. Look for the ladders and wooden bins where the apple rows meet the drive. Walk up to a low red apple beside a ladder, stop within reach and choose **Pick apple**. Carry the basket past the first line of trunks and turn onto the mown grass between the rows. At night, follow the low lanterns toward the red packing house.

To leave, drive forward around the gravel loop. Stop between the wooden gates and the main road. Follow the green **Port Alder** arrow to the left and stay on the winding road past the next junction. The blue Port Alder sign points back to Marina Way. Stop at the white line by the octagon and look for people crossing. Check both directions for moving traffic and watch for vehicles turning left from Marina Way.

For **Lavender Hill**, follow Orchard Walk from the farmhouse toward Port Alder. Stay on the main track at the fork. About 65 m past the fork, turn left through the lanterns beside the purple sign. Keep right around the tree and park beside the green drying shed. Stop the engine and choose **Walk**.

Stand by the handwheel on the counter and choose **Lower drying rack**. Watch the tied bundles descend, then **Raise drying rack**. Follow the low path lights up between the lavender rows. Choose **Sit on bench** to look back down the hill. After **Stand up**, return to the car and drive around the tree to leave through the same gate.

Look for the **Cider** sign under the striped awning by the garden. Face the counter and stand close to the left tray for **Take Orin** or the right tray for **Take Honeycrisp**. Follow the path through the wooden arch and choose **Sit at table**. Use **Eat apple** to try the fruit in the order you took it.

For a drink, walk up to the barrel between the trays. Choose **Pour cider** and watch the tap open. Stay near the counter for two seconds to collect your cup. You can sip it there or take it with you. Follow the sandstone path beside the parking space and turn through the white pickets to reach the porch.

For **Meadow Trail**, park at **Map → City → South Inlet**. Choose **Walk** and stay on the Marina Gardens sidewalk to the striped crossing. Wait for cars to stop. The flashing amber lights warn drivers. Across Southport Road, turn toward the bench. Look for the green roof between the lanterns. Step up to the cedar posts and face the map. Choose **Read trail map** for directions in text. Turn left through the timber arch and follow the gravel for about 35 m. The observation hive is on your right. Choose **Open shutters** to watch the bees or continue uphill to the bench at **Lavender Hill**.

For a longer walk, open **Map → City → South Inlet**. Choose **Directions** to drive there or **Fast travel** to park on Marina Way near Southport Road. Choose **Walk**. Take either marked crossing over Southport Road, checking for turning traffic. There is a cedar bench on each side of the farm entrance. Walk up to a bench for **Sit on bench**, then choose **Stand up** to continue. Look for the green apple sign and follow the wheel tracks between the fences on Orchard Walk. Turn right at the **Orchard Farm** sign and follow the driveway between the wheat plots. Pass the red barn, walk through the opening in the white picket fence and climb the farmhouse steps. Move near the bench for **Sit on porch**, or stand in front of the green door and choose **Open door**.

After dark, look for the two wall lanterns beside the green door and the hanging light over the porch. Inside, try the **Lights off** switch on the right wall as you enter. The porch stays lit. Head toward the clock, turn right into the dining room and take the wide doorway on your left into the kitchen. Choose **Brew coffee** at the machine under the window and wait two seconds. Drink it there or carry it back to the table.

Across the hall, stand by the mantel to **Light fire**. Walk between the sofa and coffee table to sit down. Use **Stand up** before exploring upstairs. At the top, turn right to find the desk by the window or left to see the bedroom. Come down between the banister posts and walk through the door to return to the porch.

## Starting Harbor drive in Pine Hills

For a parking spot, choose **City → Directions → Pine Hills**. Look for a green **P** on your right before the yellow taxi box. Ease into a white space, straighten the car and stop with both bumpers inside the marks. The northbound side has two spaces. A covered bench faces the street beside the northbound taxi stand.

At Pine Hills select **Map**, **City**, **Directions** and **Harbor drive**. Follow Pine Avenue toward Central Avenue. There is one through lane each way. The short white ends mark parking bays. Keep the yellow taxi stand, driveway openings and diagonal stripes clear.

To explore the starting block, park in a marked bay, stop the engine and choose **Walk**. Read the numbers on the sides of the mailboxes as you follow the sidewalk. Each matches the house behind it. The narrow paths between the flowering beds lead to the front doors. The wide concrete crossings lead to the garages.

The first right turn passes a low flower bed. Stop behind the white line on red. If you park before the planting and tap **Walk**, follow the level part of the sidewalk to the corner. Face Central Avenue and wait for **Walk** before crossing.

Turn right onto Central Avenue. Between Pine and Birch, look for the three open spaces by each path. Pull into a space on your right, facing the same direction as the other vehicles along that curb. Stop the engine and tap **Walk**. The timber signs point to Union Sq and Admiral Ave. Follow the brick edges and low lamps through the gardens to reach the next street.

Each gate has two level landings. Walk up to the front of the wooden bench to **Sit on bench**. Choose **Stand up** to return to the sidewalk. On the other landing, face either bowl under the blue water drop and choose **Drink water**. You can **Stop water** early or let the valve shut itself off. Move along the landing to try the other height.

At Vista Road, look for the yellow pedestrian signs on Central. Cross at the striped ramps after checking both directions. Traffic on Vista must stop at the solid white bar. The two thin lines beyond it mark the walking route across the side street. Central Avenue has no signal at this corner.

Stop at the white line at the end of Central. Look across Birch Lane for the yellow two-way arrow and blue **Runway Overlook** sign. Keep the crosswalk clear for pedestrians and leave turning traffic room to enter Central. When there's a gap in both directions, turn left. Park on the right between the two planted islands. The middle space faces the entrance to the shelter.

If you arrive on foot, use the striped crossing on either side of Central. Check for traffic before leaving the ramp. Follow the sidewalk along the fence to the shelter.

From a parked car, choose **Walk**, then head between the benches toward the fence. Turn to face either seat from the runway side and choose **Sit on bench**. **Stand up** returns you to the same spot. Choose **Back to car** to continue toward Crown Center.

A connected gamepad stays selected while you walk. After **Back to car**, center the stick and release the triggers and buttons. Wait for **Center pad** to disappear before starting or shifting. If you changed tabs or the device disconnected, use **Driving controls** and **Connect gamepad** again.

Check for a gap behind you before leaving the overlook. Follow Birch past Admiral, Grove and Laurel. Look for the **Crown Center** and **Airport** arrows. Turn right on Depot Road and keep the striped shoulder on your right. Stop at Airport Road, check both directions and turn right again. On foot you can follow the same side of the street all the way around the north end of the runway.

### A walk through Crown Green

After turning onto Airport Road, look across the street for the five garden entrances. Each sign shows the two streets that bound its block. Coming back north from Union Square, the gardens are on your right.

For a rest, park on the garden side between Laurel and Grove. Choose **Walk** and step onto the level pad in front of the wooden bench. **Sit on bench** faces the airfield. Stand up and follow the gravel path through the trees to Willow Street.

### Crown Center, Alder Fuel and Harbor Pier

From Airport Road, turn left onto Union Square, pass Willow Street and continue through Market Street on green. Turn right on Crown Avenue. The taxi stands flank the block with the observation lift. When directions advance to **Alder Fuel**, turn right on Library Street. Look for the flower buckets at **Bay Produce** and the juice display at **Lemon Grove** opposite. Keep right at Market and look for the price sign just beyond Willow.

For a market stop, park on Crown Avenue and choose **Walk**. Walk up the ramp under either market sign, choose **Open front door** and step between the glass panels. The light switch is available inside. Walk back out through the same doorway and use the marked crossing at Library Street to reach the other market.

At **Bay Produce**, face one of the three Orchard Farm crates on the sidewalk to buy an apple, pear or peach. Carry the bag to the fountain terrace. Sit down, then choose **Eat** to try the fruit.

To reach the fountains from Bay Produce, walk to Library Street and cross Crown Avenue on the tower side of the intersection. Wait for traffic to stop. Walk toward the red and gold rings. Approach a timber seat from the side or from the water and choose **Sit on bench**. Use **Stand up** to continue toward the glass lift. Drivers on Library Street have priority over cars on Crown Avenue. Watch for pedestrians on both the entry and exit sides of a turn.

Inside Bay Produce, turn right just past the doors for apples. At Lemon Grove, look for the oranges on the left. Face the front of a fruit bin and tap **Pick** or press **E**. You can put the fruit back or swap it at another bin.

Carry the paper bag to a **Checkout** sign. Face the scanner, choose **Scan** and check the register total. Choose **Pay**, then **Take bag** when the receipt prints. Turning away before paying returns the fruit to your hand. The prices are fictional and payment takes place entirely in the game.

Walk out with the bag and cross Crown Avenue at Library Street. Follow the sound of the fountains and find a timber bench by the three rings. Choose **Sit on bench** and **Eat apple** or the name of the fruit you bought. Each snack uses one purchase. **Stand up** returns you to the same path.

Pass between the pools and walk under the illuminated canopy. The lift beside the Red Bridge and Alder Eye posters travels to the 210 m sky deck. Choose **Ride down** to return to the plaza.

Slow down before turning right into the station. Stop short of the sidewalk and check for people approaching from both directions. If you have already edged across the path, hold still. People can step around the front of a stopped car where there is room on the paved apron. Check both directions again before pulling forward.

Follow the arrows between the pump islands. Stop beside a dispenser, turn the engine off and choose **Refuel**. The light below your pump number changes from **Ready** to **Fueling**. Tap the amount to pause. **Resume** continues the same sale while the car stays parked at that nozzle.

Choose **Walk** and look at the dispenser face nearest the car. The last total remains there in dollars, litres and US gallons. The sign quotes the price per US gallon. You can also open the driver's door here.

For a break, walk into **Alder Market** and face a can in one of the two middle coolers. Choose **Take**, walk around to the front of the counter and face the scanner. Choose **Scan** and **Pay**. Outside, follow the brick paving on either side of the shop to the garden tables. Choose **Take a seat** and **Drink**. With empty hands, choose **Sit at table**. The open aisle under the beams leads to **Market Green**.

Follow either garden path to Airport Road. To find the drinking fountain on the Library Street side, look left on the way out of the garden. Stand in front of a bowl and choose **Drink water**. The other fountain is near Airport Road on the Union Square side. At the middle crossing, turn toward the green roof. Walk up to a bench under the lanterns and choose **Sit on bench**. Watch for people walking their dogs in from Airport Road. They pause beside the compass before heading back to the street along the other path. To head for the pier, retrace your steps to the car and leave by Union Square.

If you select **Harbor Pier** at a pump, follow the aisle you’re facing. Yield to people on the sidewalk, then turn right from the Union Square exit or left from the Library Street exit. The green signs across the road point toward the pier and Airport Road.

On Union Square, follow the streetlights past Market Street toward the waterfront wheel. Watch for people at the marked crossings on the quieter side streets. The three signalized junctions are Market Street, Grand Avenue and Ferry Boulevard.

Look for Good Earth opposite Pedal House at Willow Street. Just before Linden Street, park by the right-hand curb and choose **Walk**. The windows of Tamarack Point face Union Square. Follow them to the corner and enter at 1653 Linden Street.

On Union Square and Library Street, slow to **20 mph** at the sign just beyond Marina Way when you’re heading toward the pier. Harbor Drive also has a 20 mph limit. On the way back, wait for the **25 mph** sign after crossing Marina Way. Allow more stopping distance in the rain.

Along Harbor Drive, look for the yellow pedestrian signs on both sides of the road at Union Square and Library Street. The amber lights flash when someone approaches from the shops or promenade. Slow down and check both crossings. On foot, step onto the sloped curb at the stripes to activate the lights. Wait for both lanes to clear before going across.

Leave the stripes clear when you stop. If you stop short of the crossing, a car waiting behind you can give up its turn so someone on the ramp can walk across.

At Harbor Drive, stop and yield before turning right. Watch for pedestrians crossing between the storefronts and the water just past the corner. The Integra and Sierra can warn and brake for someone in your path at low speed. Check the crossing yourself before proceeding. Leave the marked taxi stands free. If you park on the shop side, **Walk** starts on that sidewalk. Use the striped crossings at Union Square or Library Street to reach the promenade. Check both lanes before crossing. From the water side follow the slope under the Harbor Pier sign toward the wheel. The coffee and chowder stands face the entrance.

Look for a green **P** on your right. **Directions → Harbor Pier** guides you into the three white visitor spaces on your side of the street. Straighten up and stop between the white ends. On **Harbor drive** you can also pass the last space to continue toward Ridge Highway. At **Maple Place** you can sit on the cedar bench or choose **Read pier map** beside the library. The chart shows both crossings, the wheel, Salt & Fin and the ferry.

From the visitor spaces at **Maple Place**, choose **Walk** and follow the shop sidewalk to Library Street. Check for traffic and cross Library toward the teal parking structure. Look for a bronze salmon on the corner. Step onto the garden path to **Read plaque**, then follow the lamps to **Sit on bench** facing the harbor. **Stand up** and take either path back to the sidewalk.

An amber **Ahead** beside the gear gives you time to yield if someone might hesitate in your lane. You still control both pedals. A red **Brake** means the car is applying the brakes. Wait until the crossing is clear. Release the accelerator before pressing it again.

On the shop side of Harbor Drive, the green canopy marks **Maple Place** at 1699. Choose **Open front door** or press **O** and walk into the reading room. Use **L** to switch the lights. Walk back out through the open door. At **Larch Court**, 1653 Harbor Drive, follow the brass marquee into the lounge. The lift is beside the street entrance. Choose **Open lift doors**, then **Choose floor** to visit the guest suites. The building name still opens the floor list directly.

At the Library Street crossing, follow the blue wave tiles toward the illustrated signs with a sailboat. Step off the through path toward a cedar bench and choose **Sit on bench** to watch the ferry and the wheel. **Stand up** returns you to the spot you approached from. For a view of the pier lights on the water, visit at night and look along the rail from either side of the pier.

At **Salt & Fin** on the right, face the striped awning and choose **Try the chowder**. The cook slides a tray across the counter. Choose **Take a spoonful**, **Finish chowder** and **Return bowl**. You can also leave at any time. The cook clears your place when you walk away.

Cross the deck to **Alder Coffee** for a Bay Blend. Wait for the barista to finish pouring and choose **Sip coffee**. At the wheel, the ticket window on the left gives the ride duration and the time between cabins. Choose **Ask about boarding**, then follow the red rails on your right to reach the boarding gate.

## Driving downtown

When approaching Market Street on Library Street, look for the gap in the striped median. Move across the dotted white line to turn left. Wait at the stop bar and yield to oncoming traffic on green. Stay in the outside lane for straight travel or a right turn. Grand Avenue and Ferry Boulevard also have turn lanes at selected signals.

On Market Street at Union Square, watch for a driver waiting to turn left just beyond the crosswalk. Leave the exit clear. If the light changes while a turn is underway, the other directions stay red until the vehicle clears the junction.

Choose **Cycle the city** on the map or [join a Market Street courier](http://127.0.0.1:4173/?city&ride=bike). Choose **Left** before Exchange Street. In chase view, watch the rider check traffic and signal. Tap **Bars** to see the junction from the saddle. A rider can move past the stripes on green, put a foot down and wait for oncoming traffic. In rain, look for the white reflection ahead and the red brake reflection behind.

[Ride Route 7](http://127.0.0.1:4173/?city&ride=7) to follow the Market Loop. The bus needs more time than a car to pull forward on green. It can wait beyond the crossing with the wheels straight before turning onto Maple Street, Grand Avenue, Library Street or Market Street.

Walk along **Library Street** at Grand Avenue. The blue corner at Aria looks into the lounge and up to the suspended lights. Across the street Cassia has a landscape print between two pairs of windows. Turn the corner onto Grand to enter either lobby. On a rainy night, look out of the windows at the crosswalk.

At **Beacon Square**, walk up to a paint sample on Library Street. Tap **Try Riviera** to preview blue, or move along the glass to pick another finish. A copper light marks your choice. Enter the lobby around the corner on Grand Avenue and take the lift to **B4**. The car on the turntable will have that finish. Try another colour or another car in the studio. A colour preview leaves your parked vehicle alone.

At **Library Street and Grand Avenue**, both streets have dotted left-turn guides. There are two short turn lanes on each 110 m block of Grand Avenue and Ferry Boulevard through the centre of town, one facing each way. Enter through the white dashes before the arrows. Cars can pull forward from opposite left-turn lanes and wait for oncoming traffic to pass. Leave a bus room to swing wide. To watch from the corner, stand back from the crosswalk so traffic can start on green.

In **Night** and **Rain**, park the Integra or Sierra outside the roof at Alder Fuel. In chase view, try the left and right arrows, then the hazard triangle while holding the brake. Watch the amber flashes over the red light on the pavement. Shift into **R** while stopped to see the two white reversing lights. On a keyboard, use **Z** for left, **V** for right and **X** for hazards.

Follow Library Street past the end of Harbor drive to climb Ridge Highway. The striped median narrows into a double yellow line. Beyond Alder Heights, listen for the rumble on either shoulder. Turn sound on and use headphones to hear which tires crossed the edge line.

On the way up from **Westview**, look for the green and gold **Alder Heights** sign on the right. The stone piers mark the start of the lakeside neighborhood. Juniper Lodge has the first driveway on the right. The Glasshouse drive is farther up on the left. Pull clear of the lane and set the parking brake before walking on this grade.

For a closer look at the forest, stop clear of traffic above Westview and choose **Walk**. Look along the verge for the grass and wildflowers under the Douglas-firs. At sunset the last light catches the outer branches.

For a wet highway drive, choose **Night** and **Rain**. Watch the spray behind the tires in chase view as you leave the streetlights and climb past the last houses. Brake gently to see the mist catch the brake lights. The spray settles as you stop.

Try **Driver** view in the Integra or Sierra as you approach **Alder Heights**. The low beams pick out the grain between the painted lines and reach higher along the right verge. On a clear road, tap the headlamp symbol or press **L** to see farther along the shoulder. Dip the lights again for oncoming traffic. On **Orchard Walk**, look for the darker wheel tracks where the light crosses the gravel near the farm sign.

Traffic continues over the hills in both directions. If you join from **Westview Drive**, stop behind the white bar and check the crosswalk. Wait for a gap in highway traffic. Look downhill as well as uphill before crossing the median.

At **Cedar Pass**, follow the straight arrow for Forest Road 8 and the gravel climb. To head back to town, select **City → Directions → Pine Hills** while still climbing. The **Turn around** distance counts down to the marked opening at Cedar Pass. Slow down and signal left. Keep the yellow hatching on your left until you reach its rounded end. Yield to vehicles returning from the trail, then turn around the island into the downhill lane.

To stop before the gravel, continue just past the turnaround. Pull in on the right at the blue **P / TRAIL** sign. Stop the engine and choose **Walk**. Approach the roofed map from the parking space and choose **Read trail guide**. The red line runs left toward Alder Creek, Pine Camp and Eagle Lookout. For a break, walk back toward the parking sign and choose **Sit on bench**. Choose **Stand up** before returning to the car.

If you stop on the hill using a gamepad, you can keep holding the brake while you check the map. Center the stick and release the other controls before closing it. The brake display should return to the pressure you are applying.

Once you enter the downhill lane, the guide calls the first city turn. Stay on the right through the widening median. Watch the pedestrian warning signs and the two striped crossings by the benches. Continue past Westview Drive and turn left onto Meadow Road. Turn right at Union Square and left on Pine Avenue.

On Meadow Road, look for the low stone iris beds and the blue front door just past Library Street. Park clear of the driveways and choose **Walk** to follow the garden path. The number on each mailbox matches the house.

The sidewalk continues across the sloping garage entrances. At Library Street, Union Square and Central Avenue, follow the curb ramps to the white stripes. Check both ways before stepping out. Drivers on Meadow Road stop at the white line. Cross traffic has priority when the crossing is clear.

In Driver view, the in-car map follows Ridge Highway to Cedar Pass and Eagle Lookout. The amber dashes mark the gravel section. With route guidance off, the top line shows the road number, elevation and grade. A plus sign indicates a climb, a minus sign a descent.

Look for the winding road sign beyond Alder Heights and the pavement warning before Cedar Pass. On the way back, a truck on a yellow diamond marks the descent to Port Alder. The steepest section reaches 12%. Slow for the 25 mph zone by the welcome sign before Westview Drive. On a clear stretch at night, switch between low and high beams to see the reflectors along the shoulder. In rain, follow the lamp reflections down the slope to the striped median. Keep straight across Westview to return to Library Street.

At night, watch for pairs of headlights on the unlit grade. Check the overhead mirror in **Driver** view for lights behind you. In a queue on Library Street, look for the brighter red pair as the driver ahead brakes and the two streaks on wet pavement.

To see your own rear lights, park near a wall at night. In **Chase** view, press and release the brake. The red glow brightens across the pavement and wall. Hold the brake and select reverse to add the white lamps.

Between Westview Drive and Meadow Road, park on Library Street and tap **Walk**. The timber gateways stand halfway down the block. Follow the Plaza Way or Union Sq sign to walk through Pine Hills. Look back toward the lanterns to see the Library St sign.

Look for small blue markers beside the striped median. Each one lines up with a red hydrant on that side of Library Street, between the garden fence and the park entrance.

At a signalized corner, face the crossing from the sidewalk. Check the street name and wait for **Walk**. A fast tapping sound accompanies the white walking figure when sound is on. You have up to seven seconds to start. A flashing hand means **Finish crossing** if you're on the stripes, or **Wait** at the curb. The amber digits count down to the steady hand. At Pine Avenue, follow either yellow strip down its ramp. The signal disappears as you walk away on the far sidewalk. Turn around to check the crossing back.

On Library Street, keep walking along the sidewalk as someone approaches. Where there is room they step aside, then return to their route. Leave extra space for people walking dogs.

Near Market Street, look down at the curb beside the streetlight. In rain, water gathers in the gutter and runs toward the iron grate. Drive slowly over one with the wheels on one side. Each axle makes two short taps, farther apart on the Sierra.

At the Market Street lights, follow the yellow warning panels down to the striped crossing. The two crossings at either end of the river bridge have a different layout. On Exchange Street the route past all six murals stays open.

In rain, switch to **Driver** in the Integra or Sierra. Listen for the blades reversing, then pull under the Alder Fuel canopy. They finish the return stroke before parking. The windshield clears while rain continues to fall outside the bay.

At **Orchard House**, take a parking ticket and ease down the ramp. The tires regain grip as each axle reaches cover. Listen for the wet tire noise to fade on the way to B1. The rooftop at Seaport Terrace stays exposed to rain.

At the Library Street stop, choose **Wait for bus** or **Board bus** when the doors open. At the Market Street lift, choose **Take train** for the River Line to Crown Exchange.

Compare a light brake application with a hard stop on the descent. Under heavy braking, listen for the valve pulses as the tires approach their grip limit. The speedometer follows the car even as wheel rotation slows. The parking brake acts separately at the rear.

## Hear and inspect a shift

In the workshop, open **Show panels** and expand **Telemetry**. Start the engine, select Drive and hold the accelerator. The bars show crank torque in N·m and power in hp. **Load** is the share of the engine’s peak torque in use. In the 5.3 L Sierra, watch it dip as the ten-speed shifts even with the pedal held down. In the Integra, listen for the turbo building pressure and the CVT changing ratio.

Release the pedal at speed. When fuel cuts off, the crank keeps turning while the flashes in the cutaway stop. Near idle, combustion resumes. A running engine can show zero output at idle because the gauge shows useful driving torque.

Compare the two cars in chase view. At idle, listen for the staggered beats of the Sierra's two cylinder banks. At higher revs their shared firing note comes forward. The Integra has a more regular beat. Hold the pedal through a CVT step, then lift to hear the brief rush as the compressor slows and air recirculates.

Park and switch off. The low pulses slow with the crankshaft after the fuel cuts. On restart, listen for the pinion engaging and the motor slowing as each piston compresses the air. Press Stop during cranking to cancel the start.

## On a small screen

- In **Flight menu → Flight control settings**, choose **Larger flight controls** and **Translucent controls** for more room to steer while keeping the runway visible. These are the touch defaults. In Flight view the longer yoke gives finer pitch corrections near centre and full deflection at the edges. **Swap yoke side** moves the yoke to your other thumb. The same settings apply in **Full panel**. In the A380 Full panel, use the sliders icon to reach **Final 09L** or **Final 27R**.
- Before pushback at B3, open **Flight menu → Flight control settings → Circuit runway**. Choose **09L** for a westbound taxi to E1, an eastbound takeoff and left turns over the bay. The guide returns via E3. **27R** remains the default, with entry at E4, right turns and exit at E2.
- To practice a manual A380 landing, enable **Flare assist** in the flight settings, unmute and choose **Final 09L** or **Final 27R** from the flight menu. Use **Cockpit** or **Nose** for spoken heights. On a stable approach, reduce thrust to idle at the forty-foot call and let the yoke center. Move the yoke or add power to take over. You still steer and brake. Both jets remember the setting, which starts off.
- In **Practice wind**, select **N 10 kt** before **Fly circuit** on the A380. On final the nose points about 086° on 09L or 274° on 27R to stay on the centerline. Tap **Take controls** to keep that heading and thrust. Leave the pedals and yoke centered for automatic alignment, or steer to take over. The guide keeps **Brake to E3** on 09L or **Brake to E2** on 27R armed until you change the plan or brake yourself.
- To finish an A380 landing from your current position, use **Flight menu → Guide landing** or press **H**. In Full panel, use **Flight control settings**. Line up with 09L or 27R between 200 and 1,000 ft with gear down, flaps 3 or FULL and the speed brake armed. The guide follows the approach, flares, brakes and turns off. Choose **Brake to** before handing over to keep a particular exit. Tap **Take controls** to resume flying by hand.
- For another attempt in the A380, choose **Flight menu → Go around** or press **O**. In Full panel, use **Flight control settings**. The guide can take over a steady final to 09L or 27R between 75 and 1,000 ft with gear down and flaps 3 or FULL. A fast descent needs extra height. Use **10x speed** for the circuit and **Take controls** to resume at normal speed. Leave the guide on to land, brake and turn off at the planned exit.
- On final in either jet, steer toward the pink diamond on the horizontal scale. If the vertical diamond is low, you're above the glide path. If it's high, you're below it. At both airports, look for four lights to the left of the runway from the cockpit. Two white and two red means on path. More white means high and more red means low. The small scales clear at the threshold so you can look down the runway during the flare.
- **Camera views** in the upper right includes **Nose** for a clear forward view, **Cockpit** for the panel and **Chase** to follow the aircraft from outside.
- In the A380, choose **Camera views → Tail cam** to see the wings and the turnoff ahead. **Taxi cam** shows the steered nose wheels. They swing wide on turns. At B3, line up the tires on either side of the yellow centerline and stop at the crossbar. **Tail** still looks at the rudders.
- At Gannet Bay after rain, look for the green and yellow lights curving off 09L and 27R. Blue lights mark the taxiway edges. Wait for **Runway clear** before selecting **Taxi to B3** on a guided A380 arrival.
- In manual flight, use **−** and **+** beside **Flaps** at the upper right. The number is the selected setting. The bar tracks actual travel and turns amber while moving. Tap **Trim** or the instrument strip to adjust pitch trim while steering.
- To operate the 738 overhead, open **Flight menu** → **Lights** or **Flight control settings** → **Lights** in Full panel. The flight pauses. Tap a switch to take over that circuit. Amber outlines mark manual selections. A dash means the tug or nose gear has locked a switch. **Auto all** hands the lights back to the crew. **Done** returns to your previous view.
- On a guided 738 flight, moving Flaps or Trim gives you manual control. Opening Trim alone keeps the guide flying. You can also tap **Take controls**. In the air, **Spoilers** and **Gear** sit above thrust. The two bars on Spoilers show left and right flight panel travel. The amber warning calls for stowing the speed brakes during approach.
- To arm the 738 speed brake on manual final, stow the spoilers, reduce thrust below 75% and choose **Flight menu → Arm speed brake** or **Shift + Z**. Full panel has the same command under Flight control settings. The green **ARMED** cue means the jet will raise the spoilers when you touch down at idle above 60 kt. Check the handle in **Cockpit → Levers**. Select **Forward** to see the runway again. On rollout at low thrust, **Rev** replaces Gear.
- To see drift on the 738, select **Cockpit → Panel** and tap **FPV** above the captain’s instruments. You can also press **P** or use **Flight control settings → Flight path vector**. Choose **Cockpit → PFD** to see the white circle showing the jet’s actual path. On approach, the green runway rises during the last 200 ft.
- Try **Practice wind → W 6 kt** in Flight control settings. Take control on Final to start the wind. If you select **Go around**, the guide keeps the wind, points the nose slightly west on the return to 36 and straightens it in the flare.
- To fly a second circuit on the 738, select **Final**, then **Flight menu** → **Go around**. In Full panel, use **Flight control settings**. The keyboard shortcut is **O**. The simulator accepts a stable approach to runway 36 from 75–600 ft under guidance or 200–600 ft when hand flying. The guide adds thrust, retracts the gear after the climb begins and returns to the runway. **Take controls** hands the jet back to you.
- Use **Flight menu** in the upper left to open **Controls** or **Full panel**. Tap **Flight view** in the expanded header to return. Both aircraft remember the panel choice.
- To fly with fewer buttons, enable **Keep flight controls visible** in settings, then choose **Hide UI**. The eye restores your tools. With this option off, Hide UI also hides the touch controls.
- In Road view, **Vehicle tools** opens the engineering controls. To switch modes from the city map, scroll down to **Choose aircraft**. The car brakes while the map stays open.

## Verification

With the built site running on port 4173, these checks use Python, Playwright and a locally installed Chromium executable.

```sh
python scripts/check-driving.py --port 4173
python scripts/check-flight-journey.py --port 4173
python scripts/check-flight-view.py --port 4173 --focus --adjust
```

[Progress](PROGRESS.md) · [Roadmap](ROADMAP.md) · [Known issues](KNOWN_ISSUES.md) · [Architecture](ARCHITECTURE.md) · [Performance](PERFORMANCE.md)
