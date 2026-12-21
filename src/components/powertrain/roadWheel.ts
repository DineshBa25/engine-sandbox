import * as T from "three";
import { cylinderAlongZ } from "./geometry";
import { vehicleLayout } from "./layout";
import { box } from "./pickup/parts";

export function createRoadWheel(
  side: number,
  tire: T.Material,
  alloy: T.Material,
  brake: T.Material,
  hub: T.Material,
  caliperMaterial: T.Material,
) {
  const { tireSectionHalfWidth: half, rollingRadius: radius } = vehicleLayout;
  const wheel = new T.Group();
  const disc = (r: number, depth: number, z: number, material: T.Material) => {
    const mesh = cylinderAlongZ(r, depth, material, 56);
    mesh.position.z = side * z;
    wheel.add(mesh);
    return mesh;
  };
  const ring = (r: number, depth: number, z: number, material: T.Material) => {
    const mesh = new T.Mesh(new T.TorusGeometry(r, depth, 8, 72), material);
    mesh.position.z = side * z;
    wheel.add(mesh);
  };

  // Lathe the bead, casing and shoulders. The tread crowns end at the same
  // rolling radius used to translate the truck, regardless of tread count.
  const profile = [[1.22, 0.55], [1.34, 0.63], [1.62, half], [1.83, half - 0.01],
    [1.99, 0.6], [radius - 0.055, 0.52], [radius - 0.039, 0.44]];
  const section = [...profile.map(([r, z]) => new T.Vector2(r, -z)),
    ...profile.slice().reverse().map(([r, z]) => new T.Vector2(r, z))];
  const rubber = new T.LatheGeometry(section, 80);
  rubber.rotateX(Math.PI / 2);
  wheel.add(new T.Mesh(rubber, tire));
  for (const face of [-1, 1]) {
    ring(1.44, 0.023, face * 0.645, tire);
    ring(1.82, 0.022, face * 0.662, tire);
  }
  const steps = 72;
  const tread = new T.InstancedMesh(new T.BoxGeometry(0.066, 0.16, 0.23), tire, steps * 4);
  const block = new T.Object3D();
  for (let i = 0; i < steps; i++) {
    for (let row = 0; row < 4; row++) {
      const angle = (i + 0.3 * (row % 2)) * 2 * Math.PI / steps;
      block.rotation.set(row < 2 ? -0.22 : 0.22, 0, angle, "ZYX");
      block.position.set((radius - 0.035) * Math.cos(angle),
        (radius - 0.035) * Math.sin(angle), (row - 1.5) * 0.267);
      block.updateMatrix();
      tread.setMatrixAt(i * 4 + row, block.matrix);
    }
  }
  wheel.add(tread);

  const barrel = new T.CylinderGeometry(1.25, 1.25, 1.18, 64, 1, true);
  barrel.rotateX(Math.PI / 2);
  wheel.add(new T.Mesh(barrel, alloy));
  ring(1.266, 0.08, 0.611, alloy);
  ring(1.305, 0.018, 0.676, brake);
  ring(1.185, 0.037, 0.575, alloy);
  disc(0.94, 0.11, -0.01, brake);
  disc(0.41, 0.42, 0.21, hub);
  disc(0.43, 0.21, 0.46, alloy);
  disc(0.206, 0.068, 0.59, hub);
  ring(0.194, 0.013, 0.621, brake);
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    const lug = disc(0.052, 0.094, 0.58, brake);
    lug.position.set(0.302 * Math.cos(a), 0.302 * Math.sin(a), side * 0.58);
    for (const split of [-1, 1]) {
      const spoke = box(wheel, alloy, [0.785 * Math.cos(a + split * 0.18),
        0.785 * Math.sin(a + split * 0.18), side * 0.534], [0.996, 0.174, 0.212], 0.044);
      spoke.rotation.set(0, -0.095 * side, a + split * 0.32, "ZYX");
    }
  }
  const caliper = new T.Group();
  box(caliper, caliperMaterial, [0.816, 0.07, side * 0.112], [0.354, 0.78, 0.376], 0.155).rotation.z = -0.14;
  return { wheel, caliper };
}
