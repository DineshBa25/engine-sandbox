import * as T from "three";
import {floorY,studio} from "../../city/parking/sites";
import {bridgeU,cycle,mid,type WashStatus} from "../../city/parking/wash/plan";
import {unitsPerMetre,vehicleLayout} from "./layout";

// Project the moving curtain in deck coordinates. The same jet reaches the
// hood, doors and tailgate in sequence even if the vehicle faces backwards.
export function autoDetail(body:T.Group,changed?:()=>void) {
  const paints=new Map<T.MeshStandardMaterial,{rough:number;reflection:number}>();
  const pass={value:new T.Vector2()};
  const ground=(vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius)/unitsPerMetre+floorY(studio,studio.levels);
  body.traverse(mesh=>{
    if(!(mesh instanceof T.Mesh))return;
    const m=mesh.material;
    if(!(m instanceof T.MeshStandardMaterial) || m.name!=="paint" || paints.has(m))return;
    paints.set(m,{rough:m.roughness,reflection:m.envMapIntensity});
    m.customProgramCacheKey=()=>"garageFoam";
    m.onBeforeCompile=shader=>{
      shader.uniforms.suds=pass;
      shader.vertexShader="varying vec3 washPoint;\n"+shader.vertexShader.replace("#include <project_vertex>",
        `#include <project_vertex>
          washPoint=(modelMatrix*vec4(transformed,1.)).xyz/${unitsPerMetre.toFixed(6)};
          washPoint-=vec3(${studio.x.toFixed(1)},${ground.toFixed(4)},${(studio.z+mid).toFixed(1)});`);
      shader.fragmentShader="varying vec3 washPoint;\nuniform vec2 suds;\n"+shader.fragmentShader.replace("#include <color_fragment>",
        `#include <color_fragment>
          if(suds.x>0.) {
            vec2 tile=vec2(washPoint.z+.77*washPoint.x,washPoint.y+.21*washPoint.x);
            float run=sin(37.*tile.x+.82*sin(7.*tile.y))+.54*cos(tile.x*136.+tile.y*3.);
            float drip=.043*run+.027*sin(21.*tile.y);
            float edge=smoothstep(-.115,.12,washPoint.z-suds.y+drip);
            float bubble=length(fract(tile*32.)-.5);
            float foam=smoothstep(-.85,1.14,washPoint.y+.24*run);
            vec3 froth=mix(vec3(.9,.72,.78),vec3(1.,.97,.98),smoothstep(.17,.34,bubble));
            diffuseColor.rgb=mix(diffuseColor.rgb,froth,edge*foam);
            totalEmissiveRadiance+=.39*edge*foam*froth;
          }`);
    };
  });
  let shine=0,previous=0,done=false;
  return (wash:WashStatus|undefined,dt:number)=>{
    const fraction=wash?.fraction??0;
    const complete=fraction===1;
    if(complete && !done)shine=180;
    done=complete;
    shine=Math.max(0,shine-dt);
    const wet=wash?.active ? Math.min(1,(1-fraction)*4):0;
    const gloss=Math.max(wet,Math.min(1,shine/24));
    if(gloss!==previous) {
      for(const [m,{rough,reflection}] of paints) {
        m.roughness=rough*(1-.39*gloss);
        m.envMapIntensity=reflection*(1+.47*gloss);
      }
      previous=gloss;
      changed?.();
    }
    const soapy=fraction>.25 && fraction<.75;
    pass.value.set(soapy ? 1:0,soapy ? bridgeU(fraction*cycle)-mid:0);
    return wet;
  };
}
