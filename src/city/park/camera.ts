import * as T from "three";
import type { StreetSession } from "../walk";
import type { createCity } from "../world";
import { unitsPerMetre as scale, vehicleLayout } from "../../components/powertrain/layout";
import { atGate, baseline, play, retrieve, rings, startFetch } from "./fetch";

export function fetchCamera(session:StreetSession,camera:T.PerspectiveCamera) {
  function exit() {
    if(!session.fetch) return;
    Object.assign(session.pose!,session.fetch.origin);
    session.fetch=undefined;
    session.action=false;
    session.keys.clear();
    camera.fov=72;
    camera.updateProjectionMatrix();
  }
  function update(city:ReturnType<typeof createCity>,dt:number) {
    const p=session.pose!;
    const t=city.seconds;
    if(!session.fetch) {
      if(!session.action || !session.encounter?.fetch || !atGate(p) || session.carrying || session.brewing) return false;
      session.fetch=startFetch(p,t);
      if(city.toss && retrieve(city.toss,t).phase!=="Ready") session.fetch.toss=city.toss;
      session.action=session.taxiMenu=false;
      session.rank=session.reply=session.encounter=undefined;
      session.keys.clear();
      Object.assign(p,baseline,{heading:Math.PI/2,pitch:-.18});
    }
    const round=session.fetch;
    if(round.leave) {
      exit();
      return false;
    }
    const phase=round.phase;
    const toss=play(round,t,session.action);
    session.action=false;
    if(toss) city.throwBall(toss);
    if(phase!=="Ready" && round.phase==="Ready" && round.result) city.ding();

    const target=rings[round.ring];
    const dog=retrieve(round.toss,t);
    const focus=dog.ball ?? {x:baseline.x+target.x,z:baseline.z+target.z,height:.23};
    const yaw=dog.ball ? Math.atan2(p.z-focus.z,p.x-focus.x):
      Math.PI/2+Math.atan2(target.x,-target.z)*Math.min(.7,camera.aspect*.56);
    const pitch=Math.atan2(focus.height-1.52,Math.hypot(focus.z-p.z,focus.x-p.x));
    p.heading=T.MathUtils.damp(p.heading,yaw,5,dt);
    p.pitch=T.MathUtils.damp(p.pitch,dog.ball ? T.MathUtils.clamp(pitch,-.32,.045):-.251,5,dt);
    const distance=Math.hypot(p.z-dog.z,p.x-dog.x);
    const zoom=dog.ball ? T.MathUtils.smoothstep(distance,6,20):0;
    camera.fov=T.MathUtils.damp(camera.fov,Math.max(64,89-30*camera.aspect)-zoom*38,4,dt);
    camera.updateProjectionMatrix();
    const ground=vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius;
    camera.position.set(p.x*scale,ground+1.56*scale,p.z*scale);
    camera.rotation.set(p.pitch,Math.PI/2-p.heading,0,"YXZ");
    return true;
  }
  return {update,exit};
}
