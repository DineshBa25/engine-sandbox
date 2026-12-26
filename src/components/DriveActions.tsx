import {useState, useSyncExternalStore, type CSSProperties} from "react";
import { roadSettings } from "../controls/road";
import { TouchButton } from "../controls/TouchButton";
import { Icon } from "./SimulatorUI";
import { gearLabel, sticks } from "./powertrain/manual";
import { parkingLimit, travelCue } from "./powertrain/driveReadings";
import "./roadHud.css";
import { RoadControls } from "../controls/RoadPad";
import { Shifter } from "./Shifter";
import type { VehicleReadout } from "./powertrain/usePowertrainScene";
import type { VehicleModel } from "./powertrain/vehicles";
import type { StreetSession } from "../city/walk";
import type { DrivetrainTelemetry } from "../engine";

const signals = [
  ["left","Left signal","Z","M21 9H10V5l-8 7 8 7v-4h11Z"],
  ["hazards","Hazard lights","X","M12 3 2 21h20ZM12 9v5m0 3v.2"],
  ["right","Right signal","V","M3 9h11V5l8 7-8 7v-4H3Z"]
] as const;

export function ParkingBrake({state}:{state:DrivetrainTelemetry}) {
  const active=!!state.parkingBrake;
  if (!active && state.vehicleSpeed>parkingLimit) return null;
  return <TouchButton className="road-park" aria-label="Parking brake" aria-pressed={active}
    title={active ? "Release parking brake" : "Set parking brake"}
    onClick={()=>window.dispatchEvent(new CustomEvent("engine:drive-input",{detail:{parkingBrake:!active}}))}>
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="7.5"/>
      <path d="M4 4a11.3 11.3 0 0 0 0 16M20 4a11.3 11.3 0 0 1 0 16M10 16V8h2.6a2.5 2.5 0 0 1 0 5H10"/>
    </svg>
  </TouchButton>;
}

export function RoadHud({state,speed,driver,expand,camera,focused}:{
  focused:boolean;
  state:VehicleReadout; speed:number; driver:boolean; expand:()=>void; camera:()=>void;
}) {
  const direction=travelCue(state);
  const ignition=state.running ? "Stop engine" : "Start engine";
  const tools=focused ? "Show tools" : "Vehicle tools";
  return <div className="road-hud">
    <TouchButton aria-label={tools} title={tools} onClick={expand}><Icon name={focused ? "show" : "menu"}/></TouchButton>
    <div className="road-tape">
      <ParkingBrake state={state}/>
      <b className="rear-warning" role="status">{state.frontAlert==="Brake" ? "Braking for pedestrian" :
        state.frontAlert ? "Pedestrian ahead" : state.rearAlert==="Stop" ? "Stop, check behind" :
        state.rearAlert ? "Cross traffic" : ""}</b>
      <span>{speed} <small>MPH</small>{direction && <b className="motion-cue">{direction}</b>}</span>
      <span aria-label="Gear" data-alert={state.rearAlert} data-front={state.frontAlert}>{gearLabel(state)}</span>
      <span>{Math.round(state.engineRpm)} <small>RPM</small></span>
    </div>
    {!focused && <TouchButton onClick={camera} title="Switch camera (C)" aria-label={driver ? "Chase":"Driver"}>
      <Icon name="camera"/>
    </TouchButton>}
    <TouchButton className="road-ignition" aria-label={ignition} title={ignition}
      aria-pressed={state.running} onClick={()=>document.getElementById("engineStart")?.click()}>
      <Icon name="ignition"/>
    </TouchButton>
  </div>;
}

export function DriveActions({street,state,driverView,model}:{
  model:VehicleModel;street:StreetSession;state:DrivetrainTelemetry;driverView:boolean
}) {
  const {indicators,drivePad}=street;
  const [options,setOptions]=useState(roadSettings);
  const generation=useSyncExternalStore(drivePad.subscribe,()=>drivePad.read().generation);
  return <div className="road-actions" style={{"--road-lift":options.lift+"px"} as CSSProperties}>
    <div role="group" aria-label="Turn signals" className="signal-buttons">
      {signals.map(([mode,label,key,path])=>{
        const lit=mode==="left" ? indicators.left:mode==="right" ? indicators.right:
          indicators.left && indicators.right;
        return <TouchButton key={mode} title={label+" ("+key+")"}
          aria-label={label} aria-pressed={indicators.mode===mode} aria-keyshortcuts={key}
          data-lit={lit} onClick={()=>indicators.select(mode)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={path}/></svg>
        </TouchButton>;
      })}
    </div>
    <span className="drive-guide">W gas · S brake · A/D steer · Shift fine · {state.manual ? "1–"+sticks[model]!.gears.length+" shift · N neutral · B reverse · Q clutch" : "1/2/3 R/N/D · H horn · R reset · "+(driverView ? "Drag to look":"Drag to orbit")}</span>
    <RoadControls pad={drivePad} manual={!!state.manual} honk={()=>street.horn=true} options={options} setOptions={setOptions}/>
    <Shifter key={generation} model={model} state={state}/>
  </div>;
}
