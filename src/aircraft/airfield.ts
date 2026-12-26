import { CityLayer } from "../city/cityLayer";
import * as T from "three";
import { buildCanvasMap, mesh, paint, sharedShapes } from "./geometry";
import { buildNow } from "../city/entry";
import { buildRunway } from "./runway";
import { harbor, river, seeded } from "../city/plan";
import { lighting, skyDome } from "../city/lighting";
import { strip } from "./flight";
import { garages, lane, run } from "../city/parking/sites";

export const createAirfield=buildNow(buildAirfield);

export function* buildAirfield(light=lighting()) {
  const { box } = sharedShapes();
  const world = new CityLayer();
  const random = seeded(732);
  const sky = skyDome(light);
  world.add(sky);
  const grass = paint("#ffffff", 0, 1);
  grass.map = yield* buildCanvasMap(1024, 1024, function* (ctx) {
    ctx.fillStyle = "#778c59";
    ctx.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 290; i++) {
      ctx.fillStyle = ["#9a9e64", "#808f4d", "#ad9e67", "#637847", "#90a168"][i % 5];
      ctx.fillRect(random() * 1024, random() * 1024, 30 + random() * 130, 30 + random() * 150);
    }
    for (let i = 0; i < 25000; i++) {
      if (i % 1024 === 0) yield;
      ctx.fillStyle = i % 2 ? "#ffffff10" : "#00000012";
      ctx.fillRect(random() * 1024, random() * 1024, 3, 3);
    }
  });
  grass.map.wrapS = grass.map.wrapT = T.RepeatWrapping;
  // Cut a real opening for the runway instead of relying on depth precision
  // between two overlapping planes at shallow viewing angles.
  const terrain = new T.Shape();
  const extent = 100000;
  // ShapeGeometry rotates onto XZ, so negate Z for the shoreline.
  terrain.moveTo(-extent, -extent);
  terrain.lineTo(-extent, -harbor);
  terrain.lineTo(river.north, -harbor);
  terrain.lineTo(river.north, -river.end);
  terrain.lineTo(river.south, -river.end);
  terrain.lineTo(river.south, -harbor);
  terrain.lineTo(extent, -harbor);
  terrain.lineTo(extent, -extent);
  terrain.closePath();
  const opening = new T.Path();
  opening.moveTo(strip.end, -strip.halfWidth);
  opening.lineTo(strip.start, -strip.halfWidth);
  opening.lineTo(strip.start, strip.halfWidth);
  opening.lineTo(strip.end, strip.halfWidth);
  opening.closePath();
  terrain.holes.push(opening);
  for(const g of garages)if(!g.private) {
    const hole=new T.Path();
    hole.moveTo(g.x-lane,-g.z);
    hole.lineTo(g.x+lane,-g.z);
    hole.lineTo(g.x+lane,-g.z-run);
    hole.lineTo(g.x-lane,-g.z-run);
    hole.closePath();
    terrain.holes.push(hole);
  }
  grass.map.repeat.set(1 / 1350, 1 / 1350);
  const surface = new T.ShapeGeometry(terrain);
  surface.rotateX(-Math.PI / 2);
  const ground = mesh(world, surface, grass, [0, -0.09, 0]);
  ground.receiveShadow = true;

  yield;
  const peaks = new T.PlaneGeometry(16500, 16500, 115, 115);
  peaks.rotateX(-Math.PI / 2);
  const pos = peaks.attributes.position;
  const colors = new Float32Array(pos.count*3);
  const snow = new T.Color("#e3ebf1"), rock = new T.Color("#62727f"), trees = new T.Color("#455e58");
  for (let i = 0; i < pos.count; i++) {
    if (i % 1024 === 0) yield;
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const d = Math.hypot(x+900, z);
    const mountain = Math.sin(x / 540 + Math.sin(z / 759)) * Math.cos(z / 450);
    const h = Math.max(0, Math.min(1, (d - 2800) / 1900)) * (330 + 290 * mountain + random() * 155) - 10;
    // Leave a continuous corridor for the shared, driveable mountain terrain.
    const downtown=z< -330 && z> -1200 && x> -2000 && x<200;
    // Keep the mountains beyond the 36 approach and harbor traffic pattern.
    // The heavy jet turns onto final ~4 km south of the threshold.
    const corridor=T.MathUtils.smoothstep(x,680,1570)*
      (1-T.MathUtils.smoothstep(x,5160,6350))*
      (1-T.MathUtils.smoothstep(Math.abs(z+838),1700,2440));
    const peak=h-(h+10)*corridor;
    pos.setY(i,downtown ? -65:z>1190 && z<7100 && Math.abs(x+1000)<1750 ? -10:peak);
    (h > 620 ? snow : h > 380 ? rock : trees).toArray(colors,i*3);
  }
  peaks.setAttribute("color", new T.BufferAttribute(colors, 3));
  mesh(world, peaks, new T.MeshStandardMaterial({ vertexColors: true, flatShading: true }));
  yield;
  yield* buildRunway(world, random, light.lamps,light.front);
  const asphalt = paint("#4c515a", 0, 0.96);
  for (const x of [-27, -550]) {
    box(world, asphalt, [x, -0.025, -31], [20, 0.044, 30]);
  }

  return { world, sky };
}
