import * as T from "three";
import { canvasMap, loft, mesh, paint, type Point } from "./geometry";
import { addGlazing, cutWindow, windscreenFrame } from "./glazing";

// Station x, keel, roof, half-width, section roundness. The cowling,
// windscreen, cabin and tapered tail all meet on the same sections.
type Station = [number, number, number, number, number];
const sections: Station[] = [
  [-1.98, 1.01, 1.45, 0.34, 0.88],
  [-1.94, 0.94, 1.49, 0.42, 0.79],
  [-1.84, 0.86, 1.52, 0.48, 0.75],
  [-1.54, 0.77, 1.55, 0.51, 0.7],
  [-1.04, 0.69, 1.57, 0.535, 0.65],
  [-0.99, 0.68, 1.58, 0.54, 0.62],
  [-0.56, 0.65, 1.99, 0.575, 0.54],
  [-0.48, 0.65, 2.045, 0.58, 0.53],
  [0.3, 0.65, 2.055, 0.58, 0.53],
  [0.98, 0.7, 2.02, 0.545, 0.58],
  [1.14, 0.72, 1.97, 0.53, 0.6],
  [1.83, 0.81, 1.51, 0.46, 0.72],
  [2, 0.83, 1.48, 0.445, 0.76],
  [3.65, 1.01, 1.395, 0.27, 0.83],
  [4.98, 1.12, 1.35, 0.145, 0.94],
  [5.59, 1.18, 1.32, 0.075, 1],
  [5.76, 1.25, 1.25, 0, 1],
];

function point([x, bottom, top, width, curve]: Station, side: number, t: number): Point {
  const angle = t * Math.PI;
  const y = Math.cos(angle);
  return [
    x,
    (bottom + top - (top - bottom) * Math.sign(y) * Math.abs(y) ** curve) / 2,
    side * width * Math.sin(angle) ** curve,
  ];
}

export const tailNumber = "N172ES";

