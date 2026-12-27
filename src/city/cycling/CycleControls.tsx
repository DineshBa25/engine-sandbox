import type { StreetSession } from "../walk";
import { turnSign } from "../junctions";
import { crossStreet, roadName } from "../streetNames";
import { choice, steer } from "./dispatch";
import { stopped, stops } from "./orders";

export function CycleControls({street}:{street:StreetSession}) {
  const {rider:b,start,bars,job}=street.cycle!;
  const stop=stops[job.index],ready=stopped(b);
  const direction=turnSign(b.lane,b.next);
  const distance=b.lane.length-b.distance;
  const crossing=b.lane.to.exits.find(l=>l.to===b.lane.from)!;
  const metres=Math.round(b.odometer-start);
  const waiting=b.speed<.12;
  const status=ready || waiting && job.reply ? "At curb":waiting ? b.blockedByPlayer || b.staged ? "Yielding":distance<14 && b.lane.to.signal ? "At signal":"In traffic":
    Math.round(b.speed*2.237)+" mph";
  return <div className="on-foot on-wheel">
    <aside className="cycle-order" aria-label="Delivery">
      {job.done ? <strong>All {stops.length} delivered / Free ride</strong>:<>
        <strong>{job.index+1} / {stops.length} &middot; {stop.name}</strong>
        <span>{ready ? "Ring for "+stop.who:stop.item+" / "+Math.ceil(job.remaining)+" m"}</span>
      </>}
      {job.reply && <span role="status">{stop.who}: {job.reply}</span>}
    </aside>
    <section className="street-chat transit-card cycle-card" aria-label="Bike courier">
      <div>
        <strong>{roadName(b.lane)} &middot; {status} &middot; {metres} m</strong>
        <span>{b.admitted ? "Crossing":Math.max(0,Math.ceil(distance))+" m to"} {crossStreet(crossing)}</span>
      </div>
      <section aria-label="Next intersection">
        {["Left","Ahead","Right"].map((text,i)=><button type="button" key={text}
          disabled={!choice(b,i-1)} aria-pressed={direction===i-1}
          onClick={()=>steer(b,i-1)}>{text}<kbd>{"AWD"[i]}</kbd></button>)}
      </section>
      <button type="button" aria-pressed={!!b.bike.sprint}
        onClick={()=>b.bike.sprint=!b.bike.sprint}>Sprint<kbd>Shift</kbd></button>
      <button type="button" onClick={()=>street.changeSeat=true}>{bars ? "Chase":"Bars"}<kbd>C</kbd></button>
      <button type="button" className={ready ? "handoff":undefined}
        onClick={()=>street.action=true}>{ready ? "Deliver":"Bell"}<kbd>E</kbd></button>
    </section>
    <div className="walk-guide">Auto pedal &amp; brake &middot; Choose your next turn &middot; Drag to look</div>
  </div>;
}
