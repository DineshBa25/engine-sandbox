import * as T from "three";
import { mesh, type Point, paint, type Shapes } from "./geometry";
import { crankRadius, cylinderPose, cylinders, rodLength, shaftY, strokes } from "./engineCycle";

// The fin stack is a single turned profile. Leave its upper half open in
// section view instead of looking through multiple layers of translucent metal.
function barrel(open: boolean) {
  const section = [new T.Vector2(0.086, 0.14), new T.Vector2(0.099, 0.14)];
  for (let i = 0; i < 19; i++) {
    const z = 0.146 + i * 0.012;
    const r = i < 14 ? 0.105 : 0.115;
    section.push(new T.Vector2(0.094, z), new T.Vector2(r, z),
      new T.Vector2(r, z + 0.004), new T.Vector2(0.094, z + 0.004));
  }
  section.push(new T.Vector2(0.094, 0.37), new T.Vector2(0.086, 0.37), section[0]);
  const geometry = new T.LatheGeometry(section, open ? 28 : 56, -Math.PI / 2, open ? Math.PI : 2 * Math.PI);
  geometry.rotateX(Math.PI / 2);
  return geometry;
}

function spring() {
  const points = Array.from({ length: 90 }, (_, i) => new T.Vector3(
    0.015 * Math.cos(i * 0.44), 0.015 * Math.sin(i * 0.44), 0.063 * i / 89
  ));
  return new T.TubeGeometry(new T.CatmullRomCurve3(points), 90, 0.0025, 6, false);
}

export function createCylinders(engine: T.Group, casing: T.Group, section: T.Group, shapes: Shapes) {
  const { box, rod } = shapes;
  const steel = paint("#d4ddeb", 0.61, 0.26);
  const iron = paint("#465269", 0.64, 0.38);
  const dark = paint("#121d2e", 0.46, 0.32);
  const brass = paint("#d5904b", 0.52, 0.33);
  const red = paint("#b92c2c", 0.3, 0.28);
  const surfaces = [barrel(false), barrel(true)];
  const coil = spring();
  const axis = new T.Vector3(0, 1, 0);
  const delta = new T.Vector3();

  return cylinders.map(({ number, side, x }) => {
    const z = (d: number): Point => [x, shaftY, side * d];
    for (const [i, parent] of [casing, section].entries()) {
      mesh(parent, surfaces[i], steel, z(0)).rotation.y = side < 0 ? Math.PI : 0;
    }
    rod(casing, iron, z(0.36), z(0.442), 0.11);
    rod(casing, dark, z(0.435), z(0.449), 0.111);
    box(casing, red, z(0.464), [0.194, 0.193, 0.057], 0.026);
    for (let i = -2; i <= 2; i++) {
      box(casing, red, [x + 0.026 * i, shaftY, side * 0.494], [0.01, 0.126, 0.007], 0.003);
    }
    for (const dx of [-0.072, 0.072]) {
      for (const dy of [-0.069, 0.069]) {
        rod(casing, steel, [x + dx, shaftY + dy, 0.49 * side], [x + dx, shaftY + dy, 0.5 * side], 0.01);
      }
      rod(engine, steel, [x + dx, shaftY - 0.083, 0.094 * side], [x + dx, shaftY - 0.083, 0.4 * side], 0.01);
    }
    rod(section, iron, z(0.368), z(0.388), 0.108);
    box(section, red, [x, shaftY - 0.072, 0.432 * side], [0.19, 0.043, 0.113], 0.014);
    const valves = [-1, 1].map(sign => {
      const seat = new T.Group();
      section.add(seat);
      seat.position.set(x + sign * 0.042, shaftY, 0.368 * side);
      if (side < 0) seat.rotation.y = Math.PI;
      const valve = new T.Group();
      seat.add(valve);
      rod(valve, sign < 0 ? steel : brass, [0,0,-0.008], [0,0,0], 0.033);
      rod(valve, steel, [0,0,-0.005], [0,0,0.095], 0.006);
      rod(valve, dark, [0,0,0.083], [0,0,0.092], 0.022);
      const spring = mesh(seat, coil, steel, [0,0,0.02]);
      return (lift: number) => {
        valve.position.z = -lift;
        spring.scale.z = (0.063 - lift) / 0.063;
      };
    });
    const piston = new T.Group();
    section.add(piston);
    rod(piston, steel, [0,0,-0.043], [0,0,0.043], 0.084);
    for (const d of [0.012, 0.023, 0.033]) {
      rod(piston, dark, [0,0,side*d], [0,0,side*(d+0.004)], 0.085);
    }
    rod(piston, iron, [0,-0.085,0], [0,0.085,0], 0.017);
    rod(piston, brass, [0,-0.086,0], [0,0.086,0], 0.009);

    const crank = new T.Group();
    crank.position.set(...z(0));
    section.add(crank);
    const pin = side * crankRadius;
    rod(crank, steel, [-0.031,0,pin], [0.031,0,pin], 0.031);
    for (const sign of [-1, 1]) {
      const a = sign * 0.033;
      box(crank, iron, [a,0,0], [0.022,0.078,0.182], 0.01);
      rod(crank, dark, [a - 0.012,0,-pin], [a + 0.012,0,-pin], 0.049);
      rod(crank, steel, [a,0,0], [0.064 * sign,0,0], 0.039);
    }
    const link = new T.Group();
    section.add(link);
    box(link, brass, [0,0,0], [0.036,rodLength,0.035], 0.008);
    for (const dz of [-0.017, 0.017]) box(link, brass, [0,0,dz], [0.043,0.186,0.008], 0.003);
    rod(link, brass, [-0.022,-rodLength/2,0], [0.022,-rodLength/2,0], 0.043);

    const gas = new T.MeshBasicMaterial({ transparent: true, depthWrite: false });
    const charge = mesh(section, new T.CylinderGeometry(0.081, 0.081, 1, 32), gas);
    charge.rotation.x = Math.PI / 2;
    const spark = mesh(section, new T.SphereGeometry(0.016, 12, 10),
      new T.MeshBasicMaterial({ color: "#fff8bb" }), [x, shaftY + 0.045, 0.345 * side]);

    return (angle: number, firing: boolean) => {
      const pose = cylinderPose(angle, number);
      const { rise, throwZ, pistonZ, phase, stroke } = pose;
      crank.rotation.x = -phase;
      piston.position.set(x, shaftY, pistonZ);
      delta.set(0, -rise, pistonZ - throwZ);
      link.position.copy(piston.position).addScaledVector(delta, -0.5);
      link.quaternion.setFromUnitVectors(axis, delta.normalize());
      valves[0](pose.intake);
      valves[1](pose.exhaust);
      const crown = Math.abs(pistonZ) + 0.043;
      charge.scale.y = 0.358 - crown;
      charge.position.set(x, shaftY, side * (crown + charge.scale.y / 2));
      gas.color.set(strokes[stroke].color);
      gas.opacity = firing ? (stroke === 0 ? 0.84 - 0.12 * phase : 0.47) : 0.1;
      spark.visible = firing && phase < 0.36;
    };
  });
}