function livery(side: number) {
  const map = canvasMap(4096, 1024, (ctx) => {
    ctx.fillStyle = "#fafafa";
    ctx.fillRect(0, 0, 4096, 1024);
    ctx.scale(512, -512);
    ctx.translate(2, -2.25);
    const stripe = (path: string, color: string) => {
      ctx.fillStyle = color;
      ctx.fill(new Path2D(path));
    };
    stripe("M-2 1.17 C-0.3 1.2 1.2 0.61 5.4 1.43 L6 1.26 C1.4 0.48 0.4 0.94 -2 1.12Z", "#192d49");
    stripe("M-2 1.26 C0 1.3 1.45 0.79 5.7 1.44 C1.8 0.73 0.18 1.19 -2 1.2Z", "#9daebe");
    stripe("M-2 1.32 C0 1.32 1.75 0.87 5.4 1.43 L5.8 1.22 C2.1 0.64 0 1.27 -2 1.29Z", "#cd172a");
    stripe("M-2 1.1 C-0.3 0.99 0.82 0.6 4.25 1.09 C1.4 0.48 -0.2 0.85 -2 1.03Z", "#e11c2a");
    ctx.strokeStyle = "#828997";
    ctx.lineWidth = 0.006;
    ctx.stroke(new Path2D("M-1.04 1.62V0.65 M-2 1.35H-1.04 M-0.9 1.49L-0.46 2.04H0.36V0.83Q0.36 0.74 0.24 0.74H-0.42Q-0.6 0.74 -0.64 0.93Z"));
    ctx.beginPath();
    ctx.roundRect(0.53, 0.87, 0.55, 0.44, 0.04);
    ctx.stroke();
    ctx.fillStyle = "#747e89";
    for (let x = -1.95; x < -1.04; x += 0.075) {
      ctx.beginPath();
      ctx.arc(x, 1.365, 0.005, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const y of [0.92, 1.29]) ctx.fillRect(-0.636 - (y - 0.92) * 0.45, y, 0.026, 0.054);
    ctx.fillStyle = "#26384a";
    ctx.fillRect(0.17, 1.305, 0.14, 0.021);
    ctx.fillRect(0.98, 1.23, 0.05, 0.019);
    cutWindow(ctx, new Path2D(
      "M-0.744 1.51L-0.42 1.862Q-0.38 1.906 -0.3 1.906H0.21Q0.283 1.906 0.283 1.833V1.486Q0.283 1.411 0.21 1.411H-0.696Q-0.824 1.411 -0.744 1.51Z"
    ));
    cutWindow(ctx, new Path2D(
      "M0.445 1.49V1.83Q0.445 1.905 0.52 1.905H0.815Q0.89 1.905 0.972 1.836L1.433 1.536Q1.541 1.45 1.396 1.45L0.52 1.415Q0.445 1.415 0.445 1.49Z"
    ));
    ctx.fillStyle = "#17293f";
    ctx.scale(side, -1);
    ctx.textAlign = "center";
    ctx.font = "italic 800 165px sans-serif";
    ctx.scale(0.0016, 0.0016);
    ctx.fillText(tailNumber, side * 1540, -737, 940);
    ctx.font = "bold 45px sans-serif";
    ctx.fillText("SKYHAWK", side * -942, -868, 290);
  });
  const material = paint("#ffffff");
  material.map = map;
  material.alphaTest = 0.5;
  return material;
}

// One continuous surface across the centreline, with the outer edges sampled
// at the exact same stations as the cabin walls and roof.
function windscreen(body: T.Group, index: number, glass: T.Material) {
  const a = sections[index];
  const b = sections[index + 1];
  const front = index === 5;
  const rows = Array.from({ length: 25 }, (_, i) => {
    const u = i / 24;
    return Array.from({ length: 21 }, (_, j): Point => {
      const side = j < 10 ? -1 : 1;
      const t = 1 - Math.abs(j - 10) / 32;
      const [, y0, z0] = point(a, side, t);
      const [, y1, z1] = point(b, side, t);
      const bow = 4 * u * (1 - u) * (1 - ((j - 10) / 10) ** 2);
      return [
        T.MathUtils.lerp(a[0], b[0], u),
        T.MathUtils.lerp(y0, y1, u) + bow * (front ? 0.045 : 0.033),
        T.MathUtils.lerp(z0, z1, u),
      ];
    });
  });
  const surface = loft(rows, ([x, , z]) => [(z + 0.6) / 1.2, (x - a[0]) / (b[0] - a[0])]);
  addGlazing(body, surface, windscreenFrame(front), glass);
}

export function addFuselage(body: T.Group, cowling: T.Group) {
  const glass = new T.MeshPhysicalMaterial({
    color: "#335775", roughness: 0.22, metalness: 0, ior: 1.49,
    transparent: true, opacity: 0.56, depthWrite: false, depthFunc: T.LessDepth,
    side: T.DoubleSide,
  });
  windscreen(body, 5, glass);
  windscreen(body, 10, glass);
  const white = paint("#f5f6fa");
  for (const side of [-1, 1]) {
    const skin = livery(side);
    function panel(parent: T.Group, from: number, to: number, high = 32) {
      const rows = sections.slice(from, to + 1).map((section) =>
        Array.from({ length: high + 1 }, (_, i) => point(section, side, i / 32))
      );
      if (side > 0) rows.reverse();
      const surface = loft(rows, ([x, y]) => [(x + 2) / 8, (y - 0.25) / 2]);
      if (from >= 5 && to <= 11) addGlazing(parent, surface, skin, glass);
      else mesh(parent, surface, skin);
    }
    panel(cowling, 0, 4);
    panel(body, 4, 5);
    panel(body, 5, 6, 22);
    panel(body, 6, 10);
    panel(body, 10, 11, 22);
    panel(body, 11, sections.length - 1);
    for (const [parent, index] of [[cowling, 0], [body, 4]] as const) {
      const edge = Array.from({ length: 33 }, (_, i) => point(sections[index], side, i / 32));
      mesh(parent, loft([edge, edge.map(([x, y]): Point => [x, y, 0])]), white);
    }
  }
  return glass;
}
