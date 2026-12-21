import type { StreetSession } from "../walk";
import { notice } from "./line";
import type { Sailing } from "./ride";
import { WalkPad } from "../WalkPad";

export function FerryControls({street,trip}:{street:StreetSession;trip:Sailing}) {
  const {boat,view,words,request}=trip;
  const info=boat.moored ? notice(boat.from,boat):
    Math.ceil(boat.remaining)+" s / "+Math.round(Math.abs(boat.speed)*1.944)+" kt";
  return <div className="on-foot">
    <section className="street-chat transit-card bus-card" aria-label="F1 / Bay ferry">
      <div>
        <strong>F1 &middot; {boat.moored ? "At "+boat.from.name:"To "+boat.to.name}</strong>
        <span>{info}{request && " / Exit at "+request.name}</span>
      </div>
      <button type="button" onClick={()=>street.changeSeat=true}>{["Lookout","Chase","Deck"][view]}<kbd>C</kbd></button>
      <button type="button" disabled={!!words} onClick={()=>trip.talk=true}>Talk to Mae<kbd>G</kbd></button>
      <button type="button" onClick={()=>street.action=true}>
        {boat.open ? "Get off":request ? "Stay aboard":"Exit on arrival"}<kbd>E</kbd>
      </button>
      {words && <div className="ferry-reply" role="status"><strong>Mae / Deckhand</strong>{words}</div>}
    </section>
    <div className="walk-guide">{view===0 && <>W A S D to walk the deck &middot; </>}Drag to look around</div>
    {view===0 && <WalkPad street={street}/>}
  </div>;
}
