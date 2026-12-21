import type { StreetSession } from "../walk";
import { arrival, doors, dwell, slide } from "./line";
import type { Journey } from "./ride";

export function BusControls({street,trip}:{street:StreetSession;trip:Journey}) {
  const {bus,view,words,requested}=trip;
  const {here,metres,stop}=arrival(bus);
  const elapsed=bus.bus.elapsed;
  const open=here && doors(elapsed)===1;
  const info=here ? open ? "Doors close in "+Math.ceil(dwell-slide-elapsed)+" s":
    elapsed<slide ? "Doors opening":"Departing":
    Math.ceil(metres)+" m / "+(bus.wait>2 ? "In traffic":Math.round(bus.speed*2.237)+" mph");
  return <div className="on-foot on-wheel">
    {words && <div className="street-chat commuter-reply" role="status">
      <div><strong>Jo / Back row</strong>{words}</div>
    </div>}
    <section className="street-chat transit-card bus-card" aria-label="Bus 7 / Market Loop">
      <div>
        <strong>7 &middot; {here ? "At ":"Next: "}{stop.name}</strong>
        <span>{info}{requested && " / Requested: "+requested.name}</span>
      </div>
      <button type="button" onClick={()=>street.changeSeat=true}>{["Window","Chase","Aisle"][view]}<kbd>C</kbd></button>
      <button type="button" disabled={!!words} onClick={()=>trip.talk=true}>Talk to Jo<kbd>G</kbd></button>
      <button type="button" onClick={()=>street.action=true}>
        {open ? "Get off":requested ? "Cancel stop":"Request stop"}<kbd>E</kbd>
      </button>
    </section>
    <div className="walk-guide">Drag to look around</div>
  </div>;
}
