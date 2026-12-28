import {useLayoutEffect,useRef} from "react";
import {TouchButton} from "../../controls/TouchButton";
import {automaticWiper,stops} from "./windshield";
import {boardPixels,type Overhead} from "./lightBoard";
import {circuits,inhibited,lightSwitches} from "./lightSwitches";
import type {Session} from "./session";

// The buttons provide keyboard, touch and screen reader access to the
// same hardware that appears in the normal cockpit.
type PanelProps={sim:Session;panel:Overhead;close:()=>void};
export function OverheadControls({sim,panel,close}:PanelProps){
  const dialog=useRef<HTMLDialogElement>(null);
  const title=panel==="Lights" ? "Exterior lights":"Windshield wipers";
  useLayoutEffect(()=>{
    const node=dialog.current!;
    node.showModal();
    const fit=()=>node.style.setProperty("--plate",boardPixels(node.clientWidth,node.clientHeight)+"px");
    const observer=new ResizeObserver(fit);
    fit();
    observer.observe(node);
    sim.inspectPanel(panel);
    return ()=>{
      observer.disconnect();
      sim.inspectPanel();
      node.close();
    };
  },[sim,panel]);
  const change=()=>{sim.inspectPanel(panel);sim.redraw();};
  return <dialog className="jet-light-controls" ref={dialog} onCancel={close} aria-label={title}>
    <div className="light-title">
      <div><strong>{title}</strong><small>Forward overhead · Paused</small></div>
      <TouchButton onClick={close}>Done</TouchButton>
    </div>
    {panel==="Lights" ? <LightControls sim={sim} change={change}/>:<WiperControls sim={sim} change={change}/>}
  </dialog>;
}

type SwitchProps={sim:Session;change:()=>void};
function LightControls({sim,change}:SwitchProps){
  const s=sim.state,values=lightSwitches(s);
  const manual=Object.keys(s.lights).length;
  const lock=inhibited(s,"taxi");
  return <>
    <div className="light-switches">
      {circuits.map(([key,,name])=>{
        const block=inhibited(s,key);
        return <TouchButton key={key} aria-label={name} aria-pressed={values[key]}
          aria-description={block || (key in s.lights ? "Manual":"Automatic")} disabled={!!block}
          onClick={()=>{s.lights[key]=!values[key];change();}}/>;
      })}
    </div>
    <div className="light-status">
      <div role="status">
        <strong>{manual ? manual+" manual":"Automatic"}</strong>
        <small>{lock ? lock+" · Locked switches show –":manual ? "Amber marks your switches":"Tap a switch to override"}</small>
      </div>
      <TouchButton disabled={!manual} onClick={()=>{s.lights={};change();}}>Auto all</TouchButton>
    </div>
  </>;
}

function WiperControls({sim,change}:SwitchProps){
  const selected=sim.state.wipers,auto=automaticWiper(sim.rain());
  const manual=selected.left || selected.right;
  return <>
    <div className="light-switches wiper-switches">
      {(["left","right"] as const).map(key=>{
        const mode=selected[key]??auto;
        const next=stops[(stops.indexOf(mode)+1)%stops.length];
        return <TouchButton key={key} aria-label={key==="left" ? "Left wiper":"Right wiper"}
          aria-description={(selected[key] ? "Manual":"Automatic")+", "+mode+". Tap for "+next}
          onClick={()=>{selected[key]=next;change();}}/>;
      })}
    </div>
    <div className="light-status">
      <div role="status">
        <strong>L {selected.left??auto} · R {selected.right??auto}</strong>
        <small>{manual ? "Amber marks your settings":"Automatic · Tap either dial"}</small>
      </div>
      <TouchButton disabled={!manual} onClick={()=>{sim.state.wipers={};change();}}>Auto both</TouchButton>
    </div>
  </>;
}
