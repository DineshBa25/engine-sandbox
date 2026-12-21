import type {Point} from "../../plan";
import type {Encounter} from "../../sidewalks";
import type {House} from "../houseKit";
import {upper} from "../floors";
import {lodge} from "../route";
import {monitor,deskX,deskZ} from "./monitor";
import {connect} from "./zones";

export type EstateDesk=ReturnType<typeof estateDesk>["control"];
export function estateDesk(h:House){
  const channels=connect(h),refresh=monitor(h,channels);
  const height=h.root.position.y+upper;
  const stool={x:lodge.x+deskX,z:lodge.z+deskZ-1.294};
  const name="Library / Estate controls";
  let current=0;
  const control={
    channels,viewing:false,
    get index(){return current;},
    get channel(){return channels[current];},
    select(i:number){
      current=(i+channels.length)%channels.length;
      refresh(current);
    },
    toggle(){
      const d=channels[current].device;
      const response=d.switch(!d.active);
      refresh(current);
      return response;
    },
  };
  function service(){
    const {title,device}=control.channel;
    return {line:title,action:device.active ? device.on:device.off,use:control.toggle};
  }
  function seating(p:Point & {height?:number}):Encounter|undefined{
    if(Math.abs((p.height??0)-height)>.2 || Math.hypot(p.x-stool.x,p.z-stool.z)>1.864 || p.z>stool.z+.739)return;
    return {...stool,name,line:"House, pool and garden cameras",action:"Use desk",reply:"",
      place:{stool,name,desk:control,service,heading:-Math.PI/2,pitch:-.043,
        cup:{x:stool.x-.84,z:lodge.z+deskZ-.327,y:height+.912}}};
  }
  return {control,seating,update(p:Point & {height?:number}){
    if(Math.abs(p.x-stool.x)<10 && Math.abs(p.z-stool.z)<7 && Math.abs((p.height??0)-height)<2)refresh(current);
  }};
}
