import { vehicleTuning } from "../src/controls/vehicleTuning";
import { initEngine, type DrivetrainTelemetry } from "../src/engine";
import type { VehicleModel } from "../src/components/powertrain/vehicles";

export function bench(model:VehicleModel,hz:number,grip=1) {
  // Only stub the DOM and audio sinks. Exercise the actual pedal, shift,
  // converter, and telemetry code, including the render-frame accumulator.
  const sink:any=new Proxy(()=>sink,{get:(_,k)=>k==="length" || k==="currentTime" ? 0:sink});
  const events=new EventTarget();
  const selector=Object.assign(new EventTarget(),{
    dataset:{group:"trans",value:"D"}, closest(){return this;},
  });
  function select(gear:"R"|"N"|"D") {
    selector.dataset.value=gear;
    selector.dispatchEvent(new Event("click"));
  }
  let frame:FrameRequestCallback;
  let state:DrivetrainTelemetry;
  Object.assign(globalThis,{
    window:Object.assign(events,{AudioContext:class {constructor(){return sink;}}}),
    document:{getElementById:()=>null,querySelectorAll:(q:string)=>q===".toggle-group" ? [selector] : []},
    requestAnimationFrame:(cb:FrameRequestCallback)=>{frame=cb;return 1;},cancelAnimationFrame:()=>{},
  });
  events.addEventListener("engine:drivetrain",e=>state=(e as CustomEvent).detail);
  const drive=(throttle:number,brake:number,grade=0)=>events.dispatchEvent(
    new CustomEvent("engine:drive-input",{detail:{throttle,brake,tuning:{grip,grade}}}));
  const tuning=vehicleTuning(model);
  const stop=initEngine(model,tuning);
  let tick=1;
  const step=()=>{frame(1000*tick++/hz);return state;};
  step();
  return {step,drive,stop,tuning,select};
}
