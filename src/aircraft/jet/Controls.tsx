import {useRef,type PointerEvent} from "react";
import {Dial, Icon, PowerSlider} from "../../components/SimulatorUI";
import {feet,degrees} from "../flight";
import {clamp} from "./engines";
import {stations} from "./engine/section";
import type {Session} from "./session";
import {seats} from "./views";
import {vRotate} from "./flight";

type Props={sim:Session};
export function Glances({sim}:Props){
  if(sim.view==="Pilot")return <div className="glances strip">
    {(["left","forward","panel","right"] as const).map(g=>
      <button key={g} onClick={()=>sim.glance(g)}>{g}</button>)}
  </div>;
  if(sim.view==="Cabin")return <div className="glances strip">
    {seats.map(seat=><button key={seat} aria-pressed={seat===sim.seat}
      onClick={()=>sim.viewAs("Cabin",seat)}>{seat}</button>)}
    <button onClick={()=>sim.glance("rear")}>{sim.seat==="Aisle" ? "Forward":"Look in"}</button>
  </div>;
  return null;
}

function Power({sim}:Props){
  const s=sim.state;
  return <PowerSlider name="Thrust" value={Math.round(s.throttle*100)} disabled={s.reverse}
    change={level=>sim.power(level/100)}/>;
}

export function EngineDeck({sim}:Props){
  const engines=sim.state.engines;
  return <section className="jet-deck" aria-label="Engine controls">
    <Power sim={sim}/>
    {engines.map((e,i)=>{
      const side=i ? "Right":"Left";
      return <div className="jet-engine" key={side}>
        <Dial label={side+" fan speed"} value={+e.n1.toFixed(1)} max={100} unit="N1 %"/>
        <button aria-pressed={e.enabled} aria-label={(e.enabled ? "Stop ":"Start ")+side.toLowerCase()+" engine"}
          onClick={()=>sim.toggle("Digit"+(i+1))}>
          <Icon name="ignition"/>{side} {e.enabled ? e.lit ? "on":"starting":"off"}
        </button>
        <div className="instruments">
          <div><small>Core</small><b>{e.n2.toFixed(1)}<em>%</em></b></div>
          <div><small>EGT</small><b>{Math.round(e.egt)}<em>°C</em></b></div>
          <div><small>Fuel flow</small><b>{Math.round(e.flow)}<em>kg/h</em></b></div>
          <div><small>Thrust</small><b>{(e.thrust / 1000).toFixed(1)}<em>kN</em></b></div>
        </div>
      </div>;
    })}
  </section>;
}
export function Workshop({sim}:Props){
  const opts=sim.opts,active=stations[opts.selected];
  const e=sim.state.engines[0];
  const measures=[
    ["N1 / Fan",e.n1.toFixed(1),"%"],["N2 / Core",e.n2.toFixed(1),"%"],
    ["EGT",Math.round(e.egt),"C"],["Fuel",Math.round(e.flow),"kg/h"],["Net thrust",(e.thrust/1000).toFixed(1),"kN"]
  ];
  return <section className="workshop">
    <div className="stages">
      {stations.map((st,i)=><button key={st.name} aria-pressed={i===opts.selected}
        onClick={()=>{opts.selected=i;sim.redraw();}}>
        <i style={{background:st.tone}}/>{st.name}</button>)}
    </div>
    <div className="lesson">
      <div>
        <strong style={{color:"color-mix(in srgb, "+active.tone+" 66%, white)"}}>0{opts.selected+1} &nbsp; {active.title}</strong>
        <p>{active.text}</p>
      </div>
      <div className="instruments">
        {measures.map(([name,value,unit])=><div key={name}><small>{name}</small>
          <b>{value}<em>{unit}</em></b></div>)}
      </div>
    </div>
    <div className="tools">
      <Power sim={sim}/>
      <button aria-pressed={e.enabled} onClick={()=>sim.toggle("Digit1")}>
        {e.enabled ? e.lit ? "Cut fuel":"Starting":"Start L"}</button>
      <button aria-pressed={opts.flow} onClick={()=>{opts.flow=!opts.flow;sim.redraw();}}>Airflow</button>
      <button aria-pressed={opts.slow} onClick={()=>{opts.slow=!opts.slow;sim.redraw();}}>Slow motion</button>
      <button aria-pressed={opts.paused} onClick={()=>{opts.paused=!opts.paused;sim.redraw();}}>
        {opts.paused ? "Spin":"Freeze"}</button>
      <button onClick={()=>{opts.mounted=!opts.mounted;sim.resetView();}}>{opts.mounted ? "Isolate":"On wing"}</button>
    </div>
  </section>;
}
function Yoke({sim}:Props){
  const point=useRef<HTMLDivElement>(null);
  function drag(e:PointerEvent<HTMLDivElement>){
    if(!e.currentTarget.hasPointerCapture(e.pointerId))return;
    const rect=e.currentTarget.getBoundingClientRect();
    const x=clamp((e.clientX-rect.left)/rect.width*2-1,-1,1);
    const y=clamp((e.clientY-rect.top)/rect.height*2-1,-1,1);
    sim.input.roll=Math.abs(x)>.09 ? x:0;
    sim.input.pitch=Math.abs(y)>.09 ? y:0;
    point.current!.style.transform="translate("+x*38+"px,"+y*27+"px)";
  }
  return <div className="yoke" aria-label="Drag left or right to roll, pull down to climb"
    onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);drag(e);}} onPointerMove={drag}
    onLostPointerCapture={()=>{
      sim.input.pitch=sim.input.roll=0;
      point.current!.style.transform="";
    }}><div ref={point}/></div>;
}

