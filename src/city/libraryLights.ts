import {Quaternion,Vector3} from "three";
import { bench } from "./commons";
import { cornerExtent, placeCorner, walkWidth } from "./curbRamps";
import { crossingCenter, crownJunction, fuelJunctions, lanes, meadowJunctions, meadowPost, orchardJunction, pierJunctions, ridgeJunction } from "./junctions";
import { orchardSeats,trailhead } from "./orchardEntry";
import { cedarBench } from "./architecture/greenway";
import { curbHeight } from "./paving";
import { halfRoad } from "./plan";
import type { City } from "./scenery";

const iron="#344856",aluminium="#85959b",brass="#b27b40";
const setback=crossingCenter+5.9,verge=halfRoad+.47;

// A shared pole and luminaire, with the arm pointing across the road.
export function lamp(city:City,x:number,z:number,side:number,alongZ:boolean) {
  const {box,part,solids,shade}=city;
  const dx=alongZ ? -side:0,dz=alongZ ? 0:-side;
  const lx=x+dx*3.64,lz=z+dz*3.64;
  box("#999a91",x,.19,z,.414,.38,.414,true);
  part("column",iron,x,.67,z,.236,.69,.236,true);
  part("column",iron,x,4.22,z,.139,6.84,.139);
  part("column",brass,x,1.02,z,.24,.062,.24,true);
  box(aluminium,x,7.63,z,.18,.082,.18,true);
  solids.add(x,z,.41,.41,.38);
  solids.add(x,z,.17,.17,7.67);
  box(iron,x+dx*1.79,7.51,z+dz*1.79,alongZ ? 3.58:.115,.115,alongZ ? .115:3.58);
  city.beam(aluminium,[x,6.48,z],[x+dx*2.24,7.5,z+dz*2.24],.068);
  box(iron,lx,7.51,lz,alongZ ? 1.07:.446,.16,alongZ ? .446:1.07);
  box(aluminium,lx,7.419,lz,alongZ ? .986:.4,.046,alongZ ? .4:.986,true);
  part("light","#ffe3b8",lx,7.367,lz,alongZ ? .914:.354,.055,alongZ ? .354:.914);
  shade.posts.push({x:lx,y:7.34,z:lz,facing:-side,alongZ});
  shade.pool(lx,lz,14,false,.57);
  shade.pool(lx,lz,14,true,.17);
  // The reflector throws more light down the block than onto facades.
  for(const d of [-6,6])shade.pool(lx+dx+dz*d,lz+dz+dx*d,13,false,.42);
}

