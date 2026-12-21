import { Vector3, type Camera, type Object3D } from "three";

export type ComponentAnnotation = {
  anchor: Object3D;
  element: HTMLDivElement;
  offset: Vector3;
};

const projected = new Vector3();

// Keep labels attached to their part. Show finer detail as zoom creates room;
// the hovered item always takes priority over its neighbors.
export function positionLabels(
  annotations: ComponentAnnotation[],
  camera: Camera,
  stage: HTMLElement,
  show: boolean,
  hovered: ComponentAnnotation | null,
) {
  if (!show && !hovered) {
    for (const {element} of annotations) element.classList.remove("visible");
    return;
  }
  const width = stage.clientWidth;
  const height = stage.clientHeight;
  const placed: { x: number; y: number; half: number }[] = [];

  function place({ anchor, element, offset }: ComponentAnnotation) {
    for(let node:Object3D|null=anchor;node;node=node.parent) if(!node.visible) return false;
    anchor.getWorldPosition(projected).add(offset).project(camera);
    const x = (projected.x + 1) * width / 2;
    const y = (1 - projected.y) * height / 2;
    const half = 10 + (element.textContent?.length ?? 0) * 3.2;
    if (Math.abs(projected.z) > 1 || x < half || x > width - half || y < 36 || y > height - 55) return false;
    for (const rise of [14, 44, 74]) {
      const top = y - rise;
      if (top < 36 || placed.some(p => Math.abs(p.x - x) < p.half + half && Math.abs(p.y - top) < 26)) continue;
      placed.push({ x, y: top, half });
      element.style.left = x + "px";
      element.style.top = top + "px";
      element.style.setProperty("--leader", rise + "px");
      return true;
    }
    return false;
  }

  if (hovered) hovered.element.classList.toggle("visible", place(hovered));
  for (const annotation of annotations) {
    if (annotation === hovered) continue;
    annotation.element.classList.toggle("visible", show && place(annotation));
  }
}
