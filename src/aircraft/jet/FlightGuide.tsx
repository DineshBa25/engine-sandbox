import {FlightGuide} from "../FlightGuide";
import type {Session} from "./session";

const keys=[
  ["W / S","Increase or decrease thrust"],["↓ / ↑","Pitch up or down"],["A / D","Roll or steer"],
  ["Q / E","Left or right rudder"],["Shift","Gentle inputs"],["B / X","Park below 3 kt or hold wheel brakes"],
  ["F / Shift F","Extend or retract flaps"],["G / Z / V","Gear, spoilers and reverse"],
  ["Shift Z","Arm or disarm speed brake for landing"],
  ["U / Shift U","Open the captain’s or first officer’s flight computer"],
  ["I / Shift I","Focus the left or right primary display, or return to the panel"],
  ["L / Shift L","Toggle the window reading light or look up at the switches"],
  ["M","Use the seatback screen or move the galley cart"],
  ["Y / Shift Y","Inspect the captain’s or first officer’s control wheel"],
  ["K","Focus the standby display or return to the panel"],
  ["J / Shift J","Switch the left or right flight director on or off"],
  ["P","Show or hide the flight path vector"],
  ["N","Focus map or return to panel"],[", / .","Shorter or longer map range. Hold Shift with N, comma or period for the first officer."],
  ["[ / ]","Trim nose down or up"],["1 / 2","Left or right engine switch"],["O","Guided go-around"],["Space","Pause or resume"]
] as const;

type Props={sim:Session;fly:()=>void;close:()=>void;inverted:boolean};

