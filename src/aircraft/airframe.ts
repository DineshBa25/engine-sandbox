import * as T from "three";
import { addFuselage } from "./fuselage";
import { loft, mesh, paint, type Point, sharedShapes } from "./geometry";
import { createPowerplant } from "./powerplant";
import { cockpit } from "./cockpit";
import { addCabin } from "./cabin";
import { buildCabinFinishes } from "./upholstery";
import { buildNow } from "../city/entry";
import type { Flight } from "./flight";
import type { EngineDisplay } from "./engineCycle";

type Rib = [span: number, leading: number, chord: number, height: number];

// A cambered section sliced at the hinge, so the moving surfaces actually
// share the wing's contour rather than sitting on top of a second wing.
function foil(parent: T.Group, material: T.Material, ribs: Rib[], side: number, start = 0, end = 1,
  caps: "both" | "root" | "tip" | "none" = "both", hingedEdge = false) {
  const rows = ribs.map(([span, leading, chord, height]) =>
    Array.from({ length: 50 }, (_, i): Point => {
      const t = start + (end - start) * (1 - Math.cos(Math.min(i, 49 - i) * Math.PI / 24)) / 2;
      const thickness = 0.6 * (0.2969 * Math.sqrt(t) - 0.126 * t - 0.3516 * t ** 2 +
        0.2843 * t ** 3 - 0.1015 * t ** 4);
      return [leading + t * chord, height + chord * (0.076 * t * (1 - t) + (i < 25 ? thickness : -thickness)), span * side];
    })
  );
  mesh(parent, loft(rows), material);
  // Mirrored halves meet on the centreline. A colour change on a continuous
  // surface needs no internal ribs. Only one cap belongs at a fixed tip.
  for (const i of [0,rows.length-1]) {
    if (!ribs[i][0] || caps==="none" || caps===(i===0 ? "tip" : "root")) continue;
    const row=rows[i];
    mesh(parent, loft([row.slice(0, 25), row.slice(25).reverse()]), material);
  }
  // Only a moving surface needs a leading wall at the hinge. The fixed
  // inboard section already meets the rear face of the main wing.
  if (hingedEdge) mesh(parent, loft(rows.map((row) => [row[0], row[49]])), material);
}

function hinged(parent: T.Group, material: T.Material, ribs: Rib[], side: number, fraction: number) {
  const pivot = new T.Group();
  const [span, x, chord, y] = ribs[0];
  pivot.position.set(x + fraction * chord, y, side * span);
  const skin = new T.Group();
  skin.position.copy(pivot.position).negate();
  pivot.add(skin);
  parent.add(pivot);
  foil(skin, material, ribs, side, fraction + 0.004, 1, "both", true);
  const [tipSpan, tipX, tipChord, tipY] = ribs[ribs.length - 1];
  const axis = new T.Vector3(tipX + fraction * tipChord, tipY, side * tipSpan)
    .sub(pivot.position).normalize().multiplyScalar(side);
  return (angle: number) => pivot.setRotationFromAxisAngle(axis, angle);
}

// Keep 10 mm between the movable outboard edge and the fixed tip cap.
function tipClearance(a: Rib, b: Rib): Rib {
  const t = 0.01 / (b[0] - a[0]);
  return b.map((v,i) => v + (a[i] - v) * t) as Rib;
}

// The hangar needs its model now. City entry also builds a Skyhawk
// for drivers and can give the browser control between assemblies.
export const createAirframe = buildNow(buildAirframe);

