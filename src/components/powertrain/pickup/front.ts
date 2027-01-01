import * as T from "three";
import { badge } from "./badges";
import { box, nose, sides } from "./parts";
import type { Body } from "./parts";

export const projectorCenters=[3.54,3.99];

export function fascia({ skin, detail, m }: Body) {
  // Negative X is the nose. All depth offsets measure outward from the hood.
  function trim(mat: T.Material, offset: number, y: number, z: number,
    depth: number, h: number, w: number, radius = 0.04) {
    return box(detail, mat, [nose - offset, y, z], [depth, h, w], radius);
  }
  box(skin, m.paint, [nose, -0.84, 0], [0.81, 1.37, 9.02], 0.21);
  trim(m.black, 0.05, -1.54, 0, 0.58, 0.44, 8.73, 0.14);
  trim(m.rubber, 0.41, -0.98, 0, 0.19, 0.7, 5.94, 0.095);
  trim(m.steel, 0.48, -1.32, 0, 0.07, 0.054, 5.37);
  trim(m.black, 0.1, 0.97, 0, 0.51, 2.64, 6.58, 0.21);
  trim(m.steel, 0.343, 0.98, 0, 0.06, 2.36, 6.23);
  trim(m.rubber, 0.37, 0.98, 0, 0.07, 2.27, 6.12);
  const vents = new T.InstancedMesh(new T.BoxGeometry(0.085, 0.195, 0.036), m.steel, 8 * 23);
  const matrix = new T.Matrix4();
  for (let i = 0; i < 8; i++) {
    const y = 0.018 + i * 0.275;
    trim(m.black, 0.418, y, 0, 0.13, 0.118, 6.1);
    trim(m.steel, 0.467, y + 0.048, 0, 0.045, 0.024, 6.09);
    for (let j = 0; j < 23; j++) {
      vents.setMatrixAt(i * 23 + j, matrix.makeRotationX(0.45)
        .setPosition(nose - 0.419, y + 0.132, -2.91 + 0.26 * j + 0.11 * (i % 2)));
    }
  }
  detail.add(vents);
  trim(m.rubber, 0.483, 1.04, 0, 0.066, 0.88, 3.29);
  badge(detail, "GMC", "front", [nose - 0.526, 1.04, 0], 3.08);
  for (const sign of sides) {
    const z = 3.78 * sign;
    trim(m.black, 0.045, 1.36, z, 0.49, 1.65, 1.47, 0.16);
    trim(m.black, 0.293, 1.38, z, 0.08, 1.41, 1.32);
    // Upper blade, outboard return and lower hook of the running light.
    trim(m.led, 0.35, 1.99, z, 0.084, 0.113, 1.27);
    trim(m.led, 0.35, 1.41, 4.36 * sign, 0.085, 1.25, 0.11);
    trim(m.led, 0.35, 0.82, 3.96 * sign, 0.085, 0.11, 0.91);
    const signal=sign>0 ? m.leftSignal:m.rightSignal;
    trim(signal, 0.348, 1.83, z, 0.073, 0.064, 0.98);
    for (const center of projectorCenters) {
      trim(m.steel, 0.342, 1.47, center * sign, 0.08, 0.37, 0.4);
      trim(m.projector, 0.385, 1.46, center * sign, 0.054, 0.168, 0.29);
    }
    trim(m.black, 0.42, -0.87, z, 0.16, 0.78, 0.93, 0.08);
    trim(m.fogLamp, 0.506, -0.87, z, 0.059, 0.124, 0.58);
    trim(m.steel, 0.51, -1.05, 2.32 * sign, 0.18, 0.17, 0.45, 0.082);
    box(detail, m.black, [nose + 0.45, 1.62, 4.49 * sign], [1.26, 0.89, 0.21], 0.092);
    box(detail, signal, [nose + 0.35, 1.74, 4.605 * sign], [0.64, 0.094, 0.037]);
    box(detail, m.black, [-6.31, 2.51, 3.47 * sign], [2.64, 0.11, 0.46], 0.052).rotation.z = 0.034;
    box(detail, m.steel, [-6.31, 2.57, 3.52 * sign], [2.24, 0.035, 0.09]).rotation.z = 0.034;
  }
}
