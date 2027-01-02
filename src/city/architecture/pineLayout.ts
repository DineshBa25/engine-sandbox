import { crossingCenter, crossingDepth, pineAvenue } from "../junctions";
import { blocks, halfRoad } from "../plan";
import { bays } from "../taxi/routes";
import { driveHalf, houseLots } from "./driveway";
import { airportStops, bayZ, entryLength, stallHalf } from "../airportBays";

export const parking=8,drive=1,taxi=2,bed=3;
const visibility=crossingCenter+crossingDepth/2+6.1;
export const garden={start:11.85,end:18.85,inner:5.65,outer:7.29};
export type Interval={left:number;right:number;type:number};
const middle=(r:Interval)=>(r.left+r.right)/2;

export function parkingSpaces(left:number,right:number,reserved:Interval[]){
  const first=left-halfRoad+visibility,last=right+halfRoad-visibility;
  const spaces:Interval[]=[];
  function park(a:number,b:number) {
    // Allow space to steer in at both ends, including a long pickup.
    const n=Math.floor((b-a)/7.2);
    if(!n)return;
    const width=Math.min(8.2,(b-a)/n);
    for(let i=0;i<n;i++) {
      const l=(a+b)/2+(i-n/2)*width,r=l+width;
      spaces.push({left:l,right:r,type:parking});
    }
  }
  let cursor=first;
  for(const r of reserved.sort((a,b)=>a.left-b.left)){
    park(cursor,Math.min(last,r.left));
    cursor=Math.max(cursor,r.right);
  }
  park(cursor,last);
  return spaces;
}

export function pineBlock(left:number,right:number,side:number,drives:number[],near:boolean,far:boolean){
  const reserved:Interval[]=drives.map(x=>({left:x-driveHalf-1,right:x+driveHalf+1,type:drive}));
  for(const rank of bays)if(rank.lane.from.z===pineAvenue && rank.lane.dx===side && rank.x>left && rank.x<right){
    reserved.push({left:rank.x-4,right:rank.x+4,type:taxi});
  }
  // End parking before the crossing. Leave the gutter and its iron
  // inlets clear. Where a driveway reaches the corner, keep it open.
  const gardens:number[]=[];
  for(const dir of [-1,1]){
    if(!(dir>0 ? near:far))continue;
    const corner=dir>0 ? left-halfRoad:right+halfRoad;
    const a=corner+dir*garden.start,b=corner+dir*garden.end;
    const plot={left:Math.min(a,b),right:Math.max(a,b),type:bed};
    if(reserved.some(r=>r.right>plot.left-1 && r.left<plot.right+1))continue;
    reserved.push(plot);
    gardens.push(middle(plot));
  }
  const spaces=parkingSpaces(left,right,reserved);
  return {gardens,spaces,reserved};
}

// A signed run of white stalls just upstream of each yellow taxi box.
// Use the same driveways, corner reservations and stall pitches as the paint.
export const pineVisitors=bays.filter(r=>r.name==="Pine Hills").map(rank=>{
  const side=rank.lane.dx;
  const lot=blocks.find(b=>Math.abs(rank.x-b.x)<b.length/2 &&
    b.z-side*(b.width/2+halfRoad)===pineAvenue)!;
  const left=lot.x-lot.length/2;
  const {spaces}=pineBlock(left,left+lot.length,side,houseLots(lot).map(l=>l.garage),true,true);
  const z=pineAvenue+side*6.63;
  const stalls=spaces.filter(r=>{
    const before=(rank.x-middle(r))*side;
    return before>0 && before<18;
  }).sort((a,b)=>side*(a.left-b.left)).map(r=>({...r,x:middle(r),z}));
  return {name:rank.name,side,lane:rank.lane,stalls,signX:(stalls[0].x+stalls[stalls.length-1].x)/2};
});

// The shop side is downstream of the taxi stand. Across the street,
// leave the boardwalk entrance and the northbound cab approach clear.
export const pierVisitors=bays.filter(r=>r.name==="Harbor Pier").map(({name,lane})=>{
  const side=lane.dx,pitch=8.2;
  const center=side>0 ? -1036.4:-1045.5;
  const z=lane.from.z+side*6.63;
  const stalls=[-1,0,1].map(i=>{
    const x=center+i*side*pitch;
    return {x,z,left:x-pitch/2,right:x+pitch/2,type:parking};
  });
  return {name,side,lane,stalls,signX:stalls[0].x-side*3.35};
});
export const airportVisitors=airportStops.flatMap(stop=>bays.filter(b=>b.name===stop.name).map(({lane})=>{
  const {x,name}=stop,side=lane.dx;
  const stalls=[{x,z:bayZ(side),left:x-stallHalf,right:x+stallHalf,type:parking}];
  return {name,side,lane,stalls,signX:x-side*(entryLength+2)};
}));
export const visitorRows=[...pineVisitors,...pierVisitors,...airportVisitors];
export type VisitorRow=typeof visitorRows[number];
