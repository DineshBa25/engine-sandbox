import * as T from "three";
import {curbHeight, lawnHeight, walkWidth} from "../paving";
import {blocks, type Point} from "../plan";
import type {City} from "../scenery";
import type {Encounter} from "../sidewalks";

export const marinaBlock=blocks.find(b=>b.x===640 && b.z===-1085)!;
const {x,z,length,width}=marinaBlock;
const first=z-width/2+walkWidth, last=z-1.5, top=.149;
const axis=712.94, half=1.35, pitch=.04;
const run=(top-curbHeight)/pitch;
export const promenade={axis,half,first,last,top,run};
export const shelters=[{side:-1,z:first+5.8},{side:1,z:first+27}]
  .map(({side,z})=>({x:axis+side*(half+2.54),z,side}));
export const board={x:716.51,z:first+1.22};
const name="Marina Gardens";

export function atMarina(p:Point):Encounter|undefined{
  if(Math.abs(p.x-axis)>6 || p.z<first-.87 || p.z>last)return;
  if(Math.abs(p.x-board.x)<1.47 && p.z<board.z && p.z>board.z-1.96)
    return {...board,name,line:"Pollinator garden",action:"Read field guide",reply:"",
      use:()=>"Look for the six-pointed blue stars of camas above yellow Oregon sunshine and white coastal strawberry."};
  for(const {x,z,side} of shelters){
    const d=(x-p.x)*side;
    if(d>0 && d<1.8 && Math.abs(p.z-z)<1.15)
      return {x,z,name,line:"Cedar arbor",action:"Sit on bench",reply:"",
        place:{name,stool:{x,z},picnic:true,heading:side>0 ? 0:Math.PI,pitch:.035,
          cup:{x,z:z+.883,y:top+.692}}};
  }
}

// This quadrant is built edge to edge. In particular, neither the turf nor
// its walking surface extends under the low end of the entrance ramp.
export function marinaWalk(city:City){
  function turf(a:number,b:number,c:number,d:number){
    city.part("turf","#7e994e",(a+b)/2,.004,(c+d)/2,b-a,.246,d-c);
    city.pavingTops.add((a+b)/2,(c+d)/2,b-a,d-c,lawnHeight);
  }
  for(const {z:v,side} of shelters){
    const edge=axis+side*half, back=edge+side*3.4;
    const limit=side<0 ? x+1.5:x+length/2-walkWidth;
    turf(Math.min(limit,back),Math.max(limit,back),first,last);
    const a=Math.min(edge,back), b=Math.max(edge,back);
    turf(a,b,first,v-1.95);
    turf(a,b,v+1.95,last);
    city.part("trail","#d6c4a0",(a+b)/2,top-.09,v,b-a,.18,3.9);
    city.pavingTops.add((a+b)/2,v,b-a,3.9,top);
  }
  const angle=-Math.atan(pitch), rise=top-curbHeight;
  const rotate=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),angle);
  const y=curbHeight+rise/2;
  city.part("trail","#dfccaa",axis,y-.09*Math.cos(angle),first+run/2-.09*Math.sin(angle),
    half*2,.18,Math.hypot(run,rise),false,rotate);
  city.pavingTops.add(axis,first+run/2,half*2,run,y,0,pitch);
  const rest=last-first-run;
  city.part("trail","#dfccaa",axis,top-.09,last-rest/2,half*2,.18,rest);
  city.pavingTops.add(axis,last-rest/2,half*2,rest,top);
}
