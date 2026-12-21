import type {Group} from "three";
import type {ParkingSpace} from "../fleet";
import type {Pose} from "../plan";
import type {Encounter} from "../sidewalks";
import {floorY,villa,worldPoint} from "./sites";
import {roadster,type KeyFob} from "./keys";

export const rack={u:13,v:-15.127,span:1.428,half:2.114,h: .193,travel:1.612};
export const control={u:rack.u+rack.span,v:rack.v+rack.half+.18};
export const platformName="Workshop / sliding lift carriage";

export function inWorkshop(u:number,v:number,r:number){
  if(Math.abs(u-rack.u)>5.39+r || v> -11.842+r)return false;
  if(v< -17.73+r)return true;
  if(Math.abs(u-rack.u)<rack.span+.183+r && v<rack.v+rack.half+.338+r)return true;
  return Math.abs(u-17.474)<.631+r && Math.abs(v+14.97)<1.061+r;
}

export function serviceLift(){
  const car:ParkingSpace={...worldPoint(villa,rack.u,rack.v),floor:floorY(villa,1),
    lift:rack.h,...roadster,heading:Math.PI/2};
  const p=worldPoint(villa,control.u,control.v);
  let t=0,up=false;
  function animate(floor:Group,dt:number){
    t=Math.min(1,Math.max(0,t+(up ? 1:-1)*dt*.34));
    const step=t*t*(3-2*t)*rack.travel;
    car.lift=rack.h+step;
    // A level can be unloaded while the platform is in motion.
    const stage=floor.getObjectByName(platformName);
    if(stage)stage.position.y=step;
  }
  function prompt(pose:Pose,loan?:KeyFob):Encounter|undefined {
    if(Math.abs(pose.height-car.floor!)>.21 || Math.hypot(pose.x-p.x,pose.z-p.z)>2.21)return;
    if(loan===roadster)return {...p,name:"Workshop / MX-5",line:"Out on the road",action:"Check keys",reply:"Your car is in use. Press F to return."};
    return {...p,name:"Workshop / MX-5",line:"Four-post lift / "+car.lift!.toFixed(2)+" m",fob:!up && !t ? roadster:undefined,
      action:up ? "Lower car":"Raise car",reply:"",use:()=>{
        up=!up;
        return up ? "Lifting the roadster":"Lowering the roadster";
      }};
  }
  return {car,animate,prompt};
}
