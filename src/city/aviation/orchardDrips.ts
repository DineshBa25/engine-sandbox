import * as T from "three";
import {SceneShader} from "../../SceneShader";
import type {Lighting} from "../lighting";
import {seeded} from "../plan";
import {yards} from "./farmGround";
import {ciderRoof,parasolRoof} from "./orchardCover";

// Rain gathers at the low points of the scallops. The two eaves share
// one draw, including the smaller droplets kicked up at each impact.
export function orchardDrips(root:T.Group,light:Lighting){
  const seed=seeded(531842),sites:number[]=[],cycle:number[]=[];
  const {x,z}=ciderRoof;
  const base=yards[0].level;
  function emitter(u:number,h:number,v:number,floor:number){
    sites.push(u-x,h,v-z,floor);
    cycle.push(seed(),1.16+seed()*1.14,seed());
  }
  for(let i=-8;i<=8;i++){
    emitter(x+i*.235,2.62,z-ciderRoof.half,.003);
    emitter(x+i*.235,2.62,z+ciderRoof.half,-.09);
  }
  const t=parasolRoof;
  for(let j=0;j<8;j++){
    const a=j*Math.PI/4,b=(j+1)*Math.PI/4;
    for(const fraction of [1/6,.5,5/6]){
      const u=t.x+t.radius*T.MathUtils.lerp(Math.cos(a),Math.cos(b),fraction);
      const v=t.z+t.radius*T.MathUtils.lerp(Math.sin(a),Math.sin(b),fraction);
      emitter(u,t.base-base+2.017,v,t.base-base);
    }
  }
  const g=new T.InstancedBufferGeometry();
  const points:number[]=[],indices:number[]=[];
  for(const splash of [0,1,2,3]){
    const first=points.length/3;
    points.push(-1,0,splash,1,0,splash,1,1,splash,-1,1,splash);
    indices.push(first,first+1,first+2,first,first+2,first+3);
  }
  g.setIndex(indices);
  g.setAttribute("position",new T.Float32BufferAttribute(points,3));
  g.setAttribute("outlet",new T.InstancedBufferAttribute(new Float32Array(sites),4));
  g.setAttribute("cycle",new T.InstancedBufferAttribute(new Float32Array(cycle),3));
  g.instanceCount=sites.length/4;
  g.boundingSphere=new T.Sphere(new T.Vector3((t.x-x)/2,1.25,0),7);
  const material=new SceneShader({
    side:T.DoubleSide,depthWrite:false,transparent:true,
    uniforms:{rain:light.front.rain,seconds:light.front.clock,dusk:light.lamps},
    vertexShader:`
      attribute vec4 outlet;
      attribute vec3 cycle;
      uniform float rain,seconds;
      varying vec2 edge;
      varying float opacity;
      void main(){
        float period=cycle.y;
        float t=mod(seconds+period*cycle.x,period);
        float impact=sqrt((outlet.y-outlet.w)/4.905);
        vec3 p=outlet.xyz;
        float width=.0046;
        float streak=.009+.045*t;
        opacity=rain*smoothstep(cycle.z*.88,cycle.z*.88+.12,rain);
        if(position.z==0.){
          opacity*=1.-step(impact,t);
          p.y-=4.905*t*t;
        }else{
          float age=t-impact;
          float vy=.59+.34*cycle.z;
          opacity*=step(0.,age)*(1.-smoothstep(.045,vy/4.905,age));
          float a=cycle.x*6.28+position.z*2.094;
          p.xz+=vec2(sin(a),cos(a))*age*.57;
          p.y=outlet.w+.005+age*(vy-4.905*age);
          width=.0038;streak=.011;
        }
        vec4 eye=modelViewMatrix*vec4(p,1.);
        float scale=length(modelMatrix[0].xyz);
        opacity*=1.-smoothstep(9.,18.,length(eye.xyz)/scale);
        edge=position.xy;
        eye.xy+=scale*edge*vec2(width,streak);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      uniform float dusk;
      varying vec2 edge;
      varying float opacity;
      void main(){
        float shimmer=1.-smoothstep(.16,1.,abs(edge.x));
        gl_FragColor=vec4(mix(vec3(.64,.85,1.),vec3(1.,.79,.43),dusk),.81*opacity*shimmer*(1.-.66*edge.y));
        #include <colorspace_fragment>
      }`
  });
  material.forceSinglePass=true;
  const drips=new T.Mesh(g,material);
  drips.position.set(x,base,z);
  drips.name="Orchard Farm / eave runoff";
  drips.renderOrder=2;
  root.add(drips);
  return (u:number,v:number)=>{
    drips.visible=light.front.rain.value>.001 && Math.abs(u-x-4.5)<33 && Math.abs(v-z)<29;
  };
}
