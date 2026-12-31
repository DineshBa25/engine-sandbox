import * as T from "three";
import {unitsPerMetre,vehicleLayout} from "../../components/powertrain/layout";
import {parasolRoof} from "../aviation/orchardCover";

// Put the four existing canopy bulbs into the view space of the carried
// objects. The orchard, car and aircraft do not need extra point lights.
export function basketLight(camera:T.PerspectiveCamera){
  const bulbs=Array.from({length:4},()=>new T.Vector3());
  const strength={value:0},inverse=new T.Quaternion();
  const roof=parasolRoof,r=roof.lampRadius/Math.SQRT2;
  const ground=vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius;
  function update(dusk:number){
    strength.value=0;
    if(!dusk)return;
    const x=roof.x-camera.position.x/unitsPerMetre,z=roof.z-camera.position.z/unitsPerMetre;
    const y=roof.base+roof.lampHeight+(ground-camera.position.y)/unitsPerMetre;
    if(Math.abs(x)>5 || Math.abs(z)>5 || y<0 || y>2.2)return;
    strength.value=dusk;
    inverse.copy(camera.quaternion).invert();
    for(let i=0;i<4;i++){
      bulbs[i].set(x+(i&1 ? -r:r),y,z+(i&2 ? -r:r)).applyQuaternion(inverse);
    }
  }
  function illuminate(material:T.Material){
    const key=material.customProgramCacheKey(),compile=material.onBeforeCompile;
    material.customProgramCacheKey=()=>key+"-parasol";
    material.onBeforeCompile=(s,renderer)=>{
      compile.call(material,s,renderer);
      s.uniforms.canopyLights={value:bulbs};
      s.uniforms.canopyDusk=strength;
      s.fragmentShader="uniform vec3 canopyLights[4]; uniform float canopyDusk;\n"+s.fragmentShader.replace(
        "#include <lights_fragment_begin>",`#include <lights_fragment_begin>
        if(canopyDusk>0.){
          for(int i=0;i<4;i++){
            vec3 toBulb=canopyLights[i]-geometryPosition/${unitsPerMetre.toFixed(6)};
            float d2=dot(toBulb,toBulb);
            directLight.direction=toBulb*inversesqrt(max(.0001,d2));
            directLight.color=vec3(1.,.641,.34)*canopyDusk*1.68*(1.-smoothstep(2.,11.,d2))/(.59+d2);
            directLight.visible=true;
            RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
          }
        }`);
    };
  }
  return {illuminate,update};
}
