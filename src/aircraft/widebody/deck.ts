import * as T from "three";
import {panel} from "./panel";
import {pedestal,quadrant} from "./pedestal";
import {shell} from "./shell";
import {pivot} from "./taxiPath";
import {fuelLoads} from "./fuel";
import {fuelKey} from "./instruments";
import type {Circuit} from "./circuit";

export const deckViews=["Cockpit","Panel","Pedestal","Fuel","Flight deck"] as const;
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
  let short=false,masters=false,manual=false,viewportHeight=480;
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
      if(focus===front.fuel){
        // The shared HUD puts the rotation cue below the top rows on
        // tall screens and above the thrust levers on short ones.
        const h=viewportHeight;
        const lowCue=manual && h<=470;
        const top=lowCue && aspect>1.55 ? 48:manual && !lowCue ? 122:90;
        const bottom=lowCue || masters ? 126:manual ? 105:79;
        const window=Math.max(.49*h,Math.min(.68*h,h-top-bottom));
        const height=.2032*h/window;
        eye.translateY((top-bottom)*.5*height/h);
        eye.fov=fit(.195,height,.269);
      }else{
        eye.translateY(-.024);
        eye.fov=fit(.195,.332,.269);
      }
    }else if(view==="Cockpit"){
      eye.position.set(-.524,0,0);
      eye.rotation.set(-.128-.09*portrait+tilt,pan,0,"YXZ");
      eye.fov=52+Math.min(36,portrait*67);
    }else if(view==="Panel"){
      eye.position.set(-.264,-.353,-.155);
      eye.lookAt(-.264,-.589,-.81);
      eye.fov=Math.min(112,fit(.768,.747,.64));
    }else if(view==="Pedestal" && manual){
      // Look down over the middle detents. The slightly offset aim
      // leaves room for the HUD without shifting either grip off scale.
      eye.position.set(0,-.168,quadrant.start+quadrant.length/2);
      eye.up.set(0,0,-1);
      eye.lookAt(0,-.834,-.154);
      eye.up.set(0,1,0);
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
    view=next;pan=tilt=0;focus=next==="Fuel" ? front.fuel:undefined;aim();
  }
  function drag(dx:number,dy:number){
    if(view!=="Cockpit")return;
    pan=clamp(pan+dx*1.73,-1.4,1.4);
    tilt=clamp(tilt-dy*1.61,-.84,.465);
    aim();
  }
  // Thrust handles also project onto the plate. Only accept a visible
  // selector or a point on the exposed slot and its placard.
  const handles=[centre.brake,centre.selector,...centre.levers];
  const plate=new T.Plane(new T.Vector3(0,1,0),.831);
  function pick(x:number,y:number){
    mouse.set(x,y);
    ray.setFromCamera(mouse,eye);
    const hit=ray.intersectObjects(handles,false)[0];
    if(hit){
      if(hit.object!==centre.brake && hit.object!==centre.selector)return;
      return {brake:hit.object===centre.brake,grip:true,point:hit.point};
    }
    const point=ray.ray.intersectPlane(plate,new T.Vector3());
    if(!point)return;
    const brake=point.x<0;
    const offset=point.x-(brake ? quadrant.brake:quadrant.flap);
    if(Math.abs(offset)>.043 || point.z<quadrant.start-.02 ||
        point.z>quadrant.start+quadrant.length+.02)return;
    return {brake,grip:false,point};
  }
  function grab(x:number,y:number,s:Circuit){
    const pilot=s.manual;
    if(view!=="Pedestal" || !pilot || pilot.failed)return;
    const target=pick(x,y);
    if(!target)return;
    // Follow the finger at its original height, keeping the offset
    // from the grip when a drag starts near one edge.
    const {brake,grip,point}=target;
    const plane=new T.Plane(plate.normal,-point.y);
    const start=grip ? (brake ? s.controls.brakeLever:s.highLift.handle/4):(point.z-quadrant.start)/quadrant.length;
    const current=new T.Vector3();
    return (nextY:number)=>{
      if(s.manual!==pilot || pilot.failed || view!=="Pedestal")return;
      mouse.set(x,nextY);
      ray.setFromCamera(mouse,eye);
      if(!ray.ray.intersectPlane(plane,current))return;
      const travel=grip ? quadrant.gripTravel:quadrant.length;
      const setting=clamp(start+(current.z-point.z)/travel,0,1);
      if(brake)pilot.setBrake(s,Math.round(100*setting)/100);
      // Avoid reversing the transmissions if a finger hovers between notches.
      else if(Math.abs(4*setting-pilot.flap)>.56)pilot.setFlap(s,4*setting);
    };
  }
  function tap(x:number,y:number,s:Circuit,paused:boolean){
    if(view==="Cockpit"){pan=tilt=0;aim();return;}
    if(view==="Panel" || view==="Fuel"){
      mouse.set(x,y);
      ray.setFromCamera(mouse,eye);
      if(focus===front.fuel){
        const uv=ray.intersectObject(front.fuel,false)[0]?.uv;
        const key=uv && fuelKey(uv.x*288,(1-uv.y)*384);
        if(key!==undefined && s.canLoad){
          if(!paused)s.loadFuel(fuelLoads[key]);
          return;
        }
        if(view==="Fuel")return;
      }
      focus=focus ? undefined:ray.intersectObjects(front.screens,false)[0]?.object as T.Mesh|undefined;
      aim();
    }
    if(view==="Pedestal" && !paused){
      if(s.manual && !s.manual.failed){
        const target=pick(x,y);
        if(!target)return;
        if(target.grip){
          if(target.brake)s.manual.select(s,"KeyZ");
        }else{
          const notch=clamp(Math.round(4*(target.point.z-quadrant.start)/quadrant.length),0,4);
          if(target.brake)s.manual.setBrake(s,notch/4);
          else s.manual.setFlap(s,notch);
        }
        return;
      }
      // Keep the full labelled cell tappable, including the small switch
      // handle in either detent. Reject the gaps outside the four masters.
      mouse.set(x,y);
      ray.setFromCamera(mouse,eye);
      const p=ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),.806),new T.Vector3());
      if(!p || p.z<-.079 || p.z>.093)return;
      for(const [i,master] of centre.masters.entries())if(Math.abs(master.position.x-p.x)<.033){
        if(s.started[i])s.cut(i);else s.start(i);
        break;
      }
    }
  }
  function update(renderer:T.WebGLRenderer,s:Circuit,night:number){
    const active=s.phase==="start" || s.phase==="parked" || s.phase==="shutdown";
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
  return {scene,eye,look,drag,grab,tap,update,forwardView:()=>Math.abs(pan)<.55 && Math.abs(tilt)<.36,resize(aspect:number,height:number){
    viewportHeight=Math.max(1,height);short=height<378;eye.aspect=aspect;aim();
  }};
}
