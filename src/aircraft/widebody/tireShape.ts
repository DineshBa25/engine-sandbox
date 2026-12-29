import * as T from "three";
import {seeded} from "../../city/plan";
import type {trucks} from "./dimensions";

type Tire=typeof trucks[number];

// The bead stays on the rim. Flatten the crown, round the ends of the
// footprint and let the rubber below the shoulder spread laterally.
// h is the height above the bottom of the unladen tire.
function rise(h:number,d:number){
  const end=Math.max(0,1.6*d-h);
  return h<.4*d ? d-h:end*end/(2.4*d);
}

// Sample two loads once when the wheel is built. The visitor at B3 is
// merged into a static mesh, so bake the same ramp shape into its vertices.
export function footprint(g:T.BufferGeometry,n:number,tire:Tire,parked:boolean){
  const {radius:r,squash,ratedRadius}=tire,max=r-ratedRadius;
  const p=g.attributes.position,shape=new T.BufferAttribute(new Float32Array(parked ? 0:p.count*4),4);
  for(let i=0;i<n;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),h=r+y;
    const section=Math.hypot(x,y)/r;
    const smooth=T.MathUtils.smoothstep;
    const side=.44*Math.sign(z)*smooth(section,.51,.73)*(1-smooth(section,.81,1))*(1-smooth(h/r,.2,.55));
    if(parked)p.setXYZ(i,x,y+rise(h,squash),z+side*squash);
    else shape.setXYZW(i,rise(h,squash),side*squash,rise(h,max),side*max);
  }
  if(parked)g.computeVertexNormals();
  else g.setAttribute("footprint",shape);
}

// Keep the tire's radial slices pinned to the pavement while the
// lettering and tread rotate with the rim. Otherwise the flat patch
// moves from vertex to vertex at wheel speed, especially on distant LODs.
export function fitRubber(wheels:T.InstancedMesh,source:T.Material,tire:Tire){
  const g=wheels.geometry,material=wheels.material as T.MeshStandardMaterial;
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
  wheels.customDepthMaterial=depth;
  const random=seeded(35297);
  const dirt=new T.DataTexture(Uint8Array.from({length:256*128},()=>random()*256),256,128,T.RedFormat);
  dirt.wrapS=dirt.wrapT=T.RepeatWrapping;
  dirt.generateMipmaps=true;
  dirt.minFilter=T.LinearMipmapLinearFilter;dirt.magFilter=T.LinearFilter;
  dirt.needsUpdate=true;
  material.addEventListener("dispose",()=>{depth.dispose();dirt.dispose();});
  const load=new T.InstancedBufferAttribute(new Float32Array(wheels.count*4),4).setUsage(T.DynamicDrawUsage);
  g.setAttribute("rollingFrame",load);
  const coating=new T.InstancedBufferAttribute(new Float32Array(wheels.count*2),2).setUsage(T.DynamicDrawUsage);
  g.setAttribute("treadSoil",coating);
  const deformation:T.Material["onBeforeCompile"]=shader=>{
    shader.vertexShader=`
      attribute vec4 rollingFrame;
      attribute vec4 footprint;
    `+shader.vertexShader.replace("#include <uv_vertex>",`
      #include <uv_vertex>
      bool rubber=uv.y>.01;
      vec2 cs=rollingFrame.xy;
      mat2 alignTire=mat2(cs.x,-cs.y,cs.y,cs.x);
      vec2 spread=footprint.xy*min(1.,rollingFrame.w)+
        (footprint.zw-footprint.xy)*max(0.,rollingFrame.w-1.);
      #ifdef USE_MAP
        if(rubber)vMapUv.x-=rollingFrame.z;
      #endif`).replace("#include <beginnormal_vertex>",`
      #include <beginnormal_vertex>
      if(rubber){
        objectNormal.x*=1.-smoothstep(0.,.05,spread.x);
        objectNormal.y-=spread.y*sign(position.z)*objectNormal.z*4.;
        objectNormal.xy=alignTire*objectNormal.xy;
      }`).replace("#include <begin_vertex>",`
      #include <begin_vertex>
      if(rubber){
        transformed.yz+=spread;
        transformed.xy=alignTire*transformed.xy;
      }`);
  };
  depth.onBeforeCompile=deformation;
  material.onBeforeCompile=(shader,renderer)=>{
    source.onBeforeCompile(shader,renderer);
    deformation(shader,renderer);
    shader.uniforms.soilGrain={value:dirt};
    shader.vertexShader="attribute vec2 treadSoil; varying vec3 deposit;\n"+shader.vertexShader
      .replace("#include <uv_vertex>",`#include <uv_vertex>
        deposit=vec3(treadSoil,fract(float(gl_InstanceID)*.618034));`);
    // Sample the rotating tire atlas coordinates, including the spin
    // correction above. Keep the rim, valve and bolts entirely clean.
    shader.fragmentShader="varying vec3 deposit; uniform sampler2D soilGrain;\n"+shader.fragmentShader
      .replace("#include <color_fragment>",`#include <color_fragment>
        if(deposit.x>0. && vMapUv.y>.14){
          vec2 st=vMapUv+vec2(deposit.z,0.);
          float patchiness=texture2D(soilGrain,st*vec2(1.,.32)).r;
          float grain=texture2D(soilGrain,st*vec2(3.,1.)).r;
          float tread=smoothstep(.135,.235,vMapUv.y)*(1.-smoothstep(.515,.666,vMapUv.y));
          float coat=deposit.x*smoothstep(.28,.78,.49*tread+.49*patchiness+.40*grain-.14);
          coat*=smoothstep(.14,.2,vMapUv.y)*(.54+.29*deposit.y);
          vec3 earth=mix(vec3(.23,.166,.086),vec3(.14,.078,.033),deposit.y);
          float shade=.18+min(1.,diffuseColor.g*8.8);
          diffuseColor.rgb=mix(diffuseColor.rgb,earth*shade*(.55+.64*grain),coat);
        }`);
  };
  const {squash,radius,ratedRadius}=tire;
  return (i:number,turn:number,depth:number,soil=0,wet=0)=>{
    const weight=depth<=squash ? depth/squash:1+Math.min(1,(depth-squash)/(radius-ratedRadius-squash));
    load.setXYZW(i,Math.cos(turn),Math.sin(turn),(turn/(2*Math.PI))%1,weight);
    coating.setXY(i,soil,wet);
  };
}
