import {Vector3,type Camera,type Object3D} from "three";
import type {EngineListener} from "../../engineAudio";
import {unitsPerMetre} from "./layout";

// A chase camera is a listening position attached to the vehicle. On foot
// the listener can leave it behind or turn their back on the running car.
export function walkingLevel(metres:number) {
  const spread=2.25/Math.max(2.25,metres);
  return spread*Math.max(0,Math.min(1,(72-metres)/18));
}

export function engineListener(camera:Camera,rig:Object3D,centerX:number) {
  const source=new Vector3(),right=new Vector3();
  let last:EngineListener|undefined;
  return (mode:EngineListener["perspective"],opening:number,walking:boolean)=>{
    let pan=0,level=1;
    if(walking){
      // The source sits between the block and the outlet, just above the
      // chassis origin. Use the final camera, including the walker's yaw.
      source.set(centerX,0,0).applyQuaternion(rig.quaternion).add(rig.position).sub(camera.position);
      const distance=source.length();
      right.set(1,0,0).applyQuaternion(camera.quaternion);
      pan=.88*source.dot(right)/Math.max(unitsPerMetre,distance);
      level=walkingLevel(distance/unitsPerMetre);
    }
    // Quantize event traffic. Web Audio smooths these small target changes.
    pan=Math.round(pan*100)/100;
    level=Math.round(level*1000)/1000;
    opening=mode==="cabin" ? Math.round(opening*100)/100:0;
    if(last && mode===last.perspective && opening===last.opening && pan===last.pan && level===last.level)return;
    last={perspective:mode,opening,level,pan};
    window.dispatchEvent(new CustomEvent("engine:perspective",{detail:last}));
  };
}
