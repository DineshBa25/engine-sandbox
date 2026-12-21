import * as T from "three";
import type {House} from "../houseKit";
import {steamPlume} from "../../steam";
import {leaf,type Builder} from "./decor";

export function simmer(h:House,b:Builder){
  const x=3.22,z=10.812;
  b.add(new T.CylinderGeometry(.146,.134,.05,24),"#be4724",[x,1.202,z]);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    b.add(new T.SphereGeometry(.022,9,5).scale(1,.616,1),i%2 ? "#e88822":"#ab2018",
      [x+.094*Math.cos(a),1.227,z+.094*Math.sin(a)]);
    leaf(b,[x,1.231,z],a,.058,.004,.019,i%2 ? "#4b8237":"#648c3b");
  }
  const mist=steamPlume(),mat=mist.material;
  mist.name="Kitchen / steam";
  mist.position.set(x,1.24,z);
  mist.visible=false;
  h.room.add(mist);
  return (time:number,dt:number,active:boolean)=>{
    const heat=mat.uniforms.heat;
    heat.value=T.MathUtils.damp(heat.value,active ? 1:0,active ? 1.33:2.11,dt);
    mist.visible=heat.value>.014;
    mat.uniforms.seconds.value=time;
  };
}
