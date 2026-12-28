import * as T from "three";
import { loft, mesh, paint, type Point, type Shapes } from "./geometry";
import { createCylinders } from "./cylinders";
import { addEngineFlow } from "./engineFlow";
import { cylinders, shaftY, type EngineDisplay } from "./engineCycle";
import type { Flight } from "./flight";

export function createPowerplant(plane: T.Group, cowling: T.Group, model: T.Group | undefined, shapes: Shapes) {
  const { box, oval, rod } = shapes;
  const graphite = paint("#141c27", 0.36);
  const steel = paint("#9da9b4", 0.64, 0.24);
  const white = paint("#f6f6f6");
  const red = paint("#cb2030");
  for (const side of [-1, 1]) {
    oval(cowling, graphite, [-1.964, 1.267, 0.279 * side], [0.048, 0.081, 0.134]);
    for (let i = -1; i <= 1; i++) {
      rod(cowling, steel, [-2.009, 1.27 + i * 0.027, 0.21 * side], [-1.996, 1.27 + i * 0.027, 0.365 * side], 0.004);
    }
  }
  oval(cowling, graphite, [-1.96, 1.04, 0], [0.042, 0.066, 0.11]);
  rod(plane, steel, [-2.06, shaftY, 0], [-1.96, shaftY, 0], 0.046);
  const prop = new T.Group();
  prop.position.set(-2.045, shaftY, 0);
  plane.add(prop);
  oval(plane, steel, [-2.09, shaftY, 0], [0.142, 0.157, 0.157]);
  rod(plane, graphite, [-2.012, shaftY, 0], [-1.986, shaftY, 0], 0.158);
  const blades = new T.Group();
  prop.add(blades);
  for (const sign of [-1, 1]) {
    const ribs = [
      [0.08, 0.03, 0.6], [0.23, 0.054, 0.5], [0.48, 0.064, 0.4],
      [0.78, 0.057, 0.32], [0.845, 0.055, 0.3], [0.87, 0.05, 0.3],
      [0.935, 0.04, 0.28], [0.955, 0.001, 0.28],
    ].map(([r, chord, twist]) => Array.from({ length: 17 }, (_, i): Point => {
      const z = chord * Math.cos(i * Math.PI / 8);
      return [0.012 * Math.sin(i * Math.PI / 8) + z * twist, r * sign, z * sign];
    }));
    mesh(blades, loft(ribs.slice(0, 4)), graphite);
    mesh(blades, loft(ribs.slice(3, 5)), white);
    mesh(blades, loft(ribs.slice(4, 6)), graphite);
    mesh(blades, loft(ribs.slice(5)), red);
  }
  // These exhaust tips remain visible under a closed cowling. The
  // parked companion needs them and the real blades, but never spins
  // up, opens its cowling or displays the internal flow paths.
  const exhaust=paint("#9da9b4",.64);
  const outlet=paint("#151c23",.42);
  for(const side of [-1,1]) {
    rod(cowling, exhaust, [-1.14,0.768,side*0.15],[-1.02,0.61,side*0.15],0.039);
    rod(cowling, outlet, [-1.02,0.61,side*0.15],[-1.017,0.606,side*0.15],0.031);
  }
  function turn(s:Flight) {
    prop.rotation.x = 0.39 - s.propAngle;
  }
  if(!model)return turn;
  // Share the boundary of the swept disc and the painted tip arc.
  // Precompose the two 17% layers to avoid sorting two coplanar meshes.
  const disc = mesh(prop, new T.CircleGeometry(0.886, 80), new T.MeshBasicMaterial({
    color: "#263039", transparent: true, opacity: 0.17, side: T.DoubleSide, depthWrite: false,
  }));
  disc.rotation.y = Math.PI / 2;
  const tips = mesh(prop, new T.RingGeometry(0.886, 0.955, 80), new T.MeshBasicMaterial({
    color: "#923d46", transparent: true, opacity: 0.3111, side: T.DoubleSide, depthWrite: false,
  }));
  tips.rotation.y = Math.PI / 2;
  const engine = new T.Group();
  model.add(engine);
  const casing = new T.Group();
  const section = new T.Group();
  engine.add(casing, section);
  // Crankcase castings and parting flange. Only the lower casting remains
  // in the cutaway so the crank throws and big ends can be followed.
  const cast = paint("#53647b", 0.48, 0.44);
  const light = paint("#ccd3dc", 0.58, 0.32);
  box(engine, cast, [-1.558, 1.073, 0], [0.596, 0.078, 0.318], 0.02);
  box(engine, steel, [-1.558, 1.099, 0], [0.616, 0.018, 0.338], 0.006);
  box(casing, cast, [-1.558, 1.236, 0], [0.58, 0.298, 0.277], 0.056);
  box(casing, steel, [-1.558, 1.384, 0], [0.567, 0.02, 0.061], 0.01);
  for (let i = 0; i < 6; i++) {
    const x = -1.821 + i * 0.107;
    box(casing, cast, [x, 1.288, 0], [0.019, 0.199, 0.276], 0.009);
    for (const z of [-0.016, 0.016]) {
      rod(casing, graphite, [x, 1.39, z], [x, 1.4, z], 0.007);
    }
  }
  rod(engine, steel, [-1.323, shaftY, 0], [-1.275, shaftY, 0], 0.039);
  const flange = new T.Group();
  engine.add(flange);
  flange.position.y = shaftY;
  rod(flange, steel, [-1.99, 0, 0], [-1.9, 0, 0], 0.052);
  rod(flange, cast, [-1.956, 0, 0], [-1.925, 0, 0], 0.106);
  rod(flange, steel, [-1.93, 0, 0], [-1.92, 0, 0], 0.103);
  for (let i = 0; i < 8; i++) {
    const y = Math.cos(i * Math.PI / 4) * 0.082;
    const z = Math.sin(i * Math.PI / 4) * 0.082;
    rod(flange, light, [-1.962, y, z], [-1.95, y, z], 0.011);
  }
  const pipe = (material: T.Material, radius: number, ...points: Point[]) => {
    const path = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
    mesh(engine, new T.TubeGeometry(path, 24, radius, 9, false), material);
  };
  box(engine, graphite, [-1.45, 1.02, 0], [0.55, 0.18, 0.3], 0.045);
  box(engine, steel, [-1.18, 1.21, 0], [0.22, 0.44, 0.43], 0.046);
  rod(engine, steel, [-1.94, shaftY, 0], [-1.8, shaftY, 0], 0.118);
  rod(engine, graphite, [-1.89, shaftY, 0], [-1.858, shaftY, 0], 0.152);
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    const y = shaftY + Math.sin(a) * 0.129;
    const z = Math.cos(a) * 0.129;
    rod(engine, steel, [-1.899, y, z], [-1.85, y, z], 0.01);
  }
  const cable = paint("#263d5e", 0.12, 0.6);
  for (const side of [-1, 1]) {
    // Tubular engine mount and accessory case.
    for (const h of [0.94, 1.47]) {
      rod(engine, graphite, [-1.048, h, side * 0.31], [-1.3, 1.1, side * 0.173], 0.016);
      rod(engine, steel, [-1.09, h, side * 0.31], [-1.035, h, side * 0.31], 0.038);
    }
    rod(engine, graphite, [-1.173, 1.29, side * 0.2], [-1.173, 1.29, side * 0.312], 0.065);
    rod(engine, steel, [-1.173, 1.29, side * 0.276], [-1.173, 1.29, side * 0.301], 0.069);
  }
  rod(engine, white, [-1.17, 1.425, 0.08], [-1.17, 1.529, 0.08], 0.057);
  rod(engine, graphite, [-1.17, 1.45, 0.08], [-1.17, 1.478, 0.08], 0.059);
  for (const [i, { side, x }] of cylinders.entries()) {
    rod(casing, white, [x, 1.335, 0.395 * side], [x, 1.387, 0.395 * side], 0.014);
    const plug = [x, 1.317, 0.376 * side] as Point;
    rod(section, white, [x, 1.278, 0.36 * side], plug, 0.01);
    pipe(cable, 0.009, plug, [x, 1.403, 0.41 * side],
      [x + 0.045, 1.438, 0.332 * side], [-1.215, 1.42, (0.22 + i * 0.02) * side],
      [-1.17, 1.34, (0.225 + i * 0.02) * side]);
  }
  const updateCylinders = createCylinders(engine, casing, section, shapes);
  const updateFlow = addEngineFlow(engine, model, shapes);
  return (s: Flight, display: EngineDisplay) => {
    turn(s);
    blades.visible = display.inspecting || s.rpm < 420;
    disc.visible = tips.visible = !blades.visible;
    engine.visible = display.exposed;
    updateFlow(s, display);
    if (!display.exposed) return;
    flange.rotation.x = -s.propAngle;
    casing.visible = !display.cutaway;
    section.visible = display.cutaway;
    if (section.visible) updateCylinders.forEach(update => update(s.propAngle, s.ignition));
  };
}
