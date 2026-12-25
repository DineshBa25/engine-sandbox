import { loadPreferences, savePreferences, setting } from "./analog";
import type { VehicleModel } from "../components/powertrain/vehicles";
import { steeringDefaults } from "../components/powertrain/dynamics";
import { roadDefaults } from "../components/powertrain/tractiveForce";

function range(label:string, min:number, max:number, initial:number, format:(v:number)=>string, step=1) {
  return { label, min, max, initial, format, step };
}

const percent = (v:number)=>v+"%";
const gain = (v:number)=>(v/100).toFixed(2)+"×";

// Keep the original engineering slider IDs and ranges. Convert to simulation
// units once when a value changes, outside the render and physics loops.
export const tuningRanges = {
  driveSteeringLock:range("Steering range",10,40,steeringDefaults.lock,v=>v+"°"),
  driveHighSpeedSteer:range("High-speed steering",25,80,steeringDefaults.authority*100,percent),
  driveSteeringResponse:range("Steering response",2,14,steeringDefaults.response,v=>(v/8).toFixed(2)+"×",.5),
  driveReturnSpeed:range("Return speed",50,200,100,gain),
  driveTurnRate:range("Turn rate",5,18,steeringDefaults.gain*10,v=>(v/10).toFixed(1)+"×"),
  driveLaunchGain:range("Launch gain",40,180,roadDefaults.launchGain*100,percent),
  driveBrakeForce:range("Brake force",40,180,roadDefaults.brakeForce*100,percent),
  driveCoastDecay:range("Engine braking",20,150,roadDefaults.coastDecay*100,gain),
  driveCreep:range("Idle creep",0,100,roadDefaults.creep*100,percent),
  driveSpeedLimit:range("Vehicle speed limit",12,40,roadDefaults.speedLimit,v=>Math.round(v*2.23694)+" mph"),
  throttleRampUp:range("Throttle rise",30,140,70,v=>Math.round(v*1.6)+"%/s"),
  throttleRampDown:range("Throttle release",40,200,120,v=>Math.round(v*1.6*1.6)+"%/s"),
  coastFactor:range("Coast inertia",5,60,18,percent),
};

export type TuningKey = keyof typeof tuningRanges;
export const tuningKeys = Object.keys(tuningRanges) as TuningKey[];
type Values = Record<TuningKey, number>;

function valid(id:TuningKey, value:unknown) {
  const {min, max, initial, step} = tuningRanges[id];
  const safe = setting(value,min,max,initial);
  return min + Math.round((safe-min)/step)*step;
}

function restore(raw:Record<string,unknown>) {
  const result = {} as Values;
  for (const id of tuningKeys) result[id] = valid(id,raw[id]);
  return result;
}

function snapshot(values:Values) {
  return {
    values,
    steering:{
      lock:values.driveSteeringLock,
      authority:values.driveHighSpeedSteer/100,
      response:values.driveSteeringResponse,
      returnRate:values.driveReturnSpeed/100,
      gain:values.driveTurnRate/10,
    },
    road:{
      launchGain:values.driveLaunchGain/100,
      brakeForce:values.driveBrakeForce/100,
      coastDecay:values.driveCoastDecay/100,
      creep:values.driveCreep/100,
      speedLimit:values.driveSpeedLimit,
    },
    rampUp:values.throttleRampUp*1.6,
    rampDown:values.throttleRampDown*1.6*1.6,
    coastFactor:values.coastFactor/100,
  };
}

export function vehicleTuning(model:VehicleModel) {
  const key = "sim.tuning.v1."+model;
  const defaults = restore({});
  let current = snapshot(loadPreferences(key,defaults,restore));
  const listeners = new Set<()=>void>();
  function apply(values:Values) {
    current = snapshot(values);
    savePreferences(key,values);
    listeners.forEach(update=>update());
  }
  return {
    model,
    read:()=>current,
    subscribe(update:()=>void) {
      listeners.add(update);
      return ()=>{listeners.delete(update);};
    },
    set(id:TuningKey, next:number) {
      const value = valid(id,next);
      if (value!==current.values[id]) apply({...current.values,[id]:value});
    },
    reset:()=>apply(defaults),
  };
}
