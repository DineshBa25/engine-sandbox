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
  touch: Set<string>;
};

function isEditableTarget(target: EventTarget | null) {
  return target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement ||
    target instanceof HTMLElement && target.isContentEditable;
}

/** Keyboard input is kept independent of the simulation so it can later be
 * replaced by controller input without changing the vehicle rig. */
export function createDriveControls({ isEnabled, touch, manual }: DriveControlsOptions) {
  const keys = new Set<string>();
  let resetRequested = false;

  const onKeyDown = (event: KeyboardEvent) => {
    if (!isEnabled() || event.metaKey || event.ctrlKey || event.altKey || isEditableTarget(event.target)) return;
    const key = event.key.toLowerCase();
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
  const onBlur = () => {
    keys.clear();
    touch.clear();
    resetRequested=false;
    if(manual?.()) shift("release");
  };
  const pressed=(key:string)=>keys.has(key) || touch.has(key);

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onBlur);

  return {
    clear:onBlur,
    read(): DriveInput {
      const fine=pressed("shift");
      const brake = pressed("s") || pressed("arrowdown") ? fine ? 32:100 : 0;
      // Braking always wins over throttle. This prevents W + S from sending
      // conflicting commands into the engine model.
      const throttle = brake > 0 ? 0 : pressed("w") || pressed("arrowup") ? fine ? 30:100 : 0;
      const steering = (Number(pressed("d") || pressed("arrowright")) -
        Number(pressed("a") || pressed("arrowleft")))*(fine ? .5:1);
      const reset = resetRequested;
      resetRequested = false;
      return { throttle, brake, steering, reset };
    },
    dispose() {
      keys.clear();
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    },
  };
}
