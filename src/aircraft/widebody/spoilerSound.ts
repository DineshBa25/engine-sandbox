import {spoilerPanels,WingBend} from "./wingPlan";
import type {Actuators} from "./actuators";

type Ear={x:number;y:number;z:number;rightX:number;rightZ:number};
const fullArea=spoilerPanels.reduce((total,p)=>total+p.area*Math.sin(p.limit),0);
const mounts=spoilerPanels.map(p=>new WingBend(p.z));

// Approximate the eight broadband sources on one wing with their
// energy-weighted direction and projected height. In a roll the inner
// pair contributes nothing. Air brakes bring them into the mix.
export function spoilerWake(s:Actuators,side:number,eye?:Ear){
  let energy=0,lateral=0,height=0;
  if(s.spoiler(side)>0)for(const p of spoilerPanels){
    const fraction=Math.sin(p.limit*s.spoiler(side,p.index));
    if(!fraction)continue;
    const h=p.chord*fraction;
    const frame=mounts[p.index-1].set(s.tip(side)),y=p.y+h*.5;
    const dx=p.x-(eye?.x??35),dz=frame.z(y)*side-(eye?.z??0);
    const dy=frame.y(y)-(eye?.y??6);
    const range=Math.max(1,Math.hypot(dx,dy,dz));
    const pan=eye ? (dx*eye.rightX+dz*eye.rightZ)/range:side*.56;
    const amplitude=Math.min(1.56,31/(range+9))*(1-.125*dx/range);
    const weight=p.area*fraction*amplitude*amplitude;
    energy+=weight;
    lateral+=weight*pan;
    height+=weight*h;
  }
  return energy ? {gain:Math.sqrt(energy/fullArea),pan:lateral/energy,height:height/energy}:undefined;
}
