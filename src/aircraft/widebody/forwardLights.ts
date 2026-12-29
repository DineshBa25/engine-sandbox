import * as T from "three";
import type {WeatherFront} from "../../city/weather/conditions";
import type {model} from "../../city/harbor/model";
import {beamProjection} from "../beamProjection";
import {loft} from "../geometry";
import {axis,shadow,silver,steel,type V} from "../jet/shape";
import type {Circuit} from "./circuit";
import {noseGear} from "./dimensions";
import {section,skin} from "./wingPlan";

// A380 ATA 33 pp. 58–65. The landing and taxi lights are on the fixed
// nose of each wing, inboard of the droop panels. Stations are estimates.
type Batch=ReturnType<typeof model>;
const centre=4.31,turnAngle=.64;
const root=[[-.171,-.098],[.171,-.098],[0,.115]];
const legX=noseGear-.347,legY=2.032;
const leg=[[-.204,0,0],[0,0,0],[.204,0,0],[-.189,-.223,-turnAngle],[.189,-.223,turnAngle]];
const aperture=(side:number,z:number,h:number,depth:number):V=>{
  const [x,y,w]=skin(section(centre+z),0,side,0);
  return [x-.083+.85*h*h+depth,y+h,w];
};

export function rootLights(b:Batch,side:number){
  // Round the cover back into the swept leading edge. The bevels
  // follow that same profile across the face of each lens.
  const span=[-.468,-.39,-.22,0,.22,.39,.468];
  b.addOwned(loft(span.map(z=>[-.42,-.29,-.16,0,.16,.29,.42].map(h=>
    aperture(side,z,h,Math.abs(z)>.4 || Math.abs(h)>.31 ? .41:0))),undefined,side<0),shadow,[0,0,0]);
  for(const [z,y] of root){
    const ring=(i:number,r:number,depth:number)=>aperture(side,z+r*Math.cos(i*Math.PI/8),y+r*Math.sin(i*Math.PI/8),depth);
    for(let i=0;i<16;i++){
      const a=ring(i,.122,.011),b0=ring(i,.105,-.035),c=ring(i,.086,-.038);
      const d=ring(i+1,.122,.011),e=ring(i+1,.105,-.035),f=ring(i+1,.086,-.038);
      b.faces(steel,[a,b0,d,d,b0,e]);
      b.faces(silver,[b0,c,e,e,c,f]);
      b.faces("#8ea7b7",[c,ring(i,0,-.055),f]);
    }
  }
}

// Three takeoff lights above the two outward-facing turnoff lamps.
// Mount them to the barrel so they fold into the nose bay with the leg.
export function noseLights(b:Batch,height:number){
  for(const row of [0,-.223])b.box(steel,[-.184,legY+row-height,0],.128,.115,.528);
  for(const [z,y,angle] of leg){
    const p:V=[legX-noseGear,legY+y-height,z];
    b.addOwned(axis([[.155,.066],[.082,.095],[0,.095],[0,.081]],16).rotateY(angle),steel,p);
    b.addOwned(axis([[0,.081],[-.008,.06],[-.014,0]],16).rotateY(angle),"#b1c6d5",p);
  }
}

export function forwardLenses(add:(group:number,p:V)=>void){
  for(const side of [-1,1])for(const [z,h] of root)add(h<0 ? 6:7,aperture(side,z,h,-.062));
  for(const [z,y,a] of leg)add(a ? 9:8,[legX-.02*Math.cos(a),legY+y,z+.02*Math.sin(a)]);
}

