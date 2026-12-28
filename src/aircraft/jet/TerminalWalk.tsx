import {useRef} from "react";
import {WalkPad} from "../../city/WalkPad";
import {TouchButton} from "../../controls/TouchButton";
import {nearestBag,atDoor,atExit,followSigns,type Passenger} from "./arrivals";
import {clamp} from "./engines";
import type {Session} from "./session";
import "./terminal.css";

export function TerminalWalk({sim,p}:{sim:Session;p:Passenger}){
  const drag=useRef<{id:number;x:number;y:number}|null>(null);
  const walking=p.phase==="walking" && !sim.paused;
  const ready=nearestBag(p,sim.state.elapsed)!==undefined;
  const place=p.x<330 ? "B2 · Jet bridge":p.x<356 ? "Terminal B":p.x<387 ? "Baggage claim":p.x<398 ? "Arrivals":"Pick-up · B";
  const stage=p.phase==="boarding" ? "Bridge retracting":
    p.extension ? "Bridge connecting":"Waiting for engines";
  function guide(target:Passenger["target"]){
    followSigns(p,target);
    sim.redraw();
  }
  return <section className="terminal-walk" aria-label="Gannet Bay arrivals">
    <div className="walk-look" aria-label="Drag to look around"
      onPointerDown={e=>{
        if(!walking || drag.current)return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current={id:e.pointerId,x:e.clientX,y:e.clientY};
      }}
      onPointerMove={e=>{
        const d=drag.current;
        if(!walking || !d || d.id!==e.pointerId)return;
        const gain=2.7/Math.min(590,e.currentTarget.clientWidth);
        p.yaw-=(e.clientX-d.x)*gain;
        p.pitch=clamp(p.pitch+(e.clientY-d.y)*gain,-1.28,1.23);
        d.x=e.clientX;d.y=e.clientY;
        if(p.target)guide("");
      }}
      onLostPointerCapture={e=>{if(drag.current?.id===e.pointerId)drag.current=null;}}/>
    <div className="arrival-tools">
      <strong>{p.phase==="walking" ? place:stage}{p.bag!==undefined && " · Bag ✓"}</strong>
      <TouchButton onClick={()=>sim.toggle("Space")}>{sim.paused ? "Resume":"Pause"}</TouchButton>
    </div>
    {walking && <>
      <WalkPad street={p}/>
      <div className="arrival-actions">
        {p.target ? <TouchButton onClick={()=>guide("")}>Stop walking</TouchButton> : <>
          {p.bag===undefined && (ready ?
            <TouchButton onClick={()=>{p.bag=nearestBag(p,sim.state.elapsed);sim.redraw();}}>Collect bag</TouchButton> :
            <TouchButton onClick={()=>guide("bags")}>Walk to bags</TouchButton>)}
          {!atExit(p) && <TouchButton onClick={()=>guide("exit")}>Walk to exit</TouchButton>}
          {atDoor(p) ? <TouchButton onClick={sim.board}>Board 738</TouchButton> :
            <TouchButton onClick={()=>guide("gate")}>Walk to B2</TouchButton>}
        </>}
      </div>
    </>}
  </section>;
}
