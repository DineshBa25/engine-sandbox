import type { StreetSession } from "../walk";
import { bullseye, first, last, ringRadius, type FetchVisit } from "./fetch";
import { colors } from "./grounds";
import "./fetch.css";

const percent=(n:number)=>100*(n-first)/(last-first)+"%";
const width=200*ringRadius/(last-first)+"%";
export function FetchControls({visit,street}:{visit:FetchVisit;street:StreetSession}) {
  const target=bullseye(visit.ring);
  const ready=visit.phase==="Ready";
  const status=ready ? "Throw in the colored zone":visit.phase==="Chasing" ? "Maple's chasing it!" :
    visit.phase==="Caught" ? "Got it!":visit.result ? "In the ring!":"Just outside";
  return <section className="fetch-panel" aria-label="Play fetch with Maple">
    <div><strong>Maple</strong><span aria-live="polite">{status}</span><b>{visit.hits} / {visit.throws}</b></div>
    <div className="throw-scale" role="meter" aria-label="Throw distance in metres" aria-valuemin={first}
      aria-valuemax={last} aria-valuenow={Math.round(visit.range)}>
      <i style={{left:percent(target-ringRadius),width,background:colors[visit.ring]}}/>
      <b style={{left:percent(visit.range)}}/>
    </div>
    <div>
      <span>Ring {visit.ring+1} &middot; {Math.round(target)} m</span>
      <button type="button" disabled={!ready} onClick={()=>street.action=true}>
        {ready ? "Throw":"Wait"}<kbd>E</kbd>
      </button>
      <button type="button" onClick={()=>visit.leave=true}>Leave</button>
    </div>
  </section>;
}
