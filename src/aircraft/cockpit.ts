import * as T from "three";
import { canvasMap, mesh, paint, type Shapes } from "./geometry";
import { newFlight, type Flight } from "./flight";
import { drawPanel } from "./panelArt";
import type { CabinFinishes } from "./upholstery";

export function cockpit(body: T.Group, finishes: CabinFinishes, shapes: Shapes) {
  const { box, rod } = shapes;
  const graphite = paint("#18222c", 0.2, 0.7);
  const aluminum = paint("#748393", 0.64, 0.32);
  const red = paint("#da3730");
  const ivory = paint("#e7e4d8");
  const rubber = paint("#0c1015", 0, 0.63);
  const map = canvasMap(1600, 540, c => drawPanel(c, newFlight()));
  const face = mesh(body, new T.PlaneGeometry(0.893, 0.302),
    new T.MeshBasicMaterial({ map, toneMapped: false }), [-0.593, 1.355, 0]);
  face.rotation.y = Math.PI / 2;
  box(body, graphite, [-0.75, 1.315, 0], [0.31, 0.425, 0.945], 0.025);
  box(body, finishes.dash, [-0.718, 1.53, 0], [0.29, 0.05, 0.93], 0.024);
  box(body, finishes.armrest, [-0.578,1.522,0], [0.012,0.016,0.888], 0.006);
  // Anchor the raised hardware in the same pixel grid as the dial faces.
  const rim = new T.TorusGeometry(0.06, 0.0035, 8, 48);
  for (const [px, py] of [[143,135],[385,135],[627,135],[143,380],[385,380],[627,380],[1230,137],[1460,137]]) {
    const y = 1.355 + (0.5 - py / 540) * 0.302;
    const z = (0.5 - px / 1600) * 0.893;
    mesh(body, rim, rubber, [-0.591, y, z]).rotation.y = Math.PI / 2;
    rod(body, rubber, [-0.593,y-0.05,z+0.049], [-0.579,y-0.05,z+0.049], 0.007);
  }
  for (const px of [793, 1070]) {
    for (const py of [104, 251, 398]) {
      const y = 1.355 + (0.5 - py / 540) * 0.302;
      const z = (0.5 - px / 1600) * 0.893;
      rod(body, aluminum, [-0.594,y,z], [-0.586,y,z], 0.011);
      rod(body, rubber, [-0.586,y,z], [-0.575,y,z], 0.009);
      box(body, ivory, [-0.575,y+0.005,z], [0.001,0.007,0.001]);
    }
  }
  const placard = canvasMap(1440, 140, c => {
    c.fillStyle = "#242d36";
    c.fillRect(0,0,1440,140);
    c.fillStyle = "#e9e8df";
    c.textAlign = "center";
    c.font = "bold 17px monospace";
    for (const [i, label] of ["IGN", "ALT", "BAT", "BCN", "LAND", "TAXI", "NAV", "PITOT"].entries()) {
      c.fillText(label, 71 + 60 * i, 36);
    }
    c.fillText("THROTTLE", 664, 25);
    c.fillText("MIXTURE", 776, 25);
    c.fillText("FLAPS", 980, 24);
    c.fillText("MANEUVERING SPEED  105 KT", 1243, 61);
    c.fillText("FLAPS 10°  110 KT  /  20-30°  85 KT", 1243, 94);
  });
  mesh(body, new T.PlaneGeometry(0.9,0.0875), new T.MeshBasicMaterial({map:placard}),
    [-0.593,1.156,0]).rotation.y = Math.PI / 2;
  rod(body, aluminum, [-0.594,1.145,0.406],[-0.58,1.145,0.406],0.017);
  const key = box(body, rubber, [-0.57,1.145,0.406],[0.028,0.028,0.009],0.004);
  for (let i = 0; i < 7; i++) {
    const z = 0.368 - i*0.0375;
    box(body, rubber, [-0.591,1.145,z], [0.009,0.039,0.029], 0.004);
    box(body, i < 2 ? red : ivory, [-0.584,1.145,z], [0.012,0.032,0.023], 0.003).rotation.z = i < 3 ? -0.3 : 0.3;
  }
  box(body, rubber, [-0.592,1.149,-0.1625], [0.004,0.055,0.016]);
  const flap = box(body, ivory, [-0.572,1.17,-0.1625], [0.05,0.011,0.04], 0.004);
  const knobs = [0.035, -0.035].map((z, i) => {
    const knob = new T.Group();
    body.add(knob);
    knob.position.set(-0.53, 1.15, z);
    rod(knob, aluminum, [-0.07,0,0], [0,0,0], 0.007);
    rod(knob, i ? red : rubber, [-0.019,0,0], [0.017,0,0], 0.021);
    rod(knob, i ? ivory : aluminum, [0.015,0,0], [0.021,0,0], 0.011);
    return knob;
  });
  const pedals: T.Group[] = [];
  const yokes = [-1, 1].map(side => {
    const z = 0.23 * side;
    const yoke = new T.Group();
    body.add(yoke);
    yoke.position.set(-0.395, 1.22, z);
    rod(yoke, aluminum, [-0.26, 0, 0], [0, 0, 0], 0.013);
    box(yoke, graphite, [0, 0, 0], [0.051, 0.059, 0.07], 0.012);
    box(yoke, aluminum, [0.026, 0, 0], [0.002, 0.012, 0.042]);
    for (const sign of [-1, 1]) {
      rod(yoke, graphite, [0, 0, 0], [0, -0.036, 0.119 * sign], 0.015);
      rod(yoke, finishes.saddle, [0, -0.036, 0.119 * sign], [0.012, 0.068, 0.126 * sign], 0.018);
      box(yoke, rubber, [0.013, 0.062, 0.126 * sign], [0.044, 0.038, 0.047], 0.011);
      box(yoke, sign > 0 ? red : aluminum, [0.026, 0.079, 0.126 * sign], [0.013, 0.013, 0.021], 0.004);
      const pedal = new T.Group();
      pedal.position.set(-0.536, 1.052, z + sign * 0.084);
      body.add(pedal);
      pedals.push(pedal);
      box(pedal, aluminum, [0,0,0], [0.023,0.096,0.09], 0.008);
      for (let j = -2; j <= 2; j++) box(pedal, rubber, [0.012,j*0.016,0], [0.006,0.009,0.08]);
    }
    return yoke;
  });
  let last = -1;
  let lastBrake = false;
  let lastFlap = -1;
  return (s: Flight, pilot: boolean) => {
    for (const yoke of yokes) {
      yoke.rotation.x = -s.aileron * 1.05;
      yoke.position.x = -0.395 + s.elevator * 0.047;
    }
    knobs[0].position.x = -0.53 - 0.04 * s.throttle / 100;
    knobs[1].position.x = -0.53 - 0.04 * s.mixture / 100;
    key.rotation.x = s.ignition ? -1.15 : 0;
    flap.position.y = 1.17 - 0.042 * s.flapAngle / 30;
    pedals.forEach((p, i) => {
      p.position.x = -0.536 + (i % 2 ? 1 : -1) * s.rudder * 0.034;
      p.rotation.z = .1+.2*s.pedal;
    });
    if (pilot && (lastBrake !== s.brake || lastFlap !== Math.round(s.flapAngle) || Math.abs(s.elapsed - last) >= 0.08)) {
      drawPanel(map.image.getContext("2d")!, s);
      map.needsUpdate = true;
      last = s.elapsed;
      lastBrake = s.brake;
      lastFlap = Math.round(s.flapAngle);
    }
  };
}
