import * as T from "three";
import {receiveAircraftLight} from "./airfieldSurface";
import type {WeatherFront} from "../city/weather/conditions";

// Spot footprints are evaluated on the actual surface in airframe
// metres, including pitch, bank and strut travel. Never project a flat
// card above the runway or add lights to every shader in the city.
// Widths, depression angles, attenuation and colours are visual fits.
const common=`
  varying vec3 airframePoint;
  uniform vec3 airframeEye;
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
`;

export function beamProjection(front:WeatherFront,keySuffix:string,sources:string,wash:string,
  uniforms:Record<string,T.IUniform>){
  const toAirframe=new T.Uniform(new T.Matrix4());
  const airframeEye=new T.Uniform(new T.Vector3());
  receiveAircraftLight(front,material=>{
    const base=material.onBeforeCompile,key=material.customProgramCacheKey();
    material.customProgramCacheKey=()=>key+"-"+keySuffix;
    material.onBeforeCompile=(shader,renderer)=>{
      base.call(material,shader,renderer);
      Object.assign(shader.uniforms,{toAirframe,airframeEye,...uniforms});
      shader.vertexShader="varying vec3 airframePoint;uniform mat4 toAirframe;\n"+shader.vertexShader
        .replace("#include <project_vertex>",`#include <project_vertex>
          airframePoint=(toAirframe*(modelMatrix*vec4(transformed,1.))).xyz;`);
      shader.fragmentShader=common+sources+shader.fragmentShader.replace("#include <metalnessmap_fragment>",
        "#include <metalnessmap_fragment>\n"+wash);
    };
  });
  return (matrix:T.Matrix4,eye:T.Vector3)=>{
    toAirframe.value.copy(matrix).invert();
    airframeEye.value.copy(eye).applyMatrix4(toAirframe.value);
  };
}
