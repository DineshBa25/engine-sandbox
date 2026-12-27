import { crossingCenter, lanes } from "./junctions";
import { halfRoad } from "./plan";
import type { City } from "./scenery";

// Work back from each crosswalk. Alternate sides between luminaires,
// leaving the curb cuts, signs and the Library Street bus berth clear.
export function libraryLights(city:City) {
  const {box,part,solids,shade}=city;
  const iron="#344856",aluminium="#85959b",brass="#b27b40";
  for(const lane of lanes) {
    if(lane.from.x!==-1000 || lane.from.z>-216 || lane.dz!==-1)continue;
    const count=Math.round(lane.length/48);
    for(let i=0;i<count;i++) {
      const side=i%2 ? -1:1;
      const z=lane.to.z+crossingCenter+5.9+i*lane.length/count;
      const x=lane.from.x+side*(halfRoad+.47);
      const lens=x-side*3.64;
      box("#999a91",x,.19,z,.414,.38,.414,true);
      part("column",iron,x,.67,z,.236,.69,.236,true);
      part("column",iron,x,4.22,z,.139,6.84,.139);
      part("column",brass,x,1.02,z,.24,.062,.24,true);
      box(aluminium,x,7.63,z,.18,.082,.18,true);
      solids.add(x,z,.41,.41,.38);
      solids.add(x,z,.17,.17,7.67);
      box(iron,x-side*1.79,7.51,z,3.58,.115,.115);
      city.beam(aluminium,[x,6.48,z],[x-side*2.24,7.5,z],.068);
      box(iron,lens,7.51,z,1.07,.16,.446);
      box(aluminium,lens,7.419,z,.986,.046,.4,true);
      part("light","#ffe3b8",lens,7.367,z,.914,.055,.354);
      shade.posts.push({x:lens,y:7.34,z,facing:-side,alongZ:true});
      shade.pool(lens,z,14,false,.57);
      shade.pool(lens,z,14,true,.17);
      // The reflector throws more light down the block than onto facades.
      for(const d of [-6,6])shade.pool(lens-side,d+z,13,false,.42);
    }
  }
}
