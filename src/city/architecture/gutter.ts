import type * as T from "three";
import {halfRoad} from "../plan";
import {inlet} from "../drainage";

// The roadway already covers this footprint. Keep the gutter, grating
// and wet film on that surface so they cannot flicker against the asphalt.
export function gutterFinish(material:T.MeshStandardMaterial) {
  const painted=material.onBeforeCompile;
  material.onBeforeCompile=(shader,renderer)=>{
    painted.call(material,shader,renderer);
    const profile="varying vec4 curbRun;\n";
    shader.vertexShader="attribute vec4 gutter;\n"+profile+shader.vertexShader.replace(
      "#include <begin_vertex>","#include <begin_vertex>\ncurbRun=gutter;");
    shader.fragmentShader=profile+shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
      float channelFilm=0., iron=0.;
      float inset=${halfRoad.toFixed(1)}-abs(curbRun.y);
      vec2 stepSize=max(fwidth(curbRun.xy),vec2(.001));
      if(curbRun.w>.5 && inset<.95 && stepSize.y<.8){
        float station=curbRun.x;
        float pixel=max(stepSize.x,stepSize.y);
        float detail=1.-smoothstep(.007,.075,pixel);
        float grit=(seed(floor(pavement*118.))-.5)*detail;
        float grain=patches(pavement*3.7)-.5;
        float border=inset-${inlet.gutter}+.028*grain+.014*grit;
        float edge=1.-smoothstep(-stepSize.y,stepSize.y,border);
        float joint=abs(mod(station+1.5,3.)-1.5);
        float gap=1.-smoothstep(0.,.017+stepSize.x,joint);
        float lip=1.-smoothstep(.0,.048+stepSize.y,abs(border));
        float grime=1.-smoothstep(.0,.135,inset);
        float variation=seed(floor(vec2(station/3.,curbRun.y*.1)));
        vec3 concrete=vec3(.248,.239,.213)*(1.+.21*grain+.41*grit+.12*(variation-.5));
        concrete*=1.-.46*grime-.55*gap*min(1.,.026/stepSize.x);
        diffuseColor.rgb=mix(diffuseColor.rgb,concrete,edge*(1.-smoothstep(.34,.8,stepSize.y)));
        diffuseColor.rgb*=1.-.56*lip*min(1.,.05/stepSize.y);

        // Cast frame, two banks of transverse slots, four lifting bolts.
        float pitch=max(curbRun.z,1.);
        float u=mod(station+pitch*.5,pitch)-pitch*.5;
        vec2 panel=vec2(u,inset-${inlet.centre});
        vec2 d=abs(panel);
        if(d.x<.55 && stepSize.x<.45){
          vec2 frame=d-vec2(${inlet.halfLength},${inlet.halfWidth});
          float box=max(frame.x,frame.y);
          iron=(1.-smoothstep(-.5*pixel,.5*pixel,box))*(1.-smoothstep(.17,.45,stepSize.x));
          float rust=1.-smoothstep(.0,.083+pixel,abs(box));
          diffuseColor.rgb*=1.-vec3(.48,.62,.67)*rust;
          float rim=1.-smoothstep(.001,.008+pixel,abs(box+.028));
          float seat=1.-smoothstep(-.048,-.035,box);
          float slot=abs(fract((u+.011*sign(panel.y))/.05)-.5)*.05;
          vec2 slotEdge=vec2(slot-.013,abs(d.y-.126)-.104);
          float hole=mix(1.-smoothstep(-.5*stepSize.x,.5*stepSize.x,slotEdge.x),
            .52,smoothstep(.009,.045,stepSize.x));
          hole*=1.-smoothstep(-.5*stepSize.y,.5*stepSize.y,slotEdge.y);
          float rib=1.-smoothstep(.001,.008+pixel,abs(slotEdge.x-.006));
          float bolt=length(d-vec2(.316,.258));
          float head=1.-smoothstep(.006,.012+pixel,bolt);
          float well=1.-smoothstep(.009,.018+pixel,bolt);
          float steel=.105+.18*grit+.04*grain+.04*seat;
          steel*=1.-.82*rim*(.3+.7*detail);
          steel+=detail*(.143*rib*seat-.093*well+.246*head);
          vec3 grate=mix(vec3(.94,.99,1.02)*max(steel,.014),vec3(.005,.006,.008),seat*hole);
          diffuseColor.rgb=mix(diffuseColor.rgb,grate,iron);
        }

        // Shallow runoff flows towards the nearest inlet on either side
        // of the block's high point. The remaining film fades as it dries.
        if(wet>0.){
          float depth=.18+.11*grain+.19*exp(-d.x*.7);
          channelFilm=wet*(1.-smoothstep(depth-.075,depth+.07,inset))*(1.-iron);
          float stream=patches(vec2(d.x*1.9+clock*1.3,inset*39.));
          diffuseColor.rgb*=1.-channelFilm*(.43-.4*rain*stream);
          totalEmissiveRadiance+=vec3(.019,.023,.027)*channelFilm*rain*detail*smoothstep(.55,.93,stream);
        }
      }`).replace("#include <metalnessmap_fragment>",`#include <metalnessmap_fragment>
      roughnessFactor=mix(roughnessFactor,.49-.22*wet,iron);
      roughnessFactor=mix(roughnessFactor,.145,channelFilm);
      metalnessFactor=max(metalnessFactor,.53*iron);`);
  };
}
