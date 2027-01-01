import {ShaderChunk} from "three";
import {aggregateScatter} from "../beamShadows";

// The car keeps both projectors and both rear lamps in the scene, even
// in sunshine. Changing that list on the brake pedal would recompile all
// city materials. Skip the work for a dark lamp in the existing program.
// Leave texture derivatives in uniform control flow. Only the final BRDF
// depends on whether a given fragment is inside the cone and its range.
function fieldLights(afterLight=""){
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
        ${afterLight}
      }
    }`+lights.slice(end);
}

const lighting=fieldLights();
// Work in view space on the sloping surface itself. The projected
// colour already includes this lamp's cutoff, distance and cone.
// A broken water film spreads the image more along the road than
// across it. Keep the two lens centres distinct at grazing angles.
const wetGround=fieldLights(`
  #if NUM_SPOT_LIGHT_SHADOWS == 0 && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_MAPS
    if (inSpotLightMap && bedCover>0.) {
      float axis=max(0.,1.-dot(geometryViewDir,directLight.direction));
      vec3 aggregate=min(diffuseColor.rgb,vec3(.28))*(.024*bedCover);
      ${aggregateScatter}
    }
  #endif
  if (roadFilm>0.) {
    vec3 reflected=reflect(-directLight.direction,geometryNormal);
    float miss=1.-min(1.,dot(reflected,geometryViewDir));
    float across=dot(cross(geometryNormal,geometryViewDir),directLight.direction);
    float lobe=exp2(-32.*miss-87.*across*across);
    vec3 energy=directLight.color;
    totalEmissiveRadiance+=roadFilm*lobe*energy/(1.+.21*energy);
  }
`);
export function lightField(shader:string,ground=false){
  return shader.replace("#include <lights_fragment_begin>",ground ? wetGround:lighting);
}
