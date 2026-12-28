import {useLayoutEffect,useRef,useState} from "react";
import {TouchButton} from "../../controls/TouchButton";
import type {Session} from "./session";
import {dialsAt,dimmerDefaults,names,plates,plateSize,stationFor,type Dimmer} from "./dimmers";

type Props={sim:Session;initial:Dimmer;close:()=>void};
export function DimmerControls({sim,initial,close}:Props){
  const dialog=useRef<HTMLDialogElement>(null);
  const [key,select]=useState(initial);
  const station=stationFor(key);
  const values=sim.state.dimmers;
  useLayoutEffect(()=>{
    const node=dialog.current!;
    node.showModal();
    return ()=>{sim.inspectPanel();node.close();};
  },[sim]);
  useLayoutEffect(()=>{
    const node=dialog.current!;
    const fit=()=>{
      const {x,y}=plateSize(station,node.clientWidth,node.clientHeight);
      node.style.setProperty("--plate",x+"px");
      node.style.setProperty("--plate-height",y+"px");
    };
    const observer=new ResizeObserver(fit);
    fit();
    observer.observe(node);
    sim.inspectPanel(key);
    return ()=>observer.disconnect();
  },[sim,station,key]);
  function set(level:number){
    values[key]=level;
    sim.inspectPanel(key);
    sim.redraw();
  }
  return <dialog ref={dialog} onCancel={close} aria-label="Flight deck dimmers" className="jet-light-controls dimmer-controls">
    <div className="light-title">
      <select aria-label="Lighting station" value={station} onChange={e=>{
        select(e.target.value==="Pedestal" ? "flood":e.target.value==="Captain" ? "main":"rightMain");
      }}>
        <option>Captain</option><option>First officer</option><option>Pedestal</option>
      </select>
      <small>Paused</small>
      <TouchButton onClick={close}>Done</TouchButton>
    </div>
    <div className="light-switches" style={{gridTemplateColumns:"repeat("+plates[station].rows[0].length+", 1fr)",
      gridTemplateRows:"repeat("+plates[station].rows.length+", 1fr)"}}>
      {dialsAt(station).map(d=>
        <TouchButton style={{gridColumn:"span "+d.span}} key={d.key} aria-pressed={key===d.key}
          aria-label={names[d.key]} aria-description={values[d.key]+"%"} onClick={()=>select(d.key)}/>)}
    </div>
    <div className="light-status">
      <label>
        <strong>{names[key]} <output>{values[key]}%</output></strong>
        <input type="range" min="0" max="100" value={values[key]} aria-label={names[key]+" brightness"}
          onChange={e=>set(e.currentTarget.valueAsNumber)} style={{backgroundSize:values[key]+"% 100%"}}/>
      </label>
      <TouchButton onClick={()=>{Object.assign(values,dimmerDefaults);set(values[key]);}}>Reset all</TouchButton>
    </div>
  </dialog>;
}
