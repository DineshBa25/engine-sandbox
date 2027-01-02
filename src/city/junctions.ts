import { stationBlock, stationExits } from "./fuel";
import { airportAxis, avenues, fourLaneBlock, halfRoad, laneCenter, localOffset, meadowRoad, medianOffset, outerOffset, roads, streets, terminalGate, type Point } from "./plan";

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
  length: number; busy: boolean; offset: number; outer?:number; leftBay?: ReturnType<typeof turnPocket>; pairedBay: boolean;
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
          offset:laneCenter(alongX,alongX ? z : x), length:distance, busy:b <= -216 && b >= -1440 && a > -2320 && a < 400,
          outer:(alongX ? z===airportAxis:fourLaneBlock(x,from.z,to.z)) ? outerOffset:undefined,pairedBay:false };
        from.exits.push(lane);
        lanes.push(lane);
      }
    }
    previous = node;
  }
}
export const pineAvenue=400;
export const marketStreet=-420;
export const crossingCenter = halfRoad+1.85, crossingDepth = 2.7;
// Nine longitudinal bars centred across the roadway, including the
// terrain side of Westview where the city pavement shader ends.
export const crossingBars={width:.59,pitch:1.75,eachSide:4};
export const stopBar = crossingCenter+crossingDepth/2+1.5;
// Keep the 32:24 taper to storage proportions of the painted approach.
// On a 110 m block two 41 m pockets leave 2.6 m of neutral median.
// The shorter storage still takes an 8 m bus and a van with a gap.
function turnPocket(length:number) {
  const taper=length*4/7,storage=length-taper;
  let extra=0;
  for(let i=0;i<64;i++) {
    const t=(i+.5)/64;
    extra+=(Math.hypot(1,6*medianOffset*t*(1-t)/taper)-1)*taper/64;
  }
  return {length,taper,storage,entry:stopBar+length,extra};
}
export const standardBay=turnPocket(56), compactBay=turnPocket(41);

export function reverseLane(lane:Lane) {
  return lane.to.exits.find(exit=>exit.to===lane.from)!;
}
// The same arc lengths drive traffic, route previews, bus arrivals and taxi meters.
export const tangent = 10.8;
export function turnSign(a: Lane, b: Lane) {
  return a.dx*b.dz-a.dz*b.dx;
}
// The left-turn stop line is on the street axis. Other movements keep
// the through lane all the way up to the intersection.
// A right turn both starts and ends in the curb lane. Left turns keep
// the inside lane. There is still one route edge per block and direction.
export const receivingOffset=(lane:Lane,sign:number)=>sign>0 && lane.outer ? lane.outer:lane.offset;
export const approachOffset=(lane:Lane,sign:number)=>sign<0 && lane.leftBay ? 0:receivingOffset(lane,sign);
// A continuing street with one receiving lane needs advance arrows
// and a sign. T intersections and the terminal entrance are separate.
export function curbLaneEnds(lane:Lane){
  return !!lane.outer && lane.to.exits.some(e=>e.dx===lane.dx && e.dz===lane.dz && !e.outer);
}

