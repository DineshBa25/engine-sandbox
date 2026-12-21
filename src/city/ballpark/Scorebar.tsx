import type { StreetSession } from "../walk";
import { sides, type Lane, type Visit } from "./shootout";
import "./scorebar.css";

export function Scorebar({street,visit}:{street:StreetSession;visit:Visit}) {
  const {state:m,stands}=visit;
  const attacking=m.next%2===0;
  const selected=m.queued===undefined ? "" : sides[m.queued+1].toLowerCase();
  return <section className="shootout" aria-label="Ballpark shootout">
    <header>
      <span>Alder</span>
      <b>{m.score[0]} : {m.score[1]}</b>
      <span>Rovers</span>
      <small>Round {1+Math.floor(m.index/2)} / 5</small>
      <strong aria-live="polite">{m.status}</strong>
    </header>
    <div>
      <div className="kick-label">
        <strong>{attacking ? (selected ? "Kick "+selected:"Aim Alder's kick"):
          (selected ? "Cover "+selected:"Direct the keeper")}</strong>
        <time>{m.remaining.toFixed(1)} s</time>
      </div>
      <div className="kick-directions">
        {sides.map((side,i)=><button type="button" key={side} aria-pressed={m.queued===i-1}
          onClick={()=>visit.choice=(i-1) as Lane}>{side}<kbd>{"ASD"[i]}</kbd></button>)}
      </div>
      <footer>
        <button type="button" onClick={()=>street.changeSeat=true}>{stands ? "Pitch view":"Stand view"}<kbd>C</kbd></button>
        <button type="button" onClick={()=>street.action=true}>Leave match<kbd>E</kbd></button>
      </footer>
    </div>
  </section>;
}
