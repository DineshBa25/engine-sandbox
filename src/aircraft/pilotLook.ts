import { lookGestures } from "../controls/lookGestures";
import * as T from "three";

export type Glance = "forward" | "left" | "right" | "panel" | "pfd" | "pfdRight" | "nd" | "ndRight" | "dial" | "standby" | "yoke" | "yokeRight" | "levers" | "rear" | "seatback" | "reading";
const bearings = {forward: 0, left: Math.PI/2, right: -Math.PI/2, panel: -0.27, pfd: -0.27, pfdRight: .27, nd: -.225, ndRight: -.831, dial: -.72, standby: -.417, yoke: 0, yokeRight: 0, levers: -1.24, rear: Math.PI, seatback: 0, reading: 0};

type EyePoint={
  position: [number,number,number];
  select?:(x:number,y:number)=>boolean;
  hold?:(x:number,y:number)=>boolean;
  angles:(next:Glance)=>[number,number,number];
};
export function pilotLook(camera: T.PerspectiveCamera, canvas: HTMLCanvasElement, invalidate: () => void, eye?:EyePoint) {
  const rotation = new T.Euler(0, 0, 0, "YXZ");
  const local = new T.Quaternion();
  let yaw = 0;
  let pitch = 0;
  let enabled = false;
  let flightDeck = false;
  let dial = false,standby=false;
  let nose: EyePoint["position"] | undefined;
  let preset: Glance | undefined;

  function zoom(fov: number, minimum = standby ? 5 : dial ? 8 : flightDeck ? 16 : 28) {
    preset = undefined;
    camera.fov = T.MathUtils.clamp(fov, minimum, 103);
    camera.updateProjectionMatrix();
    invalidate();
  }

  function aim(next:Glance, azimuth:number, elevation:number, fov:number) {
    dial = next === "dial";
    standby = next === "standby";
    yaw = azimuth;
    pitch = elevation;
    if (flightDeck && next === "forward") {
      // Limit the horizontal field to 100° on wide decks. Leave enough
      // vertical room to see the approach even on the shortest screens.
      const half = Math.tan(T.MathUtils.degToRad(fov / 2));
      const fit = Math.tan(T.MathUtils.degToRad(50)) / camera.aspect;
      if (fit < half) {
        fov = Math.max(44, 2 * T.MathUtils.radToDeg(Math.atan(fit)));
        // The level horizon projects at tan(pitch) / tan(fov / 2).
        const scale = Math.tan(T.MathUtils.degToRad(fov / 2)) / half;
        pitch = Math.atan(Math.tan(elevation) * scale);
      }
    }
    zoom(fov, standby ? 5:dial ? 8:next==="pfd" || next==="pfdRight" || next==="nd" || next==="ndRight" ? 16:28);
    preset = next;
  }

  function glance(next: Glance) {
    if (!enabled) return;
    if (nose) return aim(next, bearings[next], -0.10, camera.aspect < 1 ? 76 : 66);
    if (eye) return aim(next, ...eye.angles(next));
    const pitches = { panel: -0.66, pfd: -0.66, pfdRight: -.66, nd: -.64, ndRight: -.476, dial: -.5, standby: -.56, yoke: -1, yokeRight: -1, levers: -1.12, forward: camera.aspect < 1 ? -0.31 : -0.225, seatback: 0, reading: 0, rear: -0.38, left: -0.09, right: -0.09 };
    // Keep the full panel in the horizontal field of view in portrait.
    const panelFov = T.MathUtils.radToDeg(2 * Math.atan(0.765 / camera.aspect));
    aim(next, bearings[next], pitches[next], next === "panel" ? Math.max(61, panelFov) : 72);
  }

  function reset() { glance("forward"); }
  const gestures = lookGestures(canvas,{
    select:eye?.select,hold:eye?.hold,steadyTap:()=>preset==="yoke" || preset==="yokeRight" || preset==="standby" || preset==="seatback" || preset==="reading",
    active:()=>enabled, field:()=>camera.fov, zoom, reset,
    pan(dx,dy) {
      const scale = camera.fov / 72 * Math.PI / Math.max(1,Math.min(canvas.clientWidth, canvas.clientHeight * 1.45));
      if(!dx && !dy)return;
      preset = undefined;
      yaw += dx * scale;
      pitch = T.MathUtils.clamp(pitch + dy * scale, -1.45, 1.35);
      invalidate();
    },
  });
  function key(e:KeyboardEvent) {
    if (enabled && e.code === "Home" && !(e.target instanceof HTMLInputElement)) {
      e.preventDefault();
      reset();
    }
  }
  window.addEventListener("keydown",key);

  return {
    glance,
    preset:()=>preset,
    toggleDial:()=>glance(dial ? "panel":"dial"),
    // Remains accurate after dragging, using Home or zooming a preset.
    // Blend rather than jump when the pilot pans away from the windscreen.
    forwardWeight:()=>1-T.MathUtils.smoothstep(Math.max(Math.abs(pitch),Math.abs(yaw)*.55),.22,.46),
    forwardView:()=>Math.abs(yaw)<.8 && pitch>-.43,
    resize() { if (preset) glance(preset); },
    enable(active: boolean, noseMount?: EyePoint["position"], inFlightCockpit=false) {
      enabled = active;
      flightDeck = inFlightCockpit;
      nose = noseMount;
      gestures.clear();
      reset();
    },
    update(aircraft: T.Matrix4) {
      // Pan in the pilot's frame, not around the world's vertical axis.
      const lean = (1 - Math.cos(yaw)) / 2;
      if(nose) camera.position.set(...nose);
      else if(eye) camera.position.set(...eye.position);
      else camera.position.set(-0.035 + 0.235 * lean ** 4, 1.78 + lean * 0.055, 0.195 - lean * 0.18);
      camera.position.applyMatrix4(aircraft);
      local.setFromEuler(rotation.set(pitch, Math.PI / 2 + yaw, 0));
      camera.quaternion.setFromRotationMatrix(aircraft).multiply(local);
    },
    dispose() { gestures.dispose(); window.removeEventListener("keydown",key); },
  };
}
