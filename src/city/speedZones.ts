import { lanes, pierJunctions, type Lane } from "./junctions";

// The airfield separates the downtown and residential stretches.
const marina=-1150;
const pierStreets=new Set(pierJunctions.map(node=>node.x));
export const signDistance=25;
export function postedMph(lane:Lane) {
  if(lane.dx && lane.from.z===-1440)return 20;
  if(lane.dz && lane.from.x===-1000 && lane.from.z>=108)return 25;
  if(lane.dz && pierStreets.has(lane.from.x) && lane.from.z<=-216)
    return Math.max(lane.from.z,lane.to.z)<=marina ? 20:25;
  return undefined;
}

export const speedSigns=lanes.filter(lane=>{
  if(!postedMph(lane))return false;
  const {from}=lane;
  if(lane.dz && from.z>=108)return from.signal || [108,710,1070,1260].includes(from.z);
  if(lane.dz)return from.signal || from.z===marina || from.z===-216 || from.z===-1440;
  return from.exits.length===2 || [-2320,-1940,-1610,-1330,-1000,-350,150,540].includes(from.x);
});

const mph=.44704;
const limits=lanes.map(lane=>(postedMph(lane)??Infinity)*mph);
const changes=lanes.map(lane=>lane.dz && pierStreets.has(lane.from.x) && lane.from.z===marina);
const drops=lanes.map(lane=>lane.dz===-1 && pierStreets.has(lane.to.x) && lane.to.z===marina);

// Distances on a through movement run past the intersection centre until
// the next lane takes over. Keep one continuous braking profile across it.
export function zoneSpeed(lane:Lane,next:Lane,distance:number,front:number,grip=1,pace=1) {
  const i=lane.index;
  if((drops[i] && next.dz===lane.dz) || (changes[i] && distance<signDistance)) {
    if(lane.dz>0)return 20*mph*pace;
    // Reach the limit with the front bumper level with the sign.
    const toSign=Math.max(0,signDistance-distance+(drops[i] ? lane.length:0)-front);
    return Math.min(25*mph*pace,Math.sqrt((20*mph*pace)**2+2*1.45*grip*toSign));
  }
  return limits[i]*pace;
}
