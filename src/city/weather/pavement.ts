import type * as T from "three";
import type { WeatherFront } from "./conditions";

export const aggregate=`
      float seed(vec2 p) {
        vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));
        a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      float patches(vec2 p) {
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(seed(i),seed(i+vec2(1.,0.)),f.x),
                   mix(seed(i+vec2(0.,1.)),seed(i+1.),f.x),f.y);
      }
`;

// Streets are generated on XZ, but the runway is a rotated XY plane. Sample in
// metres, before either simulator applies its floating origin or vehicle scale.
type PavingFinish={key:string;declarations:string;paint:string};
export function wetPavement(material:T.MeshStandardMaterial,front:WeatherFront,surface:"street"|"runway"|PavingFinish="street") {
  const pad=typeof surface==="object" ? surface:undefined;
  const base=material.onBeforeCompile;
  material.customProgramCacheKey=()=>pad ? "wet-"+pad.key:surface==="runway" ? "wet-runway":"wet-streets";
  material.onBeforeCompile=(shader,renderer)=>{
    base.call(material,shader,renderer);
    shader.uniforms.wet=front.wet;
    shader.uniforms.rain=front.rain;
    shader.uniforms.clock=front.clock;
    shader.vertexShader="varying vec2 pavement;\n"+shader.vertexShader.replace(
      "#include <begin_vertex>","#include <begin_vertex>\npavement="+(surface==="runway"?"position.xy;":"position.xz;"));
    // Apply the aggregate and joint colours before shade and street lighting.
    if(pad)shader.fragmentShader=shader.fragmentShader.replace("#include <color_fragment>",
      "#include <color_fragment>\n"+pad.paint);
    shader.fragmentShader=`
      varying vec2 pavement;
      uniform float wet, rain, clock;
      ${aggregate}
      ${pad?.declarations??""}
    `+shader.fragmentShader.replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
      float water=wet${pad ? "*rainExposure(pavement)":""};
      if(water>0.) {
        vec2 p=pavement;
        float low=patches(p*.34)*.62+patches(p*1.37)*.27+patches(p*5.)*.11;
        float film=smoothstep(.48,.71,low)*water;
        // Retain retroreflective paint as the surrounding asphalt gets dark.
        float stripe=${pad ? "0.":"smoothstep(.12,.47,diffuseColor.r)"};
        diffuseColor.rgb*=1.-water*(.46+.22*film)*(1.-stripe*.89);
        roughnessFactor=mix(roughnessFactor,.48-.33*film,water);
        if(rain>0.${pad ? " && water==wet":""}) {
          vec2 cell=mat2(.8,.6,-.6,.8)*p*2.31;
          float age=clock*(.86+seed(floor(cell))*.91)+seed(floor(cell)-7.);
          vec2 id=floor(cell)+floor(age)*.353;
          vec2 origin=.29+.42*vec2(seed(id),seed(id+13.));
          float r=length(fract(cell)-origin);
          float aa=max(length(fwidth(cell)),.005);
          float phase=fract(age);
          float ripple=1.-smoothstep(.005,.028+aa*.58,abs(r-phase*.28));
          float fine=1.-smoothstep(.04,.29,aa);
          float fade=smoothstep(.0,.13,phase)*(1.-smoothstep(.38,.94,phase));
          totalEmissiveRadiance+=vec3(.12,.147,.18)*rain*ripple*fine*fade*(.09+film*.91);
        }
      }`);
  };
}
