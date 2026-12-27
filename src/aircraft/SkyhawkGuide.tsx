import {FlightGuide} from "./FlightGuide";
import type {Flight} from "./flight";

const keys=[
  ["I","Start or stop the engine"],["W / S","Increase or decrease throttle"],
  ["↓ / ↑","Pitch up or down"],["A / D","Bank or steer"],["Q / E","Left or right rudder"],
  ["Shift","Gentle inputs"],["B / X","Park below 3 kt or hold wheel brake"],
  ["F / Shift F","Extend or retract flaps"],["[ / ]","Trim nose down or up"],
  ["Space","Pause or resume in flight"]
] as const;

type Props={
  data:Flight; inverted:boolean; paused:boolean; settings:boolean;
  close:()=>void; start:()=>void;
};

export function SkyhawkGuide({data,inverted,paused,settings,close,start}:Props){
  const {runway,landingPractice,height,autoClimb}=data;
  const lift=inverted ? "push up":"pull down";
  return <FlightGuide initial={landingPractice ? "Landing":runway && !height ? "Takeoff":"Controls"}
    status={!runway ? "Cessna 172S":paused ? "Paused":autoClimb ? "Auto climb":landingPractice ? "Runway 36":"Manual flight"}
    action={!runway ? {label:"Start on runway",run:start}:settings ? {label:"Back to settings"}:undefined}
    close={close} keys={keys} pages={{
      Controls:<>
        <p><strong>Choose a view.</strong> Tap the camera and choose Nose for a clear runway view. Drag to look around and pinch to zoom.</p>
        <p><strong>Fly by hand.</strong> On the yoke, {lift} to raise the nose. Move sideways to steer or bank. Slide the rudder left or right. Drag the wheel brake to the right to slow down.</p>
        <p><strong>Adjust the aircraft.</strong> Tap − or + beside Flaps for 10° steps. The bar tracks flap travel. Tap Trim to adjust pitch. Open the flight menu for mixture, control settings and Full panel. Tap the plane icon to return to Flight view.</p>
        <p><strong>Try an assisted start.</strong> Take off starts a new flight at full power. Pitch the yoke to take over. The climb assist ends at about 115 ft.</p>
        <p>The Skyhawk is a simulation for play only.</p>
      </>,
      Takeoff:<ol>
        <li><strong>Prepare.</strong> Runway keeps the hangar’s engine settings. Set throttle to idle with Park on. If the mixture is cut off, tap Set full rich, then Start engine.</li>
        <li><strong>Roll.</strong> Release Park and smoothly raise the throttle to full. Steer down the centerline with small rudder inputs.</li>
        <li><strong>Lift off.</strong> At 55 kt, gently {lift} on the yoke. Ease back toward center as the aircraft climbs.</li>
        <li><strong>Recover from a stall.</strong> Lower the nose and add power. Let the aircraft regain speed before climbing again.</li>
      </ol>,
      Landing:<ol>
        <li><strong>Practice.</strong> In flight, open the city map and choose Runway 36 final. This replaces your current flight with a manual approach at 65 kt and flaps 20.</li>
        <li><strong>Line up.</strong> Keep the wings level and follow the centerline. Check the altitude in feet. If you miss the runway, add full power and climb away.</li>
        <li><strong>Practice wind.</strong> In Flight control settings, try W 6 kt or E 6 kt. On final, turn slightly into the wind, about 5° at 65 kt. Straighten the nose as you touch down.</li>
        <li><strong>Flare.</strong> At 10 ft over the runway, set the throttle to idle and gently {lift} to raise the nose. Ease the main wheels onto the runway.</li>
        <li><strong>Stop.</strong> Hold the wheel brake, set Park below 3 kt and come to a stop. In Flight view, open the menu and tap Stop engine.</li>
      </ol>
    }}/>;
}
