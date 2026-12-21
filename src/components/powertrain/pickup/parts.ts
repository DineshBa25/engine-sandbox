import * as T from "three";
import { vehicleLayout } from "../layout";
import { lampFinishes } from "../roadLights";

export { box, line, samples, surface, type Point } from "../bodyGeometry";
export const { frontAxleX: front, rearAxleX: rear, wheelCenterY: axleY } = vehicleLayout;
export const nose = front - 3.98;
export const tail = rear + 5.22;
export const cabEnd = rear - 4.34;
export const bedStart = cabEnd + 0.12;
export const sill = -1.78;
export const belt = 2.53;
export const sides = [-1, 1];

export function materials() {
  const finish = (color: number, metalness = 0, roughness = 0.48) =>
    new T.MeshStandardMaterial({ color, metalness, roughness, side: T.DoubleSide });
  const paint = new T.MeshPhysicalMaterial({
    color: 0xb40510, metalness: 0.54, roughness: 0.25, clearcoat: 0.82,
    clearcoatRoughness: 0.17, side: T.DoubleSide,
  });
  const tailLamp = finish(0x920512, 0.18, 0.22);
  tailLamp.emissive.setHex(0xff0610);
  const glass = finish(0x142530, 0.31, 0.19);
  glass.envMapIntensity = 0.46;
  glass.transparent = true;
  glass.opacity = 0.49;
  glass.depthWrite = false;
  return {
    paint, tailLamp, glass,
    black: finish(0x0f1115, 0.4, 0.25), lining: finish(0x16181b),
    rubber: finish(0x08090b), steel: finish(0x505761, 0.72, 0.26),
    chrome: finish(0xcad2db, 0.83, 0.2), ruby: finish(0x6f030c, 0.25, 0.19),
    led: new T.MeshBasicMaterial({ color: 0xe2f6ff }),
    ...lampFinishes(),
  };
}

export type Finishes = ReturnType<typeof materials>;
export type Body = { skin: T.Group; detail: T.Group; m: Finishes };
