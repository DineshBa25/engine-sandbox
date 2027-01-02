import {useLayoutEffect,useMemo,useRef,useState} from "react";
import type {StreetSession} from "../walk";
import {TouchButton} from "../../controls/TouchButton";
import {watchHeldScroll} from "../../controls/heldScroll";
import {WalkPad} from "../WalkPad";
import {byField,byFerry,choices} from "./paths";
import type {Level} from "./addresses";
import "./inside.css";

const label=(f:Level,i:number)=>f.roof ? "R":f.attic ? "A":!i ? "G":String(i).padStart(2,"0");
type Props={street:StreetSession};

function Directory({street}:Props){
  const v=street.explore,pose=street.pose!;
  const dialog=useRef<HTMLDialogElement>(null);
  const picker=useRef<HTMLDivElement>(null);
  const [q,search]=useState("");
  const [limit,more]=useState(26);
  const floors=v.menu==="floors" ? v.near:undefined;
  const shuttle=v.menu==="shuttle";
  const [origin]=useState(()=>({...pose}));
  const results=useMemo(()=>floors ? []:choices(origin,v.all??[],q,shuttle),[origin,v.all,q,shuttle,floors]);
  function close(){v.menu=undefined;dialog.current?.close();}
  useLayoutEffect(()=>{
    const resume=street.holdWalking("directory");
    const unwatch=watchHeldScroll(picker.current!);
    const d=dialog.current!;
    d.showModal();
    d.querySelector<HTMLElement>('[aria-current="true"]')?.scrollIntoView({block:"center"});
    return ()=>{unwatch();d.close();resume();};
  },[street]);
  return <dialog className="floor-list" ref={dialog} aria-labelledby="directory-title"
    onCancel={close} onKeyDown={e=>e.stopPropagation()} onClick={e=>{if(e.target===dialog.current)close();}}>
    <div className="directory-top">
      <div>
        <span>{floors?.number??(shuttle ? "Lake Alder / Launch pier":"Port Alder / On foot")}</span>
        <h2 id="directory-title">{floors?.name??(shuttle ? "Cabin shuttle":"City directory")}</h2>
      </div>
      <TouchButton aria-label="Close directory" onClick={close}>
        <svg viewBox="0 0 24 24"><path d="M6 6l12 12M6 18 18 6"/></svg>
      </TouchButton>
    </div>
    {!floors && <label>
      <input type="search" value={q} onChange={e=>{search(e.target.value);more(26);picker.current!.scrollTop=0;}}
        placeholder="Find a stop" aria-label="Search buildings" aria-description="Search by name, address or type"/>
      <span>{results.length} stops</span>
    </label>}
    <div className="floor-picker" ref={picker} tabIndex={0}>
      {floors ? floors.levels.map((f,i)=>
        <TouchButton key={i} aria-current={v.room?.index===i}
          onClick={()=>{v.request={floor:i};close();}}>
          <b>{label(f,i)}</b><strong>{f.title}</strong><span>{Math.round(f.y-floors.levels[0].y)} m</span>
        </TouchButton>) : <>
        {results.slice(0,limit).map(t=>{
          const a=t.address;
          const distance=Math.round(Math.hypot(t.entry.x-origin.x,t.entry.z-origin.z));
          const matching=a && q.trim() && a.levels.find(f=>(f.use+" "+f.title).toLowerCase().includes(q.trim().toLowerCase()));
          return <TouchButton key={a?.seed??t.name} onClick={()=>{v.request={travel:t};close();}}>
            <strong>{t.name}<em>{a ? a.number+" / "+(a.entrance?.garage ? "Drive-in garage":
              matching ? label(matching,a.levels.indexOf(matching))+" / "+matching.title:
              a.levels.length+(a.levels.length===1 ? " level":" levels")):"Landmark"}</em></strong>
            <span>{distance>=1000 ? (distance/1000).toFixed(1)+" km":distance+" m"}</span>
          </TouchButton>;
        })}
        {limit<results.length && <TouchButton onClick={()=>more(n=>n+26)}>More addresses</TouchButton>}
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
    {!v.room && entry && !entry.garage && !street.encounter?.fruit && <>
      <TouchButton key={`${v.near?.seed}-${v.atPatio}-${entry.open}`} className="house-action" aria-keyshortcuts="O" onClick={()=>entry.set(!entry.open)}>
        {entry.open ? "Close ":"Open "}{v.atPatio ? "patio door":"front door"}<kbd>O</kbd>
      </TouchButton>
      <TouchButton key={v.near?.seed} aria-keyshortcuts="E" onClick={()=>v.request={floor:0}}>
        {floors?.[0].frontage ? "Enter "+v.near?.name:"Enter home"}<kbd>E</kbd>
      </TouchButton>
    </>}
    {v.interaction && <TouchButton key={v.interaction.title} className="house-action" aria-keyshortcuts="E"
      disabled={v.interaction.blocked} onClick={()=>v.interaction?.use()}>{v.interaction.title}<kbd>E</kbd></TouchButton>}
    {v.seating && <TouchButton key={v.seating.title} aria-keyshortcuts="X" onClick={()=>v.seating?.use()}>{v.seating.title}<kbd>X</kbd></TouchButton>}
    {v.window && <TouchButton key={v.window.title} aria-keyshortcuts="V" onClick={()=>v.window?.use()}>{v.window.title}<kbd>V</kbd></TouchButton>}
    {state && <TouchButton key={String(state.lit)} aria-keyshortcuts="L" aria-pressed={state.lit} onClick={()=>state.lit=!state.lit}>
      {state.lit ? "Turn lights off":"Turn lights on"}<kbd>L</kbd>
    </TouchButton>}
    {!v.stands && <TouchButton key={`${menu}-${v.near?.seed}`} className="door-guide" aria-haspopup="dialog" aria-keyshortcuts="U"
      onClick={()=>v.menu=menu}>
      <span>{entry?.garage ? "City directory":v.near ? v.room ? v.room.plan.floor.title:v.near.name:menu==="shuttle" ? "Cabin shuttle":"Buildings"}
        {floors && <em>{v.room ? v.room.address.name:entry ? v.near?.number:"Enter"}{floors.length>1 && (v.room || !floors[0].frontage) && " / "+floors.length+" levels"}</em>}
      </span><kbd aria-hidden="true">U</kbd>
    </TouchButton>}
    {!v.room && !v.shore && v.near && !entry?.garage && <TouchButton onClick={()=>v.menu="places"}>City directory</TouchButton>}
    {!v.room && !v.stands && byField(pose) && <TouchButton onClick={()=>v.request="stadium"}>Walk the stadium</TouchButton>}
    {v.room ? <TouchButton onClick={()=>v.request="leave"}>Exit building{!v.room.standing && <kbd>Esc</kbd>}</TouchButton>:
      (v.shore || v.stands) && <TouchButton onClick={()=>v.request="return"}>{v.shore ? "Return by boat":"Gate 04"}</TouchButton>}
  </>;
}

export function IndoorControls({street}:Props){
  const room=street.explore.room;
  return <>
    <div className="street-actions">
      <TouchButton onClick={()=>street.toggle=true}>Back to car<kbd>F</kbd></TouchButton>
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
