import type {Point} from "../../plan";
import type {Encounter} from "../../sidewalks";
import {steamPlume} from "../../steam";
import type {House} from "../houseKit";
import {lodge} from "../route";
import {steps,tub} from "./plan";
import {cedar} from "./cedar";
import {basin} from "./water";

export function whirlpool(h:House) {
  const lamp=cedar(h),water=basin(h,tub);
  const steam=steamPlume(1.68);
  steam.position.set(tub.x+.225,tub.y-.062,tub.z-.187);
  steam.name="Cedar spa / steam";
  h.room.add(steam);
  const pump=h.action(tub.x,6.83,1.926,"Cedar spa / jets","Start whirlpool","Stop jets",on=>{
    water.flow.value=on ? 1:0;
    lamp.color.setHex(on ? 0x78ffcf:0xffca82);
    return on ? "Whirlpool running. Enter at the steps facing the pool.":"Jets off.";
  });
  const entry={x:lodge.x+steps.x,z:lodge.z+steps.z};
  const stool={x:lodge.x+tub.x-1.175,z:lodge.z+tub.z};
  const cup={x:lodge.x+tub.x+.097,z:lodge.z+tub.z+1.622,y:h.root.position.y+1.139};
  function service(){
    return {line:"Cedar soak / 38 C",action:pump.active ? pump.on:pump.off,
      use:()=>{pump.switch(!pump.active);return pump.active ? "Massage jets on.":"Quiet soak.";}};
  }
  function seating(p:Point & {height?:number}):Encounter|undefined{
    if(p.height===undefined || Math.abs(p.height-h.root.position.y)>.26)return;
    if(p.x<entry.x-.551 || Math.hypot(p.x-entry.x,p.z-entry.z)>1.18)return;
    const name="Cedar whirlpool";
    return {...entry,name,line:"Soak overlooking Lake Alder.",action:"Enter spa",reply:"",
      place:{name,stool,heading:Math.PI,pitch:-.103,cup,service}};
  }
  function update(time:number){
    water.clock.value=time;
    steam.material.uniforms.seconds.value=time;
    steam.material.uniforms.heat.value=pump.active ? .91:.38;
  }
  return {seating,update,get active(){return pump.active;}};
}
