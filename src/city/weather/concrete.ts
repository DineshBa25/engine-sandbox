import type * as T from "three";
import type { WeatherFront } from "./conditions";
import { aggregate } from "./pavement";

// Use the same metre grid across slabs, curb cuts and garage approaches.
// The brush lines and small stones disappear before they are subpixel.
export function concreteFinish(material:T.MeshStandardMaterial,front:WeatherFront,top=.2) {
  const lit=material.onBeforeCompile;
  material.onBeforeCompile=(shader,renderer)=>{
    lit.call(material,shader,renderer);
    shader.uniforms.wet=front.wet;
    shader.uniforms.rain=front.rain;
    shader.uniforms.clock=front.clock;
    shader.fragmentShader=aggregate+"uniform float wet, rain, clock;\n"+shader.fragmentShader.replace(
      "#include <color_fragment>",`#include <color_fragment>
      vec2 walkSite=site.xz;
      vec2 size=max(fwidth(walkSite),vec2(.0001));
      float footprint=max(size.x,size.y);
      float nearby=1.-smoothstep(.06,.29,footprint);
      float pavingWater=0.;
      if(site.y<${top} && nearby>0.) {
        float stone=seed(floor(walkSite*153.))-.5;
        float grain=patches(walkSite*9.5)-.5;
        float detail=1.-smoothstep(.004,.034,footprint);
        float sweep=patches(walkSite*vec2(7.,108.)+grain)-.5;
        float mottling=patches(walkSite*1.06);
        float grit=detail*(.23*stone+.12*sweep)+.12*grain;
        diffuseColor.rgb*=1.+nearby*(grit+.15*(mottling-.56));
        if(wet>0.){
          float low=.69*mottling+.31*patches(walkSite*3.7);
          float film=smoothstep(.39,.77,low+.14*grain);
          pavingWater=wet*nearby*clamp(.51+.45*film+.06*stone*detail,0.,1.);
          diffuseColor.rgb*=mix(vec3(1.),vec3(.37,.39,.42),pavingWater);
          // Occasional drops catch light on the most saturated patches.
          if(rain>0. && footprint<.06) {
            vec2 cell=walkSite*3.31;
            float age=clock*(1.04+.59*seed(floor(cell)))+seed(floor(cell)-5.);
            vec2 centre=.28+.44*vec2(seed(floor(cell)+floor(age)),seed(floor(cell)-floor(age)));
            float phase=fract(age),r=length(fract(cell)-centre);
            float ring=1.-smoothstep(.0,.023+footprint*1.7,abs(r-phase*.21));
            totalEmissiveRadiance+=vec3(.125,.15,.16)*rain*ring*film*(1.-phase)*detail;
          }
        }
      }`).replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
      roughnessFactor=mix(roughnessFactor,.195,pavingWater);`);
  };
}
