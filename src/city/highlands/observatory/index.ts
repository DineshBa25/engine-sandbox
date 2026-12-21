import type {House} from "../houseKit";
import type {Point} from "../../plan";
import type {Encounter} from "../../sidewalks";
import {lodge} from "../route";
import {observatory} from "./plan";
import {acts,length,interval} from "./formations";
import {lights} from "./lights";
import {meridian} from "./terrace";

export function observatoryDeck(h:House){
  meridian(h);
  let display:ReturnType<typeof lights>|undefined;
  const level=observatory.height;
  let start:number|undefined,now=0;
  const elapsed=()=>start===undefined ? undefined:now-start;
  function update(t:number){
    now=t;
    if(start!==undefined && (t<start || t>=start+length))start=undefined;
    display?.(elapsed());
  }
  const name="Meridian / Lake lights";
  const stool={x:lodge.x+6.345,z:lodge.z+7.574};
  const cup={x:lodge.x+7.66,z:lodge.z+7.115,y:level+.629};
  const place={name,stool,cup,heading:2.802,pitch:.325,minHorizontalFov:49,service:()=>{
    const t=elapsed();
    return {line:t===undefined ? "360 drones over Lake Alder":acts[Math.floor(t/interval)]+" / "+Math.ceil(length-t)+" s",
      action:t===undefined ? "Start light show":"End show",use(){
        display??=lights(h);
        start=start===undefined ? now:undefined;
        display(elapsed());
        return start===undefined ? "Lights down.":"The flight begins over the lake.";
      }};
  }};
  function seating(p:Point & {height?:number}):Encounter|undefined{
    if(p.height===undefined || Math.abs(p.height-level)>.24 || Math.hypot(p.x-stool.x,p.z-stool.z)>1.935)return;
    return {...stool,name,place,action:"Sit for light show",line:"A private show above the lake.",reply:""};
  }
  return {update,seating,elapsed};
}