// Auto schedule for the guided circuit and the same manual handoff.
// Wing landing lights remain available with the gear up. Only a
// locked nose gear can light the takeoff and runway turnoff lamps.
export function forwardPower(s:Circuit,power=new T.Vector4()){
  const dark=s.parkBrake || s.tow!==1 || !s.n1.some(n=>n>0) || s.phase==="parking" ||
    s.phase==="hold" || s.phase==="clearRunway";
  if(dark)return power.set(0,0,0,0);
  const taxi=s.phase==="taxi" || s.phase==="exit" || s.phase==="inbound" ||
    !!(s.manual && !s.height && s.speed<13 && s.manual.throttle<.5);
  const locked=s.gear===1,ground=locked && s.gearState.rolling>0;
  const takeoff=s.manual ? !s.manual.reverse && s.manual.touchdown===undefined && s.manual.throttle>=.5 &&
    (ground || s.climbRate>0):
    s.phase==="ready" || s.phase==="roll" || s.phase==="climb";
  return power.set(+(!taxi && s.height<460),+(!s.height || takeoff && locked),+(locked && takeoff),+ground);
}

// Group adjacent reflectors into one beam per function on each wing
// and one forward beam at the strut. Keep the wide turnoff pair split.
const [x,y]=aperture(1,0,-.098,0);
const sources=`
  uniform vec4 forwardLamps;
  vec2 forwardSide(vec3 p,float side,vec3 eye){
    vec3 wing=p-vec3(${x},${y},side*${centre});
    vec2 beam=vec2(0.);
    if(forwardLamps.x>0.)beam+=forwardLamps.x*footprint(wing,
      vec2(-1.,.012*side),vec2(.102,.063),.083,293.,eye);
    if(forwardLamps.y>0.)beam+=forwardLamps.y*footprint(wing-vec3(0.,.213,0.),
      vec2(-1.,.036*side),vec2(.177,.127),.167,117.,eye);
    if(forwardLamps.w>0.)beam+=forwardLamps.w*footprint(p-vec3(${legX},${legY-.223},side*.189),
      vec2(-${Math.cos(turnAngle)},side*${Math.sin(turnAngle)}),vec2(.39,.152),.134,75.,eye);
    return beam;
  }
`;
const wash=`
  if(dot(forwardLamps,vec4(1.))>0. && abs(airframePoint.z)<95. && airframePoint.x<23. && airframePoint.x>-280.){
    vec3 eye=normalize(airframeEye-airframePoint);
    vec2 light=forwardSide(airframePoint,-1.,eye)+forwardSide(airframePoint,1.,eye);
    if(forwardLamps.z>0.)light+=forwardLamps.z*footprint(airframePoint-vec3(${legX},${legY},0.),
      vec2(-1.,0.),vec2(.082,.054),.039,245.,eye);
    float film=wet*(1.-smoothstep(.135,.505,roughnessFactor));
    totalEmissiveRadiance+=vec3(1.,.952,.861)*(light.x*(diffuseColor.rgb+.01)*(1.+.65*film)
      +light.y*(.03+.48*film)*wet);
  }
`;
export function runwayBeams(front:WeatherFront,aircraft:T.Group,root:T.Group){
  const forwardLamps=new T.Uniform(new T.Vector4(0,0,0,0));
  const project=beamProjection(front,"a380",sources,wash,{forwardLamps});
  // A weak spill illuminates nearby signs and scenery. Keep its origin
  // ahead of the strut and its cone below the nose and open door leaves.
  const spill=new T.SpotLight(0xfff5da,0,89,.28,.81,1.73);
  const source=root.position.x+legX-.18;
  spill.position.set(source,legY,0);
  spill.target.position.set(source-28,legY-4,0);
  aircraft.add(spill,spill.target);
  return (levels:T.Vector4,eye:T.Vector3,night:number,height:number)=>{
    const power=night*(1-T.MathUtils.smoothstep(height,45,82));
    const beams=forwardLamps.value;
    beams.set(2.32*levels.x,1.81*levels.y,2.88*levels.z,1.77*levels.w).multiplyScalar(power);
    spill.intensity=power*(112*levels.y+187*levels.z);
    if(!power)return;
    root.updateWorldMatrix(true,false);
    project(root.matrixWorld,eye);
  };
}
