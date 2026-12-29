import * as T from "three";
import {panel} from "./panel";
import {brakeSlot,pedestal} from "./pedestal";
import {shell} from "./shell";
import {pivot} from "./taxiPath";
import type {Circuit} from "./circuit";

export const deckViews=["Cockpit","Panel","Pedestal","Flight deck"] as const;
export type DeckView=typeof deckViews[number];
const forward=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI/2);
const origin=new T.Vector3(4.01-pivot,7.13,0);

// Interior metres are relative to the midpoint between the pilots. Looking
// down -Z here corresponds to looking down -X in the airframe.
export function interiorPose(out:T.PerspectiveCamera,eye:T.PerspectiveCamera,body:T.Group,offset=origin){
  out.position.copy(eye.position).applyQuaternion(forward).add(offset)
    .applyQuaternion(body.quaternion).add(body.position);
  out.quaternion.copy(body.quaternion).multiply(forward).multiply(eye.quaternion);
  out.fov=eye.fov;
  out.updateProjectionMatrix();
}

export function flightDeck(){
  const scene=new T.Scene(),eye=new T.PerspectiveCamera(54,1,.014,6);
  const fill=new T.HemisphereLight(0xe0eeff,0x96a7c0);
  const key=new T.DirectionalLight(0xfff6ea);
  key.position.set(-.8,1.6,.8);
  const flood=new T.PointLight(0xffb369,0,1.84,1.65);
  flood.position.set(0,.295,-.245);
  scene.add(fill,key,flood);
  const paint=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const {wipers,controls}=shell(scene,paint);
  const front=panel(scene,paint),centre=pedestal(scene,paint);
  const ray=new T.Raycaster(),mouse=new T.Vector2();
  let view:DeckView="Cockpit",focus:T.Mesh|undefined,pan=0,tilt=0;
  let short=false,masters=false,manual=false;
  const clamp=T.MathUtils.clamp;
  function aim(){
    const aspect=eye.aspect;
    const portrait=Math.max(0,1-aspect);
    const fit=(width:number,height:number,distance:number)=>
      T.MathUtils.radToDeg(2*Math.atan(Math.max(width/aspect,height)*.5/distance));
    if(focus){
      focus.getWorldPosition(eye.position);
      focus.getWorldQuaternion(eye.quaternion);
      eye.translateZ(.269);
      eye.translateY(-.024);
      eye.fov=fit(.195,.332,.269);
    }else if(view==="Cockpit"){
      eye.position.set(-.524,0,0);
      eye.rotation.set(-.128-.09*portrait+tilt,pan,0,"YXZ");
      eye.fov=52+Math.min(36,portrait*67);
    }else if(view==="Panel"){
      eye.position.set(-.264,-.353,-.155);
      eye.lookAt(-.264,-.589,-.81);
      eye.fov=Math.min(112,fit(.768,.747,.64));
    }else if(view==="Pedestal" && manual){
      // Keep both selectors below the HUD and above the power controls.
      eye.position.set(0,-.168,-.02);
      eye.lookAt(0,-.834,-.154);
      eye.fov=Math.min(98,fit(.51,.73,.68));
    }else if(view==="Pedestal"){
      eye.position.set(0,-.138,.176);
      const close=short && masters;
      eye.lookAt(0,-.834,close ? .042:-.015);
      eye.fov=Math.min(98,fit(.461,close ? .45:.768,.72));
    }else{
      eye.position.set(0,.168,.757);
      eye.lookAt(0,-.397,-.63);
      eye.fov=Math.min(107,fit(2.29,1.66,1.45));
    }
    eye.updateProjectionMatrix();
    eye.updateMatrixWorld();
  }
  function look(next:DeckView){
    view=next;pan=tilt=0;focus=undefined;aim();
  }
  function drag(dx:number,dy:number){
    if(view!=="Cockpit")return;
    pan=clamp(pan+dx*1.73,-1.4,1.4);
    tilt=clamp(tilt-dy*1.61,-.84,.465);
    aim();
  }
  function tap(x:number,y:number,s:Circuit,paused:boolean){
    if(view==="Cockpit"){pan=tilt=0;aim();return;}
    if(view==="Panel"){
      mouse.set(x,y);
      ray.setFromCamera(mouse,eye);
      focus=focus ? undefined:ray.intersectObjects(front.screens,false)[0]?.object as T.Mesh|undefined;
      aim();
    }
    if(view==="Pedestal" && !paused){
      // Keep the full labelled cell tappable, including the small switch
      // handle in either detent. Reject the gaps outside the four masters.
      mouse.set(x,y);
      ray.setFromCamera(mouse,eye);
      if(s.manual && !s.manual.failed){
        if(ray.intersectObject(centre.brake,false).length){
          s.manual.select(s,"KeyZ");
          return;
        }
        const slot=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),.831),new T.Vector3());
        if(!slot || Math.abs(slot.x-brakeSlot.x)>.03)return;
        const position=(slot.z-brakeSlot.start)/brakeSlot.length;
        if(position>=-.14 && position<=1.14)s.manual.setBrake(s,Math.round(position*4)/4);
        return;
      }
      const p=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),.806),new T.Vector3());
      if(!p || p.z<-.079 || p.z>.093)return;
      for(const [i,master] of centre.masters.entries())if(Math.abs(master.position.x-p.x)<.033){
        if(s.started[i])s.cut(i);else s.start(i);
        break;
      }
    }
  }
  function update(renderer:T.WebGLRenderer,s:Circuit,night:number){
    const active=s.phase==="start" || s.phase==="parked";
    if(active!==masters || manual!==!!s.manual){masters=active;manual=!!s.manual;aim();}
    fill.intensity=2.06-1.68*night;
    key.intensity=1.14-.97*night;
    flood.intensity=night*.234;
    front.update(s,night);
    centre.update(s,night);
    controls(s);
    wipers(s.windshield,s.elapsed,night);
    renderer.autoClear=false;
    renderer.clearDepth();
    renderer.render(scene,eye);
    renderer.autoClear=true;
  }
  return {scene,eye,look,drag,tap,update,resize(aspect:number,height:number){
    short=height<378;eye.aspect=aspect;aim();
  }};
}
