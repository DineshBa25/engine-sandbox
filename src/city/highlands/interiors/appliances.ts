import * as T from "three";
import {lodge} from "../route";
import type {House} from "../houseKit";
import type {Point} from "../../plan";
import type {Builder} from "./decor";
import {fridge,refrigerator} from "./coldStore";
import {oven,wallOven} from "./oven";

type Door={x:number;z:number;length:number;half:number};
function sweeps(door:Door,u:number,v:number,r:number,extension:number){
  return extension>0 && Math.abs(u-door.x)<door.half+.06+r &&
    v<door.z+r && v>door.z-r-.09-extension*door.length;
}
export function appliances(h:House,b:Builder){
  function hinge(door:Door,name:string,line:string,animate:(angle:number)=>void){
    let travel=0,target=0,extension=0;
    h.action(door.x,12.811,.992,"Kitchen / "+name,"Open "+name,"Close "+name,on=>{
      target=Number(on);
      return on ? line+" Step back for clearance.":"Closing the "+name+".";
    });
    const blocked=(u:number,v:number,r:number)=>sweeps(door,u,v,r,extension);
    function advance(dt:number,u:number,v:number){
      if(target===travel)return;
      const next=travel+T.MathUtils.clamp(target-travel,-dt*1.21,dt*1.21);
      const angle=T.MathUtils.smoothstep(next,0,1)*Math.PI*.5;
      // Wait for a player standing too close to step out of the swing path.
      if(next>travel && sweeps(door,u,v,.295,Math.sin(angle)))return;
      travel=next;
      extension=Math.sin(angle);
      animate(angle);
    }
    return {advance,blocked};
  }
  const doors=[
    hinge({...fridge,half:fridge.span},"fridge","Chilled juice, herbs and market produce.",refrigerator(h,b)),
    hinge(oven,"oven","A tray of warm dinner rolls slides out.",wallOven(h,b)),
  ];
  let last=0;
  function update(p:Point & {height?:number},t:number){
    const dt=T.MathUtils.clamp(t-last,0,.125);
    last=t;
    const sameFloor=Math.abs((p.height??h.root.position.y)-h.root.position.y)<2;
    for(const door of doors)door.advance(dt,sameFloor ? p.x-lodge.x:0,p.z-lodge.z);
  }
  function blocked(x:number,z:number,y:number,r:number){
    return Math.abs(y-h.root.position.y)<.48 && Math.abs(z-lodge.z-13.5)<1+r &&
      doors.some(d=>d.blocked(x-lodge.x,z-lodge.z,r));
  }
  return {update,blocked};
}
