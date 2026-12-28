import {useLayoutEffect,useRef} from "react";
import {TouchButton} from "../../controls/TouchButton";
import {boardPixels} from "./lightBoard";
import {circuits,inhibited,lightSwitches} from "./lightSwitches";
import type {Session} from "./session";

// The ten invisible native buttons only provide touch hit areas, keyboard
// focus and speech. The faces, live annunciators and levers are in the deck.
export function LightControls({sim,close}:{sim:Session;close:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null);
  const s=sim.state,values=lightSwitches(s);
  const manual=Object.keys(s.lights).length;
  const lock=inhibited(s,"taxi");
  useLayoutEffect(()=>{
    const node=dialog.current!;
    node.showModal();
    const fit=()=>node.style.setProperty("--plate",boardPixels(node.clientWidth,node.clientHeight)+"px");
    const observer=new ResizeObserver(fit);
    fit();
    observer.observe(node);
    sim.overhead(true);
    return ()=>{
      observer.disconnect();
      sim.overhead(false);
      node.close();
    };
  },[sim]);
  const change=()=>{sim.overhead(true);sim.redraw();};
  return <dialog className="jet-light-controls" ref={dialog} onCancel={close} aria-label="Exterior lights">
    <div className="light-title">
      <div><strong>Exterior lights</strong><small>Forward overhead · Paused</small></div>
      <TouchButton onClick={close}>Done</TouchButton>
    </div>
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
  </dialog>;
}
