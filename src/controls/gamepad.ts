import { response } from "./analog";

export type ControllerStatus = "off" | "missing" | "unsupported" | "blocked" | "centering" | "active" | "disconnected";
export type Controller = ReturnType<typeof gameController>;
export type PadFrame = ReturnType<typeof commands>;
const stickZone = .12;
const triggerZone = .04;
const usedAxes = [0,1,3];
const usedButtons = [0,1,4,5,6,7];

function commands() {
  return {x:0,y:0,left:0,right:0,lever:0,brake:0,park:false,up:false,down:false};
}

function supported(pad:Gamepad) {
  return pad.mapping==="standard" && pad.axes.length>=4 && pad.buttons.length>=8;
}

function valid(pad:Gamepad) {
  for (const n of usedAxes) {
    const axis = pad.axes[n];
    if (!Number.isFinite(axis) || Math.abs(axis)>1) return false;
  }
  for (const n of usedButtons) {
    const value = pad.buttons[n]?.value;
    if (!Number.isFinite(value) || value<0 || value>1) return false;
  }
  return true;
}

function centered(pad:Gamepad) {
  return Math.abs(pad.axes[0])<=stickZone && Math.abs(pad.axes[1])<=stickZone &&
    Math.abs(pad.axes[3])<=stickZone && pad.buttons[6].value<=triggerZone &&
    pad.buttons[7].value<=triggerZone && !pad.buttons[0].pressed &&
    pad.buttons[0].value<=triggerZone && !pad.buttons[1].pressed &&
    !pad.buttons[4].pressed && !pad.buttons[5].pressed;
}

/** Opt in per session. Read only the selected standard device in the simulation loop. */
export function gameController() {
  const listeners = new Set<()=>void>();
  const frame = commands();
  let status:ControllerStatus = "off";
  let neutral = false;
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
      if (!supported(pad) || !valid(pad)) continue;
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
    if (!pad?.connected || pad.index!==index || !supported(pad) || !valid(pad)) {
      close("disconnected");
      return;
    }
    neutral = centered(pad);
    if (status==="centering") {
      if (!neutral) return;
      publish("active");
    }
    const {axes,buttons} = pad;
    frame.x = response(axes[0],stickZone,1);
    frame.y = response(axes[1],stickZone,1);
    frame.left = response(buttons[6].value,triggerZone,1);
    frame.right = response(buttons[7].value,triggerZone,1);
    frame.lever = -response(axes[3],stickZone,1);
    frame.brake = response(buttons[0].value,triggerZone,1);
    const pressed = +buttons[1].pressed | +buttons[4].pressed<<1 | +buttons[5].pressed<<2;
    const tapped = pressed & ~previous;
    frame.park = !!(tapped&1);
    frame.down = !!(tapped&2);
    frame.up = !!(tapped&4);
    previous = pressed;
    return frame;
  }
  return {
    start,stop,rearm,poll,
    read:()=>status,
    isCentered:()=>status==="active" && neutral,
    subscribe(notify:()=>void) {
      listeners.add(notify);
      return ()=>{ listeners.delete(notify); };
    },
  };
}
