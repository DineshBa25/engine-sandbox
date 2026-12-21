import * as T from "three";
import { cylinders, cylinderPose, shaftY } from "./engineCycle";
import type { Point } from "./geometry";

const anchors = [
  { name: "Prop flange", point: [-1.929, 1.32, 0] },
  { name: "Magneto", point: [-1.17, 1.29, 0.31] },
  { name: "Ignition lead", point: [-1.703, 1.438, -0.332] },
  { name: "Oil filter", point: [-1.17, 1.53, 0.08] },
  { name: "Piston", shell: "Cooling fins", point: [-1.621, shaftY + 0.08, 0.22] },
  { name: "Crankshaft", shell: "Crankcase", point: [-1.558, shaftY + 0.04, 0] },
] satisfies {name: string; shell?: string; point: Point}[];

export const engineLabels = (cutaway: boolean) => anchors.map(a => cutaway ? a.name : a.shell ?? a.name);
const p = new T.Vector3();

// Project after OrbitControls has updated the camera. Route callouts into two
// gutters and separate the rows so they remain legible from either bank.
export function projectLabels(layer: HTMLDivElement, camera: T.Camera, angle: number, cutaway: boolean) {
  const { clientWidth: w, clientHeight: h } = layer;
  if (!w || !h) return;
  const compact = w < 600;
  const points = anchors.map(({ point }, index) => {
    p.set(...point);
    if (!cutaway && index >= 4) p.y += 0.1;
    p.project(camera);
    // Route from the mean piston position, so it never swaps labels as it travels.
    const orderX = p.x, orderY = p.y;
    if (index === 4 && cutaway) p.set(point[0], point[1], cylinderPose(angle, 2).pistonZ).project(camera);
    return { index, orderX, orderY, x: (1 + p.x) * w / 2, y: (1 - p.y) * h / 2, depth: p.z };
  }).sort((a, b) => a.orderX - b.orderX);
  for (const right of [false, true]) {
    const rows = (right ? points.slice(3) : points.slice(0,3)).sort((a, b) => b.orderY - a.orderY);
    const reach = Math.min(w * 0.43, (compact ? 0.47 : 0.34) * h);
    const gutter = Math.min(w / 2 - (compact ? 84 : 112), reach);
    const end = w / 2 + (right ? gutter : -gutter);
    const span = Math.min(h * 0.22, Math.max(26, h / 2 - (w <= 820 ? 142 : 118)));
    rows.forEach(({ index, x, y, depth }, i) => {
      const tag = layer.children[index] as HTMLElement;
      if (!tag) return;
      const row = h * 0.49 + (i - 1) * span;
      tag.hidden = Math.abs(depth) > 1 || x < 0 || x > w || y < 0 || y > h;
      tag.style.left = end + "px";
      tag.style.top = row + "px";
      tag.classList.toggle("right", right);
      const leader = tag.firstElementChild as HTMLElement;
      leader.style.width = Math.hypot(x-end, y-row) + "px";
      leader.style.transform = "rotate(" + Math.atan2(y-row, x-end) + "rad)";
    });
  }
  for (const { number, x, side } of cylinders) {
    const badge = layer.children[anchors.length + number - 1] as HTMLElement;
    if (!badge) continue;
    p.set(x, shaftY + 0.05, side * 0.555).project(camera);
    badge.hidden = Math.abs(p.z) > 1;
    badge.style.left = (1 + p.x) * w / 2 + "px";
    badge.style.top = (1 - p.y) * h / 2 + "px";
  }
}
