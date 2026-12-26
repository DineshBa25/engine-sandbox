import type {Point} from "../../plan";
import type {Encounter} from "../../sidewalks";
import {lodge} from "../route";
import {upper} from "../floors";
import type {House} from "../houseKit";
import {buildGarden} from "./garden";
import {citrusBar} from "./citrus";

type Visitor=Point & {height?:number};
export function* buildGardenBalcony(h:House){
  yield* buildGarden(h);
  yield;
  const level=h.root.position.y+upper;
  function seat(s:number){
    const stool={x:lodge.x-1.72,z:lodge.z+s*2.42};
    const cup={x:lodge.x-2.68,y:level+.768,z:stool.z+s*.179};
    const {service,update}=citrusBar(h,s);
    const name="Garden balcony / citrus bar";
    const place={name,stool,heading:0,pitch:-.346,cup,service,minHorizontalFov:56};
    return {place,update};
  }
  const seats=[seat(-1)];
  yield;
  seats.push(seat(1));
  function seating(p:Visitor):Encounter|undefined{
    if(p.height===undefined || Math.abs(p.height-level)>.24)return;
    for(const {place} of seats){
      const {stool,name}=place;
      if(Math.hypot(p.x-stool.x,p.z-stool.z)<1.58)return {
        ...stool,name,action:"Sit on balcony",line:"Fresh lemonade beneath the roses.",place,reply:""
      };
    }
  }
  function update(p:Visitor,t:number){
    const near=Math.hypot(p.x-lodge.x,p.z-lodge.z)<28;
    for(const a of seats)a.update(t,near);
  }
  return {seating,update};
}
