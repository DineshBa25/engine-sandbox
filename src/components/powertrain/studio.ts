import * as T from "three";
import { studioGrid } from "../studioGrid";
import { studioEnvironment } from "../studioEnvironment";
import { bodies } from "../../city/fleet/specs";
import type { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { integraLayout, vehicleLayout, unitsPerMetre as scale, type RoadLayout } from "./layout";
import { nose, tail } from "./pickup/parts";
import { isPanelView, panelViews } from "./integra/inspection";

export const viewpoints = {
  "Overview": [-0.82, 0.274, 1],
  "Front": [-1, 0.092, 0],
  "Side": [0, 0.085, 1],
  "Rear": [0.93, 0.52, 1],
} as const;

export type Viewpoint = keyof typeof viewpoints | "Engine" | keyof typeof panelViews;

export function frameVehicle(camera: T.PerspectiveCamera, orbit: OrbitControls, rig: T.Group, view: Viewpoint, layout: RoadLayout = vehicleLayout, v8=false) {
  const size = layout.dimensions;
  const compact = layout === integraLayout || !!size;
  camera.fov = 29;
  camera.updateProjectionMatrix();
  if (isPanelView(view)) {
    panelViews[view](camera,orbit.target,scale,layout.wheelCenterY-layout.rollingRadius);
    // The studio overlays instruments below the car, unlike the garage
    // whose controls have their own row outside the canvas.
    if(view==="Hatch" && camera.aspect>1) {
      camera.position.sub(orbit.target).multiplyScalar(1.15);
      orbit.target.y-=.124*scale;
      camera.position.add(orbit.target);
    }
    orbit.maxDistance=Math.max(92,orbit.target.distanceTo(camera.position)*1.5);
    orbit.update();
    return;
  }
  if (view === "Engine") {
    const distance = size ? Math.max(13,14/camera.aspect) : compact
      ? Math.max(6.9,8.2/camera.aspect)
      : Math.max(11.3,13.2/camera.aspect);
    if (size) {
      const rearEngine=size===bodies.carrera;
      orbit.target.set(rearEngine ? layout.rearAxleX+.36*scale:layout.frontAxleX,layout.wheelCenterY+.46,0);
      camera.position.set(rearEngine ? .62:-.72,.77,1);
    } else if (compact) {
      // The transverse block opens toward the firewall. Look along the
      // axis of the car, above the axle and below the cam carrier.
      orbit.target.set(-7.51, -.86, 1.01);
      camera.position.set(1,.18,-.21);
    } else {
      // View the longitudinal block from behind the near front wheel.
      orbit.target.set(-4.87,v8 ? -.06:.24,0);
      if(v8)camera.position.set(-.79,.61,1);
      else camera.position.set(.47,.24,1);
    }
    orbit.target.applyQuaternion(rig.quaternion).add(rig.position);
    camera.position.normalize().applyQuaternion(rig.quaternion).multiplyScalar(distance).add(orbit.target);
    orbit.maxDistance = Math.max(92, distance*1.5);
    orbit.update();
    return;
  }
  const direction = new T.Vector3(...viewpoints[view]);
  if (compact && view === "Rear") direction.set(1.09,.28,1);
  if (compact && view === "Overview") direction.set(-.96,.225,1);
  direction.normalize();
  const right = new T.Vector3().crossVectors(camera.up, direction).normalize();
  const up = new T.Vector3().crossVectors(direction, right);
  const tangent = Math.tan(T.MathUtils.degToRad(camera.fov / 2));
  // Bias the orbit pivot toward the nearer end to compensate for perspective.
  const center = (compact ? 0 : (nose + tail) / 2) + direction.x * direction.z * Math.min(camera.aspect * 2.5, compact ? 2.8 : 3.7);
  const targetY = size ? driveHeight(layout) : compact ? -.86 : camera.aspect > 1 ? -0.53 : 0.38;
  const halfWidth = size ? (size.width/2+.10)*scale : 4.8;
  let distance = 0;
  // Fit the projected silhouette, including the nearer bumper in perspective.
  const bounds = size ? [[-size.length*scale/2,size.length*scale/2,size.height*scale+layout.wheelCenterY-layout.rollingRadius]] : compact
    ? [[-11.1, -4, 1], [-4, 6, 3.22], [6, 11.1, 1.55]]
    : [[nose - 0.6, -1.4, 3], [-1.4, 7.2, 5.6], [7.2, tail + 0.6, 2.6]];
  for (const [start, end, top] of bounds) {
    for (const x of [start, end]) for (const y of [-3.4, top]) for (const z of [-halfWidth, halfWidth]) {
      const p = new T.Vector3(x - center, y - targetY, z);
      const horizontal = Math.abs(p.dot(right)) / (camera.aspect * 0.9);
      const vertical = Math.abs(p.dot(up)) / (p.dot(up) > 0 ? 0.76 : compact ? .67 : .61);
      distance = Math.max(distance, p.dot(direction) + Math.max(horizontal, vertical) / tangent);
    }
  }
  orbit.maxDistance = Math.max(92, distance * 1.6);
  orbit.target.set(center, targetY, 0).applyQuaternion(rig.quaternion).add(rig.position);
  camera.position.copy(direction).applyQuaternion(rig.quaternion).multiplyScalar(distance).add(orbit.target);
  orbit.update();
}

export function driveHeight(layout: RoadLayout) {
  if (layout.dimensions) return layout.wheelCenterY-layout.rollingRadius + layout.dimensions.height*.53*scale;
  return layout === integraLayout ? .35 : 1.32;
}

export function frameDrive(camera: T.PerspectiveCamera, orbit: OrbitControls, rig: T.Group, layout: RoadLayout = vehicleLayout) {
  camera.fov = 53;
  camera.updateProjectionMatrix();
  const factor = layout.dimensions ? Math.max(.76,layout.dimensions.length/5.7) : layout === integraLayout ? .83 : 1;
  const distance = Math.max(49, 17 + 25 / camera.aspect) * factor;
  orbit.maxDistance = Math.max(92, distance * 1.6);
  orbit.target.set(layout.chassisFrameCenterX, driveHeight(layout), 0).applyQuaternion(rig.quaternion).add(rig.position);
  camera.position.set(1, 0.26, 0.09).normalize().multiplyScalar(distance)
    .applyQuaternion(rig.quaternion).add(orbit.target);
  orbit.update();
}

export function studio(scene: T.Scene, renderer: T.WebGLRenderer, rig: T.Group, layout: RoadLayout = vehicleLayout) {
  const environment = studioEnvironment(scene,renderer);

  const ambient = new T.HemisphereLight(0xe9f0ff, 0x766e68, 1.28);
  const key = new T.DirectionalLight(0xfff7ed, 2.8);
  key.position.set(-6, 9, 5);
  const rim = new T.DirectionalLight(0xddeaff, 3.5);
  rim.position.set(5, 4, -6);
  const lights = new T.Group();
  lights.add(ambient, key, rim);
  scene.add(lights);

  const floor = new T.Group();
  rig.add(floor);
  floor.position.y = layout.wheelCenterY - layout.rollingRadius;
  const length = layout.dimensions ? layout.dimensions.length * scale : layout === integraLayout ? 22 : 28;
  floor.add(studioGrid(length * 3.5, layout.chassisFrameCenterX));
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  const blur = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  blur.addColorStop(0, "#000");
  blur.addColorStop(0.48, "#000b");
  blur.addColorStop(0.85, "#0002");
  blur.addColorStop(1, "#0000");
  ctx.fillStyle = blur;
  ctx.fillRect(0, 0, 256, 256);
  const shade = new T.CanvasTexture(canvas);
  const shadow = (x: number, z: number, length: number, width: number, opacity: number) => {
    const mesh = new T.Mesh(new T.PlaneGeometry(length, width),
      new T.MeshBasicMaterial({ map: shade, transparent: true, opacity, depthWrite: false }));
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0, z);
    floor.add(mesh);
  };
  shadow(layout.chassisFrameCenterX, 0, layout.dimensions ? layout.dimensions.length*scale*1.36 : layout === integraLayout ? 31 : 37, 15, 0.85);
  for (const x of [layout.frontAxleX, layout.rearAxleX]) {
    shadow(x, 0, 14, 14, 0.65);
    for (const z of [-layout.wheelCenterZ, layout.wheelCenterZ]) {
      shadow(x, z, 5.1, 3.5, 0.95);
      shadow(x, z, 2.4, 2.1, 1);
    }
  }
  return {
    setVisible(show: boolean) {
      lights.visible = floor.visible = show;
      scene.environmentIntensity = show ? 0.84 : 0.34;
      scene.background = show ? null : new T.Color("#8b9fac");
      renderer.toneMapping = T.NeutralToneMapping;
      renderer.toneMappingExposure = show ? 0.83 : 0.95;
    },
    dispose() {
      environment.dispose();
      shade.dispose();
    },
  };
}
