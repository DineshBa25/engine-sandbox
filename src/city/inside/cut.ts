import {Vector3,type Material} from "three";
import {center,type Address,type Level} from "./addresses";

// The lakeside cabins and estates batch their double-sided walls, lights
// and glazing in city metres. Open only the occupied wing, not its neighbours.
export function roomCut(){
  const origin={value:new Vector3()},half={value:new Vector3(-1,-1,-1)};
  function bind(material:Material){
    const prev=material.onBeforeCompile,key=material.customProgramCacheKey();
    material.customProgramCacheKey=()=>key+" / occupied wing";
    material.onBeforeCompile=function(shader,renderer){
      prev.call(this,shader,renderer);
      shader.uniforms.wingCenter=origin;
      shader.uniforms.wingHalf=half;
      shader.vertexShader="varying vec3 wingP;\n"+shader.vertexShader.replace(
        "#include <begin_vertex>","#include <begin_vertex>\nwingP=position;");
      shader.fragmentShader="varying vec3 wingP; uniform vec3 wingCenter,wingHalf;\n"+shader.fragmentShader.replace(
        "#include <clipping_planes_fragment>",
        "#include <clipping_planes_fragment>\nif(all(lessThan(abs(wingP-wingCenter),wingHalf))) discard;");
    };
  }
  function open(a:Address,f:Level){
    if(!["villa","cabin"].includes(a.levels[0].use))return;
    const {x,z}=center(a,f);
    origin.value.set(x,f.y+f.height/2,z);
    // All these homes face east or west. Include the exterior sash depth.
    half.value.set(f.depth/2+.38,f.height/2+.07,f.width/2+.38);
  }
  function close(){half.value.set(-1,-1,-1);}
  return {bind,open,close};
}
export type RoomCut=ReturnType<typeof roomCut>;
