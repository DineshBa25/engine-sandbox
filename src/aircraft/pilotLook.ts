import { lookGestures } from "../controls/lookGestures";
import * as T from "three";

export type Glance = "forward" | "left" | "right" | "panel" | "rear";
const bearings = {forward: 0, left: Math.PI/2, right: -Math.PI/2, panel: -0.27, rear: Math.PI};

type EyePoint={
  position: [number,number,number];
  angles:(next:Glance)=>[number,number,number];
};
export function pilotLook(camera: T.PerspectiveCamera, canvas: HTMLCanvasElement, invalidate: () => void, eye?:EyePoint) {
  const rotation = new T.Euler(0, 0, 0, "YXZ");
  const local = new T.Quaternion();
  let yaw = 0;
  let pitch = 0;
  let enabled = false;
  let nose: EyePoint["position"] | undefined;
  let preset: Glance | undefined;

  function zoom(fov: number) {
    preset = undefined;
    camera.fov = T.MathUtils.clamp(fov, 28, 103);
    camera.updateProjectionMatrix();
    invalidate();
  }

  function glance(next: Glance) {
    if (!enabled) return;
    if (nose) {
      // A slight depression keeps the level horizon above mid-screen.
      yaw = bearings[next];
      pitch = -0.10;
      zoom(camera.aspect < 1 ? 76 : 66);
      preset = next;
      return;
    }
    if(eye){
      const [az,el,fov]=eye.angles(next);
      yaw=az;
      pitch=el;
      zoom(fov);
      preset=next;
      return;
    }
    yaw = bearings[next];
    const pitches = { panel: -0.66, forward: camera.aspect < 1 ? -0.31 : -0.225, rear: -0.38, left: -0.09, right: -0.09 };
    pitch = pitches[next];
    // Keep the full panel in the horizontal field of view in portrait.
    const panelFov = T.MathUtils.radToDeg(2 * Math.atan(0.765 / camera.aspect));
    zoom(next === "panel" ? Math.max(61, panelFov) : 72);
    preset = next;
  }

  function reset() { glance("forward"); }
  const gestures = lookGestures(canvas,{
    active:()=>enabled, field:()=>camera.fov, zoom, reset,
    pan(dx,dy) {
      const scale = camera.fov / 72 * Math.PI / Math.max(1,Math.min(canvas.clientWidth, canvas.clientHeight * 1.45));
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
    resize() { if (preset) glance(preset); },
    enable(active: boolean, noseMount?: EyePoint["position"]) {
      enabled = active;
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
