import * as T from "three";
import {trafficShadows} from "./beamShadows";
import type { Lamp } from "./streetLamps";

// Bake the static sun once in city coordinates. This keeps long building shadows
// available in flight without expanding the high-resolution vehicle shadow map.
export function groundShade(lamps={value:0}) {
  const blockers=trafficShadows();
  const posts:Lamp[]=[];
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 1536;
  const ctx = canvas.getContext("2d")!;
  // Red holds the shadow mask. Green and blue store pools of warm and
  // cool light; the city needs just one lookup, not a light per lamppost.
  ctx.fillStyle = "black";
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.scale(.5,.5);
  ctx.translate(2900,1600);
  ctx.globalCompositeOperation="lighten";
  ctx.fillStyle = "#ff0000";
  const texture = new T.CanvasTexture(canvas);
  texture.flipY = false;

  function building(x: number,z: number,l: number,w: number,h: number) {
    const a=x-l/2, b=x+l/2, c=z-w/2, d=z+w/2;
    const dx=h*.5, dz=-h*.4;
    ctx.beginPath();
    ctx.moveTo(a,d);
    ctx.lineTo(a,c);
    ctx.lineTo(a+dx,c+dz);
    ctx.lineTo(b+dx,c+dz);
    ctx.lineTo(b+dx,d+dz);
    ctx.lineTo(b,d);
    ctx.fill();
  }
  function foliage(x: number,z: number,height: number) {
    ctx.beginPath();
    ctx.ellipse(x+height*.29,z-height*.25,height*.39,height*.29,-.7,0,Math.PI*2);
    ctx.fill();
  }
  function pool(x:number,z:number,r:number,cool=false,brightness=1) {
    ctx.save();
    const glow=ctx.createRadialGradient(x,z,0,x,z,r);
    const color=cool ? "#0000ff":"#00ff00";
    glow.addColorStop(0,color);
    glow.addColorStop(.44,color+"83");
    glow.addColorStop(1,"#000000");
    ctx.fillStyle=glow;
    ctx.globalAlpha=brightness;
    ctx.fillRect(x-r,z-r,r*2,r*2);
    ctx.restore();
  }
  function receive(material: T.MeshStandardMaterial | T.MeshLambertMaterial, fill=1, pavement=false) {
    if(pavement)material.customProgramCacheKey=()=>"pavement-lit";
    material.onBeforeCompile = shader => {
      if(pavement)blockers.apply(shader);
      shader.uniforms.cityShade = { value: texture };
      shader.uniforms.lamps = lamps;
      shader.uniforms.streetFill = {value:fill};
      shader.vertexShader = "varying vec3 site;\n" + shader.vertexShader.replace(
        "#include <begin_vertex>",`#include <begin_vertex>
        #ifdef USE_INSTANCING
          site = (instanceMatrix * vec4(position,1.)).xyz;
        #else
          site = position;
        #endif`);
      shader.fragmentShader = "varying vec3 site;\nuniform sampler2D cityShade;\nuniform float lamps;\nuniform float streetFill;\n"+shader.fragmentShader.replace(
        "#include <color_fragment>",`#include <color_fragment>
        vec3 shade = texture2D(cityShade, (site.xz+vec2(2900.,1600.))/vec2(4096.,3072.)).rgb;
        float shadowMask=shade.r*(1.-smoothstep(.2,2.,site.y))*(1.-lamps);
        diffuseColor.rgb *= mix(vec3(1.),vec3(.58,.643,.72),shadowMask);
        vec3 spill=shade.g*vec3(2.24,1.38,.57)+shade.b*vec3(1.08,1.55,2.18);
        totalEmissiveRadiance+=lamps*diffuseColor.rgb*spill*streetFill*(1.-smoothstep(.22,4.2,site.y));`);
    };
  }
  function streetlight(x:number,y:number,z:number,facing:number) {
    pool(x,z,14);
    posts.push({x,y,z,facing});
  }
  return { blockers, building, foliage, pool, streetlight, posts, receive, texture };
}
