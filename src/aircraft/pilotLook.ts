import * as T from "three";

export type Glance = "forward" | "left" | "right" | "panel" | "rear";
const bearings = {forward: 0, left: Math.PI/2, right: -Math.PI/2, panel: -0.27, rear: Math.PI};

type EyePoint={
  position: [number,number,number];
  angles:(next:Glance)=>[number,number,number];
};
export function pilotLook(camera: T.PerspectiveCamera, canvas: HTMLCanvasElement, invalidate: () => void, eye?:EyePoint) {
  const pointers = new Map<number, T.Vector2>();
  const rotation = new T.Euler(0, 0, 0, "YXZ");
  const local = new T.Quaternion();
  let yaw = 0;
  let pitch = 0;
  let enabled = false;
  let preset: Glance | undefined;

  function zoom(fov: number) {
    preset = undefined;
    camera.fov = T.MathUtils.clamp(fov, 28, 103);
    camera.updateProjectionMatrix();
    invalidate();
  }

  function glance(next: Glance) {
    if (!enabled) return;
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

  function down(e: PointerEvent) {
    if (!enabled || e.button !== 0 || pointers.size >= 2) return;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, new T.Vector2(e.clientX, e.clientY));
  }
  function move(e: PointerEvent) {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    if (pointers.size === 2) {
      const [a, b] = pointers.values();
      const was = a.distanceTo(b);
      p.set(e.clientX, e.clientY);
      if (was > 5) zoom(camera.fov * was / Math.max(5, a.distanceTo(b)));
      return;
    }
    const scale = camera.fov / 72 * Math.PI / Math.min(canvas.clientWidth, canvas.clientHeight * 1.45);
    preset = undefined;
    yaw += (e.clientX - p.x) * scale;
    pitch = T.MathUtils.clamp(pitch + (e.clientY - p.y) * scale, -1.45, 1.35);
    p.set(e.clientX, e.clientY);
    invalidate();
  }
  function wheel(e: WheelEvent) {
    if (!enabled) return;
    e.preventDefault();
    zoom(camera.fov * Math.exp(T.MathUtils.clamp(e.deltaY * (e.deltaMode ? 0.03 : 0.001), -0.22, 0.22)));
  }
  function end(e: PointerEvent) { pointers.delete(e.pointerId); }
  function reset() { glance("forward"); }
  const events = new AbortController();
  const options = { signal: events.signal };
  canvas.addEventListener("pointerdown", down, options);
  canvas.addEventListener("pointermove", move, options);
  canvas.addEventListener("lostpointercapture", end, options);
  canvas.addEventListener("dblclick", reset, options);
  canvas.addEventListener("wheel", wheel, { ...options, passive: false });
  window.addEventListener("keydown", e => {
    if (enabled && e.code === "Home") {
      e.preventDefault();
      reset();
    }
  }, options);
  window.addEventListener("blur", () => pointers.clear(), options);

  return {
    glance,
    resize() { if (preset) glance(preset); },
    enable(active: boolean) {
      enabled = active;
      pointers.clear();
      reset();
    },
    update(aircraft: T.Matrix4) {
      // Pan in the pilot's frame, not around the world's vertical axis.
      const lean = (1 - Math.cos(yaw)) / 2;
      if(eye) camera.position.set(...eye.position);
      else camera.position.set(-0.035 + 0.235 * lean ** 4, 1.78 + lean * 0.055, 0.195 - lean * 0.18);
      camera.position.applyMatrix4(aircraft);
      local.setFromEuler(rotation.set(pitch, Math.PI / 2 + yaw, 0));
      camera.quaternion.setFromRotationMatrix(aircraft).multiply(local);
    },
    dispose() { events.abort(); },
  };
}
