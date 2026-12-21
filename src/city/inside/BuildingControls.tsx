import {useEffect,useMemo,useRef,useState} from "react";
import type {StreetSession} from "../walk";
import {WalkPad} from "../WalkPad";
import {byField,byFerry,choices} from "./paths";
import type {Level} from "./addresses";
import "./inside.css";

const label=(f:Level,i:number)=>f.roof ? "R":f.attic ? "A":!i ? "G":String(i).padStart(2,"0");
type Props={street:StreetSession};

function Directory({street}:Props){
  const v=street.explore,pose=street.pose!;
  const dialog=useRef<HTMLDialogElement>(null);
  const [q,search]=useState("");
  const [limit,more]=useState(26);
  const floors=v.menu==="floors" ? v.near:undefined;
  const shuttle=v.menu==="shuttle";
  const [origin]=useState(()=>({...pose}));
  const results=useMemo(()=>floors ? []:choices(origin,v.all??[],q,shuttle),[origin,v.all,q,shuttle,floors]);
  function close(){v.menu=undefined;dialog.current?.close();}
  useEffect(()=>{
    street.keys.clear();
    const d=dialog.current!;
    d.showModal();
    d.querySelector<HTMLElement>('[aria-current="true"]')?.scrollIntoView({block:"center"});
    return ()=>d.close();
  },[street]);
  return <dialog className="floor-list" ref={dialog} aria-labelledby="directory-title"
    onCancel={close} onKeyDown={e=>e.stopPropagation()} onClick={e=>{if(e.target===dialog.current)close();}}>
    <div className="directory-top">
      <div>
        <span>{floors?.number??(shuttle ? "Lake Alder / Launch pier":"Port Alder / On foot")}</span>
        <h2 id="directory-title">{floors?.name??(shuttle ? "Cabin shuttle":"City directory")}</h2>
      </div>
      <button type="button" aria-label="Close directory" onClick={close}>
        <svg viewBox="0 0 24 24"><path d="M6 6l12 12M6 18 18 6"/></svg>
      </button>
    </div>
    {!floors && <label>
      <input type="search" value={q} onChange={e=>{search(e.target.value);more(26);}}
        placeholder="Search by name, address or type" aria-label="Search buildings"/>
      <span>{results.length} stops</span>
    </label>}
    <div className="floor-picker" tabIndex={0}>
      {floors ? floors.levels.map((f,i)=>
        <button type="button" key={i} aria-current={v.room?.index===i}
          onClick={()=>{v.request={floor:i};close();}}>
          <b>{label(f,i)}</b><strong>{f.title}</strong><span>{Math.round(f.y-floors.levels[0].y)} m</span>
        </button>) : <>
        {results.slice(0,limit).map(t=>{
          const a=t.address;
          const distance=Math.round(Math.hypot(t.entry.x-origin.x,t.entry.z-origin.z));
          const matching=a && q.trim() && a.levels.find(f=>(f.use+" "+f.title).toLowerCase().includes(q.trim().toLowerCase()));
          return <button type="button" key={a?.seed??t.name} onClick={()=>{v.request={travel:t};close();}}>
            <strong>{t.name}<em>{a ? a.number+" / "+(a.entrance?.garage ? "Drive-in garage":
              matching ? label(matching,a.levels.indexOf(matching))+" / "+matching.title:
              a.levels.length+(a.levels.length===1 ? " level":" levels")):"Landmark"}</em></strong>
            <span>{distance>=1000 ? (distance/1000).toFixed(1)+" km":distance+" m"}</span>
          </button>;
        })}
        {limit<results.length && <button type="button" onClick={()=>more(n=>n+26)}>More addresses</button>}
        {!results.length && <p>No matching buildings.</p>}
      </>}
    </div>
    <footer>{floors ? "Select a floor to visit.":shuttle ? "Choose a landing and walk up the pier.":"Choose a stop to travel to its entrance."}</footer>
  </dialog>;
}

export function Buildings({street}:Props){
  const v=street.explore,pose=street.pose!;
  if(!v.all)return null;
  const entry=v.atPatio ? v.near?.patio:v.near?.entrance;
  const menu=v.near && !entry?.garage ? "floors":byFerry(pose) ? "shuttle":"places";
  const floors=entry?.garage ? undefined:v.near?.levels;
  const state=v.room?.plan.controls;
  return <>
    {v.menu && <Directory street={street}/>}
    {!v.room && entry && !entry.garage && <>
      <button type="button" className="house-action" aria-keyshortcuts="O" onClick={()=>entry.set(!entry.open)}>
        {entry.open ? "Close ":"Open "}{v.atPatio ? "patio door":"front door"}<kbd>O</kbd>
      </button>
      <button type="button" aria-keyshortcuts="E" onClick={()=>v.request={floor:0}}>Enter home<kbd>E</kbd></button>
    </>}
    {v.interaction && <button type="button" className="house-action" aria-keyshortcuts="E"
      disabled={v.interaction.blocked} onClick={()=>v.interaction?.use()}>{v.interaction.title}<kbd>E</kbd></button>}
    {v.seating && <button type="button" aria-keyshortcuts="X" onClick={()=>v.seating?.use()}>{v.seating.title}<kbd>X</kbd></button>}
    {v.window && <button type="button" aria-keyshortcuts="V" onClick={()=>v.window?.use()}>{v.window.title}<kbd>V</kbd></button>}
    {state && <button type="button" aria-keyshortcuts="L" aria-pressed={state.lit} onClick={()=>state.lit=!state.lit}>
      {state.lit ? "Turn lights off":"Turn lights on"}<kbd>L</kbd>
    </button>}
    {!v.stands && <button className="door-guide" type="button" aria-haspopup="dialog" aria-keyshortcuts="U"
      onClick={()=>v.menu=menu}>
      <span>{entry?.garage ? "City directory":v.near ? v.room ? v.room.plan.floor.title:v.near.name:menu==="shuttle" ? "Cabin shuttle":"Buildings"}
        {floors && <em>{v.room ? v.room.address.name:entry ? v.near?.number:"Enter"}{floors.length>1 && " / "+floors.length+" levels"}</em>}
      </span><kbd>U</kbd>
    </button>}
    {!v.room && !v.shore && v.near && !entry?.garage && <button type="button" onClick={()=>v.menu="places"}>City directory</button>}
    {!v.room && !v.stands && byField(pose) && <button type="button" onClick={()=>v.request="stadium"}>Walk the stadium</button>}
    {v.room ? <button type="button" onClick={()=>v.request="leave"}>Exit building{!v.room.standing && <kbd>Esc</kbd>}</button>:
      (v.shore || v.stands) && <button type="button" onClick={()=>v.request="return"}>{v.shore ? "Return by boat":"Gate 04"}</button>}
  </>;
}

export function IndoorControls({street}:Props){
  const room=street.explore.room;
  return <>
    <div className="street-actions">
      <button type="button" onClick={()=>street.toggle=true}>Back to car<kbd>F</kbd></button>
      <Buildings street={street}/>
    </div>
    <div className="on-foot">
      <div className="walk-guide">
        {room ? room.address.number+" / "+label(room.plan.floor,room.index)+(room.address.levels.length>1 ? " / [ ] Change level":""):
          street.explore.stands ? "Walk the pitch and climb the silver aisles":"Follow the pier to the cabin"}
        {" / Drag to look"}
      </div>
      {!room?.standing && <WalkPad street={street}/>}
    </div>
  </>;
}
