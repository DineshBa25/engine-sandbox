import type { StreetSession } from "../walk";
import { crown, stations, type Visit } from "./visit";
import "./deck.css";

export function DeckControls({street,visit}:{street:StreetSession;visit:Visit}) {
  const metres=Math.round(street.pose!.height);
  const {lens,deck,run}=visit;
  if(!deck) return <aside className="crown-trip" aria-label="Glass lift">
    <strong>{run.down ? "West plaza":"Sky deck"}</strong>
    <span>{metres} m</span>
    <progress aria-label="Lift height" value={metres} max={crown.level}/>
  </aside>;
  const view=lens!==undefined;
  return <>
    {view && <div className="crown-optics">
      <div aria-hidden="true" className="crown-reticle"/>
      <div className="crown-range">
        <strong>{stations[lens].title}</strong>
        <span>{Math.round(visit.distance??0)} m</span>
        <button type="button" aria-pressed={visit.zoom} onClick={()=>street.changeSeat=true}>2x <kbd>C</kbd></button>
        <button type="button" onClick={()=>street.action=true}>Close <kbd>E</kbd></button>
      </div>
    </div>}
    <div className="crown-guide">
      <span>Sky deck &nbsp; / &nbsp; {crown.level} m</span>
      <nav aria-label="Observation binoculars">
        {stations.map(({title},i)=><button type="button" aria-pressed={lens===i} key={title}
          disabled={street.brewing} onClick={()=>{
            visit.lens=i;
            visit.pan={heading:0,pitch:0};
            visit.zoom=false;
          }}>{title}</button>)}
      </nav>
    </div>
  </>;
}
