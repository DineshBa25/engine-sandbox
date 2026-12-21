import * as T from "three";
import { canvasMap } from "../aircraft/geometry";
import { halfRoad as r, roads, streets, avenues, bridges, river } from "./plan";
import type { City } from "./scenery";
import { trafficLights } from "./signals";
import { wetPavement } from "./weather/pavement";

function pavement({ world, random, shade, front }: City) {
  const map = canvasMap(512,512,c => {
    c.fillStyle = "#474d55";
    c.fillRect(0,0,512,512);
    for (let i=0; i<30000; i++) {
      c.fillStyle = i%2 ? "#fff1" : "#0001";
      c.fillRect(random()*512,random()*512,2,2);
    }
    for (const side of [0,1]) {
      const shade = c.createLinearGradient(0,512*side,0,512*side + (side ? -68 : 68));
      shade.addColorStop(0,"#12142199");
      shade.addColorStop(1,"#12142100");
      c.fillStyle = shade;
      c.fillRect(0,0,512,512);
      c.fillStyle = "#efeee3";
      c.fillRect(0,side ? 495 : 13,512,4);
      for (const x of [0,256]) c.fillRect(x,side ? 430 : 78,91,4);
      c.fillStyle = "#f8ba53";
      c.fillRect(0,side ? 259 : 249,512,4);
    }
  });
  map.wrapS = T.RepeatWrapping;
  const positions: number[] = [], uvs: number[] = [];
  const intersections = new Set<string>();
  for (const road of roads) {
    const { alongX, x, z, length } = road;
    const center = alongX ? x : z;
    const cuts = (alongX ? streets : avenues).filter(v => Math.abs(v-center) <= length/2);
    if (cuts.length < 2) {
      // Access to the apron is an unmarked lane.
      continue;
    }
    for (const value of cuts) {
      const a = alongX ? value : x, b = alongX ? z : value;
      if (!intersections.has(a+":"+b)) {
        intersections.add(a+":"+b);
        const junction = new T.Vector3(a,0,b);
        for (const [u,v] of [[-1,-1],[-1,1],[1,1],[-1,-1],[1,1],[1,-1]]) {
          positions.push(junction.x+u*r,0,junction.z+v*r);
          uvs.push(.5+u*.15,.32+v*.1);
        }
      }
    }
    for (let i=1; i<cuts.length; i++) {
      const start = cuts[i-1]+r, end = cuts[i]-r;
      for (const [u,v] of [[0,-1],[0,1],[1,1],[0,-1],[1,1],[1,-1]]) {
        const d = u ? end : start;
        positions.push(alongX ? d : x-v*r,0,alongX ? z+v*r : d);
        uvs.push(u*(end-start)/16, (v+1)/2);
      }
    }
  }
  const surface = new T.BufferGeometry();
  surface.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  surface.setAttribute("uv",new T.Float32BufferAttribute(uvs,2));
  surface.computeVertexNormals();
  const asphalt = new T.Mesh(surface,new T.MeshStandardMaterial({ map, roughness: .98 }));
  shade.receive(asphalt.material);
  wetPavement(asphalt.material,front);
  asphalt.receiveShadow = true;
  world.add(asphalt);
}

function bridge(city: City, z: number) {
  const { box, beam, part, solids } = city;
  const center = (river.north + river.south)/2;
  const paint = z === -420 ? "#db4b33" : z === -804 ? "#287889" : "#e6a046";
  box("#454f58",center,-.87,z,134,1.68,20);
  for (const side of [-1,1]) {
    const edge = z+8.8*side;
    box("#aaaebb",center,.12,edge,134,.24,1.75);
    box("#303e4b",center,1,edge,134,.23,.23);
    solids.add(center,edge,134,.3,1.2);
    for (let x=-64;x<=64;x+=4) box("#425261",center+x,.48,edge,.14,1,.14);
    for (const dx of [-39,39]) {
      box("#687681",center+dx,-2,edge,5,5,4);
      if (z !== -420) continue;
      box(paint,center+dx,17.5,edge,2.4,35,2);
      part("light","#fff1b9",center+dx,35.1,edge,2.2,.26,1.9);
      box(paint,center+dx,31,z,1.7,2,17.6);
      box(paint,center+dx,20,z,1.7,1,17.6);
      beam(paint,[center+dx,34,edge],[center+Math.sign(dx)*65,1,edge],.44);
    }
    const height = (i: number) => z === -420 ? 8+26*(i/39)**2 : 18-16*(i/65)**2;
    const span = z === -420 ? 39 : 65;
    for (let i=-span;i<span;i+=6.5) {
      beam(paint,[center+i,height(i),edge],[center+i+6.5,height(i+6.5),edge],z === -420 ? .56 : 1.3);
      beam(paint,[center+i,height(i),edge],[center+i,.6,edge],.22);
      part("light",z===-804 ? "#83fff7":"#ffcf79",center+i,height(i)+(z===-420 ? .36:.75),edge,.43,.3,.43);
      if(i%13===0) {
        part("light","#fff3d1",center+i,1.21,edge,.44,.19,.29);
        city.shade.pool(center+i,edge,13,z===-804,.86);
      }
    }
  }
}

export function streetNetwork(city: City) {
  pavement(city);
  city.box("#494e55",-27,-.035,-193,16,.065,30);
  for (const z of bridges) bridge(city,z);
  return trafficLights(city);
}
