import type {StreetSession} from "../walk";
import {floorLabel,floorShortcut,type Lift} from "./access";
import {floorName,attraction,liftLevels} from "./sites";
import {zone} from "./murals";
import "./lift.css";

export function LiftPanel({lift,street,action}:{lift:Lift;street:StreetSession;action:string}) {
  const {g,level,parked}=lift;
  const title=attraction(g,g.levels);
  const label=(n:number)=>n===0 ? "G":floorName(g,n);
  function ride(n?:number) {
    street.liftFloor=n;
    street.action=true;
  }
  return <section className="street-chat parking-lift" aria-label={g.name+" lift"}>
    <div>
      <strong>{g.name}</strong>
      <span aria-live="polite">{level===0 || g.private ? floorLabel(g,level):
        g.above && level===g.levels ? "Sky deck":g.above ? label(level):label(level)+" / "+zone(level)[0].toLowerCase()}
        {title && " / "+title+" on "+label(g.levels)}
        {parked!==undefined && <> &middot; Car on {label(parked)}{lift.bay && " / Bay "+lift.bay}</>}
      </span>
    </div>
    <button type="button" className="lift-direct" onClick={()=>ride()}>{action}<kbd>E</kbd></button>
    <div className="lift-floors" role="group" aria-label="Choose floor">
      {Array.from({length:liftLevels(g)+1},(_,n)=><button type="button" key={n} disabled={n===level}
        aria-current={n===level ? "location":undefined} aria-keyshortcuts={floorShortcut(n)}
        title={floorLabel(g,n)+" ("+floorShortcut(n)+")"}
        aria-label={floorLabel(g,n)+(parked===n ? ", your car":"")}
        className={parked===n ? "lift-parked":undefined}
        onClick={()=>ride(n)}>{n && g.private ? floorLabel(g,n):label(n)}</button>)}
    </div>
  </section>;
}
