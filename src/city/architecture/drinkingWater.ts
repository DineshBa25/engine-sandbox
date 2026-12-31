import * as T from "three";
import {centralAvenue,centralBlocks} from "../central";
import {marketGreen} from "../fuel";
import { waterStations, type Source } from "./waterStation";
import type { City } from "../scenery";
import type { TrailGate } from "./greenway";
import type { Pose } from "../plan";
import type { Encounter } from "../sidewalks";

export const runTime=3.6;
export type TapSound=Source & {open:boolean;impact:boolean};

// Flight in metres and seconds. A 1.66 m/s rise puts the crest 140 mm
// above the outlet. The water travels across the bowl, angled 11° inward.
const lift=1.66,fall=4.905,landing=(lift+Math.sqrt(lift*lift+4*fall*.127))/(2*fall);
export function streamPoint(t:number,out=new T.Vector3()){
  return out.set(.12*t,lift*t-fall*t*t,.61*t);
}

function jet(city:City){
  // Use equal time intervals so turning off the valve releases the
  // trailing end of the stream at the same rate as the leading edge.
  class Flow extends T.Curve<T.Vector3>{
    constructor(){super();}
    getPoint(t:number,v?:T.Vector3){return streamPoint(t*landing,v);}
    getPointAt(t:number,v?:T.Vector3){return this.getPoint(t,v);}
    getTangentAt(t:number,v=new T.Vector3()){
      return v.set(.12,lift-2*fall*t*landing,.61).normalize();
    }
  }
  const slices=42,sides=8;
  const arc=new T.TubeGeometry(new Flow(),slices,.0076,sides,false);
  const surface=new T.MeshLambertMaterial({color:"#98d3ea",emissive:"#23556a",transparent:true,opacity:.86});
  const stream=new T.Mesh(arc,surface);
  const droplets=new T.InstancedMesh(new T.SphereGeometry(1,6,4),
    new T.MeshLambertMaterial({color:"#deffff",emissive:"#588fa7"}),16);
  droplets.instanceMatrix.setUsage(T.DynamicDrawUsage);
  droplets.frustumCulled=false;
  stream.add(droplets);
  stream.name="Port Alder / drinking water";
  stream.visible=false;
  city.world.add(stream);
  const hit=streamPoint(landing),transform=new T.Object3D();
  return (outlet:Source|undefined,elapsed:number,duration:number)=>{
    stream.visible=!!outlet && elapsed>=0 && elapsed<duration+landing;
    if(!stream.visible || !outlet)return;
    stream.position.set(outlet.x,outlet.height+.004,outlet.z);
    stream.rotation.y=outlet.side>0 ? 0:Math.PI;
    const start=Math.max(0,Math.floor((elapsed-duration)*slices/landing));
    const end=Math.min(slices,Math.ceil(elapsed*slices/landing));
    arc.setDrawRange(start*sides*6,(end-start)*sides*6);
    droplets.count=0;
    function drop(w:number,h:number){
      transform.scale.set(w,h,w);
      transform.updateMatrix();
      droplets.setMatrixAt(droplets.count++,transform.matrix);
    }
    for(let i=0;i<4;i++){
      const t=(elapsed+i*landing/4)%landing;
      if(t>elapsed || elapsed-t>duration)continue;
      streamPoint(t,transform.position);
      drop(.0084,.009);
    }
    // Rebounds start only after water reaches the liner.
    for(let i=0;i<12 && elapsed>=landing;i++){
      const age=(elapsed-landing+i*.031)%.184;
      if(age>elapsed-landing)continue;
      transform.position.set(hit.x+.424*age*Math.cos(i*2.4),hit.y+.935*age-fall*age*age,
        hit.z+.34*age*Math.sin(i*2.4));
      drop(.0037,.005);
    }
    droplets.instanceMatrix.needsUpdate=true;
  };
}

export function drinkingWater(city:City,gates:TrailGate[]){
  const {show,channels}=waterStations(city,gates);
  const draw=jet(city);
  let active:Source|undefined,sound:TapSound|undefined,started=0,duration=runTime;
  function update(eye:Pose,time:number,walking:boolean):Encounter|undefined {
    const near=eye.height<215 && (
      (Math.abs(eye.x-centralAvenue)<215 && eye.z>centralBlocks[0].mid-215 && eye.z<centralBlocks[1].mid+215) ||
      (Math.abs(eye.x-marketGreen.x)<250 && Math.abs(eye.z-marketGreen.z)<225));
    show(near);
    const elapsed=time-started;
    if(active && elapsed>=duration+landing){
      active=undefined;
      sound=undefined;
    }
    if(sound){
      sound.open=elapsed<duration;
      sound.impact=elapsed>=landing;
    }
    draw(active,elapsed,duration);
    if(!walking || !near)return;
    const outlet=channels.find(tap=>{
      const front=(tap.x-eye.x)*tap.side;
      return front>.15 && front<1.43 && Math.abs(tap.z-eye.z)<.53 &&
        -Math.cos(eye.heading)*tap.side>.5;
    });
    if(!outlet)return;
    const running=active===outlet && elapsed<duration;
    return {...outlet,line:"Drinking fountain",reply:"",
      action:running ? "Stop water":"Drink water",
      tray:running ? {...outlet,z:outlet.z+.114*outlet.side,height:outlet.height+.058}:undefined,
      use(){
        if(running){
          duration=elapsed;
          return "Water off";
        }
        active=outlet;
        sound={...outlet,open:true,impact:false};
        started=time;
        duration=runTime;
        return "Cool water from the fountain";
      }};
  }
  return {update,get sound(){return sound;}};
}
