import {pressWheel} from "./controlWheel";
import {commandTug,towing} from "./pushback";
import {canArmSpeedBrake} from "./spoilerMix";
import { canTogglePark } from "../groundCue";
import { detents, type Jet } from "./flight";

export {jetInputs} from "../flightAxes";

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
    case "BracketLeft":case "BracketRight":
      return pressWheel(s,back ? 1:0,code==="BracketLeft" ? "down":"up");
    case "Digit1":case "Digit2":{
      const engine=s.engines[code==="Digit1" ? 0:1];
      engine.enabled=!engine.enabled;
      break;
    }
    default:return false;
  }
  return true;
}