export function FlightControls({sim}:Props){
  const s=sim.state;
  const info=s.failed || (s.stalled ? "Stall":s.warning ? "High angle of attack":s.overspeed ? "Overspeed":
    s.auto ? s.leg==="Arrived" ? "Landed / "+Math.round(s.touchdown)+" fpm":s.leg:
    s.brake ? "B to release brake":s.height===0 && s.ias>=vRotate ? "Rotate / pull back":
    s.height===0 ? "Rotate at "+vRotate+" kt":"Hand flying");
  const measures=[
    ["IAS",Math.round(s.ias),"kt"],["Height",Math.round(s.height*feet),"ft"],
    ["V/S",Math.round(s.climb*196.85),"fpm"],["HDG",String((Math.round(s.heading*degrees)%360+360)%360).padStart(3,"0"),"°"],
    ["Bank",Math.round(s.bank*degrees),"°"],["N1",s.engines.map(e=>Math.round(e.n1)).join("/"),"%"],
    ["Fuel",Math.round(s.fuel),"kg"],
  ];
  return <section className="flight">
    <div className="instruments">
      {measures.map(([name,value,unit])=><div key={name}><small>{name}</small>
        <b>{value}<em>{unit}</em></b></div>)}
    </div>
    <div className="tools">
      <div className="status">
        <small>{s.auto ? "Auto flight":"Manual"}</small>
        <strong className={s.failed || s.warning || s.overspeed ? "alarm":""}>{info}</strong>
      </div>
      {s.failed ? <button onClick={()=>sim.start(s.start,sim.view)}>Try again</button>:s.auto ?
        <>
          <button onClick={()=>{sim.rate=sim.rate===1 ? 2:sim.rate===2 ? 4:1;sim.redraw();}}>
            {sim.rate}x speed</button>
          <button className="primary" onClick={()=>{sim.manual();sim.viewAs("Pilot");}}>Take controls</button>
        </>:<>
          <Power sim={sim}/>
          <button aria-pressed={s.brake} onClick={()=>sim.toggle("KeyB")}>Park</button>
          <button disabled={!s.height} onClick={()=>sim.toggle("KeyG")}>Gear {s.gearDown ? "DN":"UP"}</button>
          <div className="step"><button aria-label="Retract flaps" onClick={()=>sim.toggle("KeyF",true)}>-</button>
            Flaps {s.flaps}<button aria-label="Extend flaps" onClick={()=>sim.toggle("KeyF")}>+</button></div>
          <div className="step"><button aria-label="Nose down trim" onClick={()=>sim.toggle("BracketLeft")}>-</button>
            Trim {s.trim.toFixed(1)}<button aria-label="Nose up trim" onClick={()=>sim.toggle("BracketRight")}>+</button></div>
          <button aria-pressed={s.spoiler} onClick={()=>sim.toggle("KeyZ")}>Spoilers</button>
          <button disabled={s.height>0} aria-pressed={s.reverse} onClick={()=>sim.toggle("KeyV")}>Rev</button>
        </>}
    </div>
  </section>;
}

export function Hands({sim}:Props){
  return <div className="hands">
      <Yoke sim={sim}/>
      <div className="pedals">
        {["KeyQ","KeyX","KeyE"].map((key,i)=><button key={key} aria-pressed={sim.held.has(key)}
          onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);sim.held.add(key);}}
          onLostPointerCapture={()=>sim.held.delete(key)}>{["Yaw L","Brake","Yaw R"][i]}</button>)}
      </div>
  </div>;
}
