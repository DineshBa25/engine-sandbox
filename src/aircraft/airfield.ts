import {coastalTerrain} from "./coastalTerrain";
import { CityLayer } from "../city/cityLayer";
import * as T from "three";
import { buildCanvasMap, mesh, paint, sharedShapes } from "./geometry";
import { buildNow } from "../city/entry";
import { paintFields } from "./fields";
import {airfieldSurface} from "./airfieldSurface";
import { buildRunway } from "./runway";
import { harbor, river, seeded } from "../city/plan";
import { lighting, skyDome } from "../city/lighting";
import { pavedHalfWidth, strip } from "./flight";
import { arrivalExit,exits,taxi } from "./taxiways";
import { garages, lane, run } from "../city/parking/sites";

export const createAirfield=buildNow(buildAirfield);

type GroundOpening=[number,number,number,number];

export function* buildAirfield(light=lighting(),...districts:GroundOpening[]) {
  const { box } = sharedShapes();
  const world = new CityLayer();
  // Keep the existing mountains and runway independent of field painting.
  const random = seeded(2032459903);
  const sky = skyDome(light);
  world.add(sky);
  const grass = paint("#ffffff", 0, 1);
  grass.map = yield* buildCanvasMap(1024, 1024, paintFields);
  grass.map.wrapS = grass.map.wrapT = T.RepeatWrapping;
  grass.map.repeat.set(1 / 1350, 1 / 1350);
  const ground = mesh(world, fieldSurface(...districts), grass, [0, -0.09, 0]);
  ground.receiveShadow = true;

  yield;
  const peaks = new T.PlaneGeometry(16500, 16500, 115, 115);
  peaks.rotateX(-Math.PI / 2);
  const pos = peaks.attributes.position;
  const colors = new Float32Array(pos.count*3);
  const rock = new T.Color("#81817c"), trees = new T.Color("#284c3e");
  const cover = new T.Color();
  const {smoothstep}=T.MathUtils;
  for (let i = 0; i < pos.count; i++) {
    if (i % 1024 === 0) yield;
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const d = Math.hypot(x+900, z);
    const mountain = Math.sin(x / 540 + Math.sin(z / 759)) * Math.cos(z / 450);
    // Carry the folds across several grid cells. Keep the same one draw
    // from the seeded stream per point so the runway layout is unchanged.
    const fold=x+137*Math.sin(z/517);
    const ribs=46*Math.sin(fold/201+z/353)+24*Math.cos(fold/128-z/191);
    const h=smoothstep(d,2800,4700)*(408+281*mountain+ribs+(random()-.5)*32)-10;
    // Leave a continuous corridor for the shared, driveable mountain terrain.
    const downtown=z< -330 && z> -1200 && x> -2000 && x<200;
    // Keep the mountains beyond the 36 approach and harbor traffic pattern.
    // The heavy jet turns onto final ~4 km south of the threshold.
    const corridor=T.MathUtils.smoothstep(x,680,1570)*
      (1-T.MathUtils.smoothstep(x,5160,6350))*
      (1-T.MathUtils.smoothstep(Math.abs(z+838),1700,2440));
    // A coastal pass clears the eastbound departure and lets the last
    // ridges taper into the sound instead of ending at a vertical seam.
    const pass=(1-T.MathUtils.smoothstep(Math.abs(x+3960),800,2300))*
      (1-T.MathUtils.smoothstep(z,0,900));
    const shore=1-T.MathUtils.smoothstep(z,-8240,-6380);
    // The return crosses the ridge at the inlet before turning onto 36.
    // Keep a channel through the seaward hills and taper it into the fields.
    const inlet=(1-T.MathUtils.smoothstep(Math.abs(x-6100-180*Math.sin(z/770)),640,1660))*
      (1-T.MathUtils.smoothstep(z,250,1500));
    const coast=T.MathUtils.smoothstep(x,7830,8248);
    // Let the coastal foothills descend into the drivable valley on
    // both sides. A hard cut here made a wall at the edge of the trail.
    const valley=(1-smoothstep(Math.abs(x+1000),1750,2520))*smoothstep(z,950,1190)*(1-smoothstep(z,7100,7760));
    const base=h-(h+10)*Math.max(corridor,pass,shore,inlet,coast,valley);
    // Cut gullies into the high shoulders. The seeded grid, the low
    // passes and the upper envelope of the flight corridor stay fixed.
    const seam=Math.sin(fold/133+z/223+.56*Math.sin(z/173));
    const cleft=Math.sin(x/93-z/155+.8*seam);
    const peak=base-smoothstep(base,88,540)*(88*Math.abs(seam)+52*Math.abs(cleft));
    pos.setY(i,downtown ? -65:peak);
    const line=peak+.58*ribs;
    cover.copy(trees).lerp(rock,smoothstep(line,341,561)).toArray(colors,i*3);
  }
  peaks.setAttribute("color", new T.BufferAttribute(colors, 3));
  peaks.computeVertexNormals();
  const mountains=mesh(world,peaks,coastalTerrain());
  mountains.name="Port Alder / coastal mountains";
  yield;
  yield* buildRunway(world, random, light.lamps,light.front);
  const asphalt = paint("#4c515a", 0, 0.96);
  airfieldSurface(asphalt,light.front);
  for (const {x} of exits) {
    if(x===arrivalExit.x)continue; // C has a continuous curved surface.
    box(world, asphalt, [x,-.025,(taxi.apron-pavedHalfWidth)/2],
      [2*taxi.halfWidth,.044,-taxi.apron-pavedHalfWidth]);
  }

  return { world, sky, meadow:grass.map, mountains };
}

// A single 200 km polygon can clip across the road at grazing camera angles.
// Keep the broad flight horizon, but bound triangle spans around the city and
// use the exact edges of each opening so no field covers a ramp or the strip.
export function fieldSurface(...districts:GroundOpening[]) {
  const openings = [
    [river.north, river.south, harbor, river.end],
    [strip.end, strip.start, -pavedHalfWidth, pavedHalfWidth],
    ...garages.filter(g => !g.private).map(g => [g.x - lane, g.x + lane, g.z, g.z + run]),
    ...districts,
  ];
  const xs = new Set([-100000, -10000, 10000, 100000]);
  const zs = new Set([harbor, 10000, 100000]);
  for (let x = -3584; x <= 2048; x += 512) xs.add(x);
  for (let z = -1024; z <= 2560; z += 512) zs.add(z);
  for (const [left, right, near, far] of openings) {
    xs.add(left).add(right);
    zs.add(near).add(far);
  }
  const columns = [...xs].sort((a, b) => a - b);
  const rows = [...zs].sort((a, b) => a - b);
  const stride = columns.length;
  const positions: number[] = [], uv: number[] = [], indices: number[] = [];
  for (const z of rows) for (const x of columns) {
    const i = positions.length / 3;
    positions.push(x, 0, z);
    uv.push(x, -z);
    if (x === columns[stride - 1] || z === rows[rows.length - 1]) continue;
    // All boundaries are grid lines, so the lower corner identifies the cell.
    if (openings.some(([a, b, c, d]) => x >= a && x < b && z >= c && z < d)) continue;
    indices.push(i, i + stride, i + 1, i + 1, i + stride, i + stride + 1);
  }
  const surface = new T.BufferGeometry();
  surface.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  surface.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  surface.setIndex(indices);
  surface.computeVertexNormals();
  return surface;
}
