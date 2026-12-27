import { badge } from "./badges";
import { bedStart, belt, box, rear, sides, tail } from "./parts";
import type { Body } from "./parts";

export function bed({ skin, detail, m }: Body) {
  const middle = (bedStart + tail) / 2;
  const length = tail - bedStart;
  // The raised wheel tubs replace the outer strips of floor over the axle.
  box(skin, m.paint, [middle, -0.27, 0], [length, 0.23, 5.24], 0.07);
  box(skin, m.paint, [bedStart + 0.17, 0.36, 0], [0.34, 4.29, 8.97], 0.15);
  box(skin, m.paint, [tail - 0.21, 0.36, 0], [0.49, 4.29, 8.75], 0.14);
  box(detail, m.lining, [middle, -0.14, 0], [length - 0.43, 0.1, 5.24]);
  for (let i = -9; i <= 9; i++) {
    box(detail, m.lining, [middle, -0.073, i * 0.28], [length - 1.13, 0.08, 0.14], 0.038);
  }
  for (const x of [bedStart + 0.34, tail - 0.47]) {
    box(detail, m.lining, [x, 1.21, 0], [0.09, 2.59, 8.02]);
  }
  for (const sign of sides) {
    box(detail, m.lining, [middle, 1.91, sign * 4.1], [length - 0.52, 1.19, 0.37], 0.065);
    for (const [a, b] of [[bedStart + 0.23, rear - 2.54], [rear + 2.54, tail - 0.23]]) {
      box(detail, m.lining, [(a + b) / 2, 0.58, sign * 4.1], [b - a, 1.53, 0.37]);
      box(detail, m.lining, [(a + b) / 2, -0.22, sign * 3.38], [b - a, 0.26, 1.56]);
    }
    box(detail, m.black, [middle, belt, sign * 4.15], [length, 0.106, 0.62], 0.047);
    box(detail, m.lining, [rear, 0.68, sign * 2.66], [5.12, 1.68, 0.22], 0.1);
    box(detail, m.lining, [rear, 1.42, sign * 3.4], [5.18, 0.28, 1.69], 0.135);
    for (const x of [rear - 2.54, rear + 2.54]) {
      box(detail, m.lining, [x, 0.65, sign * 3.38], [0.15, 1.59, 1.56], 0.074);
    }
    box(detail, m.ruby, [tail - 0.51, 1.14, sign * 4.2], [1.26, 2.27, 0.84], 0.18);
    for (const y of [0.56, 1.71]) {
      box(detail, m.tailLamp, [tail + 0.128, y, sign * 4.12], [0.09, 0.16, 0.53], 0.044);
      box(detail, m.tailLamp, [tail - 0.47, y, sign * 4.62], [0.85, 0.15, 0.07], 0.035);
    }
    box(detail, m.tailLamp, [tail + 0.122, 1.14, sign * 4.34], [0.09, 1.24, 0.12], 0.04);
    // Two stop arrays inside each C-shaped running light, clear of the
    // white reversing lens and the independent amber turn signal.
    for(const y of [.727,1.519]) for(let i=0;i<4;i++)
      box(detail,m.stopLamp,[tail+.13,y,sign*(3.91+.098*i)],[.054,.15,.089]);
    box(detail, m.reverseLamp, [tail + 0.12, .98, sign * 4.03], [0.09, 0.25, 0.33], 0.04);
    box(detail, sign>0 ? m.leftSignal:m.rightSignal, [tail + 0.12, 1.25, sign * 4.03], [0.09, 0.22, 0.33], 0.04);
    box(detail, m.rubber, [tail + 0.18, 0.8, sign * 3.64], [0.034, 3.25, 0.038]);
    box(detail, m.rubber, [tail + 0.38, -1.03, sign * 3.87], [0.31, 0.51, 1.06], 0.15);
    box(detail, m.chrome, [tail + 0.36, -1.52, sign * 3.14], [0.34, 0.38, 1.11], 0.155);
    box(detail, m.rubber, [tail + 0.53, -1.52, sign * 3.14], [0.05, 0.26, 0.96], 0.025);
  }
  box(detail, m.black, [tail - 0.15, belt, 0], [0.53, 0.11, 8.52], 0.05);
  box(detail, m.paint, [tail + 0.054, 0.87, 0], [0.24, 3.09, 7.26], 0.12);
  box(detail, m.black, [tail + 0.19, 2.08, 0], [0.13, 0.36, 1.55], 0.064);
  box(detail, m.steel, [tail + 0.25, 2.05, 0], [0.05, 0.075, 1.09]);
  badge(detail, "GMC", "rear", [tail + 0.19, 0.96, 0], 2.44);
  badge(detail, "S I E R R A", "rear", [tail + 0.19, -0.26, 2.39], 1.79);
  box(detail, m.paint, [tail, -1.18, 0], [0.88, 0.95, 9.07], 0.16);
  box(detail, m.black, [tail + 0.12, -0.71, 0], [0.72, 0.14, 8.85], 0.06);
  box(detail, m.rubber, [tail + 0.29, -1.24, 0], [0.38, 0.91, 2.43], 0.14);
  box(detail, m.steel, [tail + 0.49, -1.2, 0], [0.03, 0.61, 1.43]);
  badge(detail, "SIM 1500", "rear", [tail + 0.52, -1.2, 0], 1.26);
  box(detail, m.lining, [rear + 3.88, -1.59, 0], [2.29, 0.24, 8.63], 0.1);
}
