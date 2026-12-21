import type {Point} from "../../plan";
import type {Encounter} from "../../sidewalks";
import type {House} from "../houseKit";
import {lodge} from "../route";
import {chair,level,table} from "./plan";
import {flock} from "./songbirds";
import {breakfastDeck} from "./breakfast";
import {pergola} from "./pergola";

type Visitor=Point & {height?:number};
const stool={x:lodge.x+chair.x,z:lodge.z+chair.z};
const cup={x:lodge.x+table.x-.16,z:lodge.z+table.z+.509,y:level+.86};

export function lakeTerrace(h:House){
  pergola(h);
  const birds=flock(h),kitchen=breakfastDeck(h);
  function update(p:Visitor,t:number){
    const near=Math.hypot(p.x-stool.x,p.z-stool.z)<33;
    birds.update(t,near);
    kitchen(t,near);
  }
  function service(){
    return {action:birds.feeding() ? "Send birds off":"Scatter seed",
      line:birds.feeding() ? "Goldfinch, bluebird and house finch":"Sunflower seed for the songbirds.",use:birds.scatter};
  }
  function seating(p:Visitor):Encounter|undefined{
    if(p.height===undefined || Math.abs(p.height-level)>.281)return;
    if(Math.hypot(p.x-stool.x,p.z-stool.z)>1.844)return;
    const name="Lake Alder / Breakfast terrace";
    return {...stool,name,line:"Take a seat to feed the songbirds.",action:"Sit by the lake",reply:"",
      place:{name,stool,heading:Math.PI,pitch:-.173,service,cup}};
  }
  return {seating,update,get song(){return birds.song;}};
}
