import type { PerspectiveCamera } from "three";

// Projected extents of the fleet in the default 53° view, in viewport heights.
// The road horizon sits 0.26 above the target. Leave room above it for tools.
const halfWidth = .18;
const rear = .24;
const horizon = .26;

export function fitChase(camera: PerspectiveCamera, width: number, height: number, controlsTop: number) {
  const bottom = controlsTop - 5;
  if (width <= 0 || height <= 0 || bottom >= height * (.5 + rear)) {
    if (camera.view?.enabled) camera.clearViewOffset();
    return;
  }
  const scale = Math.max(.62, Math.min(1, (bottom - 42) / (height * (horizon + rear))));
  const rise = Math.max(0, Math.min(height * .26, height * (.5 + rear * scale) - bottom));
  // Shift the lens, leaving the orbit, zoom, and garage collision pose intact.
  camera.setViewOffset(width * scale, height * scale,
    (scale - 1) * width / 2, (scale - 1) * height / 2 + rise, width, height);
}

export function chaseFraming(camera: PerspectiveCamera, mount: HTMLElement) {
  let controls: HTMLElement | null = null;
  let dirty = false;
  const observer = new ResizeObserver(() => { dirty = true; });

  function clear() {
    observer.disconnect();
    controls = null;
    if (camera.view?.enabled) camera.clearViewOffset();
  }

  function update(active: boolean) {
    if (!active) {
      if (controls) clear();
      return;
    }
    if (!controls?.isConnected) {
      clear();
      controls = mount.parentElement?.querySelector<HTMLElement>(".road-actions") ?? null;
      if (!controls) return;
      observer.observe(mount);
      observer.observe(controls);
      controls.querySelectorAll(".signal-buttons,.pad-tools").forEach(e => observer.observe(e));
      dirty = true;
    }
    if (!dirty) return;
    dirty = false;

    const stage = mount.getBoundingClientRect();
    const middle = stage.left + stage.width / 2;
    const span = stage.height * halfWidth;
    let top = stage.height;
    if (controls.querySelector(".road-wheel")?.getBoundingClientRect().width) {
      // Wide landscape puts the horn and settings on opposite sides of a
      // transparent grid track. Only the buttons themselves obscure the car.
      for (const element of controls.querySelectorAll(".signal-buttons,.gear-buttons,.pad-tools button")) {
        const b = element.getBoundingClientRect();
        if (b.width && b.left < middle + span && b.right > middle - span)
          top = Math.min(top, b.top - stage.top);
      }
    }
    fitChase(camera, stage.width, stage.height, top);
  }
  return { update, dispose: clear };
}
