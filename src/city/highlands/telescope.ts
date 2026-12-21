import * as T from "three";
import type {Pose} from "../plan";
import type {StreetSession} from "../walk";
import {unitsPerMetre as scale,vehicleLayout} from "../../components/powertrain/layout";
import {groundAt,lodge} from "./route";
import {upper} from "./floors";
import {founders,overlooks,terraces} from "../parking/sites";
import type {Match} from "../ballpark/shootout";
import {peakLens} from "./tram/terrace";
import {observatory} from "./observatory/plan";
import {eyepiece,type Eyepiece} from "./observatory/eyepiece";

export const telescope={x:27.827,z:-2.926};

export function terraceLens(session:StreetSession,camera:T.PerspectiveCamera) {
  let pan:{heading:number;pitch:number}|undefined;
  let scope:Eyepiece|undefined;
  const x=lodge.x+telescope.x,z=lodge.z+telescope.z;
  const height=groundAt(lodge.x,lodge.z)+upper;
  const lenses=[{x,z,height,heading:Math.PI,pitch:-.098,name:"Lake Alder / telescope",
    line:"Watch the sailboats and snow ridge."},peakLens,observatory,...overlooks];
  function exit() {
    if(!pan) return;
    scope?.dispose();
    scope=undefined;
    pan=undefined;
    camera.fov=72;
    camera.updateProjectionMatrix();
    session.keys.clear();
    session.encounter=undefined;
    session.reply=undefined;
  }
  const field=overlooks[terraces.indexOf(founders)];
  function update(p:Pose,match?:Match) {
    const lens=lenses.find(l=>Math.abs(p.height-l.height)<.25 && Math.hypot(p.x-l.x,p.z-l.z)<=1.82);
    if(!lens) {
      exit();
      return false;
    }
    if(session.action && !session.carrying && !session.brewing) {
      session.action=false;
      if(pan) {exit();return false;}
      pan={heading:lens.heading,pitch:lens.pitch};
      if(lens===observatory)scope=eyepiece(camera,pan);
      session.keys.clear();
      session.reply=undefined;
      camera.fov=lens===field ? 10:18;
      camera.updateProjectionMatrix();
    }
    session.encounter={x:lens.x,z:lens.z,name:lens.name,throughScope:!!pan,scope,action:pan ? "Step back":"Use telescope",
      line:pan ? "Drag or steer to pan.":lens.line,reply:""};
    if(!pan) return false;
    if(lens===field && match) {
      session.encounter.name="Alder "+match.score[0]+" : "+match.score[1]+" Rovers";
      session.encounter.line=match.status+" / Drag to pan";
    }
    if(scope)scope.update();
    else {
      pan.heading=T.MathUtils.clamp(pan.heading,lens.heading-.99,lens.heading+.99);
      pan.pitch=T.MathUtils.clamp(pan.pitch,-.37,.665);
    }
    camera.position.set((lens.x-.86*Math.cos(lens.heading))*scale,vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius+
      (p.height+1.68)*scale,(lens.z-.86*Math.sin(lens.heading))*scale);
    camera.rotation.set(pan.pitch,Math.PI/2-pan.heading,0,"YXZ");
    return true;
  }
  return {get pan(){return pan;},exit,update};
}
