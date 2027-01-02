import { airfieldParking, halfRoad, localOffset, terminalGate, type Point } from "../plan";
import type { Driver, Guidance } from "../navigation";

// The parking aisle is private. Keep it out of the lane graph used by
// buses and taxis, but use the same measurements for paint and directions.
export const bayWidth=3.4,bayDepth=7.1;
export const visitorBays=[airfieldParking,{...airfieldParking,x:airfieldParking.x+bayWidth}];
export const inboundX=terminalGate.x-localOffset,outboundX=terminalGate.x+localOffset;
export const turnIn=-142,align=-112;
const bayIndex=(x:number)=>x>airfieldParking.x+bayWidth/2 ? 1:0;
const delta=(a:Point,b:Point)=>Math.hypot(b.x-a.x,b.z-a.z);
function length(points:Point[]){
  let metres=0;
  for(let i=1;i<points.length;i++)metres+=delta(points[i-1],points[i]);
  return Math.round(metres);
}

export function onVisitorDrive(p:Point){
  return p.z>terminalGate.z+halfRoad && p.z<-89 && p.x>=-36 && p.x<=-8;
}

// A smooth lane change leaves a straight approach before the first bay
// stripe. The last few metres are long enough to square up the pickup.
function approach(bay:Point){
  const points=[{x:inboundX,z:terminalGate.z+halfRoad}];
  for(let i=0;i<=12;i++)points.push({
    x:inboundX+(bay.x-inboundX)*(.5-.5*Math.cos(i*Math.PI/12)),
    z:turnIn+(align-turnIn)*i/12,
  });
  return [...points,{x:bay.x,z:bay.z}];
}
const approaches=visitorBays.map(approach);
export const toAirfield=approaches[0];
export const approachMetres=length([{x:inboundX,z:terminalGate.z},...toAirfield]);

export function guideToBay(p:Driver,state:Guidance){
  const {width,length:long,offset}=p.body??{width:1.9,length:4.8,offset:0};
  const c=Math.cos(p.heading),s=Math.sin(p.heading);
  const x=p.x+offset*c,z=p.z+offset*s;
  const index=bayIndex(x),bay=visitorBays[index],dx=Math.abs(x-bay.x),dz=bay.z-z;
  const across=dx+(Math.abs(c)*long+Math.abs(s)*width)/2;
  const along=Math.abs(dz)+(Math.abs(s)*long+Math.abs(c)*width)/2;
  const aligned=across<=bayWidth/2;
  const inside=aligned && along<=bayDepth/2;
  const path=approaches[index];
  const tail=path.filter(point=>point.z>z);
  state.street=undefined;
  state.points=[{x,z},...(tail.length ? tail:[bay])];
  state.metres=length(state.points);
  state.next=state.metres;
  if(inside){
    state.next=0;
    if(Math.abs(p.speed??0)>=.15)state.instruction="Stop here";
    else {
      state.instruction="Arrived";
      state.points=[];
      state.metres=0;
    }
  }else if(aligned)state.instruction=dz*s>0 ? "Back up":"Pull forward";
  else if(z>align && dx<bayWidth/2){
    state.instruction="Straighten";
    state.next=0;
  }else if(z>align && x<bay.x){
    state.instruction="Back up";
    state.next=Math.round(z-align);
  }else{
    state.instruction="Park left";
    state.next=Math.max(0,Math.round(turnIn-z));
    state.street="Visitor bays";
  }
}

// Reverse into the open aisle, turn on the paved forecourt, then pick
// up the outbound lane. Never draw a line through the hangar or fence.
export function gateExit(p:Driver){
  // Remember which bay was used. Crossing the bay divider on the way
  // out must not move the turn or ask for reverse again partway round.
  const x=visitorBays[bayIndex(p.x)].x;
  let reversing=p.x>-19 && p.z>-121 && -Math.sin(p.heading)>.6;
  return (driver:Driver,state:Guidance,dx:number)=>{
    if(driver.z<=-121 || -Math.sin(driver.heading)<.6)reversing=false;
    guideToGate(driver,state,dx,x,reversing);
  };
}

function guideToGate(p:Driver,state:Guidance,dx:number,x:number,back:boolean){
  const start={x:p.x,z:p.z},exit={x:outboundX,z:terminalGate.z};
  const path=[start];
  const forward=-Math.sin(p.heading);
  const turning=forward>-.45 && p.z>-136;
  if(turning){
    const z=-122,r=7.5;
    if(back)path.push({x,z});
    const angle=Math.acos(Math.min(1,Math.max(-1,forward)));
    for(let i=1;i<=10;i++){
      const a=angle+(Math.PI-angle)*i/10;
      path.push({x:x+r*(Math.cos(a)-1),z:z+r*Math.sin(a)});
    }
  }
  if(p.z>-144)path.push({x:outboundX,z:-144});
  path.push(exit);
  state.points=path.concat(state.points);
  const remaining=length(path);
  state.metres+=remaining;
  state.next=back ? Math.round(p.z+122):turning ? 0:remaining;
  state.instruction=back ? "Back up":turning ? "Turn around":dx>0 ? "Turn right":dx<0 ? "Turn left":"Continue";
  state.street=turning ? undefined:dx ? "Airport Rd":"Terminal Rd";
}
