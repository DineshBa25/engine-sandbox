import {useRef} from "react";
import {WalkPad} from "../../city/WalkPad";
import {TouchButton} from "../../controls/TouchButton";
import {wheel} from "./landing";
import {atWheel,boardWheel,atTaxi,hail,nearestBag,atDoor,atExit,followSigns,type Passenger} from "./arrivals";
import {apronZ,streetZ,atSteps} from "./alderArrival";
import {atCoffee,indoors,serving,useCoffee,waterView} from "./pier";
import {clamp} from "./engines";
import {onGallery} from "../widebody/galleries";
import "./terminal.css";

type Visit={state:{elapsed:number};paused:boolean;toggle:(key:"Space")=>void;redraw:()=>void;board:()=>void};
export function TerminalWalk({sim,p}:{sim:Visit;p:Passenger}){
  const drag=useRef<{id:number;x:number;y:number}|null>(null);
  const walking=p.phase==="walking" && !sim.paused;
  const ready=nearestBag(p,sim.state.elapsed)!==undefined;
  const car=p.ride,vessel=p.sailing,pod=p.pod;
  const transit=car??vessel;
  const action={empty:"Brew espresso",brewing:"Brewing…",ready:"Take espresso",carrying:"Set cup down",served:"Drink espresso"};
  const left=car ? car.end-car.d:vessel?.remaining??0;
  const destination=vessel ? vessel.home ? "Ferry Pier":"Sound Landing":car?.home ? "Terminal B":"Ferry Pier";
  const gate=p.alder ? "J1":p.gallery ? "B3":"B2";
  const bridge=p.gallery && !p.shore && onGallery(p.x,p.z);
  const place=p.alder ? atSteps(p.alder,p.x,p.z) ? "J1 · Stairs":p.z>apronZ ? "J1 · Apron":
    p.z>streetZ ? ready ? "Baggage claim":"Port Alder · Arrivals":atExit(p) ? "Airport Road":"Terminal walk":
    car ? car.pose.section+" · "+Math.round(car.speed*2.237)+" mph":
    pod ? pod.elapsed<0 ? "Boarding in "+Math.ceil(-pod.elapsed)+" s":"Cabin "+(pod.slot+1)+" · "+Math.round(pod.floor-1.8)+" m":
    vessel ? "Sea Lark · "+(vessel.speed*3600/1852).toFixed(1)+" kt":p.landing ? "Sound Landing":
    p.shore ? indoors(p) ? "Bay Roasters":p.x> -882 ? "Ferry Pier":"Quay St":bridge ? bridge.upper ? "B3 · Upper deck":"B3 · Main deck":p.x<330 ? "B2 · Jet bridge":p.x<356 ? "Terminal B":p.x<387 ? "Baggage claim":p.x<398 ? "Arrivals":"Pick-up · B";
  const stage=p.alder && p.extension>.73 ? p.phase==="boarding" ? "Closing L1":"Opening L1":
    p.phase==="boarding" ? p.alder ? "Stairs leaving":"Bridge retracting":
    !p.extension ? "Waiting for engines":p.alder ? "Stairs approaching":"Bridge connecting";
  function guide(target:Passenger["target"]){
    followSigns(p,target);
    sim.redraw();
  }
  function mode(){
    if(!car)return;
    car.auto=!car.auto;
    car.fast=false;
    car.look=car.tilt=0;
    p.keys.clear();
    sim.redraw();
  }
  return <section className="terminal-walk" aria-label={p.alder ? "Port Alder arrivals":"Gannet Bay arrivals"}>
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
        if(transit){
          transit.look-=gain*(e.clientX-d.x);
          transit.tilt=clamp(transit.tilt+gain*(e.clientY-d.y),-.43,.29);
        }else{
          p.yaw-=(e.clientX-d.x)*gain;
          p.pitch=clamp(p.pitch+(e.clientY-d.y)*gain,-1.28,1.23);
        }
        d.x=e.clientX;d.y=e.clientY;
        if(p.target)guide("");
      }}
      onLostPointerCapture={e=>{if(drag.current?.id===e.pointerId)drag.current=null;}}/>
    <div className="arrival-tools">
      <strong>{p.phase==="walking" ? place:stage}{!transit && !pod && p.bag!==undefined && " · Bag ✓"}</strong>
      <TouchButton onClick={()=>sim.toggle("Space")}>{sim.paused ? "Resume":"Pause"}</TouchButton>
    </div>
    {walking && <>
      {!vessel && !pod && !car?.auto && <WalkPad street={p} driving={!!car}/>}
      {pod && <div className="cab-trip">
        <strong>Sound Wheel · {Math.max(0,Math.floor(100*pod.elapsed/wheel.period))}%</strong>
        <TouchButton onClick={()=>{pod.fast=!pod.fast;sim.redraw();}}>{pod.fast ? "32x ride":"1x ride"}</TouchButton>
      </div>}
      {transit && <div className="cab-trip">
        <strong>{destination} · {left>=1000 ? (left/1000).toFixed(1)+" km":Math.ceil(left)+" m"}</strong>
        {(vessel || car?.auto) && <TouchButton onClick={()=>{transit.fast=!transit.fast;sim.redraw();}}>
          {transit.fast ? vessel ? "10x ride":"4x ride":"1x ride"}</TouchButton>}
      </div>}
      <div className="arrival-actions">
        {pod ? pod.elapsed<0 ? <TouchButton onClick={()=>{p.pod=undefined;sim.redraw();}}>Leave queue</TouchButton> :
          <TouchButton onClick={()=>{pod.city=!pod.city;p.yaw=pod.city ? Math.PI:0;p.pitch=-.19;sim.redraw();}}>
            {pod.city ? "Airport view":"City view"}</TouchButton> : vessel ? <TouchButton onClick={()=>{vessel.deck=!vessel.deck;vessel.look=vessel.tilt=0;sim.redraw();}}>
          {vessel.deck ? "Follow ferry":"Sun deck"}</TouchButton> : car ? <>
          <TouchButton onClick={mode}>{car.auto ? "Take wheel":"Auto drive"}</TouchButton>
          <TouchButton onClick={()=>{car.inside=!car.inside;car.look=car.tilt=0;sim.redraw();}}>{car.inside ? "Chase":"Cab view"}</TouchButton>
        </> : p.target ? <TouchButton onClick={()=>guide("")}>Stop walking</TouchButton> : p.landing ? <>
          {atWheel(p) ? <TouchButton onClick={()=>{boardWheel(p,sim.state.elapsed);sim.redraw();}}>Ride wheel</TouchButton> :
            <TouchButton onClick={()=>guide("wheel")}>Walk to wheel</TouchButton>}
          <TouchButton onClick={()=>guide("ferry")}>Return ferry</TouchButton>
        </> : <>
          {p.shore && p.x> -819 && <TouchButton onClick={()=>guide("ferry")}>Board ferry</TouchButton>}
          {p.shore && (atCoffee(p) ?
            <TouchButton disabled={p.coffee==="brewing"} onClick={()=>{useCoffee(p);sim.redraw();}}>{action[p.coffee]}</TouchButton>:
            <TouchButton onClick={()=>guide("coffee")}>{serving(p)===waterView ? "Window bar":"Walk to café"}</TouchButton>)}
          {atTaxi(p) ? <TouchButton onClick={()=>{hail(p);sim.redraw();}}>{p.shore ? "Taxi to "+gate:"Taxi to pier"}</TouchButton>:
            !p.alder && (p.shore || atExit(p)) && <TouchButton onClick={()=>guide("taxi")}>Walk to taxi</TouchButton>}
          {p.shore ? p.x<= -819 && <TouchButton onClick={()=>guide("pier")}>Walk to pier</TouchButton>:<>
          {p.bag===undefined && !atExit(p) && (ready ?
            <TouchButton onClick={()=>{p.bag=nearestBag(p,sim.state.elapsed);sim.redraw();}}>Collect bag</TouchButton> :
            <TouchButton onClick={()=>guide("bags")}>Walk to bags</TouchButton>)}
          {!atExit(p) && <TouchButton onClick={()=>guide("exit")}>Walk to exit</TouchButton>}
          {atDoor(p) ? <TouchButton onClick={sim.board}>Board {p.gallery ? "A380":"738"}</TouchButton> :
            <TouchButton onClick={()=>guide("gate")}>Walk to {gate}</TouchButton>}
          </>}
        </>}
      </div>
    </>}
  </section>;
}
