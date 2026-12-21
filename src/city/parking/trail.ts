import {overlapsBody} from "../parked";
import {roadBodies,type RoadModel} from "../fleet/specs";
import {parkingBlocked} from "./layout";
import {cab} from "./cabPlan";
import {apron,circuit,endWall,floorY,kiosk,lane,near,run,turn,worldPoint,type Garage} from "./sites";
import {raceStop} from "./circuit/plan";

import {annex,scopeStop,type Venue} from "./sites";
import {teaStop} from "./verger/plan";
import {consoleStop} from "./atelier/plan";
import {songbook} from "./jazz/plan";
import {feeding} from "./reef/plan";
import {threshold} from "./reserve/plan";

import {skyStop} from "./aurora/plan";
import {bowlStop} from "./rialto/plan";
import {grillStop} from "./ember/plan";
import {diveStop} from "./tidewater/plan";
const destinations={Tea:teaStop,Paint:consoleStop,Jazz:songbook,Reef:feeding,Vault:threshold,Stars:skyStop,
  Bowl:bowlStop,Grill:grillStop,Dive:diveStop};
export type Stop="Car"|"Lift"|"Pay"|"View"|"Race"|Venue["stop"];
type Point={u:number;v:number};
type Marker=Point & {angle:number};
export function liftDoor(g:Garage) {
  const {u,v}=cab(g);
  return {u,v:v-1.38};
}
const distance=(a:Point,b:Point)=>Math.hypot(a.u-b.u,a.v-b.v);

// Walk out to the driver's door rather than through the bonnet. Seed both
// sides so a car standing against a wall is still reachable from the aisle.
function doors(car:Marker,kind:RoadModel) {
  const theta=car.angle*Math.PI/180,w=roadBodies[kind].width/2+.7;
  return [-w,w].map(d=>({u:car.u-d*Math.sin(theta),v:car.v+d*Math.cos(theta)}));
}

// One backwards flood per destination, not one search per camera frame.
// Grid borders are outside the walls and can never enter the queue.
export function deckTrail(g:Garage,n:number,stop:Stop,kind:RoadModel,car?:Marker) {
  const height=floorY(g,n);
  const driver=car && {...worldPoint(g,car.u,car.v),height,pitch:0,bank:0,
    heading:car.angle*Math.PI/180-(g.private ? Math.PI:Math.PI/2)};
  const max=g.private ? Math.ceil(circuit.end):annex(g,n)?.end??run+apron;
  const far=endWall(g);
  function clear(u:number,v:number,r:number,edge=0) {
    if(u<=-apron || u>=max || v<=near || v>=far)return false;
    // Give the wall ends and drop-offs a wider berth when picking grid nodes.
    if(u>=-edge && u<=run+edge) {
      if((n<g.levels || n%2) && Math.abs(v)<lane+edge)return false;
      if((n<g.levels || !(n%2)) && Math.abs(v-turn)<lane+edge)return false;
    }
    const {x,z}=worldPoint(g,u,v);
    return parkingBlocked(x,z,height,r)===false && !(driver && overlapsBody(kind,driver,x,z,undefined,r+.02));
  }
  const cols=(max+apron)*2+1,rows=(far-near)*2+1;
  const cell=({u,v}:Point)=>Math.round((v-near)*2)*cols+Math.round((u+apron)*2);
  const point=(id:number)=>({u:(id%cols)/2-apron,v:Math.floor(id/cols)/2+near});
  const goals=stop==="View" && g.above && n===g.levels ? [scopeStop]:
    stop==="Race" && g.private ? [raceStop]:
    stop===annex(g,n)?.stop ? [destinations[stop]]:
    stop==="Car" && car ? doors(car,kind):stop==="Pay" && !g.private ?
    [{u:kiosk.u,v:kiosk.v-1.18}]:[liftDoor(g)];
  const next=new Int16Array(rows*cols).fill(-1);
  const queue=new Int16Array(next.length);
  let length=0;
  for(const goal of goals){
    const id=cell(goal),{u,v}=point(id);
    if(clear(u,v,.36)){
      queue[length++]=id;
      next[id]=id;
    }
  }
  const steps=[1,-1,cols,-cols];
  for(let i=0;i<length;i++){
    const from=queue[i];
    for(const offset of steps){
      const id=from+offset;
      if(next[id]!==-1)continue;
      const {u,v}=point(id);
      if(!clear(u,v,.36,.91)){next[id]=-2;continue;}
      next[id]=from;
      queue[length++]=id;
    }
  }
  function sight(a:Point,b:Point) {
    const samples=Math.ceil(distance(a,b)*10);
    for(let i=1;i<samples;i++) {
      const t=i/samples;
      if(!clear(a.u+(b.u-a.u)*t,a.v+(b.v-a.v)*t,.344))return false;
    }
    return true;
  }
  return (start:Point)=>{
    if(!clear(start.u,start.v,.29))return;
    const root=cell(start);
    let id=root;
    if(!(next[id]>=0)){
      const close=steps.concat(cols+1,cols-1,-cols+1,-cols-1).map(d=>root+d)
        .filter(j=>next[j]>=0).sort((a,b)=>distance(start,point(a))-distance(start,point(b)));
      id=close.find(j=>sight(start,point(j)))??-1;
      if(id<0)return;
    }
    const chain=[point(id)];
    while(next[id]!==id){
      id=next[id];
      chain.push(point(id));
    }
    const path=[start];
    let metres=0;
    // Pull each run taut, retaining turns only at obstructions. Check the
    // continuous walker footprint so diagonal lines cannot clip car corners.
    let first=0;
    while(first<chain.length){
      const last=path[path.length-1];
      let end=first,limit=chain.length-1;
      while(end<limit){
        const mid=Math.ceil((end+limit)/2);
        if(sight(last,chain[mid]))end=mid;
        else limit=mid-1;
      }
      const p=chain[end];
      if(end===first && !sight(last,p))return;
      path.push(p);
      metres+=distance(last,p);
      first=end+1;
    }
    return {path,metres:Math.round(metres)};
  };
}

export function bearing(from:Marker,to:Point) {
  const delta=Math.atan2(to.v-from.v,to.u-from.u)-from.angle*Math.PI/180;
  const angle=Math.atan2(Math.sin(delta),Math.cos(delta));
  if(Math.abs(angle)>2.53)return "Turn around";
  if(Math.abs(angle)<.38)return "Ahead";
  return angle<0 ? "Left":"Right";
}
