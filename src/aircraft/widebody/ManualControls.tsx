import {PowerSlider} from "../../components/SimulatorUI";
import {TouchButton} from "../../controls/TouchButton";
import type {useFlightControls} from "../../controls/FlightPad";
import {HudInputs,type FlightAdjustmentProps} from "../FlightHud";
import type {Circuit} from "./circuit";
import type {widebodyPilot} from "./pilot";
import {trimDown,trimUp} from "./actuators";

export function adjustments(s:Circuit,refresh:()=>void):FlightAdjustmentProps{
  const flight=s.manual!;
  return {flaps:flight.flap,flapLabel:s.highLift.label,
    flapAngle:s.highLift.position,flapLimit:4,trim:flight.trim,trimLimits:[trimDown,trimUp],
    moveFlaps:d=>{flight.select(s,"KeyF",d<0);refresh();},
    moveTrim:d=>{flight.select(s,d<0 ? "BracketLeft":"BracketRight");refresh();}};
}

export function ManualControls({s,controls,pilot,refresh}:{
  s:Circuit;controls:ReturnType<typeof useFlightControls>;pilot:ReturnType<typeof widebodyPilot>;refresh:()=>void
}){
  const {touch}=pilot,{options,controller}=controls;
  const f=s.manual!,c=f.inputs;
  function select(code:string){f.select(s,code);refresh();}
  return <HudInputs controls={controls} roll={c.roll} pitch={c.pitch}
    pedals={{yaw:c.yaw,brake:c.brakes,held:c.rudderHeld,yawInput:touch.yaw,brakeInput:touch.brakes}}
    inset={options.jetInset} lift={options.jetLift}
    yoke={(roll,pitch)=>{touch.roll=roll;touch.pitch=pitch;}}
    rudder={(yaw,held)=>{touch.yaw=yaw;touch.rudderHeld=held;}}
    stop={brake=>{touch.brakes=brake;}}>
    {s.height>0 ?
      <TouchButton key="gear" aria-pressed={f.gearDown} onClick={()=>select("KeyG")}>
        Gear {f.gearDown ? "DN":"UP"}{s.gear>0 && s.gear<1 ? " · Moving":""}
      </TouchButton> :
      <div className="engine-park">
        <TouchButton aria-pressed={f.park} disabled={s.speed>=1} onClick={()=>select("KeyB")}>Park</TouchButton>
        <TouchButton aria-label="Reverse thrust" aria-pressed={f.reverse} disabled={f.throttle>.04}
          onClick={()=>select("KeyV")}>Rev</TouchButton>
      </div>}
    <PowerSlider name={f.reverse ? "REV":"Thrust"} value={(f.reverse ? f.reversePower:f.throttle)*100}
      fine={options.fineLevers} disabled={!f.reverse && s.controls.reversers>0}
      change={n=>{
        controller.takePower();
        if(f.reverse)f.reversePower=n/100;else f.throttle=n/100;
        refresh();
      }}/>
  </HudInputs>;
}
