import { lanes, tangent, turnLength, turnSign, type Lane } from "../junctions";
import { halfRoad, motors, paws, type Point } from "../plan";

export const bayOffset=halfRoad-1.4;
export const pullout=12;
function rank(name:string,x:number,avenue:number,dir:number,tip:string) {
  const lane=lanes.find(l=>l.from.z===avenue && l.dx===dir &&
    (x-l.from.x)*dir>0 && (x-l.from.x)*dir<l.length)!;
  return {name,x,z:avenue+dir*bayOffset,tip,lane,heading:Math.atan2(0,dir),
    distance:(x-lane.from.x)*dir,curb:{x,z:avenue+dir*(halfRoad+1.39)}};
}

export const ranks=[
  rank("Market Street",-389,-420,-1,"Alder Coffee is right here. Try the house roast."),
  rank("Harbor Pier",-1083,-1440,-1,"Follow the boardwalk to the big wheel."),
  rank("Crown Center",-1051,-516,-1,"Look for the gold sign. The glass lift goes up to the sky deck."),
  rank("Ballpark",-2190,-612,-1,"Gate 04 is right here. Take a penalty for Alder!"),
  rank("Pine Hills",-1184,400,-1,"Quiet out here, except for the dogs."),
  rank("Airfield gate",-83,-216,-1,"The runway is just east of the hangars."),
  rank("East Bank",-544,-420,-1,"Central Books is the next block south, toward Market Station."),
  rank("Market 45",-306,-420,1,"The market's a short walk back along this side."),
  rank(motors.name,motors.x-9,-216,-1,"Look for the orange stripe. Walk up to any car for a test drive."),
  rank(paws.name,paws.x-8,-216,-1,"The coffee van is right here. Maple's waiting by the park gate."),
];
export type Rank=typeof ranks[number];
// A parked player can close the approach to the original stand. A second
// signed bay on the opposite curb keeps the stop available for return trips.
const returnX=[-378,-1068,-1064,-2174,-1170,-83,-544,-306,motors.x+5,paws.x+8];
export const bays=[...ranks,...ranks.map(({name,lane},i)=>rank(name,returnX[i],lane.from.z,-lane.dx,
  "We're across the street. Use the crossing at the corner."))];

export function nearbyRank(p:Point) {
  let nearest:Rank|undefined, best=24;
  for(const r of bays) {
    const d=Math.hypot(p.x-r.curb.x,p.z-r.curb.z);
    if(d<best) {best=d;nearest=r;}
  }
  return nearest;
}

export type Itinerary={from:Rank;to:Rank;path:Lane[];metres:number};
export function itinerary(from:Rank,to:Rank,path:Lane[]):Itinerary {
  let metres=to.distance-from.distance;
  for(let i=1;i<path.length;i++) {
    metres+=path[i-1].length-2*tangent+turnLength(path[i-1],path[i]);
  }
  return {from,to,path,metres};
}

// A state is a directed block, not just a junction: the cab must approach
// the signed side of the street and can't double back through an intersection.
export function routesFrom(start:Lane,closed:ReadonlySet<Lane>) {
  const cost=new Map([[start,0]]);
  const previous=new Map<Lane,Lane>();
  const open=new Set([start]);
  while(open.size) {
    let lane=start, best=Infinity;
    for(const edge of open) {
      const value=cost.get(edge)!;
      if(value<best) {lane=edge;best=value;}
    }
    open.delete(lane);
    for(const next of lane.to.exits) {
      if(next.to===lane.from || closed.has(next)) continue;
      const distance=best+lane.length-2*tangent+turnLength(lane,next)+
        (turnSign(lane,next) ? 22:0)+(lane.to.signal ? 45:0);
      // Identical bends taken in a different order can differ by a few
      // ulps. Keep the first route when the distances agree to a micron.
      if(distance>=(cost.get(next)??Infinity)-1e-6) continue;
      previous.set(next,lane);
      cost.set(next,distance);
      open.add(next);
    }
  }
  return (end:Lane)=>{
    if(!previous.has(end)) return;
    const path=[end];
    while(path[0]!==start) path.unshift(previous.get(path[0])!);
    return path;
  };
}

export function routeOptions(from:Rank,closed:ReadonlySet<Lane>) {
  const route=routesFrom(from.lane,closed);
  return ranks.flatMap((r,i)=>{
    const to=closed.has(r.lane) ? bays[ranks.length+i]:r;
    const path=route(to.lane);
    return path && to.name!==from.name ? [itinerary(from,to,path)] : [];
  }).sort((a,b)=>a.metres-b.metres);
}