export function* buildAirframe(mode:"interactive"|"parked"="interactive") {
  const shapes = sharedShapes();
  const { box, oval, rod } = shapes;
  const plane = new T.Group();
  const cowling = new T.Group();
  plane.add(cowling);
  const white = paint("#f6f8fd");
  const red = paint("#d7182d", 0.16);
  const navy = paint("#172c48");
  const alloy = paint("#9fa8b6", 0.62);
  const rubber = paint("#171b21", 0.05, 0.72);
  const glass = addFuselage(plane, cowling);
  yield;
  const finishes = yield* buildCabinFinishes();
  yield;
  addCabin(plane, finishes, shapes);
  yield;
  const panel = cockpit(plane, finishes, shapes);
  yield;
  const engine = new T.Group();
  const powerplant = createPowerplant(plane, cowling, mode==="parked" ? undefined : engine, shapes);
  yield;

  const wheels: { hub: T.Group; radius: number }[] = [];
  function wheel(x: number, z: number, radius: number) {
    const hub = new T.Group();
    const fork = new T.Group();
    fork.position.set(x, 0, z);
    plane.add(fork);
    hub.position.set(0, radius, 0);
    fork.add(hub);
    wheels.push({ hub, radius });
    const tire = mesh(hub, new T.TorusGeometry(radius * 0.72, radius * 0.28, 16, 40), rubber);
    tire.scale.z = 1.28;
    rod(hub, alloy, [0, 0, -0.052], [0, 0, 0.052], radius * 0.5);
    rod(hub, navy, [0, 0, -0.056], [0, 0, 0.056], radius * 0.18);
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      const [u, v] = [Math.cos(a) * radius * 0.34, Math.sin(a) * radius * 0.34];
      rod(hub, rubber, [u, v, -0.054], [u, v, 0.054], 0.012);
    }
    oval(fork, white, [0.05, radius + 0.09, 0], [radius * 1.71, radius * 0.77, 0.118]);
    oval(fork, red, [0.05, radius + 0.09, 0], [radius * 1.72, 0.028, 0.121]);
    return fork;
  }
  const noseWheel = wheel(-1.56, 0, 0.165);
  rod(plane, alloy, [-1.52, 0.898, 0], [-1.56, 0.22, 0], 0.041);
  rod(plane, alloy, [-1.52, 0.807, 0], [-1.04, 0.835, 0], 0.027);
  rod(plane, white, [-1.52, 0.84, 0], [-1.54, 0.53, 0], 0.065);

  yield;
  function wing(side:number) {
    wheel(0.32, 1.27 * side, 0.2);
    const gear = rod(plane, white, [0.08, 0.76, 0.38 * side], [0.32, 0.24, 1.25 * side], 0.046);
    gear.scale.x = 1.65;
    const root: Rib = [0, -0.58, 1.64, 2.03];
    const mid: Rib = [2.92, -0.58, 1.64, 2.08];
    const tip: Rib = [5.32, -0.19, 1.22, 2.13];
    const fillet: Rib = [0.57, -0.58, 1.64, 2.04];
    foil(plane, white, [root, fillet, mid, tip], side, 0, 0.74, "root");
    foil(plane, white, [root, fillet], side, 0.74);
    const flap = hinged(plane, white, [[0.58, -0.58, 1.64, 2.04], mid], side, 0.74);
    const aileron = hinged(plane, white, [[2.935, -0.58, 1.64, 2.08], tipClearance(mid, tip)], side, 0.74);
    foil(plane, red, [tip, [5.46, -0.13, 1.14, 2.12], [5.5, -0.05, 1, 2.105]], side);
    rod(plane, alloy, [-0.087, 2.17, side * 1.49], [-0.087, 2.187, side * 1.49], 0.064);
    box(plane, red, [-0.087, 2.19, side * 1.49], [0.024, 0.009, 0.084], 0.004);
    box(plane, alloy, [0.24, 1.315, side * 0.584], [0.132, 0.021, 0.025], 0.008);
    box(plane, alloy, [-0.53, 0.719, side * 0.59], [0.182, 0.021, 0.17], 0.008);
    rod(plane, navy, [-0.53, 0.719, side * 0.57], [-0.53, 0.855, side * 0.488], 0.019);
    for (const span of [1.06, 2.53, 3.33, 4.87]) {
      const t = Math.max(0, (span - 2.92) / 2.4);
      oval(plane, alloy, [0.63 + t * 0.08, 2.034 + 0.018 * span, side * span], [0.067, 0.016, 0.02]);
    }
    const strobe = oval(plane, new T.MeshBasicMaterial({ color: "#ffffff" }),
      [0.92, 2.114, side * 5.49], [0.072, 0.027, 0.026]);
    const light = new T.MeshBasicMaterial({ color: side === 1 ? "#ff2317" : "#19f494" });
    oval(plane, light, [-0.025, 2.13, 5.49 * side], [0.085, 0.028, 0.017]);
    const strut = rod(plane, white, [-0.59, 0.79, 0.475 * side], [-0.14, 2.05, 3.24 * side], 0.036);
    strut.scale.x = 1.78;
    oval(plane, white, [-0.14, 2.02, 3.2 * side], [0.155, 0.05, 0.092]);
    oval(plane, white, [-0.58, 0.81, 0.52 * side], [0.11, 0.064, 0.105]);
    oval(plane, navy, [-0.56, 2.06, 2.57 * side], [0.05, 0.041, 0.135]);
    for (const offset of [-0.06, 0.06]) {
      oval(plane, new T.MeshBasicMaterial({ color: "#ffefca" }),
        [-0.606, 2.062, (2.57 + offset) * side], [0.01, 0.027, 0.043]);
    }

    const tail: Rib[] = [[0, 4.59, 1.22, 1.26], [1.64, 5.04, 0.76, 1.26]];
    foil(plane, white, tail, side, 0, 0.66, "root");
    foil(plane, red, [tail[1], [1.71, 5.09, 0.66, 1.26]], side);
    const elevator = hinged(plane, white, [tail[0], tipClearance(tail[0], tail[1])], side, 0.66);
    return { side, flap, aileron, elevator, strobe };
  }
  const surfaces = [wing(-1)];
  yield;
  surfaces.push(wing(1));
  yield;

  const fin = new T.Group();
  fin.rotation.x = -Math.PI / 2;
  plane.add(fin);
  const finRibs: Rib[] = [
    [1.26, 3.64, 2.14, 0], [1.435, 4.56, 1.25, 0],
    [2.06, 4.99, 0.96, 0], [2.48, 5.28, 0.77, 0], [2.64, 5.39, 0.69, 0],
  ];
  for (const [i, color] of [white, white, red, navy].entries()) {
    foil(fin, color, finRibs.slice(i, i + 2), 1, 0, 0.7, i===0 ? "root" : i===finRibs.length-2 ? "tip" : "none");
  }
  const rudder = hinged(fin, white, finRibs, 1, 0.7);
  box(plane, navy, [5.73, 2.645, 0], [0.69, 0.035, 0.07], 0.015);
  const beacon = new T.MeshBasicMaterial({ color: "#ff3628" });
  oval(plane, beacon, [5.92, 2.68, 0], [0.055, 0.04, 0.038]);
  rod(plane, white, [0.72, 2.06, 0], [0.81, 2.35, 0], 0.019);
  oval(plane, white, [1.98, 1.485, 0], [0.09, 0.025, 0.04]);
  rod(plane, alloy, [1.98, 1.49, 0], [2.18, 2.15, 0], 0.008);
  rod(plane, alloy, [-0.19, 2.05, 3.83], [-0.19, 1.82, 3.83], 0.018);
  rod(plane, alloy, [-0.19, 1.82, 3.83], [-0.42, 1.82, 3.83], 0.013);
  plane.traverse((o) => { if (o instanceof T.Mesh && !o.material.transparent) o.castShadow = true; });

  return {
    plane,
    engine,
    update(s: Flight, display: EngineDisplay, pilot: boolean) {
      glass.opacity = pilot ? 0.1 : 0.56;
      panel(s, pilot);
      plane.visible = display.showPlane;
      cowling.visible = !display.exposed;
      powerplant(s, display);
      noseWheel.rotation.y = s.height ? 0 : s.runway ? -s.noseWheel:-s.rudder*.32;
      beacon.color.set(s.ignition && s.elapsed % 1.2 < 0.22 ? "#ff6956" : "#981b20");
      for (const { hub, radius } of wheels) hub.rotation.z = s.groundRoll / radius;
      for (const { side, flap, aileron, elevator, strobe } of surfaces) {
        strobe.visible = s.ignition && s.elapsed % 1.4 < 0.12;
        flap(-s.flapAngle * Math.PI / 180);
        aileron(-side * s.aileron * 0.24);
        elevator(s.elevator * 0.32);
      }
      rudder(s.rudder * 0.28);
    },
  };
}
