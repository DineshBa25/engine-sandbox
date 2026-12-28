import {commandTug,towing} from "./pushback";
import {canArmSpeedBrake} from "./spoilerMix";
import { canTogglePark } from "../groundCue";
import { clamp } from "./engines";
import { detents, type Controls, type Jet } from "./flight";

type Axes=Pick<Controls,"roll"|"pitch"|"yaw"|"rudderHeld"|"brakes">;

/** Scale the keys before combining them with touch, tilt or gamepad input.
 * A Shift shortcut must never reduce pressure on a held wheel brake. */
export function jetInputs(out:Controls,axes:Axes,keys:ReadonlySet<string>,lever=0) {
  const fine=keys.has("ShiftLeft") || keys.has("ShiftRight");
  const travel=fine ? .34:1;
  const right=keys.has("KeyD") || keys.has("ArrowRight");
  const left=keys.has("KeyA") || keys.has("ArrowLeft");
  out.roll=axes.roll || (Number(right)-Number(left))*travel;
  out.pitch=axes.pitch || (Number(keys.has("ArrowDown"))-Number(keys.has("ArrowUp")))*travel;
  out.yaw=axes.yaw || (Number(keys.has("KeyE"))-Number(keys.has("KeyQ")))*travel;
  out.rudderHeld=axes.rudderHeld;
  out.brakes=Math.max(axes.brakes,keys.has("KeyX") ? travel:0);
  out.throttle=(Number(keys.has("KeyW"))-Number(keys.has("KeyS")))*(fine ? .25:1) || lever;
  return out;
}

/** A rejected switch press must leave guidance and replay speed alone.
 * Return true only after a pilot command changes the aircraft. */
export function applyJetSwitch(s:Jet, code:string, back=false) {
  if(towing(s)){
    if(code==="KeyB")return commandTug(s);
    if(code==="KeyV" || code==="Digit1" || code==="Digit2")return false;
  }
  switch(code){
    case "KeyG":
      if(!s.height)return false;
      s.gearDown=!s.gearDown;
      break;
    case "KeyV":
      if(s.height || s.start==="hangar")return false;
      s.reverse=!s.reverse;
      break;
    case "KeyB":
      if(!canTogglePark(s))return false;
      s.brake=!s.brake;
      break;
    case "KeyZ":
      if(back){
        if(!canArmSpeedBrake(s))return false;
        s.speedBrakeMode=s.speedBrakeMode==="armed" ? "manual":"armed";
        break;
      }
      s.speedBrakeMode="manual";
      s.spoiler=!s.spoiler;
      break;
    case "KeyF":{
      const next=detents[detents.indexOf(s.flaps)+(back ? -1:1)];
      if(next===undefined)return false;
      s.flaps=next;
      break;
    }
    case "BracketLeft":case "BracketRight":{
      const trim=clamp(s.trim+(code==="BracketLeft" ? -.5:.5),-6,8);
      if(trim===s.trim)return false;
      s.trim=trim;
      break;
    }
    case "Digit1":case "Digit2":{
      const engine=s.engines[code==="Digit1" ? 0:1];
      engine.enabled=!engine.enabled;
      break;
    }
    default:return false;
  }
  return true;
}
