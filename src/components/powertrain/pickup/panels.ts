import { halfGap, seams, type CrewDoors } from "./doors";
import { vehicleLayout } from "../layout";
import {
  axleY, bedStart, belt, box, cabEnd, front, line, nose, rear, samples, sides, sill, surface, tail,
} from "./parts";
import type { Body, Point } from "./parts";

const opening = vehicleLayout.rollingRadius + 0.43;
const shoulder = 1.69;
export const cowl = -3.67;
export const width = 4.33;

export function lowerEdge(x: number, axle: number) {
  // A squared, radiused stamping instead of a separate arch over the tire.
  const u = Math.abs(x - axle) / opening;
  if (u >= 1) return sill;
  return sill + (axleY + opening - sill) * (1 - u ** 3.1) ** 0.39;
}

const top = (x: number) => belt - 0.22 * Math.max(0, (cowl - x) / (cowl - nose));
const sideZ = (x: number, y: number) =>
  4.52 + 0.07 * Math.cos((y - 0.55) * 1.22) -
  0.1 * Math.max(0, nose + 1.5 - x, x - tail + 1.5) ** 2;

function fender({ skin, detail, m }: Body, sign: number, axle: number, start: number, end: number, doors?:CrewDoors) {
  // Concentrate stations at both steep ends of the opening.
  const stations = [
    ...samples(start, axle - opening, 16, x => x).slice(0, -1),
    ...samples(-Math.PI / 2, Math.PI / 2, 80, a => axle + opening * Math.sin(a)),
    ...samples(axle + opening, end, 24, x => x).slice(1),
  ];
  if(doors) {
    stations.push(...seams);
    stations.sort((a,b)=>a-b);
  }
  const outer: Point[][] = [];
  const well: Point[][] = [];
  for (const x of stations) {
    const y = lowerEdge(x, axle);
    const flared = Math.min(1, Math.max(0, (opening + 0.79 - Math.abs(x - axle)) / 0.79));
    const p = (h: number, z: number): Point => [x, h, sign * z];
    const edge = sideZ(x, y) + 0.27 * flared;
    const t = top(x);
    const corner = sideZ(x, shoulder);
    const dx = Math.min(1, Math.max(-1, (x - axle) / opening));
    const bevel = (d: number, z: number): Point => [
      x + dx * d * flared, y + d * (1 - flared * Math.abs(dx) ** 3), sign * z,
    ];
    outer.push([
      p(y, edge - 0.09), bevel(0.04, edge), bevel(0.19, edge + 0.01),
      bevel(0.27, edge - 0.02), bevel(0.38, edge - 0.13 * flared),
      p((y + shoulder) / 2 + 0.18, sideZ(x, (y + shoulder) / 2 + 0.18) + 0.04 * flared),
      p(shoulder, corner), p(shoulder + 0.11, corner + 0.035),
      p(shoulder + 0.16, corner + 0.04), p(t - 0.22, corner),
      p(t - 0.08, corner - 0.06), p(t, width),
    ]);
    if (Math.abs(x - axle) <= opening + 0.00001) {
      well.push([p(y, edge - 0.09), p(y, 2.64)]);
    }
  }
  if(!doors) surface(skin,m.paint,outer);
  else {
    // Share edge vertices between jambs and movable skins; there is
    // no fixed door-shaped panel behind the hinged part.
    const [a,b,c]=seams.map(x=>stations.indexOf(x));
    surface(skin,m.paint,outer.slice(0,a+1));
    surface(skin,m.paint,outer.slice(c));
    surface(skin,m.paint,outer.slice(a,c+1).map(row=>row.slice(0,5)));
    for(const [i,door] of doors.pair(sign).entries()) {
      const rows=outer.slice(i ? b:a,(i ? c:b)+1).map(row=>row.slice(4));
      const j=i ? 0:rows.length-1;
      const join=rows[j]=rows[j].map(([x,y,z]):Point=>[x+(i ? halfGap:-halfGap),y,z]);
      surface(door,m.paint,rows);
      for(const edge of [rows[0],rows[rows.length-1]]) {
        surface(door,m.paint,edge.map(p=>[p,[p[0],p[1],4.28*sign]]));
        line(door,m.rubber,edge,edge===join ? halfGap*.92:.021);
      }
      line(door,m.ruby,rows.map(row=>row[0]),.025);
    }
  }
  surface(detail, m.rubber, well);
  // Backing above the suspension stops daylight showing through the wheel house.
  const backing = well.map(([, p]) => p).filter(([, y]) => y > -0.45);
  surface(detail, m.rubber, backing.map(([x, y, z]) => [[x, y, z], [x, -0.45, z]]));
}

export function panels(body: Body,doors:CrewDoors) {
  const { skin, detail, m } = body;
  for (const sign of sides) {
    fender(body, sign, front, nose, cabEnd,doors);
    fender(body, sign, rear, bedStart, tail);
    const start = front + opening + 0.14;
    const end = rear - opening - 0.14;
    box(detail, m.black, [(start + end) / 2, sill, 4.17 * sign], [end - start, 0.19, 0.58], 0.085);
    box(detail, m.lining, [2.05, -1.98, 4.63 * sign], [10.86, 0.17, 0.69], 0.08);
    for (const x of [-2.4, 2, 6.44]) {
      box(detail, m.black, [x, -1.97, 4.27 * sign], [0.21, 0.24, 0.6], 0.06);
    }
  }
  // Close the nose, rear of the cab and underside inside the fender edges.
  box(skin, m.paint, [nose + 0.42, 0.29, 0], [0.86, 4.1, 8.73], 0.19);
  box(skin, m.paint, [cabEnd - 0.17, 0.37, 0], [0.34, 4.29, 8.97], 0.15);
  box(detail, m.lining, [2.5, -1.62, 0], [10.7, 0.28, 8.87], 0.1);
  box(detail, m.rubber, [3.3, -1.41, 0], [26.4, 0.28, 5.33], 0.12);

  const hood = samples(nose, cowl, 28, x => {
    const lift = 0.35 * Math.min(1, Math.sqrt((x - nose) / 1.35));
    const profile = [[0, 1], [2.18, 0.92], [2.34, 0.88], [2.48, 0.7],
      [2.85, 0.15], [3.04, 0.11], [3.55, 0.13], [3.82, 0.055], [width, 0]];
    const row = profile.map(([z, h]): Point => [x, top(x) + lift * h, z]);
    return [...row.slice(1).reverse().map(([a, b, z]): Point => [a, b, -z]), ...row];
  });
  surface(skin, m.paint, hood);
  for (const sign of sides) {
    line(detail, m.ruby, hood.map(row => [row[0][0], row[0][1], sign * 3.85]), 0.018);
  }
}
