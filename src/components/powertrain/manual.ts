import type { VehicleModel } from "./vehicles";
import type { DrivetrainTelemetry } from "../../engine";

// Approximate forward ratios, reverse and final reduction for the stick
// variants. These are independent of the automatic and CVT calibrations.
type Gearset={gears:number[];reverse:number;final:number};
export const sticks:Partial<Record<VehicleModel,Gearset>>={
  integra:{gears:[3.643,2.08,1.361,1.024,.83,.686],reverse:3.673,final:4.353},
  miata:{gears:[5.087,2.991,2.035,1.594,1.286,1],reverse:4.696,final:2.866},
  mustang:{gears:[3.237,2.104,1.422,1,.814,.622],reverse:3.67,final:3.55},
  mini:{gears:[3.923,2.136,1.276,.921,.756,.628],reverse:3.536,final:3.824},
  carrera:{gears:[3.91,2.29,1.55,1.3,1.08,.88,.71],reverse:3.55,final:3.44},
};
export type ShiftCommand="toggle"|"up"|"down"|"press"|"release"|"clearClutch"|{clutch:number}|number;
export function shift(command:ShiftCommand) {
  window.dispatchEvent(new CustomEvent("engine:shift",{detail:command}));
}
export function gearLabel(state:DrivetrainTelemetry) {
  return state.manual && state.transmission==="D" ? "M"+state.gear:state.transmission;
}
export function opposesMotion(gear:number,speed:number,direction:"D"|"R") {
  return gear!==0 && speed>.65 && (gear<0)!==(direction==="R");
}
const sat=(n:number)=>Math.max(0,Math.min(1,n));

/** Released at zero, fully pressed at one. Leave free play at either
 * end and taper the available coupling through the friction zone. */
export function clutchCapacity(pressure:number) {
  const fraction=sat((.9-pressure)/.8);
  return fraction*fraction*(3-2*fraction);
}

// -1 = reverse, 0 = neutral. The driver selects every gear. The assist
// dips the clutch during a shift and at a stop, never selects another gear.
export function stickShift(spec:Gearset,redline:number) {
  let selected=1, key=false, pressure=0, bite=0, remaining=0;
  const pedal=()=>key ? 1 : pressure;
  const ratio=(n:number)=>spec.final*(n<0 ? spec.reverse:n===0 ? 0:spec.gears[n-1]);
  function reset() {
    selected=1;
    key=false;
    pressure=0;
    bite=remaining=0;
  }
  function select(command:ShiftCommand,wheelRpm:number,speed:number,direction:"D"|"R") {
    if(command==="press" || command==="release" || command==="clearClutch" || typeof command==="object") {
      if(typeof command==="object") {
        if(!command || !Number.isFinite(command.clutch))return false;
        pressure=sat(command.clutch);
      } else {
        key=command==="press";
        if(command==="clearClutch")pressure=0;
      }
      bite=Math.min(bite,clutchCapacity(pedal()));
      return true;
    }
    if(command==="toggle") return false;
    const next=command==="up" ? selected+1:command==="down" ? selected-1:command;
    if(!Number.isInteger(next) || next< -1 || next>spec.gears.length || selected===next) return false;
    if(opposesMotion(next,speed,direction)) return false;
    if(wheelRpm*ratio(next)>redline) return false;
    remaining=clutchCapacity(pedal())===0 ? 0:.115;
    bite=0;
    selected=next;
    return true;
  }
  function step(dt:number,wheelRpm:number,rpm:number,throttle:number,torque:number,idle:number) {
    const reduction=ratio(selected);
    const shaft=wheelRpm*reduction;
    remaining=Math.max(0,remaining-dt);
    const capacity=clutchCapacity(pedal());
    const disengaged=!capacity || !selected || remaining>0;
    // Slip through the bite point on launch. At speed both shafts are
    // locked together, including on overrun with a closed throttle.
    const rolling=sat((shaft-idle*.76)/(idle*.55));
    // A revved engine can supply launch torque while the input shaft is
    // still below idle. Only rolling speed can request full lockup.
    const launch=Math.min(.95,sat((rpm-idle)/1150)*sat(throttle*5));
    const target=Math.min(capacity,Math.max(rolling,launch));
    bite=disengaged ? 0:Math.min(bite+dt*4.1,Math.max(bite-dt*9,target));
    const fuel=sat((redline-shaft)/185);
    const input=torque*sat((redline-rpm)/110)*fuel;
    const output=input*bite;
    const overrun=sat((shaft-idle)/550)*sat(1-throttle*10)*bite*(12+.005*rpm);
    const free=idle+throttle*(redline-idle);
    const revs=remaining>0 && capacity>0 ? Math.max(idle,shaft):free+(Math.max(idle,shaft)-free)*bite;
    const next=rpm+(revs-rpm)*(1-Math.exp(-dt*(remaining>0 ? 17:throttle ? 6.4:3.6)));
    return {reduction,input,output,overrun,bite,rpm:next,locked:bite===1};
  }
  return {select,step,reset,get selected(){return selected;},get pedal(){return pedal();},get reduction(){return ratio(selected);}};
}
