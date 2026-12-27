import { committedToApproach, lanes, legLength, type Lane } from "../junctions";
import type { Motorist } from "../mobility";
import { routesFrom } from "../taxi/routes";
import type { Resident } from "../people";
import type { Rider } from "./dispatch";

function address(name:string,x:number,avenue:number,dx:number,who:string,item:string,reply:string) {
  const lane=lanes.find(l=>l.dx===dx && l.from.z===avenue && (x-l.from.x)*dx>0 && (l.to.x-x)*dx>0)!;
  const distance=dx*(x-lane.from.x);
  return {name,lane,distance,who,item,reply,x,z:avenue+8.36*dx};
}
// Stops are on the shop's own side of the road, clear of taxi bays and
// parked cars. Routes can include any connected street or a player detour.
export const stops=[
  address("Gear Works",-389,-516,1,"Ty","Patch kits","Perfect! Two flats this morning and we were out of patches."),
  address("First Light",-389,-516,-1,"Mina","House roast","I can smell that roast through the bag. Thanks!"),
  address("North Star Books",-591,-420,-1,"Eli","Story proofs","The final chapter! I've waited weeks for this."),
];
export const runIn=12, exchange=7, leave=exchange+3.55;
export type Drop={index:number;elapsed:number};
export type Job={index:number;route:Lane[];remaining:number;reply?:string;done?:boolean};
export const firstJob=():Job=>({index:0,route:[],remaining:0});
export const stopped=(b:Rider)=>!!b.bike.drop && b.bike.drop.elapsed>0 && b.bike.drop.elapsed<exchange;

// Milliseconds plus one keep "assigned, still approaching" distinct from
// an unassigned rider while sharing the existing traffic packet.
const stride=leave*1000+1;
export function mode(b:NonNullable<Motorist["bike"]>) {
  const d=b.drop;
  return Number(!!b.sprint)+2*(d ? 1+stride*d.index+Math.round(d.elapsed*1000):0);
}
export function validMode(flags:number,lane:Lane) {
  if(!Number.isInteger(flags) || flags<0) return false;
  const encoded=Math.floor(flags/8)-1;
  return encoded<0 || stops[Math.floor(encoded/stride)]?.lane===lane;
}
export function readMode(flags:number,b:NonNullable<Motorist["bike"]>) {
  b.sprint=!!(flags&4);
  const encoded=Math.floor(flags/8)-1;
  b.drop=encoded<0 ? undefined:{index:Math.floor(encoded/stride),elapsed:(encoded%stride)/1000};
}

export function navigate(job:Job,b:Rider) {
  if(job.done) return;
  const drop=b.bike.drop;
  if(drop?.index===job.index) {
    const stop=stops[drop.index];
    if(drop.elapsed>=exchange) job.reply=stop.reply;
    job.remaining=Math.max(0,stop.distance-b.distance);
    if(drop.elapsed<leave) return;
    job.route=[];
    if(job.index===stops.length-1) {
      job.done=true;
      return;
    }
    job.index++;
    job.reply=undefined;
  }
  const stop=stops[job.index];
  if(b.lane===stop.lane && b.distance<=stop.distance-runIn && !b.admitted) {
    b.bike.drop={index:job.index,elapsed:0};
    job.route=[b.lane];
    job.remaining=stop.distance-b.distance;
    return;
  }
  // Compute a new route only when entering a block or choosing a detour.
  const manual=b.admitted || b.bike.chosen || committedToApproach(b.lane,b.distance);
  if(job.route[0]!==b.lane || (manual && job.route[1]!==b.next)) {
    if(job.route[1]===b.lane && !manual) job.route.shift();
    else {
      const keep=manual || b.lane===stop.lane;
      const start=keep ? b.next:b.lane;
      const path=start===stop.lane ? [start]:routesFrom(start,new Set())(stop.lane);
      job.route=keep ? [b.lane,...(path??[start])]:path??[b.lane,b.next];
    }
    if(!manual && job.route[1]) b.next=job.route[1];
  }
  let metres=stop.distance-b.distance;
  for(let i=0;i<job.route.length-1;i++) {
    const l=job.route[i];
    metres+=legLength(l,job.route[i+1]);
  }
  job.remaining=metres;
}

export function stopGap(drop:Drop,b:Motorist,dt:number) {
  const gap=stops[drop.index].distance-b.distance;
  if(drop.elapsed>=leave) return Infinity;
  if(gap<.001 && b.speed<.001) drop.elapsed=Math.min(leave,drop.elapsed+dt);
  return Math.max(0,gap);
}

export function pullOver(drop:Drop,b:Motorist) {
  const stop=stops[drop.index],d=b.distance-stop.distance;
  if(b.lane!==stop.lane || d>=24) {
    b.bike!.drop=undefined;
    return;
  }
  if(Math.abs(d)>runIn) return;
  const k=Math.PI/runIn,a=(7.19-b.lane.offset)*.5;
  b.z+=b.lane.dx*a*(1+Math.cos(k*d));
  b.heading+=Math.atan(-a*k*Math.sin(k*d));
}

export function recipient(b:Rider,appear:(r:Resident)=>void) {
  const drop=b.bike.drop;
  if(!drop) return;
  const {x,z,distance,lane}=stops[drop.index];
  const delta=distance-b.distance;
  if(delta>60) return;
  const t=drop.elapsed-exchange;
  const angle=Math.atan2(b.z-z,b.x-x);
  appear({id:97842+drop.index,x:x-.18*lane.dx,z,height:.125,
    facing:angle,shirt:["#f18a32","#47928c","#b24149"][drop.index],walking:false,
    speaking:Math.abs(delta)<.5 && t<2,phone:delta>3,sheltered:true,
    parcel:t>=.56});
}
