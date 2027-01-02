import * as T from "three";
import { buildCanvasMap, mesh, paint, sharedShapes } from "./geometry";
import { pavedHalfWidth,stopway,strip } from "./flight";
import { arrivalExit,exits,taxi } from "./taxiways";
import { returnTaxiway } from "./returnTaxiway";
import {wideStand,throat} from "./alderStand";
import {wideApron} from "./wideApron";
import { approachLights,thresholds } from "./approach";
import type { WeatherFront } from "../city/weather/conditions";
import { airfieldSurface } from "./airfieldSurface";

// One asphalt mesh and one texture, with the same openings in the meadow.
// The 7.5 m shoulders stop at the white thresholds.
export const runwayPanels=[
  [stopway.north,strip.end,-strip.halfWidth,strip.halfWidth],
  [strip.end,strip.start,-pavedHalfWidth,pavedHalfWidth],
  [strip.start,stopway.south,-strip.halfWidth,strip.halfWidth],
] as const;
const span=stopway.south-stopway.north;
const middle=(strip.start+strip.end)/2;

function runwayGeometry(){
  const positions:number[]=[],uv:number[]=[],indices:number[]=[];
  for(const [a,b,left,right] of runwayPanels){
    const i=positions.length/3;
    for(const x of [a,b])for(const z of [left,right]){
      positions.push(x-middle,-z,0);
      uv.push((x-stopway.north)/span,.5-z/(2*pavedHalfWidth));
    }
    indices.push(i,i+1,i+2,i+2,i+1,i+3);
  }
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

function paintStopways(c:CanvasRenderingContext2D){
  for(const {x,approach:s} of thresholds){
    const length=s>0 ? stopway.south-x:x-stopway.north;
    c.save();
    c.translate(x,0);
    c.scale(s,1);
    c.fillStyle="#41464a";
    c.fillRect(0,-pavedHalfWidth,length,2*pavedHalfWidth);
    c.fillStyle="#191c225c";
    for(let i=0;i<length;i+=6)c.fillRect(i,-strip.halfWidth,.12,2*strip.halfWidth);
    for(let z=-24;z<=24;z+=6)c.fillRect(0,z,length,.09);
    // AC 150/5340-1M, Fig A-9. On these short stopways the first tip
    // touches the sill, then a 45° pair every 15 m points back to it.
    c.beginPath();
    for(let d=0;d<=length-12;d+=15){
      const side=Math.min(length-d-1,strip.halfWidth-1);
      c.moveTo(d+side,-side);
      c.lineTo(d,0);
      c.lineTo(d+side,side);
    }
    c.lineWidth=1.55;c.strokeStyle="#292924";c.stroke();
    c.lineWidth=1;c.strokeStyle="#ffca38";c.stroke();
    c.restore();
  }
}

function* pavement(random: () => number) {
  const asphalt = paint("#ffffff", 0, 0.97);
  // Bake paint into the surface so the lines never fight the pavement for
  // depth, even looking down the entire strip from the pilot seat.
  asphalt.map = yield* buildCanvasMap(8192, 512, function* (c) {
    const length=strip.start-strip.end, half=strip.halfWidth;
    c.scale(8192/span,512/(2*pavedHalfWidth));
    c.translate(-stopway.north,pavedHalfWidth);
    // Both shoulders are load-bearing pavement, outside the white edges.
    // Keep the exits in this same texture so there is no second coplanar mesh.
    c.fillStyle="#45494c";
    c.fillRect(strip.end,-pavedHalfWidth,length,pavedHalfWidth*2);
    c.fillStyle="#50555b";
    c.fillRect(strip.end,-half,length,half*2);
    for(let x=strip.end;x<strip.start;x+=8){
      if((x-strip.end)%512===0)yield;
      c.fillStyle="#181d2229";
      c.fillRect(x,-pavedHalfWidth,.13,pavedHalfWidth*2);
      for(let z=-pavedHalfWidth;z<pavedHalfWidth;z+=7.5){
        c.fillStyle="rgba(190,204,210,"+random()*.07+")";
        c.fillRect(x,z,8,7.5);
        c.fillStyle="#19192244";
        c.fillRect(x,z,8,.06);
      }
    }
    paintStopways(c);
    for(let i=0;i<37000;i++){
      if(i%1024===0) yield;
      c.fillStyle=i%2 ? "#fff1":"#0001";
      c.fillRect(stopway.north+random()*span,(random()-.5)*2*pavedHalfWidth,.21,.12);
    }
    c.fillStyle="#fffef0";
    for(const side of [-1,1])c.fillRect(strip.end,side*(half-.52)-.23,length,.46);
    for(const {x,approach:s,number} of thresholds){
      c.save();
      c.translate(x,0);
      c.rotate(-s*Math.PI/2);
      // Negative canvas Y points into the runway from each threshold.
      // Sixteen stripes on a 60 m runway with a double centre gap.
      for(const side of [-1,1]){
        for(let i=0;i<8;i++)c.fillRect(side*(2.7+i*3.6)-.9,-36,1.8,30);
        c.fillRect(side*13.5-3,-345,6,45);
        for(const [d,n] of [[150,3],[450,2],[600,1]]){
          for(let i=0;i<n;i++)c.fillRect(side*(10.5+3*i)-.9,-d-22,1.8,22);
        }
      }
      c.scale(.6,1.18);
      c.textAlign="center";
      c.textBaseline="middle";
      c.font="bold 24px sans-serif";
      c.fillText(String(number),0,-57);
      c.restore();
    }
    const spacing=60, dash=36;
    const count=Math.floor((length-180-dash)/spacing);
    const first=(length-count*spacing-dash)/2;
    for(let i=0;i<=count;i++)c.fillRect(strip.end+first+i*spacing,-.45,dash,.9);
    c.fillStyle="#191b1d17";
    for(let i=0;i<420;i++){
      const {x,approach:s}=thresholds[i%2];
      const tread=i%4<2 ? -1:1;
      c.fillRect(x-s*(300+random()*260),tread*(1+random()*6),-s*(10+random()*40),.22);
    }
    // D receives a right turn from 36 and a pushback facing 18.
    const {x:exit,radius:r}=wideStand;
    c.fillStyle="#4c515a";
    c.fillRect(exit-throat,-pavedHalfWidth,2*throat,strip.shoulder+1);
    c.beginPath();
    c.arc(exit+r,-r,r,Math.PI/2,Math.PI);
    c.moveTo(exit-r,0);
    c.arc(exit-r,-r,r,Math.PI/2,0,true);
    c.lineWidth=.58;c.strokeStyle="#382c1d";c.stroke();
    c.lineWidth=.3;c.strokeStyle="#ffc345";c.stroke();
    for(const {x} of exits){
      c.fillStyle="#4c515a";
      c.fillRect(x-taxi.halfWidth,-pavedHalfWidth,taxi.halfWidth*2,strip.shoulder+1);
      for(const side of [-1,1]){
        c.beginPath();
        c.moveTo(x+side*taxi.radius,0);
        c.arcTo(x,0,x,-taxi.radius,taxi.radius);
        c.lineTo(x,-pavedHalfWidth);
        c.lineWidth=.49;c.strokeStyle="#382c1d";c.stroke();
        c.lineWidth=.24;c.strokeStyle="#ffc345";c.stroke();
      }
    }
  });
  return asphalt;
}

export function* buildRunway(world: T.Group, random: () => number, lamps:{value:number}, front:WeatherFront) {
  const { box, rod } = sharedShapes();
  const surface=yield* pavement(random);
  yield;
  airfieldSurface(surface,front,"runway");
  const runway = mesh(world,runwayGeometry(),surface,[middle,0,0]);
  runway.name="Port Alder / runway 18/36 and stopways";
  runway.rotation.x = -Math.PI / 2;
  runway.receiveShadow = true;
  approachLights(world,lamps,front);
  returnTaxiway(world,front);
  wideApron(world,front,lamps);
  const amber = paint("#ffba27");
  for (const {x} of exits) {
    if(x!==arrivalExit.x)box(world,amber,[x,0,(taxi.apron-pavedHalfWidth)/2],[.25,.009,-taxi.apron-pavedHalfWidth]);
  }
  const sock=pavedHalfWidth+18;
  const white = paint("#f5f6fc");
  const orange = paint("#f2491f");
  rod(world, white, [-140, 0, sock], [-140, 7.8, sock], 0.08);
  for (let i = 0; i < 5; i++) {
    const sleeve = mesh(world, new T.CylinderGeometry(0.52 - 0.06*i, 0.46 - 0.06*i, 0.75, 16, 1, true),
      i % 2 ? white : orange, [-140, 7.68 - i * 0.31, sock + .4 + 0.68 * i]);
    sleeve.rotation.x = -1.15;
  }
}
