import {caseRadius,exhaust,reverseAssembly} from "./reverser";
import {mapCowl,strake} from "./cowl";
import {heatHaze} from "./heatHaze";
import {fanDrive,intake,nacelleMetal,rotor} from "./intake";
import {inletMist} from "./inletMist";
import {fanRestAngles,inboard} from "./fan";
import type {Actuators} from "./actuators";
import * as T from "three";
import {model} from "../../city/harbor/model";
import {fairing} from "./fairing";
import {alloy,axis,ellipse,finish,navy,paint,place,silver} from "../jet/shape";
import {flightSurfaces} from "./surfaces";
import {wingFinish} from "./wingFinish";
import {pylonPose,rotorStation} from "./pylon";
import {engines} from "./dimensions";
import {tailCone} from "./tailCone";
import {wheelWells} from "./bays";
import {landingGear} from "./landingGear";
import {fuselage} from "./livery";
import {coveredDepth,inspection,scanLamps} from "./inspection";
import {cameraPods} from "./externalCameras";
import {bodySignals} from "./signals";

type Batch=ReturnType<typeof model>;
export function belly(b:Batch){
  // Keep the fairing full through the aft corners of the body-gear bays
  // (42.57 m). An early taper exposed the liner above both wing roots.
  b.addOwned(ellipse([[18,4,.15,.28],[22,3.95,1.72,3.33],[28,3.75,2.02,4.4],
    [34,3.73,2.07,4.61],[39,3.79,2.03,4.56],[41,3.82,2,4.52],
    [43,3.86,1.92,4.39],[44,3.88,1.79,4.2],[46,3.91,1.34,3.45],[51,4,.04,.17]]),silver,[0,0,0]);
  for(const x of [11.4,25.2,46.2])b.span(paint,[x,10.64,0],[x+.16,11.19,0],.088);
  b.addOwned(new T.SphereGeometry(1,16,10).scale(1.55,.34,.62),paint,[41,10.64,0]);
}

function nacelle(b:Batch,x:number,y:number,z:number,sleeve?:Batch){
  const begin=b.vertices;
  b.addOwned(axis([[.34,1.86],[.545,1.884],[1.2,1.959],[2.45,1.97],[2.966,caseRadius(2.966)]]),navy,[x,y,z]);
  const fixed:[number,number]=[begin,b.vertices];
  strake(b,[x,y,z]);
  intake(b,[x,y,z]);
  const aft=exhaust(b,[x,y,z],sleeve);
  return {fixed,aft,support:fairing(b,[x,y,z])};
}

export function widebody(parked=false){
  const root=new T.Group();
  root.name="Alder Air 380 · N380PA";
  const wells=wheelWells();
  const {windows,wipers}=fuselage(root,wells.cut,parked);
  const body=model(),metal=alloy(.48,.156);
  belly(body);
  const inlet=tailCone(body,root,metal,parked);
  scanLamps(body);
  cameraPods(body);
  bodySignals(body);
  const lamps=parked ? undefined:inspection(root,metal);
  if(parked)metal.onBeforeCompile=coveredDepth;
  const cowlMetal=nacelleMetal(metal);
  const blades=rotor(),reverser=parked ? undefined:reverseAssembly(metal);
  const mounts=engines.map(({x,y,z},i)=>{
    const shell=model(),cowl=inboard(i) ? model():undefined;
    const {fixed,aft,support}=nacelle(shell,x,y,z,cowl);
    const mount=place(root,[x,y,z],"Pylon "+(i+1));
    finish(mount,mapCowl(shell.finish().translate(-x,-y,-z),cowl ? [fixed]:[fixed,aft],support),cowlMetal,"Nacelle");
    const pivot=place(mount,[rotorStation,0,0],"Engine "+(i+1));
    const drive=fanDrive(pivot,blades,lamps?.scan);
    drive(fanRestAngles[i],0);
    const sleeve=cowl && finish(mount,mapCowl(cowl.finish().translate(-x,-y,-z),[aft]),cowlMetal,"Translating reverser cowl");
    const reverse=sleeve && reverser?.(mount,sleeve);
    return {mount,drive,engine:engines[i],reverse,i};
  });
  const fog=parked ? undefined:inletMist(root,mounts);
  const heat=parked ? undefined:heatHaze(root,mounts);
  function fans(rotation:number[],n1:number[],paused:boolean){
    for(let i=0;i<mounts.length;i++)mounts[i].drive(rotation[i],paused ? 0:n1[i]);
  }
  finish(root,wells.cut(body.finish()),metal,"Belly fairing and tail cone");
  const film=new T.Vector4();
  const wingMetal=wingFinish(metal,parked ? undefined:film);
  const controls=flightSurfaces(root,metal,wells.cut,parked,wingMetal);
  const wheels=landingGear(root,metal,wells.fit(root,metal,parked,wingMetal),parked);
  function flaps(amount:number,input?:Actuators,slats=amount,expose=false){
    controls(amount,input,slats,expose);
    for(const {mount,engine,reverse,i} of mounts){
      const {angle,twist,x,y,z}=pylonPose(engine,input?.tip(engine.z)??0,input?.mounts[i].pitch);
      mount.rotation.set(angle,0,twist,"XYZ");
      mount.position.set(x,y,z);
      reverse?.(input?.sleeve(i)?.position??0);
    }
  }
  return {root,fans,wheels,windows,wipers,flaps,lamps,inlet,film,fog,heat};
}
