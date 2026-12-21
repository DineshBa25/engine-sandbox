import { line, other, type Transit } from "./line";
import type { StreetSession } from "../walk";
import {WalkPad} from "../WalkPad";
import { regular } from "./talk";

export function TransitControls({street,trip}:{street:StreetSession;trip:Transit}) {
  const {phase,station,countdown,view}=trip;
  const riding=phase==="riding";
  const platform=phase==="platform" || phase==="arrived";
  const motion=countdown>line.run ? "Departs in "+(countdown-line.run)+" s":
    countdown ? Math.round(trip.speed*2.237)+" mph / "+countdown+" s to arrival":"Doors opening";
  const message=phase==="rising" ? "Lift to platform":phase==="descending" ? "Lift to street":
    riding ? motion:phase==="arrived" ? "Welcome to "+station.name:
      "Boarding automatically in "+countdown+" s";
  const button=riding ? ["Window view","Carriage","Front view"][view]:
    phase==="arrived" ? "Ride back":view ? "Platform":"Look up track";
  return <div className="on-foot on-wheel">
    {riding && view===2 && trip.reply && <div className="street-chat commuter-reply" role="status">
      <div><strong>{regular(trip).name}</strong>{trip.reply}</div>
    </div>}
    <section className="street-chat transit-card" aria-label="River Line">
      <div>
        <strong>River Line &middot; {riding || phase==="platform" ? "To "+other(station).name:station.name}</strong>
        <span>{message}</span>
      </div>
      {(riding || platform) && <button type="button" onClick={()=>street.changeSeat=true}>{button}<kbd>C</kbd></button>}
      {riding && view===2 && <button type="button" disabled={!!trip.reply}
        onClick={()=>street.action=true}>Talk to {regular(trip).name}<kbd>E</kbd></button>}
      {platform && <button type="button" onClick={()=>street.action=true}>Street<kbd>E</kbd></button>}
    </section>
    <div className="walk-guide">{platform && "W A S D to walk / "}Drag to look around</div>
    {platform && <WalkPad street={street}/>}
  </div>;
}
