import { DevicePanel } from "./DevicePanel";
import { SettingsRange } from "./SettingsRange";
import { TouchButton, TouchCheckboxLabel } from "./TouchButton";
import { useEffect, useRef, useSyncExternalStore, type ReactNode } from "react";
import { tiltDefaults, type Tilt } from "./tilt";
import "./tilt.css";

const states = {
  off:"Off", requesting:"Requesting access", waiting:"Centering", active:"Active",
  denied:"Access denied", unavailable:"Unavailable", lost:"Signal lost",
};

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

export function TiltTools({tilt,x,y=0,fallback,children}:{
  tilt:Tilt; x:number; y?:number; fallback:"Wheel"|"Stick"|"Yoke"; children:ReactNode;
}) {
  const flight=tilt.profile==="flight";
  return <div className={flight ? "tilt-tools":"tilt-tools road-wheel"} role="group"
    aria-label={flight ? "Tilt flight controls":"Tilt steering controls"}>
    <TouchButton aria-label="Recenter tilt" onClick={()=>tilt.recenter()}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        <circle cx="12" cy="12" r="9"/>
        <path d="M12 0v5m0 14v5M0 12h5m14 0h5"/>
        <circle cx={12+x*6} cy={12+y*6} r="2.5" fill="currentColor" stroke="none"/>
      </svg>
      Center
    </TouchButton>
    <TouchButton aria-label={"Use touch "+fallback.toLowerCase()} onClick={tilt.stop}>{children}{fallback}</TouchButton>
  </div>;
}

export function TiltPanel({tilt,onReady,compact,setCompact}:{
  tilt:Tilt; onReady:()=>void; compact:boolean; setCompact:(checked:boolean)=>void;
}) {
  const {status,x,y,tuning} = useSyncExternalStore(tilt.subscribe,tilt.read);
  const active = status==="active";
  const pending = status==="requesting" || status==="waiting";
  const flight = tilt.profile==="flight";
  const pitchRange = tuning.pitchRange ?? tuning.range;
  const hint = flight
    ? "Tilt sideways to bank. Raise or lower the top edge to pitch."
    : "Tilt sideways to steer. Recenter at your normal driving angle.";
  return <DevicePanel setting="Tilt" title={flight ? "Tilt flight" : "Tilt steering"}
    active={active} status={states[status]}
    action={<TouchButton onClick={active || pending ? tilt.stop : ()=>void tilt.start(onReady)}>
      {active ? "Turn off tilt" : pending ? "Cancel" : "Enable tilt"}
    </TouchButton>}>
    {!active && <p>{hints[status]}</p>}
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
      <SettingsRange label={flight ? "Full roll at" : "Full input at"} name={flight ? "Full roll angle" : "Full input angle"}
        min={15} max={60} value={tuning.range} text={tuning.range+"°"}
        change={range=>tilt.tune({...tuning,range,pitchRange:flight ? pitchRange : undefined})}/>
      {flight && <SettingsRange label="Full pitch at" name="Full pitch angle"
        min={15} max={60} value={pitchRange} text={pitchRange+"°"}
        change={pitchRange=>tilt.tune({...tuning,pitchRange})}/>}
      <SettingsRange label="Smoothing" name="Tilt smoothing"
        min={0} max={250} step={10} value={tuning.smoothing} text={tuning.smoothing+" ms"}
        change={smoothing=>tilt.tune({...tuning,smoothing})}/>
      <p>{hint}</p>
      <TouchCheckboxLabel className="touch-center">
        <span>Compact tilt controls
          <small>{flight
            ? "In Flight view, tap Center to set the current angle as neutral or Yoke to return to touch."
            : "Tap Center to set the current angle as neutral. Tap Wheel or Stick to return to touch."}</small>
        </span>
        <input type="checkbox" aria-label="Compact tilt controls" checked={compact}
          onChange={e=>setCompact(e.target.checked)}/>
      </TouchCheckboxLabel>
      <TouchCheckboxLabel>{flight ? "Invert roll tilt" : "Invert steering tilt"}
        <input type="checkbox" checked={tuning.invertRoll}
          onChange={e=>tilt.tune({...tuning,invertRoll:e.target.checked})}/>
      </TouchCheckboxLabel>
    </>}
  </DevicePanel>;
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
