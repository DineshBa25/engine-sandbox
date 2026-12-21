import * as T from "three";
import type {Point} from "../../plan";
import type {Encounter} from "../../sidewalks";
import type {House} from "../houseKit";
import {movements} from "./movement";
import {chronograph} from "./complications";
import {cabinet} from "./cabinet";
import {seat,pieces} from "./plan";

export type WatchCollection={index:number;next:()=>void;timer:ReturnType<typeof chronograph>};

export function timepieces(h:House) {
  cabinet(h);
  const group=new T.Group();
  group.name="Suite / timepieces";
  h.room.add(group);
  const timer=chronograph();
  const tick=movements(group,timer);
  const height=h.root.position.y;
  const name="Glasshouse / Watches";
  const watch:WatchCollection={timer,index:-1,next(){
    this.index=this.index===pieces.length-1 ? -1:this.index+1;
  }};
  function seating(p:Point & {height?:number}):Encounter|undefined{
    if(Math.abs((p.height??0)-height)>.25 || Math.hypot(p.x-seat.x,p.z-seat.z)>1.43)return;
    return {...seat,name,line:"Lake window / Watch collection",action:"Sit at dressing table",reply:"",
      place:{stool:seat,name,watch,heading:Math.PI,pitch:-.367,
        cup:{x:seat.x+.569,z:seat.z-.458,y:height+.94}}};
  }
  function update(p:Point & {height?:number},time:number){
    group.visible=Math.abs((p.height??0)-height)<3.96 && Math.hypot(p.x-seat.x,p.z-seat.z)<11;
    if(group.visible)tick(time);
  }
  return {update,seating};
}