// On a two-lane approach, through drivers can keep either track only
// if both continue. Otherwise the curb lane must turn right.
export function assignedTrack(lane:Lane,next:Lane){
  const sign=turnSign(lane,next);
  if(sign || !next.outer)return approachOffset(lane,sign);
}
export function usesBay(lane:Lane,next:Lane) {
  return !!lane.leftBay && turnSign(lane,next)<0;
}
export const changeStart=18;
export function committedToApproach(lane:Lane,distance:number) {
  return lane.outer ? distance>=changeStart:!!lane.leftBay && lane.length-distance<=lane.leftBay.entry;
}
export function bayProgress(lane:Lane,distance:number) {
  const bay=lane.leftBay!;
  return Math.max(0,Math.min(1,(distance-lane.length+bay.entry)/bay.taper));
}
// The slope is zero at both ends of the lane change. Traffic, steering
// animation and the map follow the same cubic curve.
export const bayOffsetAt=(lane:Lane,t:number)=>lane.offset*(1-t*t*(3-2*t));
export const baySlope=(lane:Lane,t:number)=>-6*lane.offset*t*(1-t)/lane.leftBay!.taper;
// A left turn under a signal has a straight waiting position just
// beyond the stripes. The bus advances another 95 cm before steering,
// leaving its rear bumper 30 cm clear of the 8.5 m inner stripe edge.
export const carHold=5.15;
const leftHold=(bus:boolean)=>bus ? 4.2:carHold;
// Where both left turns have a median pocket, ease to the left after
// the stop bar. Finish straight before the cyclist's waiting position.
// This moves the two arcs apart without moving any wheels in the queues.
export const turnShift=.55, shiftLength=stopBar-carHold-.85;
export const shiftProgress=(remaining:number)=>Math.min(1,Math.max(0,(stopBar-remaining)/shiftLength));
export const shiftSlope=(t:number)=>-6*turnShift*t*(1-t)/shiftLength;
// A wide early arc into a two-lane side street cuts through the nose
// of a car waiting to pull out. Stay on the through road until 5.15 m
// short of the centre and complete the turn in the receiving lane.
// Keep the full turning circle for buses and the wider divided roads.
function squareLeft(a:Lane,b:Lane,bus:boolean){
  return a.to.signal || (!bus && a.to.exits.length===3 && a.offset===localOffset &&
    b.offset===localOffset && !mustStop(a));
}
export function turnRadius(a:Lane,b:Lane,sign:number,bus=false) {
  if(sign<0 && squareLeft(a,b,bus))return leftHold(bus)+b.offset;
  return tangent-Math.max(sign*approachOffset(a,sign),sign*receivingOffset(b,sign));
}
export function turnLead(a:Lane,b:Lane,sign:number,bus=false) {
  if(sign<0 && squareLeft(a,b,bus))return tangent-leftHold(bus);
  return Math.max(0,sign*(approachOffset(a,sign)-receivingOffset(b,sign)));
}
export function turnLength(a: Lane, b: Lane, bus=false) {
  const sign = turnSign(a,b);
  if(!sign)return tangent*2;
  // Round the corner by replacing a radius on each straight leg with
  // a quarter circle. Both legs may extend beyond the tangency points.
  // The offset takes the same distance off the straight exit.
  const shift=a.pairedBay && sign<0 && !bus ? turnShift:0;
  return 2*tangent-sign*(approachOffset(a,sign)+receivingOffset(b,sign))+turnRadius(a,b,sign,bus)*(Math.PI/2-2)-shift;
}

// Integrate the extra wheel travel after the stop bar once. Keep this
// out of turnLength, which is also the exit threshold in lane coordinates.
let shiftExtra=0;
for(let i=0;i<64;i++) {
  const t=(i+.5)/64;
  shiftExtra+=(Math.hypot(1,shiftSlope(t))-1)*shiftLength/64;
}
export function legLength(lane:Lane,next:Lane,bus=false) {
  const extra=usesBay(lane,next) ? lane.leftBay!.extra+(lane.pairedBay && !bus ? shiftExtra:0):0;
  return lane.length-2*tangent+turnLength(lane,next,bus)+extra;
}
export const crossings = junctions.filter(node => {
  // Select through junctions only: a crosswalk needs pavement at both ends.
  const {x,z} = node;
  node.signal = node.exits.length === 4 && x >= -2320 && x <= 540 &&
    ([-1300,-804,marketStreet,pineAvenue].includes(z) || (z < -216 && (x === -1220 || x === -490)));
  return node.signal;
});

// Reserve the viaduct median on Market St. Where both ends have signals
// leave a hatched separator between opposing entries, even on the bridge.
for(const lane of lanes) {
  if(!lane.to.signal || lane.offset!==medianOffset || (lane.dx && lane.from.z===marketStreet))continue;
  const available=(lane.length-2*stopBar-2)/(lane.from.signal ? 2:1);
  if(available>=standardBay.length)lane.leftBay=standardBay;
  else if(available>=compactBay.length)lane.leftBay=compactBay;
}
for(const lane of lanes)if(lane.leftBay) {
  const through=lane.to.exits.find(l=>l.dx===lane.dx && l.dz===lane.dz)!;
  lane.pairedBay=!!reverseLane(through).leftBay;
}

