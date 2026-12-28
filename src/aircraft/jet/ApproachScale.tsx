import type {Jet} from "./flight";
import {clamp} from "./engines";
import {receiveApproach} from "./ils";

// The same fly-to indications as on the PFD, between trim and flaps.
// No touch target or extra row over the windscreen.
function Needle({value}:{value:number}){
  const x=clamp(value,-1,1)*18;
  return <g>
    <path d="M0 -6V6" stroke="white" strokeWidth="1.5"/>
    {[-18,-9,9,18].map(dx=><circle key={dx} cx={dx} r="1.6" stroke="white" fill="none"/>)}
    <path transform={'translate('+x+' 0)'} d="M0 -5L4 0L0 5L-4 0Z"
      stroke="#ff8dfa" strokeWidth="1.5" fill={Math.abs(value)>1 ? "#11202c":"#ff8dfa"}/>
  </g>;
}

const deflection=(v:number,positive:string,negative:string)=>
  Math.abs(v)<.05 ? "centered":(Math.abs(v)*2).toFixed(1)+" dots "+(v>0 ? positive:negative);

export function ApproachScale({s}:{s:Jet}){
  const signal=receiveApproach(s);
  if(!signal)return null;
  const {runway,loc,glide}=signal;
  const label="Runway "+runway+", localizer "+deflection(loc,"right","left")+
    (glide===undefined ? ", glide slope unavailable":", glide slope "+deflection(glide,"up","down"));
  return <svg viewBox="0 0 72 40" className="jet-ils" role="img" aria-label={label}>
    <text x="26" y="15" fontSize="11" fontWeight="700" textAnchor="middle" fill="#edf7ff">
      {glide===undefined ? "LOC ":"ILS "}{runway}
    </text>
    <g transform="translate(26 28)"><Needle value={loc}/></g>
    {glide!==undefined && <g transform="translate(61 20) rotate(-90) scale(.81 1)"><Needle value={glide}/></g>}
  </svg>;
}
