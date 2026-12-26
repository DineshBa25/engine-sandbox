import { avenues, halfRoad, laneCenter, roads, streets, type Point } from "./plan";

export type Junction = Point & {
  index: number;
  exits: Lane[];
  signal: boolean;
  offset: number;
};
export type Lane = {
  index: number;
  from: Junction; to: Junction;
  dx: number; dz: number;
  length: number; busy: boolean; offset: number;
};

export const junctions: Junction[] = [];
export const lanes: Lane[] = [];
const keys = new Map<string,Junction>();

// Derive both directions of every connected block from exactly the same
// cuts as the pavement. No phantom streets across the runway or river.
for (const road of roads) {
  const { alongX, x, z, length } = road;
  const center = alongX ? x : z;
  const cuts = (alongX ? streets : avenues).filter(v => Math.abs(v-center) <= length/2);
  if (cuts.length < 2) continue;
  let previous: Junction | undefined;
  for (const value of cuts) {
    const a = alongX ? value : x, b = alongX ? z : value;
    const key = a + ":" + b;
    let node = keys.get(key);
    if (!node) {
      node = { x:a, z:b, index:junctions.length, exits:[], signal:false,
        offset: (streets.indexOf(a)*9 + avenues.indexOf(b)*5) % 48 };
      keys.set(key,node);
      junctions.push(node);
    }
    if (previous) {
      for (const [from,to] of [[previous,node],[node,previous]]) {
        const distance = Math.hypot(to.x-from.x,to.z-from.z);
        const lane = { index:lanes.length, from,to, dx:(to.x-from.x)/distance, dz:(to.z-from.z)/distance,
          offset:laneCenter(alongX,alongX ? z : x), length:distance, busy:b <= -216 && b >= -1440 && a > -2320 && a < 400 };
        from.exits.push(lane);
        lanes.push(lane);
      }
    }
    previous = node;
  }
}
export const crossingCenter = halfRoad+1.85, crossingDepth = 2.7;
export const stopBar = crossingCenter+crossingDepth/2+1.5;
// The same arc lengths drive traffic, route previews and taxi meters.
export const tangent = 10.8;
export function turnSign(a: Lane, b: Lane) {
  return a.dx*b.dz-a.dz*b.dx;
}
// A right angle between different cross sections has unequal legs.
// Use the shorter leg for the circle and continue straight for the excess.
export function turnRadius(a:Lane,b:Lane,sign:number) {
  return tangent-Math.max(sign*a.offset,sign*b.offset);
}
export function turnLead(a:Lane,b:Lane,sign:number) {
  return Math.max(0,sign*(a.offset-b.offset));
}
export function turnLength(a: Lane, b: Lane) {
  const sign = turnSign(a,b);
  return sign ? turnRadius(a,b,sign)*Math.PI/2+Math.abs(a.offset-b.offset) : tangent*2;
}
export const crossings = junctions.filter(node => {
  // Select through junctions only: a crosswalk needs pavement at both ends.
  const {x,z} = node;
  node.signal = node.exits.length === 4 && x >= -2320 && x <= 540 &&
    ([-1300,-804,-420,400].includes(z) || (z < -216 && (x === -1220 || x === -490)));
  return node.signal;
});

// At a T, the terminating approach stops. On through corridors keep
// priority consistent block to block. The highway continues off-grid.
export function minorApproach(node:Junction,alongX:boolean) {
  if(node.signal || node.exits.length<3 || (node.x===-1000 && node.z===1260))return false;
  if(node.exits.length===3)return node.exits.filter(l=>!!l.dx===alongX).length===1;
  if(node.z===108 || node.z===-216)return !alongX;
  return alongX && [-1750,-1220,-1110,-1000,150].includes(node.x);
}

// Flags are indexed by the incoming lane. Every system reads the same
// decision, including the outbound end of the pavement strip.
export const stopLanes=lanes.filter(l=>minorApproach(l.to,!!l.dx));
const stops=new Uint8Array(lanes.length);
for(const lane of stopLanes)stops[lane.index]=1;
export const mustStop=(lane:Lane)=>stops[lane.index]===1;

// Opposing traffic shares a green interval. The clearance interval before
// the exclusive pedestrian phase lets a committed turn leave the junction.
export function signalTime(node: Junction, seconds: number) {
  return (seconds+node.offset)%48;
}
export function signalColor(node: Junction, alongX: boolean, seconds: number) {
  const t = signalTime(node, seconds) - (alongX ? 0 : 17);
  return t < 0 || t >= 15 ? "red" : t < 12 ? "green" : "amber";
}
export function walkTime(node: Junction, seconds: number) {
  return signalTime(node,seconds)-35;
}
