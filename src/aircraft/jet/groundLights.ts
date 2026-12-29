import * as T from "three";
import {beamProjection} from "../beamProjection";
import type {WeatherFront} from "../../city/weather/conditions";
import type {Jet} from "./flight";
import {lightSwitches} from "./lightSwitches";
import {lampY,lampOffset,steeringAngle} from "./noseGear";
import {noseTrunnion} from "./noseWell";
import {fixedRoot,turnRoot,turnAngle} from "./wingLights";

const sources=`
  uniform vec4 wingPower;
  uniform vec3 noseBeam;
  uniform float taxiPower;
  vec2 roots(vec3 p, float side, vec2 level, vec3 eye){
    vec2 light=vec2(0.);
    if(level.x>0.)light+=level.x*footprint(p-vec3(${fixedRoot[0]},${fixedRoot[1]},side*${fixedRoot[2]}),
      vec2(-1.,.018*side),vec2(.104,.065),.051,278.,eye);
    if(level.y>0.)light+=level.y*footprint(p-vec3(${turnRoot[0]},${turnRoot[1]},side*${turnRoot[2]}),
      vec2(-${Math.cos(turnAngle)},side*${Math.sin(turnAngle)}),vec2(.31,.139),.119,92.,eye);
    return light;
  }
`;
const wash=`
  if(taxiPower+dot(wingPower,vec4(1.))>0. && abs(airframePoint.x)<302. && abs(airframePoint.z)<125.){
    vec3 p=airframePoint;
    vec3 eye=normalize(airframeEye-p);
    vec2 beam=roots(p,1.,wingPower.xz,eye)+roots(p,-1.,wingPower.yw,eye);
    if(taxiPower>0.)beam+=taxiPower*footprint(p-vec3(${noseTrunnion},noseBeam.z,0.)-vec3(noseBeam.x,0.,noseBeam.y)*${lampOffset},
      noseBeam.xy,vec2(.232,.101),.055,123.,eye);
    float film=wet*(1.-smoothstep(.135,.505,roughnessFactor));
    vec3 tint=vec3(1.,.905,.735);
    // A little of the broad lobe scatters back even on unpainted tarmac.
    // Preserve the albedo of white bars and amber guidance markings.
    totalEmissiveRadiance+=tint*(beam.x*(diffuseColor.rgb+vec3(.009))*(1.+.65*film)
      +beam.y*(.035+.57*film)*wet);
  }
`;
export function groundLights(front:WeatherFront,plane:T.Group){
  const wingPower=new T.Uniform(new T.Vector4(0,0,0,0));
  const noseBeam=new T.Uniform(new T.Vector3());
  const taxiPower=new T.Uniform(0);
  const project=beamProjection(front,"738",sources,wash,{wingPower,noseBeam,taxiPower});
  return (s:Jet,night:number,eye:T.Vector3)=>{
    const on=lightSwitches(s);
    const power=night*(1-T.MathUtils.smoothstep(s.height,50,90));
    wingPower.value.set(+on.landL,+on.landR,+on.turnL,+on.turnR).multiplyScalar(power*2.3);
    taxiPower.value=on.taxi && s.gearDown && s.gear===1 ? power*3.9:0;
    if(!power)return;
    plane.updateMatrix();
    project(plane.matrix,eye);
    const yaw=steeringAngle(s);
    noseBeam.value.set(-Math.cos(yaw),-Math.sin(yaw),lampY+s.compression);
  };
}
