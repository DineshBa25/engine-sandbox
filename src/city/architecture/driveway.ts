import * as T from "three";
import { garageOffset } from "./homeBays";
import { model } from "../harbor/model";
import { curbHeight as curb, lawnHeight as yard } from "../paving";
import type { City } from "../scenery";
import type { Block } from "../plan";

// Lot spacing and the garage centre must match the facade, parked car,
// curb opening and the gap in the street parking.
export function houseLots(block:Block) {
  const count=Math.floor(block.length/28),width=block.length/count;
  return Array.from({length:count},(_,i)=>{
    const left=block.x-block.length/2+i*width;
    const cx=left+width/2-Math.max(0,15.6-width/2);
    return {left,width,cx,garage:cx+garageOffset};
  });
}

export const driveHalf=2.4,walkWidth=2.5;
const run=.6,flare=.625,rear=.67,levelEnd=walkWidth-rear;
const lip="#9b9689",concrete="#bcb9ac",broom="#c8c6ba";
type Point=[number,number,number];

// The 1.23 m clear sidewalk stays level between two vehicle grades.
// Inner and outer edges meet the actual garage slab and gutter heights.
export function drivewayGeometry(){
  const m=model();
  function strip(a:number,b:number,l:number,r:number,color:string) {
    const A:Point=[-driveHalf,l,a],B:Point=[driveHalf,l,a];
    const C:Point=[-driveHalf,r,b],D:Point=[driveHalf,r,b];
    m.faces(color,[A,C,D,A,D,B]);
  }
  strip(run,levelEnd,curb,curb,concrete);
  strip(levelEnd,walkWidth,curb,yard,broom);
  const flat=driveHalf-flare;
  const a:Point=[-flat,0,0],b:Point=[flat,0,0];
  const c:Point=[-driveHalf,curb,run],d:Point=[driveHalf,curb,run];
  m.faces(broom,[a,c,d,a,d,b]);
  for(const side of [-1,1]){
    const u=side*driveHalf,edge:Point=[u,curb,0];
    const toe=side<0?a:b;
    const outer:Point=[u,curb,levelEnd],inner:Point=[u,yard,walkWidth],foot:Point=[u,curb,walkWidth];
    const bottom:Point=[u,0,0];
    m.faces(concrete,side<0 ? [a,edge,c]:[b,d,edge]);
    m.faces(lip,side<0 ? [edge,toe,bottom,outer,foot,inner]:[edge,bottom,toe,outer,inner,foot]);
  }
  return m.finish();
}

const flip=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI);
export function driveway(city:City,x:number,z:number,side:number){
  city.part("apron","#ffffff",x,0,z,1,1,1,false,side<0?flip:undefined);
  const {add}=city.pavingTops;
  add(x,z+side*run/2,driveHalf*2,run,curb/2,0,side*curb/run);
  for(const s of [-1,1]){
    // On the flares, the higher of the two planes follows the diagonal.
    add(x+s*(driveHalf-flare/2),z+side*run/2,flare,run,curb/2,s*curb/flare);
  }
  add(x,z+side*(run+levelEnd)/2,driveHalf*2,levelEnd-run,curb);
  add(x,z+side*(levelEnd+rear/2),driveHalf*2,rear,(curb+yard)/2,0,side*(yard-curb)/rear);
}
