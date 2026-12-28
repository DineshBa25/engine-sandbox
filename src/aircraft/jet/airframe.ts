import {lightSwitches} from "./lightSwitches";
import {wingLights} from "./wingLights";
import {exteriorLights} from "./exteriorLights";
import * as T from "three";
import {wipers} from "./wipers";
import {body} from "./body";
import {surfaces} from "./surfaces";
import {landingGear} from "./gear";
import {nacelle} from "./engine/nacelle";
import {pivot} from "./shape";
import type {Jet} from "./flight";

export function airliner(lite=false){
  const plane=new T.Group();
  plane.name="Alder Air / N738PA";
  const entry={value:0};
  const skin=body(plane,lite,entry);
  const wipe=lite ? undefined:wipers(plane);
  const wings=surfaces(plane,lite);
  const gear=landingGear(plane,lite);
  const engines=[nacelle(plane,1,lite),nacelle(plane,-1,lite)];
  const beams=wingLights(plane);
  const lamps=exteriorLights(plane,wings.tips);
  function pose(s:Jet){
    const droop=Math.max(0,1.67*Math.sin(s.pitch),-13.93*Math.sin(s.pitch))+
      Math.abs(Math.sin(s.bank))*2.855;
    plane.rotation.set(-s.bank,-s.heading,-s.pitch,"YZX");
    plane.position.set(0,-pivot,0).applyQuaternion(plane.quaternion);
    plane.position.y+=pivot+Math.max(0,droop-s.height)-s.compression;
  }
  let flight:Jet|undefined;
  function update(s:Jet,inside=false,cut=false,night=0,rain=0,pilot=false){
    pose(s);
    if(wipe && flight!==s){
      wipe(0,rain,s.wipers);
      flight=s;
    }
    const motors=wipe?.(s.elapsed,rain,s.wipers,pilot,s.ias,night);
    skin(inside,night);wings.move(s);gear(s,night);
    engines[0].root.visible=!cut;
    engines.forEach((e,i)=>e.update(s.engines[i]));
    lamps(s,night);
    beams(lightSwitches(s),night);
    return motors;
  }
  return {plane,update,entry,exposeDrive:wings.exposeDrive};
}
