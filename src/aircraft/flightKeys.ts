import { released, type Control, type Flight } from "./flight";

const bindings: Record<string, Control> = {
  KeyW:"more", KeyS:"less", KeyA:"left", KeyD:"right", KeyQ:"yawLeft", KeyE:"yawRight",
  ShiftLeft:"fine", ShiftRight:"fine", KeyX:"brakes",
  ArrowLeft:"left", ArrowRight:"right", ArrowUp:"down", ArrowDown:"up",
};

/** Multiple keys can move the same axis. Ignore repeats after a pause or reset
 * until the pilot actually presses the key again. */
export function flightKeys() {
  const physical=new Set<string>();
  const held=new Set<Control>();
  function press(code:string,repeat:boolean) {
    const key=bindings[code];
    if(!key && code!=="BracketLeft" && code!=="BracketRight")return false;
    if(repeat && !physical.has(code))return false;
    physical.add(code);
    if(key)held.add(key);
    return true;
  }
  function release(code:string) {
    if(!physical.delete(code))return;
    const key=bindings[code];
    if(!key)return;
    for(const other of physical)if(bindings[other]===key)return;
    held.delete(key);
  }
  function reset(s:Flight) {
    physical.clear();
    held.clear();
    Object.assign(s,released,{keyRoll:0,keyPitch:0,keyYaw:0});
  }
  return {held,press,release,reset};
}
