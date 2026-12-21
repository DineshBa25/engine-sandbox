import type {Group} from "three";
import type {City} from "../scenery";
import {crowd,type Resident} from "../people";
import {deskX,deskZ,deskPitch,chairOffset} from "./plan";

export function team(city:City,room:Group,style:number){
  const people=crowd({...city,world:room},true);
  const crew:Resident[]=[];
  for(const [wing,column,side] of [[-1,-1,-1],[-1,1,-1],[-1,0,1],[1,1,1],[1,-1,-1],[1,0,-1]]){
    const id=226+style*41+crew.length*7;
    crew.push({id,walking:false,seated:true,typing:true,sheltered:true,
      x:deskX+column*deskPitch,z:deskZ(wing)+(chairOffset-.069)*side,
      height:.068,facing:-side*Math.PI/2});
  }
  crew.push({id:47+style*3,x:-10.962,z:5.55,height:.193,facing:Math.PI/2,
    walking:false,seated:true,book:true,sheltered:true});
  let seconds=0,drawn=-1;
  return (dt:number)=>{
    seconds+=dt;
    if(seconds-drawn<1/24)return;
    drawn=seconds;
    people.begin();
    for(const member of crew)people.draw(member,seconds,true);
    people.finish();
  };
}
