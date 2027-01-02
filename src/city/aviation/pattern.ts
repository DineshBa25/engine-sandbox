import { stopway,strip } from "../../aircraft/flight";
import {airfieldParking} from "../plan";
import type { Point, Pose } from "../plan";

export const flightLine=[
  {tail:"N42PA",kind:"sport",name:"Falcon",paint:"#e6382b",trim:"#701721"},
  {tail:"N58AC",kind:"trainer",name:"Skylark",paint:"#168b93",trim:"#10325c"},
  {tail:"N93KT",kind:"sport",name:"Falcon",paint:"#ffb212",trim:"#262d40"},
  {tail:"N16JS",kind:"trainer",name:"Skylark",paint:"#466fde",trim:"#182c54"},
] as const;
export type Livery=typeof flightLine[number];
export const callsigns=[...flightLine,{tail:"N738PA",name:"Alder Air 738"}] as const;
export type Track=Pose & {speed:number; phase:string; power:number; id:number; missed:boolean};
// Keep the viewing party outside the 738 wing sweep on A and the coffee
// counter on the flight school side of the apron service lane.
export const lookout={x:airfieldParking.x,z:airfieldParking.z+7};
export const kiosk={x:-46,z:-109};
export const byScope=(p:Point)=>Math.hypot(p.x-lookout.x,p.z-lookout.z)<3.6;

// Left traffic on 36, west of the terminal. All aircraft fly the same
// speed schedule, offset in time, so nobody catches a slower plane on final.
const south=1260,north=-2250,radius=410;
const length=south-north,arc=Math.PI*radius,lap=2*(length+arc);
const stations=[
  [0,39],[south-350,33],[south+250,31],[south+334,30],
  [south+635,41],[south+1450,45],[length,44],[length+arc,44],[lap-arc,39],[lap,39],
];
let period=0;
const legs=stations.slice(1).map(([end,speed],i)=>{
  const [start,v]=stations[i];
  const dt=2*(end-start)/(v+speed);
  const at=period;
  period+=dt;
  return {start,v,at,dt,a:(speed-v)/dt};
});
export const circuitSeconds=period;
const ramp=(u:number)=>u<0 ? 0:u>1 ? 1:u*u*(3-2*u);

function level(s:number) {
  // Three-degree glide with a tangent flare and a separate climb-out.
  if(s<=south+150) return .0524*(south+210-s);
  if(s<south+270) return .0524*(south+270-s)**2/240;
  if(s<length) {
    const u=Math.max(0,s-south-440);
    return .1*(u<180 ? u*u/360:u<1440 ? u-90:1535-Math.max(0,1810-u)**2/740);
  }
  if(s<lap-arc) return 153.5;
  const u=(s-lap+arc)/arc;
  const end=.0524*(south+210);
  return 153.5+(end-153.5)*ramp(u)+arc*.0524*u*u*(1-u);
}

function station(time:number,id:number) {
  const clock=time+id*period/flightLine.length+27;
  const turn=Math.floor(clock/period);
  const local=clock-turn*period;
  const leg=legs.find(l=>local<l.at+l.dt)??legs[legs.length-1];
  const t=local-leg.at;
  return {s:leg.start+t*(leg.v+leg.a*t*.5),speed:leg.v+leg.a*t,turn};
}

export type Miss={turn:number; at:number};
export function flightAt(time:number,id:number,miss?:Miss):Track {
  const {s,speed,turn}=station(time,id);
  let x=south-s,z=0,heading=0,bank=0;
  let phase=x> -150 ? "Final":x> -270 ? "Flare":x> -440 ? "Touch and go":"Climb";
  if(s>=length) {
    const outbound=s<length+arc;
    if(!outbound && s<lap-arc) {
      x=north+s-length-arc;
      z=radius*2;
      heading=-Math.PI;
      phase="Downwind";
    } else {
      const d=s-(outbound ? length:lap-arc);
      const a=d/radius;
      x=outbound ? north-radius*Math.sin(a):south+radius*Math.sin(a);
      z=radius*(outbound ? 1-Math.cos(a):1+Math.cos(a));
      heading=outbound ? -a:-a-Math.PI;
      bank=-Math.atan(speed*speed/(9.81*radius))*ramp(Math.min(d,arc-d)/122);
      phase=outbound ? "Crosswind":"Base";
    }
  }
  const missed=!!miss && miss.turn===turn && s>=miss.at && s<length;
  if(missed) phase="Go-around";
  function altitude(d:number) {
    if(!missed || !miss) return level(d);
    const climb=d-miss.at;
    const t=ramp(climb/125);
    const escape=level(miss.at)+.096*Math.max(0,climb)**2/(climb+108);
    const blend=ramp((d-south-470)/(length-south-470));
    return level(d)+(escape-level(d))*t*(1-blend);
  }
  const height=altitude(s);
  const slope=(altitude(s+1)-altitude(s-1))*.5;
  const roll=height===0;
  const pitch=roll ? 0:Math.atan(slope)+.055*ramp(height/3);
  const power=missed ? 1:s>lap-arc || x> -325 && s<length ? .29:s<length ? .29+.71*ramp((-325-x)/110):.66;
  return {id,x,z,height,heading,bank,pitch,power,phase,speed,missed};
}

// Only one circuit can be in the landing window at a time. Keep the
// decision for that pass even if a crossing car immediately clears the strip.
export function circuit() {
  const tracks=flightLine.map((_,i)=>flightAt(0,i));
  let misses:(Miss|null)[]=flightLine.map(()=>null);
  function update(time:number,car:Pose,pilot:Pose,live:boolean,walker?:Pick<Pose,"x"|"z"|"height">) {
    const occupied=(p:Pick<Pose,"x"|"z"|"height">)=>
      p.height<6 && Math.abs(p.z)<strip.halfWidth+3 && p.x>=stopway.north && p.x<=stopway.south;
    const conflict=occupied(car) || walker && occupied(walker) ||
      (live || pilot.x< -70) && pilot.x<500 && pilot.x>=stopway.north && pilot.height<105 && Math.abs(pilot.z)<68;
    for(let i=0;i<tracks.length;i++) {
      const {s,turn}=station(time,i);
      const decision=misses[i];
      if(decision && (decision.turn!==turn || s>=length)) misses[i]=null;
      if(conflict && !misses[i] && s>=south-490 && s<south+440) misses[i]={turn,at:s};
      tracks[i]=flightAt(time,i,misses[i]??undefined);
    }
  }
  function restore(data:unknown) {
    if(!Array.isArray(data) || data.length!==tracks.length ||
       !data.every(m=>m===null || m && Number.isSafeInteger(m.turn) &&
         Number.isFinite(m.at) && m.at>=south-490 && m.at<south+440)) return;
    misses=data.slice();
  }
  return {tracks,update,restore,snapshot:()=>misses.slice()};
}

export const radar:{tracks:Track[]}={tracks:[]};
