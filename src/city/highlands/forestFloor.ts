import * as T from "three";
import {dayShadow} from "../lighting";
import {center,edge} from "./route";

// Unroll the winding road into five 1 km strips, at two samples per
// metre. Duplicate 12 m at either end for filtering across the joins.
// Red records ground contact, green the silhouette in the midday sun.
const half=64,span=1000,pad=12,strips=5,scale=2;
const stripWidth=2*half*scale,width=strips*stripWidth,height=(span+pad*2)*scale;
export function forestFloor(){
  const pixels=new Uint8Array(width*height*2);
  const map=new T.DataTexture(pixels,width,height,T.RGFormat);
  map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=map.needsUpdate=true;

  function print(x:number,z:number,r:number,opacity:number,channel:0|1){
    const along=z-edge;
    const first=Math.max(0,Math.floor((along-r-pad)/span));
    const last=Math.min(strips-1,Math.floor((along+r+pad)/span));
    for(let tile=first;tile<=last;tile++){
      const start=edge+tile*span-pad;
      const v=(z-start)*scale-.5,radius=r*scale;
      for(let j=Math.max(0,Math.ceil(v-radius));j<=Math.min(v+radius,height-1);j++){
        // Follow the same interpolated centre at each sample as the
        // terrain strip. This keeps the footprint round through a bend.
        const u=(x-center(start+(j+.5)/scale)+half)*scale-.5;
        const dy=(j-v)/radius;
        for(let i=Math.max(0,Math.ceil(u-radius));i<=Math.min(u+radius,stripWidth-1);i++){
          const coverage=1-dy*dy-((i-u)/radius)**2;
          if(coverage<=0)continue;
          const k=((j*width+tile*stripWidth+i)*2)+channel;
          pixels[k]=Math.max(pixels[k],255*opacity*Math.min(1,coverage*1.6));
        }
      }
    }
  }

  function shade(x:number,z:number,h:number,r:number,tree:boolean){
    if(Math.abs(x-center(z))>half+16)return;
    if(!tree){
      print(x,z,Math.max(.55,r),.89,0);
      print(x+dayShadow.x*h*.45,z+dayShadow.y*h*.45,Math.max(.53,r),.72,1);
      return;
    }
    print(x,z,r*1.29,.4,0);
    print(x,z,1.12,.96,0);
    const dx=dayShadow.x*h,dz=dayShadow.y*h;
    for(let i=0;i<10;i++)print(x+dx*i*.045,z+dz*i*.045,.55,.83,1);
    for(let i=0;i<14;i++){
      const t=.32+i*.049,a=i*2.4+z;
      const reach=r*(1-.86*i/14);
      print(x+dx*t,z+dz*t,reach*.71,.81,1);
      print(x+dx*t+Math.sin(a)*reach*.67,z+dz*t+Math.cos(a)*reach*.67,reach*.45,.72,1);
    }
  }
  return {map,shade};
}
export type ForestFloor=ReturnType<typeof forestFloor>;

export function shadeForest(shader:Parameters<T.Material["onBeforeCompile"]>[0],floor:ForestFloor,lamps:{value:number}){
  shader.uniforms.forestFloor={value:floor.map};
  shader.uniforms.ridgeLights=lamps;
  shader.vertexShader="attribute float roadOffset; varying float lateral;\n"+shader.vertexShader.replace(
    "#include <begin_vertex>","#include <begin_vertex>\nlateral=roadOffset/16.;");
  shader.fragmentShader="uniform sampler2D forestFloor; uniform float ridgeLights; varying float lateral;\n"+
    shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
    float station=surface.y-${edge}.;
    if(abs(lateral)<${half}. && station<${span*strips}.){
      float panel=floor(station/${span}.);
      vec2 page=vec2(lateral+${half}.+panel*${2*half}.,station+${pad}.-panel*${span}.);
      vec2 size=vec2(${width/scale}.,${height/scale}.);
      // Derivatives belong to the continuous road, not the packed atlas.
      vec2 field=vec2(lateral,station)/size;
      vec2 masks=textureGrad(forestFloor,page/size,dFdx(field),dFdy(field)).rg;
      float fade=1.-smoothstep(${half-11}.,${half}.,abs(lateral));
      vec3 contact=vec3(.69,.78,.76)*masks.r;
      vec3 sunlight=vec3(.57,.5,.4)*masks.g*(1.-ridgeLights);
      diffuseColor.rgb*=1.-max(contact,sunlight)*fade;
    }`);
}
