import type * as T from "three";
import type {Lighting} from "../lighting";
import {gate} from "./sunflowerPlot";

export const railPosts=16,postPitch=3,step=2;
export const gateLamp=1.707,pathLamp=1.102,pathOffset=.205;

// Metres in the fixed fence frame, with Y zero at the gravel surface.
// The eight shielded fixtures face the path. Only their nearest pool
// reaches a sample. A small amount of light scatters back onto the rails.
export const fieldLamps=`
  uniform float fieldNight;
  const vec3 tungsten=vec3(1.,.612,.281);
  const vec3 leftLamp=vec3(0.,${gateLamp},-${gate.span/2});
  const vec3 rightLamp=vec3(0.,${gateLamp},${gate.span/2});
  vec3 railLamp(float z) {
    float n=clamp(floor((-z-${gate.span/2})/${(postPitch*step).toFixed(1)}+.5),1.,${(railPosts/step).toFixed(1)});
    return vec3(${pathOffset},${pathLamp},-${gate.span/2}-${(postPitch*step).toFixed(1)}*n);
  }
  float lantern(vec3 d) {
    float r=dot(d,d);
    return (1.-smoothstep(7.,34.,r)) * (1.-smoothstep(.02,.55,d.y)) * 3.65/(r+1.1);
  }
  float fieldLight(vec3 p) {
    vec3 d=p-railLamp(p.z);
    float r=dot(d,d);
    float edge=smoothstep(-.4,.44,d.x)*(1.-smoothstep(-.34,.35,d.y));
    float path=(1.-smoothstep(2.,9.,r))*edge*2.07/(r+.85);
    return fieldNight*(lantern(p-leftLamp)+lantern(p-rightLamp)+path);
  }
`;

// Extend only the local materials. Moving rails and the enamel plate
// move through the two pools instead of dragging the light with them.
export function illuminateGate(m:T.MeshStandardMaterial|T.MeshLambertMaterial,light:Lighting,
  part:"posts"|"panel"|"plate",slide:{value:number}){
  const prepare=m.onBeforeCompile;
  m.customProgramCacheKey=()=>"field-lamps-"+part;
  m.onBeforeCompile=(shader,renderer)=>{
    prepare.call(m,shader,renderer);
    shader.uniforms.fieldNight=light.lamps;
    shader.uniforms.slideZ=slide;
    const frame=part==="plate" ? `vec3(${gate.offset-.096},position.y+.917,slideZ+position.x)`:
      part==="panel" ? `position+vec3(${gate.offset},0.,slideZ)`:"position";
    shader.vertexShader="uniform float slideZ; varying vec3 vFieldPart;\n"+shader.vertexShader.replace(
      "#include <begin_vertex>",`#include <begin_vertex>
        vFieldPart=${frame};`);
    shader.fragmentShader=fieldLamps+"varying vec3 vFieldPart;\n"+shader.fragmentShader.replace(
      "#include <emissivemap_fragment>",`#include <emissivemap_fragment>
        if(fieldNight>.001)totalEmissiveRadiance+=diffuseColor.rgb*tungsten*fieldLight(vFieldPart)*.54;`);
  };
}
