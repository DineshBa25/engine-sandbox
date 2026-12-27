import {Vector3,type Camera,type Object3D} from "three";
import type {EngineListener} from "../../engineAudio";
import {unitsPerMetre} from "./layout";
import {tailTips} from "./exhaust";
import {hoodAngle} from "./integra/hood";
import type {VehicleModel} from "./vehicles";

// A chase camera is a listening position attached to the vehicle. On foot
// the listener can leave it behind or turn their back on the running car.
export function walkingLevel(metres:number) {
  const spread=2.25/Math.max(2.25,metres);
  return spread*Math.max(0,Math.min(1,(72-metres)/18));
}

const quantize=(gain:number)=>Math.round(gain*1000)/1000;

export function engineListener(camera:Camera,assembly:Object3D,engine:Object3D,model:VehicleModel,hood?:Object3D) {
  const source=new Vector3(),right=new Vector3(),tips=tailTips(model);
  let last:EngineListener|undefined;
  let leftGain=1,rightGain=1;
  function project() {
    source.sub(camera.position);
    const distance=source.length();
    const level=walkingLevel(distance/unitsPerMetre);
    const pan=.88*source.dot(right)/Math.max(unitsPerMetre,distance);
    // Same left/right ratio as an equal-power panner, with the nearer
    // ear capped at the distance gain. Both ears get unity at center.
    const far=level*Math.tan((1-Math.abs(pan))*Math.PI/4);
    leftGain=pan>0 ? far:level;
    rightGain=pan<0 ? far:level;
  }
  return (mode:EngineListener["perspective"],opening:number,walking:boolean)=>{
    let frontL=1,frontR=1,tailL=1,tailR=1,lift=0;
    if(walking){
      // The engine's parents include the transverse mount on the Integra,
      // the vehicle assembly, the slope pivot and the world pose.
      engine.updateWorldMatrix(true,false);
      right.set(1,0,0).applyQuaternion(camera.quaternion);
      source.set(-4.9,0,0).applyMatrix4(engine.matrixWorld);
      project();
      frontL=quantize(leftGain);
      frontR=quantize(rightGain);
      tailL=tailR=0;
      for(const tip of tips){
        source.copy(tip).applyMatrix4(assembly.matrixWorld);
        project();
        tailL+=leftGain;
        tailR+=rightGain;
      }
      // Both tips share the muffler output. Average their contributions
      // so adding another outlet cannot double the sound pressure.
      tailL=quantize(tailL/tips.length);
      tailR=quantize(tailR/tips.length);
      if(hood)lift=quantize(Math.min(1,Math.max(0,hood.rotation.z/hoodAngle)));
    }
    opening=mode==="cabin" ? Math.round(opening*100)/100:0;
    if(last && mode===last.perspective && opening===last.opening && lift===last.hood &&
      frontL===last.frontL && frontR===last.frontR && tailL===last.tailL && tailR===last.tailR)return;
    last={perspective:mode,opening,hood:lift,frontL,frontR,tailL,tailR};
    window.dispatchEvent(new CustomEvent("engine:perspective",{detail:last}));
  };
}
