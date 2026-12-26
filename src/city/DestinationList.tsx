import { TouchButton } from "../controls/TouchButton";
import type {Point} from "./plan";
import {groups,distance,type Entry,type Section,type Stop} from "./directory";

const paths={
  garage:"M4 20V5Q4 3 6 3H18Q20 3 20 5V20ZM10 16V7H13A3 3 0 0 1 13 13H10",
  roof:"M3 20H21M4 16H20M4 12H20M6 12V20M18 12V20M8 12L9 8H15L16 12M12 2V4M6 4L7 5M18 4L17 5",
  hotel:"M3 20H21M5 20V8H19V20M3 8L12 3L21 8ZM10 20V15H14V20M8 11H9M12 11H13M16 11H17",
  estate:"M2 19H22M4 19V11L11 5L18 11V19M2 12L11 4L20 12M9 19V13H13V19M16 7V5H18V9",
};

function SymbolMark({symbol}:{symbol:Entry["symbol"]}) {
  return <svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true" fill="none"
    stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
    <path d={paths[symbol]}/>
  </svg>;
}

type Props={section:Section;position:Point;choose:(d:Stop)=>void;target?:string};
export function DestinationList({section,position,choose,target}:Props) {
  return <>
    {groups[section].map(({title,label,rows})=><div className="map-group" key={title}>
      <div className="line-title">{title} <small>{label}</small></div>
      {rows.map(d=><TouchButton key={d.name} className={"map-stop "+d.symbol}
        aria-current={d.name===target ? "location":undefined} onClick={()=>choose(d)}>
        <SymbolMark symbol={d.symbol}/>
        <span><strong>{d.name}</strong><small>{d.description}</small></span>
        <em>{distance(position,d)}</em>
        {section!=="All" && d.note && <span className="map-note">{d.note}</span>}
      </TouchButton>)}
    </div>)}
  </>;
}