export function JetGuide({sim,fly,close,inverted}:Props){
  const s=sim.state;
  const hangar=s.start==="hangar";
  const takeover=!hangar && s.auto && !s.failed && !sim.paused;
  const landing=["Final","Flare","Rollout","Arrived"].includes(s.leg);
  return <FlightGuide initial={landing ? "Landing":(s.start==="runway" || s.start==="stand" || s.start==="b2") && !s.height ? "Takeoff":"Controls"}
    status={hangar ? "Alder Air 738":s.failed ? "Flight ended":sim.paused ? "Paused":s.auto ? s.leg:"Manual flight"}
    action={hangar ? {label:"Fly manually",run:fly}:takeover ? {label:"Take controls",run:sim.takeControls}:undefined}
    close={close} keys={keys} pages={{
      Controls:<>
        <p><strong>Look around.</strong> Drag to look and pinch or scroll to zoom. Tap the camera to change views. Choose Nose for a clear view ahead.</p>
        <p><strong>Control wheel.</strong> Choose Cockpit and Yoke. Choose Yoke again to change seats. Tap the checklist to read it or a grip to look closer. Tap a number to advance it. On the other grip, press the top of the silver switches to trim down or the bottom to trim up. Trimming or pressing the red button ends guided flight. Tap away from a switch to pull back. Choose Forward or press Home to see the runway.</p>
        <p><strong>Standby instruments.</strong> In Cockpit, choose Standby or tap the small screen to the left of the engine display. APP cycles through approach, back course and off. HP/IN changes pressure units. Tap either side of BARO or use comma and period to turn it. Press its centre for standard pressure. Use + and − on the left for brightness. Hold RST for two seconds and release to realign the attitude display. Tap the glass to return to Panel.</p>
        <p><strong>Inspect the flaps.</strong> In the hangar, open Flaps. Track follows a cover and Drive exposes its carriage. Choose L1–L3 on the left or R6–R8 on the right. Nut follows the same screw in section. The orange ball shows circulation. Try reversing before the flap reaches 40°. Root opens the drive next to either wheel well.</p>
        <p><strong>Fly by hand.</strong> Tap Take controls or change flaps or trim to leave guided flight. In the passenger cabin this brings you to the cockpit. Drag the yoke to steer or bank. Use − and + beside Flaps to select one notch at a time. The bar tracks flap travel. Opening Trim alone keeps guidance active.</p>
        <p><strong>Flight directors.</strong> Tap either primary display to look closer. Tap it again to return. Use the F/D switches above the screens or select Left F/D or Right F/D in Flight control settings. Each switch controls the bars on its own side.</p>
        <p><strong>Follow the bars.</strong> CMD means the guide is flying. With FD you fly. Bank toward the vertical magenta bar and pitch toward the horizontal bar to center both on the small square. Follow the magenta speed with thrust. You still control gear, flaps and trim. On final the bars disappear below 50 ft.</p>
        <p><strong>Explore.</strong> Open the flight menu for the map or Full panel. The map pauses the flight while you choose a flyover or approach. Tap the plane icon to return to Flight view.</p>
        <p><strong>Dimmers.</strong> In Cockpit, tap a knob below the displays or press L. Shift+L opens the first officer’s controls. You can also choose Dimmers from the flight menu. Select a station, tap a knob and slide to adjust. OUTBD controls the primary display. INBD controls the map. UPPER and LOWER control the centre screens. Use Pedestal to light the levers and radio labels.</p>
        <p><strong>Wipers.</strong> In the flight menu or Full panel settings, choose Wipers. Tap either dial to cycle through Park, Int, Low and High. Int makes one sweep every seven seconds. Amber shows your selections. Auto both lets the crew follow local rain again.</p>
        <p><strong>Lights.</strong> Choose Lights in the flight menu or Full panel settings. Flight pauses while you use the overhead switches. Amber marks your overrides. Auto all restores crew control. The tug locks the forward lights and strobes. The taxi light needs the nose gear down.</p>
        <p><strong>Board flight.</strong> Fly a circuit from runway 36 over the harbor and back. Choose 10A or 10F to see the engines, 24A or 24F for the wings.</p>
        <p><strong>Reading lights.</strong> Choose Look in, Screen, then Lights at any window seat. Tap a lamp or its seat letter to switch it on. Look in shows the beam on the seat in front. The centre button below the map operates your own light.</p>
        <p><strong>Aft galley.</strong> In Cabin choose Aisle, then Galley. Tap the centre cart or choose Roll out in the hangar or at J1 or B2 with the engines off and parking brake set. Tap again to stow. Pushback waits for the restraint to lock.</p>
        <p><strong>Seatback map.</strong> In Cabin, choose a window seat, then Look in. Tap the map or choose Screen to bring it closer. Tap the display again to switch between the map and flight details. The estimated time ends at the runway on a tracked crossing. Choose the seat again or press Home for the window.</p>
        <p><strong>Gannet Bay.</strong> Start in the hangar for a guided 41 NM crossing to 09L, or start cold at J1. At the hold on A, open the flight menu and choose Depart for Gannet Bay. In Full panel use Flight control settings. Depart 36 follows the active route, initially the harbor circuit.</p>
        <p>Follow the turn east to 090° and the climb to 6,000 ft. After landing on 09L choose Taxi to B2. At B2 use the menu to stop the engines.</p>
        <p><strong>Gannet arrivals.</strong> At B2, set Park and stop both engines. Choose Enter terminal. The bridge moves after the fans slow. Drag to look, walk with the pad or WASD, or choose Walk to exit. Walk to bags leads to the carousel. Use Collect bag beside a suitcase. At the curb, use Taxi to pier. Take wheel switches to assisted driving with WASD, arrow keys or the pad. Auto drive resumes the trip. Walk to the end of the pier, return to the taxi and ride back. Use Walk to B2 and Board 738 to return to the same aircraft.</p>
        <p><strong>Port Alder return.</strong> Choose Call tug at B2 to continue on your remaining fuel. Stand B2 in the hangar starts a fresh return with the tractor attached.</p>
        <p>The Alder Air 738 is a simplified simulation for play only.</p>
      </>,
      Takeoff:<>
        <p><strong>Load a route.</strong> Start at J1 or choose Fly manually. With Park set, open Flight computer from the menu or tap a computer in Cockpit → Levers. Choose RTE, GANNET on the fourth line, ACTIVATE and the illuminated EXEC key. Choose Done to return to your jet. ERASE or closing before EXEC discards a change. The computer pauses flight.</p>
        <p><strong>Check the flight.</strong> The magenta fix on the map is your next waypoint. LEGS shows direct bearings and distances. MENU shows direct runway range. With guided taxi, choose Depart 36 at the hold line. New Gannet flight starts over on the runway.</p>
        <p><strong>Check arrival.</strong> In flight over the sound, press PROG. Read distance along the route, time remaining in minutes and seconds and expected fuel at each fix. Compare ETA at the runway with the lower ET clock. ENGINES shows current fuel flow and N1. Press PROG to return.</p>
        <ol>
          <li><strong>Start the engines.</strong> Fly manually uses your hangar switch settings. For a cold start, stop both engines there. Tap Start engines on the runway and wait for idle. You can also use the separate engine switches in Flight control settings.</li>
          <li><strong>Roll.</strong> Begin with Park on, both engines running and flaps 5. Set full thrust and release Park. Use the rudder to stay on the centerline.</li>
          <li><strong>Engine off.</strong> Uneven thrust pulls the jet toward the stopped engine. If you see an engine warning during the takeoff roll, idle thrust and brake. Set Park before restarting.</li>
          <li><strong>Lift off.</strong> The pitch bar rises at 60 kt. Wait until 131 kt, then {inverted ? "push the yoke up":"pull the yoke down"} for a few seconds. Relax the controls as you climb and raise the gear.</li>
        </ol>
        <p><strong>To stop on the runway,</strong> set thrust to idle and hold the wheel brake. Above 20 kt you can use Spoilers and Rev. Below 3 kt, tap Park and Stow.</p>
        <p><strong>On grass,</strong> slow down and steer toward the runway. Directions are relative to the nose. For a tow, choose Back to runway in the flight menu or stop at idle and tap the shortcut. Release Park to continue the same flight.</p>
        <p><strong>Cold start at J1.</strong> Choose Stand J1. Tap Push back to release the brake. Use Hold push or the brake pedal to stop the tractor, then Resume push. At the end choose Set park. B operates the same sequence. Once the tug is clear, start the engines. For manual taxi, select Flaps 5 and release the parking brake. Follow the line to A, turn right and stop before the hold line.</p>
        <p><strong>Guided taxi.</strong> At idle with Park on, choose Taxi A for automatic flap selection and taxi. The jet waits at the hold line. Choose Depart 36 to enter the runway and fly the harbor circuit, or Take controls to continue by hand.</p>
        <p><strong>Leaving B2.</strong> Choose Push back, then Set park at the end of the turn. Wait for the tug to leave. Choose Start engines, Taxi E4 and Depart 27R. Follow the westbound route on Map. The jet turns right over the inlet to land on 36.</p>
        <p><strong>Taxi to J1.</strong> From runway 36, creep forward at idle. At about 4 kt turn right onto A, then left onto the parallel yellow line. Larger rudder inputs engage the tiller at low speed. Slow before turning right toward J1. Stop on the nose wheel mark and set Park.</p>
      </>,
      Landing:<ol>
        <li><strong>Approach.</strong> Final starts a guided approach at 137 kt with flaps 30 and gear down. Tap Take controls to continue from your current position. The amber line on the gear button disappears when travel ends.</li>
        <li><strong>Line up.</strong> In Cockpit, choose PFD to look closely at the captain’s display. Fly toward the pink diamonds. The lower one guides you left or right, the one on the right guides you up or down. A hollow diamond means you’re beyond two dots. LOC gives lateral guidance only.</li>
        <li><strong>Short final.</strong> When hand flying toward 36 or 09L the same needles appear between trim and flaps. Aim for 137 kt on the three-degree slope. At the threshold look down the runway for the flare.</li>
        <li><strong>Go around.</strong> On a steady final to runway 36 or 09L, open Flight menu and tap Go around or press O. In Full panel use Flight control settings. The guide adds power, climbs and flies another circuit. Use Take controls to return to manual flight.</li>
        <li><strong>Availability.</strong> Use it up to 600 ft with at least 75 ft on a guided final or 200 ft when flying manually. The guide checks alignment, descent, fuel and both engines. Keep 128–155 kt, flaps 25 or more and spoilers stowed.</li>
        <li><strong>Slow down.</strong> In manual flight, tap Spoilers beside Gear to deploy them. Tap again to stow them before the flare. Reverse becomes available on the runway.</li>
        <li><strong>Practice wind.</strong> Choose W 6 kt or E 6 kt in Flight control settings. Wind starts at handoff and continues if you select Go around. On runway 36, turn about 2–3° into it at 137 kt. In the flare, use opposite rudder to align the nose and steer into the wind to keep the wings level.</li>
        <li><strong>Navigation display.</strong> Tap either cockpit map or choose Navigation display in the flight menu. Tap its left third for a closer view, the right third to see farther or the center to return to the panel. The two halves of each range knob also work. The captain’s map zooms in during descent unless you have set a range. Go around replaces the crossing with the climb, downwind, base and final turns on the map and LEGS. Distances on this circuit are direct to each fix. T/D marks descent and INTC marks glide path intercept. Each white trend segment projects 30 seconds of flight at your present bank and ground speed.</li>
        <li><strong>Track and drift.</strong> Tap FPV above the pilot’s instruments or enable Flight path vector in Flight control settings. Choose Cockpit → PFD. The white circle shows your path over the ground. On a localizer approach the green runway rises toward the nose below 200 ft.</li>
        <li><strong>Check the flaps.</strong> Choose Flight menu → Flap indicator or tap the dial beside the engine display in the cockpit. The needle tracks the trailing edge. The leading edge lights show amber during travel and green when extended. Tap the dial to see the full panel.</li>
        <li><strong>Flare.</strong> Below 39 ft near the runway, look for Idle · Flare. Set thrust to idle and ease the nose up.</li>
        <li><strong>Flare assist.</strong> Enable it in Flight control settings. Line up at 120–155 kt with wings level, gear down, flaps 25 or more and spoilers stowed. At the cue, idle thrust and center the yoke. You still steer and brake. Move the yoke or add power to take over.</li>
        <li><strong>Arm for landing.</strong> In manual flight, stow the spoilers and select Arm speed brake from Flight menu or Full panel settings. Look down with Cockpit → Levers. The lever moves to UP on touchdown above 60 kt at idle. A go-around cancels arming.</li>
        <li><strong>Rollout.</strong> The descent rate shows for six seconds. Check Spoilers, tap Rev and hold the wheel brake. Tap Rev again to cancel reverse. Below 3 kt, tap Park and Stow.</li>
        <li><strong>Return to J1.</strong> Choose Taxi to J1 when stopped after landing. For a manual arrival, stop straight on runway 36 before C, set Park with both engines idling and select Taxi to J1 from the menu. The stand display shows distance and steering corrections as you approach the nose wheel mark.</li>
        <li><strong>Port Alder arrivals.</strong> Stop both engines at J1 and choose Enter terminal. Wait for the stairs, then follow the marked path with the pad or WASD. Walk to bags takes you to the carousel. Walk to exit leads to Airport Road. Choose Walk to J1 and Board 738 to return. The stairs roll clear before you can move the jet.</li>
        <li><strong>At Gannet Bay.</strong> Stop on 09L before E2. Set Park, stow reverse and wait for idle before choosing Taxi to B2. After shutdown, Call tug starts the return to Port Alder.</li>
        <li><strong>Fly again.</strong> Once parked, open the flight menu and stop both engines. Choose Call tug. The tractor waits for the fans to slow, lines up and backs onto the tow pin. Choose Push back when connected. The next flight uses the fuel remaining in this jet.</li>
      </ol>
    }}/>;
}
