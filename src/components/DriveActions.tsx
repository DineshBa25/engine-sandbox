import {useSyncExternalStore} from "react";
import { RoadControls } from "../controls/RoadPad";
import { Shifter } from "./Shifter";
import { sticks } from "./powertrain/manual";
import type { VehicleModel } from "./powertrain/vehicles";
import type { StreetSession } from "../city/walk";
import type { DrivetrainTelemetry } from "../engine";

const signals = [
  ["left","Left signal","Z","M21 9H10V5l-8 7 8 7v-4h11Z"],
  ["hazards","Hazard lights","X","M12 3 2 21h20ZM12 9v5m0 3v.2"],
  ["right","Right signal","V","M3 9h11V5l8 7-8 7v-4H3Z"]
] as const;

export function DriveActions({street,state,driverView,model}:{
  model:VehicleModel;street:StreetSession;state:DrivetrainTelemetry;driverView:boolean
}) {
  const {indicators,drivePad}=street;
  const generation=useSyncExternalStore(drivePad.subscribe,()=>drivePad.read().generation);
  return <div className="road-actions">
    <div role="group" aria-label="Turn signals" className="signal-buttons">
      {signals.map(([mode,label,key,path])=>{
        const lit=mode==="left" ? indicators.left:mode==="right" ? indicators.right:
          indicators.left && indicators.right;
        return <button key={mode} type="button" title={label+" ("+key+")"}
          aria-label={label} aria-pressed={indicators.mode===mode} aria-keyshortcuts={key}
          data-lit={lit} onClick={()=>indicators.select(mode)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={path}/></svg>
        </button>;
      })}
    </div>
    <span className="drive-guide">W gas · S brake · A/D steer · Shift fine · {state.manual ? "1–"+sticks[model]!.gears.length+" shift · N neutral · B reverse · Q clutch" : "1/2/3 R/N/D · H horn · R reset · "+(driverView ? "Drag to look":"Drag to orbit")}</span>
    <RoadControls pad={drivePad} manual={!!state.manual} honk={()=>street.horn=true}/>
    <Shifter key={generation} model={model} state={state}/>
  </div>;
}
