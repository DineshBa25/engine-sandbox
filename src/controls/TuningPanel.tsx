import { createContext, useContext, useSyncExternalStore, type CSSProperties } from "react";
import { vehicles } from "../components/powertrain/vehicles";
import { SettingsJump } from "./SettingsJump";
import { TouchButton } from "./TouchButton";
import { Icon, RoadPanelTitle } from "../components/SimulatorUI";
import { tuningRanges, type TuningKey, type vehicleTuning } from "./vehicleTuning";
import "./tuning.css";

export const TuningContext = createContext<ReturnType<typeof vehicleTuning> | null>(null);

export function useVehicleTuning() {
  const tuning = useContext(TuningContext);
  if (!tuning) throw new Error("Vehicle tuning requires a mounted simulator");
  return tuning;
}

const groups: {title:string; ids:TuningKey[]}[] = [
  {title:"Steering", ids:["driveSteeringLock","driveHighSpeedSteer","driveSteeringResponse","driveReturnSpeed","driveTurnRate"]},
  {title:"Power and braking", ids:["driveBrakeForce","driveLaunchGain","driveCoastDecay","driveCreep","driveSpeedLimit"]},
  {title:"Throttle response", ids:["throttleRampUp","throttleRampDown","coastFactor"]},
];

// Both surfaces stay mounted. Keep the original IDs on the engineering
// readouts and give the dialog its own labels and section jump targets.
function TuningGroups({dialog=false}:{dialog?:boolean}) {
  const tuning = useVehicleTuning();
  const {values} = useSyncExternalStore(tuning.subscribe,tuning.read);
  return <>{groups.map(({title,ids})=>
    <section key={title} className="tuning-group">
      <h3 tabIndex={dialog ? -1:undefined} data-setting={dialog ? title:undefined}>{title}</h3>
      {ids.map(id=>{
        const {label, min, max, step, format} = tuningRanges[id];
        const value = values[id];
        const text = format(value);
        const control = dialog ? "tune-"+id : id;
        return <div className="vehicle-response" key={id}>
          <label htmlFor={control}>{label}</label>
          <output htmlFor={control} id={control+"Value"}>{text}</output>
          <input type="range" id={control} aria-valuetext={text} min={min} max={max} step={step}
            style={{"--position":100*(value-min)/(max-min)+"%"} as CSSProperties}
            value={value} onChange={e=>tuning.set(id,e.target.valueAsNumber)}/>
        </div>;
      })}
    </section>
  )}</>;
}

export function EngineeringTuning() {
  return <TuningGroups/>;
}

export function TuningLink({open}:{open:()=>void}) {
  const {model} = useVehicleTuning();
  return <TouchButton className="tuning-link" data-setting="Vehicle tuning" aria-label="Vehicle tuning" onClick={open}>
    Vehicle tuning <span>{vehicles[model].label}<Icon name="down"/></span>
  </TouchButton>;
}

export function TuningPanel({back,close}:{back:()=>void;close:()=>void}) {
  const {model,reset} = useVehicleTuning();
  const car = vehicles[model];
  return <>
    <header data-setting="Top">
      <TouchButton className="tuning-back" aria-label="Back to driving controls" title="Back to driving controls" onClick={back}>
        <Icon name="down"/><span>Back</span>
      </TouchButton>
      <RoadPanelTitle braking vehicle={car.label}>Vehicle tuning</RoadPanelTitle>
      <TouchButton className="road-panel-close" aria-label="Close vehicle tuning" onClick={close}><Icon name="close"/></TouchButton>
    </header>
    <TuningGroups dialog/>
    <footer>
      <TouchButton onClick={reset}>Reset tuning</TouchButton>
      <SettingsJump/>
      <TouchButton onClick={close}>Done</TouchButton>
    </footer>
  </>;
}
