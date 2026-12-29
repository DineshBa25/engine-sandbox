import {jetInputs} from "../flightAxes";
import type {PilotController} from "../../controls/pilotController";
import type {Circuit} from "./circuit";

const keys=new Set(["ShiftLeft","ShiftRight","KeyD","KeyA","KeyW","KeyS","KeyQ","KeyE","KeyX",
  "ArrowRight","ArrowLeft","ArrowUp","ArrowDown"]);
const switches=new Set(["KeyG","KeyB","KeyV","KeyF","KeyZ","BracketLeft","BracketRight"]);

export function widebodyPilot(s:Circuit,controller:PilotController){
  const touch={pitch:0,roll:0,yaw:0,brakes:0,rudderHeld:false};
  const held=new Set<string>();
  function release(){
    held.clear();
    touch.pitch=touch.roll=touch.yaw=touch.brakes=0;
    touch.rudderHeld=false;
    controller.rearm();
    if(s.manual)jetInputs(s.manual.inputs,touch,held);
  }
  function down(e:KeyboardEvent){
    if(!s.manual || (!keys.has(e.code) && !switches.has(e.code)))return;
    e.preventDefault();
    if(e.repeat)return;
    if(keys.has(e.code))held.add(e.code);
    else s.manual.select(s,e.code,e.shiftKey);
  }
  function sample(){
    const flight=s.manual;
    if(!flight || flight.failed)return;
    const pad=controller.flight();
    if(pad){
      if(pad.park)flight.select(s,"KeyB");
      if(pad.flaps)flight.select(s,"KeyF",pad.flaps<0);
      if(pad.trim)flight.select(s,pad.trim>0 ? "BracketRight":"BracketLeft");
      jetInputs(flight.inputs,{...pad,brakes:pad.brake,rudderHeld:false},held,pad.lever);
    }else jetInputs(flight.inputs,touch,held);
  }
  return {touch,sample,release,down,up:(e:KeyboardEvent)=>held.delete(e.code)};
}
