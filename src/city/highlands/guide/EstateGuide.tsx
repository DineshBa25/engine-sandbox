import {useEffect,useLayoutEffect,useRef,useState} from "react";
import {TouchButton} from "../../../controls/TouchButton";
import type {StreetSession} from "../../walk";
import type {Pose} from "../../plan";
import {byFloor,estateFloor,floors,type Waypoint} from "./places";
import {guidance} from "./route";
import {FloorPlan} from "./FloorPlan";
import "./guide.css";

function Cross(){
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M6 18 18 6"/></svg>;
}
export function EstateGuide({pose,street}:{pose:Pose;street:StreetSession}){
  const dialog=useRef<HTMLDialogElement>(null);
  const [target,route]=useState<Waypoint>();
  const [preview,focus]=useState<Waypoint>();
  const local=estateFloor(pose)??0;
  const floor=preview?.floor??local;
  const walk=target && guidance(pose,target);
  const reading=!!preview;
  useLayoutEffect(()=>{
    if(reading)return street.holdWalking("estate");
  },[reading,street]);
  function open(){
    focus(target??byFloor[local][0]);
    dialog.current?.showModal();
  }
  useEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      const toggle=e.code==="KeyI" && !e.metaKey && !e.ctrlKey && !e.altKey && !e.repeat;
      if(dialog.current?.open){
        // A native modal traps focus, but the simulator also listens on window.
        e.stopPropagation();
        if(toggle || e.key==="Escape"){
          e.preventDefault();
          dialog.current.close();
        }
      } else if(toggle && !document.querySelector(".city-map.expanded, dialog[open]")){
        e.preventDefault();
        open();
      }
    };
    window.addEventListener("keydown",key,true);
    return ()=>window.removeEventListener("keydown",key,true);
  },[target,local]);
  function choose(p:Waypoint){
    route(p);
    dialog.current?.close();
  }
  return <>
    {walk && target ? <div className="estate-heading">
      <TouchButton onClick={open} aria-haspopup="dialog" aria-keyshortcuts="I"
        aria-label={"Estate guide: "+target.name+", "+walk.cue} title={target.hint}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          {walk.arrived ? <path d="m4 12 5 5 11-11"/> : walk.lift ? <path d="m2 8 5-5 5 5M7 3v17m5-5 5 5 5-5m-5 5V3"/> :
            <path transform={`rotate(${walk.radians*180/Math.PI} 12 12)`} d="M12 2 21 21 12 17 3 21Z" fill="currentColor"/>}
        </svg>
        <span>{target.name}<b>{walk.cue}{!walk.arrived && " / "+walk.metres+" m"}</b></span>
      </TouchButton>
      <TouchButton aria-label="End walking route" onClick={()=>route(undefined)}><Cross/></TouchButton>
    </div> : <TouchButton className="estate-button" onClick={open} aria-haspopup="dialog" aria-keyshortcuts="I">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m2 5 7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17m6-14v17"/></svg>
      Estate guide<kbd>I</kbd>
    </TouchButton>}
    <dialog ref={dialog} className="estate-guide" aria-labelledby="estate-title" onClose={()=>focus(undefined)}
      onClick={e=>{if(e.target===dialog.current)dialog.current?.close();}}>
      {preview && <div className="estate-paper">
        <header>
          <div><p>Lake Alder / Estate guide</p><h2 id="estate-title">The Glasshouse</h2></div>
          <TouchButton aria-label="Close estate guide" onClick={()=>dialog.current?.close()}><Cross/></TouchButton>
        </header>
        <nav aria-label="Floors and grounds">
          {floors.map(({name,code},i)=><TouchButton key={name} aria-pressed={i===floor} onClick={()=>focus(byFloor[i][0])}>
            <b>{code}{i===local && <i aria-label="Current floor"/>}</b>{name}
          </TouchButton>)}
        </nav>
        <div className="estate-atlas">
          <section>
            <FloorPlan {...{floor,pose,preview,choose,focus}}/>
            <footer><span><i/>You / {floors[local].name}</span><span>North &uarr;</span></footer>
          </section>
          <div className="estate-index">
            {byFloor[floor].map((place,i)=><TouchButton key={place.name} onClick={()=>choose(place)}
              data-picked={place===preview} onFocus={()=>focus(place)} onPointerEnter={()=>focus(place)}>
              <b>{i+1}</b>{place.name}
              <span>{guidance(pose,place).metres} m</span>
            </TouchButton>)}
          </div>
        </div>
        <div className="estate-caption">
          <div><strong>{preview.name}</strong><div>{preview.hint}</div></div>
          <TouchButton onClick={()=>choose(preview)}>Guide me <span>&rarr;</span></TouchButton>
        </div>
      </div>}
    </dialog>
  </>;
}
