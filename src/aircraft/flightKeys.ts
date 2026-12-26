import { released, type Control, type Flight } from "./flight";

/** Leave native slider and form commands to the focused control. A held
 * pitch input on a focused volume slider can otherwise disconnect guidance. */
export function flightShortcut(event: KeyboardEvent) {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return false;
  const target=event.target;
  if (!(target instanceof HTMLElement)) return true;
  if (target.isContentEditable || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement) return false;
  if (target instanceof HTMLInputElement)
    return target.type==="range" && event.code!=="Space" && !event.code.startsWith("Arrow");
  return event.code!=="Space" || !target.matches("button:focus-visible,a:focus-visible,summary:focus-visible");
}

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
    Object.assign(s,released,{keyRoll:0,keyPitch:0,keyYaw:0,keyBrake:0});
  }
  return {held,press,release,reset};
}
