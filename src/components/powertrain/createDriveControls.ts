import {graphicsPaused} from "../graphics";
import {watchPageFocus} from "../../controls/pageFocus";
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

// Both Shift keys request fine control. Keep the left key as the fallback
// for keyboards that report only the logical key name.
function drivingKey(event:KeyboardEvent) {
  const {key,code,shiftKey}=event;
  if(code==="ShiftRight")return "rightShift";
  // While driving gently, a number or punctuation key may produce a
  // shifted symbol. Prefer the typed gear label on other keyboard layouts.
  if(shiftKey && !/^[0-9.,]$/.test(key)) {
    if(code==="Comma")return ",";
    if(code==="Period")return ".";
    if(/^Digit[0-7]$/.test(code))return code[5];
  }
  return key.toLowerCase();
}

/** Combine independent input sources before applying chassis and engine response. */
export function createDriveControls({ isEnabled, touch, manual }: DriveControlsOptions) {
  const keys = new Set<string>();
  let resetRequested = false;

  const selectAutomatic=(gear:string)=>
    document.querySelector<HTMLButtonElement>('[data-group="trans"] [data-value="'+gear+'"]')?.click();
  const pressed=(key:string)=>keys.has(key);
  const keyBrake=()=>pressed("s") || pressed("arrowdown");
  function updateKeys() {
    const fine=pressed("shift") || pressed("rightShift");
    const gas=pressed("w") || pressed("arrowup");
    const turn=Number(pressed("d") || pressed("arrowright")) - Number(pressed("a") || pressed("arrowleft"));
    touch.keyboard(gas ? fine ? 30 : 100 : 0, keyBrake() ? fine ? 32 : 100 : 0, turn*(fine ? .5 : 1));
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (touch.held() || graphicsPaused() || !isEnabled() || event.metaKey || event.ctrlKey || event.altKey || isEditableTarget(event.target)) return;
    const key = drivingKey(event);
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
      if(!event.repeat)selectAutomatic(gear);
      event.preventDefault();
      return;
    }
    if(key==="shift" || key==="rightShift") {keys.add(key);updateKeys();return;}
    if (!["w","a","s","d","arrowleft","arrowright","arrowup","arrowdown","r"].includes(key)) return;
    event.preventDefault();
    if (key === "r") {
      if(!event.repeat) resetRequested = true;
      return;
    }
    keys.add(key);
    updateKeys();
  };
  const onKeyUp = (event: KeyboardEvent) => {
    const key = drivingKey(event);
    if(key==="q" && manual?.()) shift("release");
    if(keys.delete(key))updateKeys();
  };
  const cancelActions = () => {
    resetRequested=false;
    if(manual?.()) shift("clearClutch");
  };
  const releaseKeys = () => {
    keys.clear();
    touch.keyboard(0,0,0);
    cancelActions();
  };
  function cutPower() {
    keys.delete("w");
    keys.delete("arrowup");
    updateKeys();
    touch.cutPower();
  }
  const clear = () => {
    releaseKeys();
    touch.clear();
  };
  // Releasing the pedals alone would let an idling automatic roll away.
  // Keep the brake independent from the map and settings holds.
  let releaseAway: (()=>void) | undefined;
  const interrupt = () => {
    if (!isEnabled()) clear();
    else releaseAway ??= touch.hold("away");
  };
  const onFocus = () => {
    releaseAway?.();
    releaseAway=undefined;
  };
  // A panel can open and close between two physics frames. Clear held keys
  // on entry, including a pending clutch or reset, even in that case.
  const unsubscribe = touch.subscribe(()=>{ if (touch.held()) releaseKeys(); });

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  const focus=watchPageFocus(interrupt,onFocus);
  document.addEventListener("webglcontextlost",clear,true);

  return {
    clear,
    cutPower,
    changeSeat() {
      // Walk and Back to car keep the driver's selected device. Forget
      // pedal pressure, held keys and the phone's old steering angle.
      releaseKeys();
      touch.tilt.stop();
      touch.release();
    },
    impact() {
      // A stopped car can roll straight back into an obstacle on a hill.
      // Keep an applied brake under the driver's control until release.
      const pressure=touch.command().brake;
      if (pressure) {
        cancelActions();
        cutPower();
      } else {
        releaseKeys();
        touch.release(true);
      }
      return pressure;
    },
    read(): DriveInput {
      if (!isEnabled()) return {throttle:0, brake:100, steering:0, reset:false};
      if (touch.held()) {
        const pedals = touch.panelPressure();
        return {throttle:pedals?.throttle ?? 0, brake:pedals?.brake ?? 100, steering:0, reset:false};
      }
      const padInput = touch.poll();
      if (padInput?.ignition) {
        // Starting with a trigger already down needs a fresh request for power.
        cutPower();
        document.getElementById("engineStart")?.click();
      }
      if (padInput?.park) {
        // An accepted change cuts held power before the command is read.
        window.dispatchEvent(new CustomEvent("engine:drive-input",{detail:{parkingBrake:"toggle"}}));
      }
      if (padInput?.selectNeutral) {
        if (manual?.()) shift(0);
        else selectAutomatic("N");
      } else if (padInput && padInput.down!==padInput.up) {
        if (manual?.()) shift(padInput.up ? "up" : "down");
        else selectAutomatic(padInput.up ? "D" : "R");
      }
      const { throttle, brake, steering } = touch.command();
      const reset = resetRequested;
      resetRequested = false;
      return { throttle, brake, steering, reset };
    },
    dispose() {
      unsubscribe();
      keys.clear();
      touch.keyboard(0,0,0);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      focus.dispose();
      document.removeEventListener("webglcontextlost",clear,true);
      releaseAway?.();
      touch.clear();
    },
  };
}
