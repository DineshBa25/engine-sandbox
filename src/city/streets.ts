import { birchLane, centralAvenue, centralBlocks } from "./central";
import { airportAxis, airportCurb, airportEdge, bridges, halfRoad, river } from "./plan";
import { airportStops, bayZ, openings, stallHalf, terminalCars } from "./airportBays";
import { Quaternion, Vector3 } from "three";
import type { City } from "./scenery";
import { trafficLights } from "./signals";
import { lamp, libraryLights } from "./libraryLights";
import { pavement } from "./roadSurface";

function bridge(city: City, z: number) {
  const { box, beam, part, solids } = city;
  const center = (river.north + river.south)/2;
  const paint = z === -420 ? "#db4b33" : z === -804 ? "#287889" : "#e6a046";
  box("#454f58",center,-.87,z,134,1.68,20);
  // Each pair of uprights shares two crossbeams spanning the road.
  if(z===-420)for(const dx of [-39,39]){
    box(paint,center+dx,31,z,1.7,2,17.6);
    box(paint,center+dx,20,z,1.7,1,17.6);
  }
  for (const side of [-1,1]) {
    const edge = z+8.8*side;
    box("#aaaebb",center,.12,edge,134,.24,1.75);
    box("#303e4b",center,1,edge,134,.23,.23);
    solids.add(center,edge,134,.3,1.2);
    for (let x=-64;x<=64;x+=4) box("#425261",center+x,.48,edge,.14,1,.14);
    for (const dx of [-39,39]) {
      // Keep the pier caps under the deck. The former top at +0.5 m
      // broke through both the sidewalk and the outside shoulder.
      box("#687681",center+dx,-3.05,edge,5,2.9,4);
      if (z !== -420) continue;
      box(paint,center+dx,17.5,edge,2.4,35,2);
      part("light","#fff1b9",center+dx,35.1,edge,2.2,.26,1.9);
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

function centralStreet(city:City){
  for(const x of city.pine.birch.gardens)city.planting.island(x,-1,birchLane);
  for(const {side,gardens} of city.pine.central){
    for(const z of gardens)city.planting.treeIsland(z,side);
  }
  for(const {mid} of centralBlocks) {
    // Stagger the luminaires in the gaps between crowns. Offset the
    // middle one from the path to leave the entire apron open.
    for(const [d,side] of [[-55,1],[-28,-1],[3.9,1],[28,-1],[55,1]]){
      lamp(city,centralAvenue+side*(halfRoad+.47),mid+d,side,true);
    }
  }
}

function airportParking(city:City){
  // Concrete extensions meet the asphalt at its edge. There is no
  // underlying sidewalk, so the wheels stay at street height.
  for(const {left,right,side} of openings){
    const centre=(right+left)/2,length=right-left,depth=airportCurb-halfRoad;
    city.part("approach","#575b61",centre,-.09,airportAxis+side*(halfRoad+depth/2),length,.18,depth);
    city.box("#d5d0c6",centre,.055,airportAxis+side*(airportCurb+.04),length,.021,.08,true);
  }
  const width=airportCurb-airportEdge;
  function white(x:number,side:number){
    for(const s of [-1,1]){
      city.box("#eeeadd",x+s*stallHalf,.007,bayZ(side),.11,.009,width-.18,true);
      city.box("#eeeadd",x+s*(stallHalf-.54),.007,airportAxis+side*(airportEdge+.15),.91,.009,.11,true);
    }
    city.box("#f2ede3",x,.007,airportAxis+side*(airportCurb-.12),stallHalf*2-.12,.009,.095,true);
  }
  // Stripe the buffer between the last white corner and the taxi box.
  // Leave the full approach before the visitor bay unmarked.
  const diagonal=new Quaternion().setFromAxisAngle(new Vector3(0,1,0),.6);
  for(const {x} of airportStops)for(const side of [-1,1]){
    white(x,side);
    for(const d of [5.45,7.35,9.25])
      city.part("box","#efe8d8",x+side*d,.007,bayZ(side),.14,.009,2.3,true,diagonal);
  }
  for(const x of terminalCars)white(x,-1);
}

export function streetNetwork(city: City) {
  pavement(city);
  airportParking(city);
  for (const z of bridges) bridge(city,z);
  libraryLights(city);
  centralStreet(city);
  return trafficLights(city);
}
