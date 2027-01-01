import * as T from "three";
import type {Lighting} from "../lighting";

// Measure across each sash in local metres. A bead stays on its pane
// when the camera moves, the plot faces south or the front door swings.
export function farmGlass({front,lamps}:Lighting){
  const glass=new T.MeshBasicMaterial({color:"#9fc5d0",transparent:true,opacity:.139,depthWrite:false});
  glass.customProgramCacheKey=()=>"farmhouse-glass";
  glass.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{shower:front.rain,moisture:front.wet,elapsed:front.clock,evening:lamps});
    s.vertexShader="varying vec3 pane;\n"+s.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      pane.xy=abs(normal.x)>.5 ? position.zy:position.xy;
      // The door and the ground floor under the veranda stay sheltered.
      pane.z=position.y<.6 || (position.z< -4.62 && position.y<3.4) ? 0.:1.;
    `);
    s.fragmentShader=`
      varying vec3 pane;
      uniform float shower,moisture,elapsed,evening;
      vec3 grain(vec2 cell){
        vec3 p=fract(cell.xyx*vec3(.1031,.11369,.13787));
        p+=dot(p,p.yzx+19.19);
        return fract((p.xxy+p.yzz)*p.zyx);
      }
      // A dim lip above a curved glint. Integrate across a screen
      // pixel and let small drops fade before they start to shimmer.
      vec2 bead(vec2 q,float radius,float pixel){
        vec2 v=q/radius;
        float aa=pixel*.51/radius;
        float body=1.-smoothstep(1.-aa,1.+aa,length(v));
        float light=1.-smoothstep(.08,.56+aa,length(v-vec2(.26,-.45)));
        return vec2(body,body*light)/(1.+aa*aa);
      }
      vec3 showerGlass(vec2 p,float pixel){
        vec2 cells=p*vec2(18.,16.);
        vec3 seed=grain(floor(cells));
        vec2 offset=(fract(cells)-.5-.61*(seed.xy-.5))/vec2(18.,16.);
        float size=mix(.002,.008,seed.z*seed.z);
        vec2 beads=bead(offset*vec2(1.,.84),size,pixel)*smoothstep(0.,.18,moisture-.71*seed.x);

        // A larger drop gathers water, releases, then leaves a tapering
        // trail. Columns have independent periods and phases.
        float column=6.75*p.x;
        vec3 lane=grain(vec2(floor(column),75.));
        float t=elapsed*mix(.15,.27,lane.y)+lane.x;
        float travel=floor(t)+smoothstep(.23,.93,fract(t));
        float height=fract(p.y+travel+lane.z)-.28;
        float dx=(fract(column)-.19-.62*lane.x)/6.75-.0034*sin(p.y*31.+lane.y*51.);
        float tail=(1.-smoothstep(.001,.003+pixel,abs(dx)))*smoothstep(0.,.018,height)
          *(1.-smoothstep(.02,.26,height));
        vec2 head=bead(vec2(dx,height*.69),.009,pixel);
        return vec3(beads+head*shower,tail*shower);
      }
    `+s.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      vec2 footprint=fwidth(pane.xy);
      float pixel=max(footprint.x,footprint.y);
      float exposure=pane.z*(1.-smoothstep(.009,.024,pixel));
      if(moisture>0. && exposure>0.){
        vec3 water=showerGlass(pane.xy,pixel)*exposure;
        vec3 reflection=mix(vec3(.8,.92,1.),vec3(.57,.74,.92),evening);
        diffuseColor.rgb=mix(diffuseColor.rgb,reflection*.064,min(1.,water.x*1.8));
        diffuseColor.rgb+=reflection*(water.y*1.83+water.z*.39);
        diffuseColor.a+=min(.78,water.x*.62+water.z*.13);
      }
    `);
  };
  return glass;
}
