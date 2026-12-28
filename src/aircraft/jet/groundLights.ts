import * as T from "three";
import {receiveAircraftLight} from "../airfieldSurface";
import type {WeatherFront} from "../../city/weather/conditions";
import type {Jet} from "./flight";
import {lightSwitches} from "./lightSwitches";
import {lampY,lampOffset,steeringAngle} from "./noseGear";
import {noseTrunnion} from "./noseWell";
import {fixedRoot,turnRoot,turnAngle} from "./wingLights";

// Spot footprints are evaluated on the actual surface in airframe
// metres, including pitch, bank and strut travel. Never project a flat
// card above the runway or add lights to every shader in the city.
// Widths, depression angles, attenuation and colours are visual fits.
const sources=`
  varying vec3 airframePoint;
  uniform vec4 wingPower;
  uniform vec3 noseBeam;
  uniform vec3 airframeEye;
  uniform float taxiPower;
  vec2 footprint(vec3 ray, vec2 axis, vec2 spread, float depression, float range, vec3 eye){
    float along=dot(ray.xz,axis);
    if(along<1. || along>range || ray.y>0.)return vec2(0.);
    float side=dot(ray.xz,vec2(-axis.y,axis.x));
    vec2 slope=vec2(side,ray.y+along*depression)/(spread*along);
    float r2=dot(slope,slope);
    float d=along/range;
    float gain=exp2(-1.64*r2)*(1.-smoothstep(.54,1.,d))/(1.+7.*d*d);
    // Only a viewer across the wet patch from the source catches its
    // elongated image. Use a finite lobe for aggregate and shallow water.
    vec2 bounce=normalize(ray.xz);
    float spec=max(dot(bounce,eye.xz),0.);
    return gain*vec2(1.,spec*exp2(-96.*(1.-spec)));
  }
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
  const toAirframe=new T.Uniform(new T.Matrix4());
  const airframeEye=new T.Uniform(new T.Vector3());
  const wingPower=new T.Uniform(new T.Vector4(0,0,0,0));
  const noseBeam=new T.Uniform(new T.Vector3());
  const taxiPower=new T.Uniform(0);
  receiveAircraftLight(front,material=>{
    const base=material.onBeforeCompile,key=material.customProgramCacheKey();
    material.customProgramCacheKey=()=>key+"-738";
    material.onBeforeCompile=(shader,renderer)=>{
      base.call(material,shader,renderer);
      Object.assign(shader.uniforms,{toAirframe,airframeEye,wingPower,noseBeam,taxiPower});
      shader.vertexShader="varying vec3 airframePoint;uniform mat4 toAirframe;\n"+shader.vertexShader
        .replace("#include <project_vertex>",`#include <project_vertex>
          airframePoint=(toAirframe*(modelMatrix*vec4(transformed,1.))).xyz;`);
      shader.fragmentShader=sources+shader.fragmentShader.replace("#include <metalnessmap_fragment>",
        "#include <metalnessmap_fragment>\n"+wash);
    };
  });
  return (s:Jet,night:number,eye:T.Vector3)=>{
    const on=lightSwitches(s);
    const power=night*(1-T.MathUtils.smoothstep(s.height,50,90));
    wingPower.value.set(+on.landL,+on.landR,+on.turnL,+on.turnR).multiplyScalar(power*2.3);
    taxiPower.value=on.taxi && s.gearDown && s.gear===1 ? power*3.9:0;
    if(!power)return;
    plane.updateMatrix();
    toAirframe.value.copy(plane.matrix).invert();
    airframeEye.value.copy(eye).applyMatrix4(toAirframe.value);
    const yaw=steeringAngle(s);
    noseBeam.value.set(-Math.cos(yaw),-Math.sin(yaw),lampY+s.compression);
  };
}
