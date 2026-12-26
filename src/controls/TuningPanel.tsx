import { createContext, useContext, useSyncExternalStore } from "react";
import { vehicles } from "../components/powertrain/vehicles";
import { SettingsJump } from "./SettingsJump";
import { TouchButton } from "./TouchButton";
import { Icon } from "../components/SimulatorUI";
import { tuningKeys, tuningRanges, type TuningKey, type vehicleTuning } from "./vehicleTuning";

export const TuningContext = createContext<ReturnType<typeof vehicleTuning> | null>(null);

export function useVehicleTuning() {
  const tuning = useContext(TuningContext);
  if (!tuning) throw new Error("Vehicle tuning requires a mounted simulator");
  return tuning;
}

const throttle = tuningKeys.filter(id=>!id.startsWith("drive"));
const drive = tuningKeys.filter(id=>id.startsWith("drive"));

function Sliders({ids, compact=false}:{ids:TuningKey[]; compact?:boolean}) {
  const tuning = useVehicleTuning();
  const {values} = useSyncExternalStore(tuning.subscribe,tuning.read);
  return <>{ids.map(id=>{
    const {label, min, max, step, format} = tuningRanges[id];
    const value = values[id];
    const text = format(value);
    const slider = <input type="range" aria-label={label} aria-valuetext={text} min={min} max={max} step={step}
      id={compact ? id : undefined} className={compact ? "mini-slider" : undefined}
      value={value} onChange={e=>tuning.set(id,e.target.valueAsNumber)}/>;
    return compact ? <div className="slider-row" key={id}>
      <label htmlFor={id}>{label.toUpperCase()}</label>
      {slider}
      <span className="slider-value" id={id+"Value"}>{text}</span>
    </div> : <label className="vehicle-response" key={id}>
      {label}<output>{text}</output>{slider}
    </label>;
  })}</>;
}

export function EngineeringTuning() {
  return <>
    <div className="control-block">
      <div className="control-label">THROTTLE RESPONSE</div>
      <Sliders compact ids={throttle}/>
    </div>
    <div className="control-block">
      <div className="control-label">DRIVE TUNING</div>
      <Sliders compact ids={drive}/>
    </div>
  </>;
}

export function TuningLink({open}:{open:()=>void}) {
  const {model} = useVehicleTuning();
  return <TouchButton className="tuning-link" data-setting="Vehicle tuning" aria-label="Vehicle tuning" onClick={open}>
    Vehicle tuning <span>{vehicles[model].label}<Icon name="down"/></span>
  </TouchButton>;
}

export function TuningPanel({back,close}:{back:()=>void;close:()=>void}) {
  const {model,reset} = useVehicleTuning();
  return <>
    <header data-setting="Top">
      <h2>Vehicle tuning</h2>
      <TouchButton aria-label="Back to driving controls" onClick={back}>Back</TouchButton>
    </header>
    <p>Changes apply to the {vehicles[model].name} only. Brakes stay on while you adjust.</p>
    <h3 className="tuning-title" tabIndex={-1} data-setting="Steering">Steering</h3>
    <Sliders ids={["driveSteeringLock","driveHighSpeedSteer","driveSteeringResponse","driveReturnSpeed","driveTurnRate"]}/>
    <h3 className="tuning-title" tabIndex={-1} data-setting="Power and braking">Power and braking</h3>
    <Sliders ids={["driveBrakeForce","driveLaunchGain","driveCoastDecay","driveCreep","driveSpeedLimit"]}/>
    <h3 className="tuning-title" tabIndex={-1} data-setting="Throttle response">Throttle response</h3>
    <Sliders ids={throttle}/>
    <footer>
      <TouchButton onClick={reset}>Reset tuning</TouchButton>
      <SettingsJump/>
      <TouchButton onClick={close}>Done</TouchButton>
    </footer>
  </>;
}
