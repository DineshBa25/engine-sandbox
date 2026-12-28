import * as T from "three";
import { buildCanvasMap, canvasMap, mesh, paint, sharedShapes } from "./geometry";
import { strip } from "./flight";
import { arrivalExit,exits,taxi } from "./taxiways";
import { returnTaxiway } from "./returnTaxiway";
import { approachLights } from "./approach";
import type { WeatherFront } from "../city/weather/conditions";
import { airfieldSurface } from "./airfieldSurface";

function* pavement(random: () => number) {
  const asphalt = paint("#ffffff", 0, 0.97);
  // Bake paint into the surface so the lines never fight the pavement for
  // depth, even looking down the entire strip from the pilot seat.
  asphalt.map = yield* buildCanvasMap(8192, 512, function* (c) {
    c.scale(8192 / (strip.start - strip.end), 512 / (strip.halfWidth * 2));
    c.translate(-strip.end, strip.halfWidth);
    c.fillStyle = "#50555b";
    c.fillRect(strip.end, -16, 1600, 32);
    for (let x = strip.end; x < strip.start; x += 8) {
      c.fillStyle = "#181d2229";
      c.fillRect(x, -16, 0.13, 32);
      for (let z = -16; z < 16; z += 8) {
        c.fillStyle = "rgba(190,204,210," + random() * 0.07 + ")";
        c.fillRect(x, z, 8, 8);
        c.fillStyle = "#19192244";
        c.fillRect(x, z, 8, 0.06);
      }
    }
    for (let i = 0; i < 37000; i++) {
      if (i % 1024 === 0) yield;
      c.fillStyle = i % 2 ? "#fff1" : "#0001";
      c.fillRect(strip.end + random() * 1600, random() * 32 - 16, 0.21, 0.12);
    }
    c.fillStyle = "#fffef0";
    for (const side of [-1, 1]) {
      c.fillRect(strip.end, side * 15.4, 1600, 0.23);
      for (let i = 0; i < 5; i++) {
        const z = side * (1.85 + i * 2.75) - 0.83;
        for (const x of [30, -1537]) c.fillRect(x, z, 27, 1.66);
      }
      for (const x of [-261, -1255]) c.fillRect(x, side * 9 - 2, 36, 4);
      for (const x of [-102,-415,-1098,-1396]) {
        for (let i = 0; i < 2; i++) c.fillRect(x, side * (7 + 2 * i) - 0.65, 22, 1.3);
      }
    }
    for (let x = -68; x > -1450; x -= 42) c.fillRect(x, -0.22, 21, 0.44);
    for (const [x, number] of [[-16, "36"], [-1464, "18"]] as const) {
      c.save();
      c.translate(x, 0);
      c.rotate((number === "36" ? -1 : 1) * Math.PI / 2);
      c.scale(0.52, 1);
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.font = "bold 24px sans-serif";
      c.fillText(number, 0, 0);
      c.restore();
    }
    c.fillStyle = "#191b1d17";
    for (let i = 0; i < 420; i++) {
      const x = (i % 2 ? -250 : -1240) + (random() - 0.5) * 280;
      c.fillRect(x, (random() - 0.5) * 6, 10 + random() * 40, 0.22);
    }
    // Lead-off lines follow the turn all the way onto the taxiways.
    for(const {x} of exits){
      for(const side of [-1,1]){
        c.beginPath();
        c.moveTo(x+side*taxi.radius,0);
        c.arcTo(x,0,x,-strip.halfWidth,taxi.radius);
        c.lineWidth=.49;c.strokeStyle="#382c1d";c.stroke();
        c.lineWidth=.22;c.strokeStyle="#ffc345";c.stroke();
      }
      c.fillStyle="#4c515a";
      c.fillRect(x-taxi.halfWidth,-15.6,taxi.halfWidth*2,.63);
      c.fillStyle="#ffc345";c.fillRect(x-.11,-15.6,.22,.63);
    }
  });
  return asphalt;
}

export function* buildRunway(world: T.Group, random: () => number, lamps:{value:number}, front:WeatherFront) {
  const { box, rod } = sharedShapes();
  const surface=yield* pavement(random);
  yield;
  airfieldSurface(surface,front,"runway");
  const runway = mesh(world, new T.PlaneGeometry(strip.start - strip.end, 2 * strip.halfWidth),
    surface, [(strip.end + strip.start) / 2, 0, 0]);
  runway.rotation.x = -Math.PI / 2;
  runway.receiveShadow = true;
  approachLights(world,lamps,front);
  returnTaxiway(world,front);
  const black = paint("#22262d");
  const amber = paint("#ffba27");
  for (const {name,x} of exits) {
    const sign = paint("#ffffff");
    sign.map = canvasMap(512, 128, c => {
      c.fillStyle = "#fcb02b";
      c.fillRect(0, 0, 512, 128);
      c.fillStyle = "#11151f";
      c.font = "bold 90px sans-serif";
      c.fillText(name, 47, 94);
      c.fillRect(160, 57, 278, 18);
      c.fill(new Path2D("M390 20L477 66L390 112Z"));
    });
    box(world, black, [x + 16, 0.36, -21], [0.22, 0.96, 3.7]);
    mesh(world, new T.PlaneGeometry(3.62, 0.89), sign, [x + 16.12, 0.36, -21]).rotation.y = Math.PI / 2;
    if(x!==arrivalExit.x)box(world,amber,[x,0,(taxi.apron-strip.halfWidth)/2],[.25,.009,-taxi.apron-strip.halfWidth]);
  }
  const white = paint("#f5f6fc");
  const orange = paint("#f2491f");
  rod(world, white, [-140, 0, 38], [-140, 7.8, 38], 0.08);
  for (let i = 0; i < 5; i++) {
    const sleeve = mesh(world, new T.CylinderGeometry(0.52 - 0.06*i, 0.46 - 0.06*i, 0.75, 16, 1, true),
      i % 2 ? white : orange, [-140, 7.68 - i * 0.31, 38.4 + 0.68 * i]);
    sleeve.rotation.x = -1.15;
  }
}
