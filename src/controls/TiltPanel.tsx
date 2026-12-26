import { TouchButton, TouchCheckboxLabel } from "./TouchButton";
import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { tiltDefaults, type Tilt } from "./tilt";
import "./tilt.css";

const hints = {
  off:"Hold the screen facing you, slightly tilted up. Keep it still as you enable tilt.",
  requesting:"Waiting for permission to use motion sensors.",
  waiting:"Hold still to set the center position.",
  denied:"Motion permission denied. Touch controls are available.",
  unavailable:"No motion data. Use touch or try a phone with motion access over HTTPS.",
  lost:"Motion signal lost. Touch controls are available.",
};

/** Subscribe only while the pilot or driver can act. No polling or extra animation loop. */
export function useTiltOutput(tilt:Tilt|undefined, apply:(x:number,y:number)=>void) {
  const update = useRef(apply);
  update.current = apply;
  useEffect(()=>{
    if (!tilt) return;
    let driving = false;
    const sync = ()=>{
      const {status,x,y} = tilt.read();
      if (status==="active" || driving) update.current(x,y);
      driving = status==="active";
    };
    sync();
    const unsubscribe = tilt.subscribe(sync);
    return ()=>{
      unsubscribe();
      if (driving) update.current(0,0);
    };
  },[tilt]);
}

const empty = ()=>()=>{};
export function useTiltActive(tilt?:Tilt) {
  return useSyncExternalStore(tilt?.subscribe ?? empty,()=>tilt?.read().status==="active");
}

export function TiltPanel({tilt,onStart,children}:{tilt:Tilt; onStart:()=>void; children?:ReactNode}) {
  const {status,x,y,tuning} = useSyncExternalStore(tilt.subscribe,tilt.read);
  const active = status==="active";
  const pending = status==="requesting" || status==="waiting";
  const flight = tilt.profile==="flight";
  const pitchRange = tuning.pitchRange ?? tuning.range;
  const hint = flight
    ? "Tilt sideways to bank. Raise or lower the top edge to pitch. Touch the yoke to turn tilt off."
    : "Tilt sideways to steer. Touch the wheel to turn tilt off.";
  return <section className="tilt-panel" data-setting="Tilt" aria-label="Motion input" data-active={active}>
    <div className="tilt-title">
      <strong>{flight ? "Tilt flight" : "Tilt steering"}</strong>
      <TouchButton onClick={active || pending ? tilt.stop : ()=>{onStart(); void tilt.start();}}>
        {active ? "Turn off tilt" : pending ? "Cancel" : "Enable tilt"}
      </TouchButton>
    </div>
    <p role="status">{active ? hint : hints[status]}</p>
    {active && <>
      <div className="tilt-readings" data-flight={flight}>
        <div>
          <Meter label={flight ? "Roll" : "Steer"} value={x}/>
          {flight && <Meter label="Pitch" value={y}/>}
        </div>
        <div className="tilt-center" role="group" aria-label="Set the current position as neutral">
          <TouchButton onClick={()=>tilt.recenter()}>Recenter</TouchButton>
          {flight && <>
            <TouchButton onClick={()=>tilt.recenter("roll")}>Roll only</TouchButton>
            <TouchButton onClick={()=>tilt.recenter("pitch")}>Pitch only</TouchButton>
          </>}
        </div>
      </div>
      {children}
      <label>{flight ? "Full roll at" : "Full input at"} <output>{tuning.range}°</output>
        <input type="range" min="15" max="60" step="1" aria-label={flight ? "Full roll angle" : "Full input angle"}
          value={tuning.range} onChange={e=>tilt.tune({...tuning,range:+e.target.value,pitchRange:flight ? pitchRange : undefined})}/>
      </label>
      {flight && <label>Full pitch at <output>{pitchRange}°</output>
        <input type="range" min="15" max="60" step="1" aria-label="Full pitch angle"
          value={pitchRange} onChange={e=>tilt.tune({...tuning,pitchRange:+e.target.value})}/>
      </label>}
      <label>Smoothing <output>{tuning.smoothing} ms</output>
        <input type="range" min="0" max="250" step="10" aria-label="Tilt smoothing"
          value={tuning.smoothing} onChange={e=>tilt.tune({...tuning,smoothing:+e.target.value})}/>
      </label>
      <TouchCheckboxLabel>{flight ? "Invert roll tilt" : "Invert steering tilt"}
        <input type="checkbox" checked={tuning.invertRoll}
          onChange={e=>tilt.tune({...tuning,invertRoll:e.target.checked})}/>
      </TouchCheckboxLabel>
    </>}
  </section>;
}

function Meter({label,value}:{label:string;value:number}) {
  return <div className="tilt-meter">
    <span>{label}</span><div><i style={{left:(value+1)*50+"%"}}/></div>
    <span>{Math.round(value*100)}%</span>
  </div>;
}

export function resetTilt(tilt:Tilt) {
  tilt.stop();
  tilt.tune(tiltDefaults);
}
