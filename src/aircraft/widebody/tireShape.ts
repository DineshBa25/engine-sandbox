import * as T from "three";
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
  material.addEventListener("dispose",()=>depth.dispose());
  const load=new T.InstancedBufferAttribute(new Float32Array(wheels.count*4),4).setUsage(T.DynamicDrawUsage);
  g.setAttribute("rollingFrame",load);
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
  };
  const {squash,radius,ratedRadius}=tire;
  return (i:number,turn:number,depth:number)=>{
    const weight=depth<=squash ? depth/squash:1+Math.min(1,(depth-squash)/(radius-ratedRadius-squash));
    load.setXYZW(i,Math.cos(turn),Math.sin(turn),(turn/(2*Math.PI))%1,weight);
  };
}
