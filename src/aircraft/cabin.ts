import * as T from "three";
import { canvasMap, mesh, paint, type Shapes } from "./geometry";
import type { CabinFinishes } from "./upholstery";

export function addCabin(body: T.Group, finishes: CabinFinishes, shapes: Shapes) {
  const { box, oval, rod } = shapes;
  const { saddle, inlay, trim, dash: panel, fabric: headliner, armrest, carpet, belt } = finishes;
  const metal = paint("#b0b9c6", 0.55, 0.35);
  const latch = paint("#cc3f33");
  const embroidery = paint("#fff0cc", 0, 0.86);
  embroidery.map = canvasMap(512, 96, c => {
    c.fillStyle = "#fff";
    c.textAlign = "center";
    c.font = "italic 700 60px sans-serif";
    c.fillText("SKYHAWK", 256, 70);
    c.fill(new Path2D("M0 30H92L99 43Z M512 30H420L413 43Z M32 51H99L106 63Z M480 51H413L406 63Z"));
  });
  embroidery.alphaTest = 0.45;
  box(body, carpet, [1.41, 1.32, 0], [0.57, 0.14, 0.78], 0.045);
  box(body, panel, [1.25, 1.08, 0], [0.075, 0.57, 0.812], 0.035);
  box(body, carpet, [0.24, 0.94, 0], [2.21, 0.12, 0.93], 0.03);
  // A liner under the high wing, with a recessed overhead console.
  box(body, headliner, [0.29, 1.973, 0], [1.594, 0.063, 0.888], 0.031);
  box(body, armrest, [0.12, 1.934, 0], [1.16, 0.031, 0.143], 0.014);
  box(body, panel, [-0.054, 1.916, 0], [0.222, 0.03, 0.128], 0.009);
  box(body, new T.MeshBasicMaterial({color: "#fff1cd"}), [-0.054, 1.899, 0], [0.142, 0.009, 0.07], 0.004);
  for (const x of [-0.282, 0.428]) {
    const ring = mesh(body, new T.TorusGeometry(0.035, 0.007, 8, 32), metal, [x,1.914,0]);
    ring.rotation.x = Math.PI / 2;
    oval(body, panel, [x,1.917,0], [0.033,0.013,0.033]);
    for (let j = -2; j <= 2; j++) {
      box(body, metal, [x + j * 0.009,1.904,0], [0.004,0.003,0.045]);
    }
  }
  for (const side of [-1, 1]) {
    const z = side * 0.249;
    box(body, panel, [-0.35, 1.93, z], [0.202, 0.018, 0.316], 0.009);
    rod(body, metal, [-0.45,1.921, z - 0.157], [-0.45,1.921, z + 0.157], 0.006);
    box(body, saddle, [0.129, 1.183, side * 0.503], [1.19, 0.384, 0.05], 0.022);
    box(body, trim, [-0.086, 1.186, side * 0.479], [0.722, 0.309, 0.024], 0.011);
    box(body, armrest, [-0.082, 1.243, side * 0.454], [0.462, 0.064, 0.083], 0.023);
    box(body, armrest, [0.127,1.379,side*0.508], [1.22,0.037,0.076], 0.017);
    box(body, metal, [-0.085,1.189,side*0.465], [0.65,0.009,0.011], 0.004);
    box(body, trim, [0.818,1.189,side*0.498], [0.73,0.349,0.051], 0.021);
    box(body, armrest, [0.78,1.23,side*0.445], [0.38,0.07,0.084], 0.021);
    box(body, panel, [-0.097, 1.09, side * 0.453], [0.51, 0.14, 0.032], 0.014);
    box(body, saddle, [-0.096, 1.138, side * 0.434], [0.482, 0.018, 0.018], 0.008);
    box(body, panel, [0.14, 1.308, side * 0.461], [0.166, 0.051, 0.024], 0.012);
    rod(body, metal, [0.087, 1.306, side * 0.442], [0.19, 1.315, side * 0.442], 0.009);
    rod(body, metal, [0.187, 1.315, side * 0.44], [0.187, 1.315, side * 0.467], 0.014);
    for (const x of [0.18, 0.93]) {
      box(body, saddle, [x - 0.16, 1.064, z], [0.442, 0.122, 0.404], 0.05);
      box(body, inlay, [x - 0.215, 1.105, z], [0.289, 0.053, 0.26], 0.023);
      const back = new T.Group();
      body.add(back);
      back.position.set(x, 1.289, z);
      back.rotation.z = -0.12;
      box(back, saddle, [0,0,0], [0.125,0.535,0.402], 0.06);
      box(back, inlay, [-0.055,0.045,0], [0.061,0.35,0.26], 0.029);
      box(back, armrest, [0.057,-0.035,0], [0.027,0.22,0.306], 0.012);
      for (const sign of [-1,1]) {
        box(back, trim, [-0.04,0.055,0.155*sign], [0.109,0.395,0.091], 0.044);
        box(body, trim, [x-0.206,1.1,z+0.156*sign], [0.32,0.084,0.086], 0.041);
      }
      for (const iz of [-0.084, 0.084]) {
        rod(body, metal, [x+0.033,1.515,z+iz], [x+0.033,1.621,z+iz], 0.008);
      }
      box(body, trim, [x + 0.04, 1.649, z], [0.123, 0.15, 0.275], 0.042);
      mesh(body, new T.PlaneGeometry(0.164,0.031), embroidery,
        [x-0.022,1.649,z]).rotation.y = -Math.PI / 2;
      const strap = box(body, belt, [x-0.105,1.355,z], [0.012,0.533,0.044], 0.005);
      strap.rotation.set(0.647 * side, 0, -0.145, "ZXY");
      box(body, metal, [x-0.075,1.551,z+side*0.151], [0.035,0.055,0.066],0.011);
      box(body, panel, [x-0.141, 1.147, z-side*0.169], [0.055,0.068,0.052], 0.009);
      box(body, latch, [x-0.142, 1.183, z-side*0.169], [0.035,0.007,0.035], 0.003);
    }
  }
}
