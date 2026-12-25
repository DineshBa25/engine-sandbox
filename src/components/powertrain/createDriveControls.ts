import {graphicsPaused} from "../graphics";
import type { RoadPad } from "../../controls/road";
import { shift } from "./manual";

export type DriveInput = {
  throttle: number;
  brake: number;
  steering: number;
  reset: boolean;
};

type DriveControlsOptions = {
  isEnabled: () => boolean;
  manual?: () => boolean;
  touch: RoadPad;
};

function isEditableTarget(target: EventTarget | null) {
  return target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement ||
    target instanceof HTMLElement && target.isContentEditable;
}

/** Combine independent input sources before applying chassis and engine response. */
export function createDriveControls({ isEnabled, touch, manual }: DriveControlsOptions) {
  const keys = new Set<string>();
  let resetRequested = false;

  const onKeyDown = (event: KeyboardEvent) => {
    if (touch.held() || graphicsPaused() || !isEnabled() || event.metaKey || event.ctrlKey || event.altKey || isEditableTarget(event.target)) return;
    const key = event.key.toLowerCase();
    if (event.repeat && !keys.has(key)) return;
    if(key==="m") {
      if(!event.repeat) shift("toggle");
      return;
    }
    if(manual?.()) {
      const command = key==="q" ? "press":key==="," ? "down":key==="." ? "up":
        key==="n" ? 0:key==="b" ? -1:/^[0-7]$/.test(key) ? Number(key):undefined;
      if(command!==undefined) {
        event.preventDefault();
        if(!event.repeat) shift(command);
        return;
      }
    }
    const gear=({1:"R",2:"N",3:"D"} as Record<string,string>)[key];
    if(gear) {
      if(!event.repeat) document.querySelector<HTMLButtonElement>('[data-group="trans"] [data-value="'+gear+'"]')?.click();
      event.preventDefault();
      return;
    }
    if (!["w","a","s","d","shift","arrowleft","arrowright","arrowup","arrowdown","r"].includes(key)) return;
    if(key==="shift") {keys.add(key);return;}
    event.preventDefault();
    if (key === "r") {
      if(!event.repeat) resetRequested = true;
      return;
    }
    keys.add(key);
  };
  const onKeyUp = (event: KeyboardEvent) => {
    const key = event.key.toLowerCase();
    if(key==="q" && manual?.()) shift("release");
    keys.delete(key);
  };
  const releaseKeys = () => {
    keys.clear();
    resetRequested=false;
    if(manual?.()) shift("clearClutch");
  };
  const clear = () => {
    releaseKeys();
    touch.clear();
  };
  // Releasing the pedals alone would let an idling automatic roll away.
  // Keep the brake independent from the map and settings holds. Focus and
  // visibility can return in either order, including on a cached page.
  let releaseAway: (()=>void) | undefined;
  const interrupt = () => {
    if (!isEnabled()) clear();
    else releaseAway ??= touch.hold("away");
  };
  const onFocus = () => {
    if (document.hidden) return;
    releaseAway?.();
    releaseAway=undefined;
  };
  const onReturn = () => { if (document.hasFocus()) onFocus(); };
  const onVisibility = () => { if (document.hidden) interrupt(); else onReturn(); };
  const pressed=(key:string)=>keys.has(key);
  // A panel can open and close between two physics frames. Clear held keys
  // on entry, including a pending clutch or reset, even in that case.
  const unsubscribe = touch.subscribe(()=>{ if (touch.held()) releaseKeys(); });

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", interrupt);
  window.addEventListener("focus", onFocus);
  window.addEventListener("pagehide", interrupt);
  window.addEventListener("pageshow", onReturn);
  document.addEventListener("visibilitychange", onVisibility);
  document.addEventListener("webglcontextlost",clear,true);

  return {
    clear,
    impact() {
      // Cut power and release captured fingers without disarming calibrated steering.
      releaseKeys();
      touch.release(true);
    },
    read(): DriveInput {
      if (touch.held()) return {throttle:0, brake:100, steering:0, reset:false};
      const padInput = touch.poll();
      if (padInput && padInput.down!==padInput.up) {
        if (manual?.()) shift(padInput.up ? "up" : "down");
        else {
          const gear = padInput.up ? "D" : "R";
          document.querySelector<HTMLButtonElement>('[data-group="trans"] [data-value="'+gear+'"]')?.click();
        }
      }
      const fine=pressed("shift");
      const keyBrake = pressed("s") || pressed("arrowdown");
      if (keyBrake && touch.read().throttle) touch.set("throttle", 0);
      const pad = touch.read();
      const brake = Math.max(pad.brake, keyBrake ? fine ? 32 : 100 : 0);
      const keyGas = pressed("w") || pressed("arrowup");
      const throttle = brake > 0 ? 0 : Math.max(pad.throttle, keyGas ? fine ? 30 : 100 : 0);
      const turn = Number(pressed("d") || pressed("arrowright")) - Number(pressed("a") || pressed("arrowleft"));
      const steering = turn ? turn * (fine ? .5 : 1) : pad.steering;
      const reset = resetRequested;
      resetRequested = false;
      return { throttle, brake, steering, reset };
    },
    dispose() {
      unsubscribe();
      keys.clear();
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", interrupt);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("pagehide", interrupt);
      window.removeEventListener("pageshow", onReturn);
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("webglcontextlost",clear,true);
      releaseAway?.();
      touch.clear();
    },
  };
}
