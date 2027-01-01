import {ShaderChunk} from "three";

// The car keeps both projectors and both rear lamps in the scene, even
// in sunshine. Changing that list on the brake pedal would recompile all
// city materials. Skip the work for a dark lamp in the existing program.
// Leave texture derivatives in uniform control flow. Only the final BRDF
// depends on whether a given fragment is inside the cone and its range.
function fieldLights(){
  const lights=ShaderChunk.lights_fragment_begin;
  const begin="getSpotLightInfo( spotLight, geometryPosition, directLight );";
  const start=lights.indexOf(begin);
  const direct=lights.indexOf("RE_Direct(",start);
  const end=lights.indexOf(";",direct)+1;
  const loopEnd=lights.indexOf("#pragma unroll_loop_end",start);
  if(start<0 || direct<start || end<direct || end>loopEnd)return lights;
  return lights.slice(0,start)+`
    if (spotLight.color != vec3(0.0)) {
      ${lights.slice(start,direct)}
      if (directLight.visible) {
        ${lights.slice(direct,end)}
      }
    }`+lights.slice(end);
}

const lighting=fieldLights();
export function lightField(shader:string){
  return shader.replace("#include <lights_fragment_begin>",lighting);
}