export function libraryLights(city:City) {
  // Walk away from the airfield in both directions. The first pole
  // on each approach lights the pedestrian from the driver's side.
  for(const lane of lanes) {
    if(lane.from.x!==-1000 || lane.dz!==Math.sign(lane.from.z) || !lane.dz)continue;
    const count=Math.round(lane.length/48);
    for(let i=0;i<count;i++) {
      const side=i%2 ? lane.dz:-lane.dz;
      const z=lane.to.z-lane.dz*(setback+i*lane.length/count);
      lamp(city,lane.from.x+side*verge,z,side,true);
    }
  }

  // Light pedestrians from the approach side of each crossing, just
  // upstream of the warning signs. Leave the curb flares unobstructed.
  for(const node of meadowJunctions)for(const side of [-1,1]){
    const post=meadowPost(node,side);
    lamp(city,post.x,post.z,side,false);
    // The first loop already covers Library from the airfield.
    if(node.x!==-1000 || side===1)lamp(city,node.x+side*verge,node.z+side*setback,side,true);
  }
  for(const node of [...pierJunctions,crownJunction])for(const side of [-1,1]){
    lamp(city,node.x-side*setback,node.z+side*verge,side,false);
  }

  // Carry the light past the produce market and the taxi rank. Start
  // just beyond the stop post at Union Square, outside its curb ramp.
  const avenue=crownJunction.exits.find(e=>e.dx===-1)!;
  const spacing=(avenue.length-2*setback)/3;
  for(let i=1;i<=3;i++){
    const side=i%2 ? -1:1;
    lamp(city,crownJunction.x-setback-i*spacing,crownJunction.z+side*verge,side,false);
  }

  // Union Square, from the forecourt to the pier. Place one pole on
  // the approach side of each crossing, then fill the block between
  // them. The last block stops short of the Harbor Drive lights.
  const union=fuelJunctions[0],pier=pierJunctions[0];
  lamp(city,union.x+verge,union.z+setback,1,true);
  for(const lane of lanes) {
    if(lane.from.x!==union.x || lane.dz!==-1 || lane.from.z>union.z || lane.to.z<pier.z)continue;
    const span=lane.length-2*setback;
    const intervals=Math.ceil(span/33);
    for(let i=0;i<=intervals;i++) {
      const side=i===intervals || i%2 ? 1:-1;
      lamp(city,union.x+side*verge,lane.from.z-setback-i*span/intervals,side,true);
    }
  }

  // Southport runs across the end of Marina Way. Place the luminaires
  // upstream of the two zebras and leave the corner flares clear.
  for(const {x,z,side} of orchardSeats){
    const u=orchardJunction.x+halfRoad,v=orchardJunction.z+side*halfRoad;
    lamp(city,orchardJunction.x+side*verge,orchardJunction.z+side*setback,side,true);
    placeCorner(city,u,v,1,side);
    // Three abutting slabs fill the inside of the L and extend the
    // landing for the bench, its companion space and a level way out.
    function slab(left:number,right:number,near:number,far:number){
      city.part("approach","#bbb8ab",u+(left+right)/2,curbHeight-.12,
        v+side*(near+far)/2,right-left,.24,far-near);
    }
    slab(walkWidth,cornerExtent,walkWidth,cornerExtent);
    slab(cornerExtent,6.48,0,cornerExtent);
    slab(0,6.48,cornerExtent,10.8);
    cedarBench(city,{x,z},1);
    city.shade.pool(x,z,6.3,false,.47);
  }

  // A short sloped slab meets the compacted path at the western gate.
  // Account for the farm mesh's 9 cm recess below the street datum.
  const {x:start,z:gate,run,width}=trailhead;
  for(const side of [-1,1])
    city.shade.pool(trailhead.fence-.315,gate+side*trailhead.opening/2,4.35,false,.54);
  const drop=curbHeight+.09,len=Math.hypot(run,drop);
  const centre=start+run/2,mid=curbHeight-drop/2;
  const tilt=new Quaternion().setFromAxisAngle(new Vector3(0,0,1),-Math.atan2(drop,run));
  city.part("gradedApproach","#bbb8ab",centre-.09*drop/len,mid-.09*run/len,gate,len,.18,width,false,tilt);
  city.pavingTops.add(centre,gate,run,width,mid,-drop/run);

  // The forest side has no city blocks. Give the benches their own
  // landings and match both ramp faces to the lowered city corners.
  const {x,z}=ridgeJunction;
  lamp(city,x+verge,z+setback,1,true);
  for(const side of [-1,1]) {
    lamp(city,x-side*setback,z+side*verge,side,false);
    const u=x+side*halfRoad,v=z+halfRoad;
    placeCorner(city,u,v,side,1);
    const tail=cornerExtent-walkWidth;
    const middle=walkWidth+tail/2;
    city.part("approach","#bbb8ab",u+side*middle,curbHeight-.12,v+middle,tail,.24,tail);
    const span=9.5-cornerExtent;
    city.part("approach","#bbb8ab",u+side*(cornerExtent+span/2),curbHeight-.12,v+cornerExtent/2,span,.24,cornerExtent);
    bench(city,x+side*13.9,z+halfRoad+2.9,1,curbHeight);
  }
}
