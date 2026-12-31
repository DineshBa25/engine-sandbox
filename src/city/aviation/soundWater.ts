import * as T from "three";
import {harbor} from "../plan";

export function soundWater(world:T.Object3D){
  const tide={value:0};
  const sea = new T.MeshStandardMaterial({ color:"#257b95", roughness:.31, metalness:.17 });
  sea.onBeforeCompile = shader => {
    shader.vertexShader = "varying vec2 waterCoord;\n" + shader.vertexShader.replace(
      "#include <begin_vertex>","#include <begin_vertex>\nwaterCoord=position.xy;");
    shader.uniforms.tide=tide;
    shader.fragmentShader = "varying vec2 waterCoord;\nuniform float tide;\n" + shader.fragmentShader.replace(
      "#include <color_fragment>",`#include <color_fragment>
      vec2 p=waterCoord+vec2(.55*tide,.27*tide);
      p+=vec2(sin(p.y*.35)+cos(p.x*.48+tide*.5),sin(p.x*.29-p.y*.23));
      float ripple=sin(p.x*.7+sin(p.y*.93-tide))*.47+cos(p.x*.21+p.y*2.13)*.32+sin(p.y*3.5+tide)*.21;
      float shimmer=1.-smoothstep(.35,1.6,length(fwidth(p)));
      diffuseColor.rgb += shimmer*smoothstep(.65,1.,ripple)*vec3(.16,.28,.31);
      float offshore=max(smoothstep(3200.,7800.,waterCoord.y),smoothstep(1750.,4100.,waterCoord.x));
      float swell=sin(p.y*.002+sin(p.x*.004)+tide*.033)+.62*cos(p.x*.006+p.y*.003);
      diffuseColor.rgb *= mix(vec3(.93+sin(p.y*.09+sin(p.x*.17))*.13),
        vec3(.48,.62,.75)*(.9+.072*swell),offshore);
      // Measure grazing incidence against the water, independent of camera pitch.
      float facing=clamp(abs(dot(normalize(vViewPosition),normalize(vNormal))),0.,1.);
      diffuseColor.rgb += .12*pow(1.-facing,4.);`);
  };
  // Bound the offshore triangles as well. Very long clipped triangles can
  // cut through the runway and shoreline from the pilot's near plane.
  const end=110000-harbor;
  const lanes=[-100000,-24000,...Array.from({length:26},(_,i)=>-16000+i*1024),24000,100000];
  const ocean=new T.PlaneGeometry(1,end-8192,lanes.length-1,128).translate(0,(end+8192)/2,0);
  for(let i=0;i<ocean.attributes.position.count;i++)ocean.attributes.position.setX(i,lanes[i%lanes.length]);
  const offshore=new T.Mesh(ocean,sea);
  offshore.name="Alder Sound";
  offshore.rotation.x=-Math.PI/2;
  offshore.position.y=-2;
  world.add(offshore);
  return {tide,sea,offshore};
}
