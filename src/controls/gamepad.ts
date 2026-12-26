import { response, setting } from "./analog";

export type ControllerStatus = "off" | "missing" | "unsupported" | "blocked" | "centering" | "active" | "disconnected";
export type Controller = ReturnType<typeof gameController>;
export type PadFrame = ReturnType<typeof commands>;
export const defaultGamepadZone=12;
export const maxGamepadZone=30;
export const gamepadZone=(raw:unknown)=>setting(raw,0,maxGamepadZone,defaultGamepadZone);
const triggerZone = .04;
const trimButtons=[12,13];

function commands() {
  return {x:0,y:0,left:0,right:0,lever:0,brake:0,trim:0,park:false,up:false,down:false,selectNeutral:false,ignition:false};
}

function supported(pad:Gamepad) {
  return pad.mapping==="standard" && pad.axes.length>=4 && pad.buttons.length>=8;
}

function valid(pad:Gamepad, usedAxes:number[], usedButtons:number[]) {
  for (const n of usedAxes) {
    const axis = pad.axes[n];
    if (!Number.isFinite(axis) || Math.abs(axis)>1) return false;
  }
  return validButtons(pad,usedButtons);
}

function validButtons(pad:Gamepad, usedButtons:number[]) {
  for (const n of usedButtons) {
    const value = pad.buttons[n]?.value;
    if (!Number.isFinite(value) || value<0 || value>1) return false;
  }
  return true;
}

function centered(pad:Gamepad, flight:boolean, stickZone:number) {
  const {axes,buttons}=pad;
  if (flight && (Math.abs(axes[1])>stickZone || Math.abs(axes[3])>stickZone ||
      buttons[0].pressed || buttons[0].value>triggerZone)) return false;
  if (!flight && (buttons[2].pressed || buttons[3].pressed)) return false;
  return Math.abs(axes[0])<=stickZone && buttons[6].value<=triggerZone &&
    buttons[7].value<=triggerZone && !buttons[1].pressed &&
    !buttons[4].pressed && !buttons[5].pressed;
}

/** Opt in per session. Read only the selected standard device in the simulation loop. */
export function gameController(profile:"road"|"flight", zone:()=>number=()=>defaultGamepadZone) {
  // Pitch, thrust and wheel brake belong to flight only. Drift on an
  // unused axis must not block driving after centering or a map visit.
  const flight=profile==="flight";
  const axesUsed=flight ? [0,1,3] : [0];
  const buttonsUsed=flight ? [0,1,4,5,6,7] : [1,2,3,4,5,6,7];
  const listeners = new Set<()=>void>();
  const frame = commands();
  let status:ControllerStatus = "off";
  let neutral = false;
  let trimAvailable = false;
  let index = -1, previous = 0;
  let events:AbortController|undefined;

  function publish(next:ControllerStatus) {
    if (status===next) return;
    status = next;
    listeners.forEach(notify=>notify());
  }
  function close(next:ControllerStatus) {
    events?.abort();
    events = undefined;
    index = -1;
    trimAvailable = false;
    previous = 0;
    Object.assign(frame,commands());
    publish(next);
  }
  function stop() { if (status!=="off") close("off"); }
  function rearm() {
    if (index<0) return;
    previous = 0;
    Object.assign(frame,commands());
    publish("centering");
  }
  function start() {
    if (index>=0) stop();
    if (!window.isSecureContext || typeof navigator.getGamepads !== "function") return close("blocked");
    let pads;
    try { pads = navigator.getGamepads(); }
    catch { return close("blocked"); }
    let found = false;
    for (const pad of pads) {
      if (!pad?.connected) continue;
      found = true;
      if (!supported(pad) || !valid(pad,axesUsed,buttonsUsed)) continue;
      // Some otherwise usable controllers report only the first eight buttons.
      trimAvailable = flight && validButtons(pad,trimButtons);
      index = pad.index;
      break;
    }
    if (index<0) return close(found ? "unsupported" : "missing");
    events = new AbortController();
    const {signal} = events;
    window.addEventListener("gamepaddisconnected", e=>{
      if (e.gamepad.index===index) close("disconnected");
    },{signal});
    window.addEventListener("blur",stop,{signal});
    window.addEventListener("pagehide",stop,{signal});
    document.addEventListener("visibilitychange",()=>{if(document.hidden) stop();},{signal});
    document.addEventListener("webglcontextlost",stop,{capture:true,signal});
    rearm();
  }
  function poll():PadFrame|undefined {
    if (index<0) return;
    let pad;
    try { pad = navigator.getGamepads()[index]; }
    catch { close("blocked"); return; }
    if (!pad?.connected || pad.index!==index || !supported(pad) ||
        !valid(pad,axesUsed,buttonsUsed) || (trimAvailable && !validButtons(pad,trimButtons))) {
      close("disconnected");
      return;
    }
    // Activation and response must agree on which positions send no input.
    const stickZone=zone()/100;
    const trimUp = trimAvailable && pad.buttons[12].pressed;
    const trimDown = trimAvailable && pad.buttons[13].pressed;
    neutral = centered(pad,flight,stickZone) && !trimUp && !trimDown;
    if (status==="centering") {
      if (!neutral) return;
      publish("active");
    }
    const {axes,buttons} = pad;
    frame.x = response(axes[0],stickZone,1);
    frame.left = response(buttons[6].value,triggerZone,1);
    frame.right = response(buttons[7].value,triggerZone,1);
    if (flight) {
      frame.y = response(axes[1],stickZone,1);
      frame.lever = -response(axes[3],stickZone,1);
      frame.brake = response(buttons[0].value,triggerZone,1);
    }
    const neutralHeld = !flight && buttons[2].pressed;
    const ignitionHeld = !flight && buttons[3].pressed;
    const pressed = +buttons[1].pressed | +buttons[4].pressed<<1 | +buttons[5].pressed<<2 |
      +neutralHeld<<3 | +ignitionHeld<<4 | +trimUp<<5 | +trimDown<<6;
    const tapped = pressed & ~previous;
    frame.park = !!(tapped&1);
    // Test both held states as well as the new press. Overlapping buttons
    // cannot reverse a shift or flap command, even on different frames.
    frame.down = !neutralHeld && !buttons[5].pressed && !!(tapped&2);
    frame.up = !neutralHeld && !buttons[4].pressed && !!(tapped&4);
    frame.selectNeutral = !!(tapped&8);
    frame.ignition = !!(tapped&16);
    // One detent per press. Opposing directions cannot queue a step on release.
    frame.trim = tapped&96 ? Number(trimUp)-Number(trimDown) : 0;
    previous = pressed;
    return frame;
  }
  return {
    start,stop,rearm,poll,
    read:()=>status,
    hasTrim:()=>trimAvailable,
    isCentered:()=>status==="active" && neutral,
    subscribe(notify:()=>void) {
      listeners.add(notify);
      return ()=>{ listeners.delete(notify); };
    },
  };
}