export const birchJunction=keys.get("-1220:108")!;
export const vistaJunction=keys.get("-1220:250")!;
// Westview has three city lanes leaving it. The fourth approach lies
// on the surveyed Ridge Highway terrain, beyond the street graph.
export const ridgeJunction=keys.get("-1000:1260")!;
// The private orchard drive continues Marina Way across Southport.
// Only the three public arms carry scheduled traffic.
export const orchardJunction=keys.get("740:-1150")!;
export const airfieldJunction=keys.get(terminalGate.x+":"+terminalGate.z)!;
// Mark every existing arm of these unsignalized junctions. The minor
// roads already get transverse lines from their stop sign assemblies.
export const depotBirch=keys.get("-1750:108")!,depotAirport=keys.get("-1750:-216")!;
export const pierJunctions=[keys.get("-1110:-1440")!,keys.get("-1000:-1440")!];
// The walk from Bay Produce to the tower crosses Crown on the stop
// controlled side. Library remains the through road on the other axis.
export const crownJunction=keys.get("-1000:-516")!;
const willow=stationBlock.z-stationBlock.width/2-halfRoad;
export const fuelJunctions=stationExits.map(({x})=>keys.get(x+":"+willow)!);
// Include both the quiet cross streets and the signals on the way to
// the waterfront. Only the former need new priority markings.
const onUnion=({x,z}:Point)=>x===fuelJunctions[0].x && z<willow && z>pierJunctions[0].z;
const unionWalks=junctions.filter(n=>onUnion(n) && !n.signal);
// The four residential blocks returning from the highway have three
// priority crossings. Meadow stops, Central, Union and Library continue.
export const meadowJunctions=[-1220,-1110,-1000].map(x=>keys.get(x+":"+meadowRoad)!);
// A single column carries the luminaire, street blades and octagon so
// no light pole can obscure STOP. The first southbound driveway fills
// the curb 11.77–16.57 m out. Keep the traffic stop point at the bar.
export function meadowPost(node:Point,side:number){
  return {x:node.x-side*(side>0 ? 17.35:stopBar),z:node.z+side*(halfRoad+.59)};
}
export const markedJunctions=[vistaJunction,birchJunction,depotBirch,depotAirport,...fuelJunctions,...unionWalks,
  crownJunction,...pierJunctions,ridgeJunction,orchardJunction,...meadowJunctions];
// Two bridgeheads have a narrow deck in place of the pair of landings.
export const hasRamps=(n:Point)=>n.z===pineAvenue || (n.z===marketStreet && n.x!==-780 && n.x!==-630) || onUnion(n);
// The waterfront and the airfield continue across the ends of the side
// streets. These T junctions have two ramps on the far curb, not corners.
export const straightEastCurb=(n:Junction)=>n===birchJunction || pierJunctions.includes(n);
export function minorApproach(node:Junction,alongX:boolean) {
  if(node.signal || node.exits.length<3)return false;
  if(node===ridgeJunction)return alongX;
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

// Leave the two vehicle phases and block-to-block offsets intact. After
// the last turn clears, allow 7 s to start and 3.5 ft/s from curb to curb.
// The final three seconds of clearance show a steady hand, without digits.
export const walkStart=35, walkWindow=7, walkBuffer=3;
export const walkClearance=Math.ceil(2*halfRoad/(3.5*.3048));
export const countdownLength=walkClearance-walkBuffer;
export const signalCycle=walkStart+walkWindow+walkClearance;
export function signalTime(node: Junction, seconds: number) {
  return (seconds+node.offset)%signalCycle;
}
export function signalColor(node: Junction, alongX: boolean, seconds: number) {
  const t = signalTime(node, seconds) - (alongX ? 0 : 17);
  return t < 0 || t >= 15 ? "red" : t < 12 ? "green" : "amber";
}
export function walkTime(node: Junction, seconds: number) {
  return signalTime(node,seconds)-walkStart;
}
export function walkCountdown(t:number) {
  if(t<walkWindow)return 0;
  return Math.max(0,Math.ceil(walkWindow+countdownLength-t));
}
