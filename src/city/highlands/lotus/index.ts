import {SceneShader} from "../../../SceneShader";
import * as T from "three";
import {instances,model} from "../../harbor/model";
import {seeded,type Point} from "../../plan";
import {lodge} from "../route";
import type {House} from "../houseKit";
import {banks} from "./banks";
import {cascade} from "./cascade";
import {arch,pond} from "./plan";
import {bridge} from "./bridge";

export const lanterns="Lotus garden / silk lanterns";

function lights(h:House,festival:T.IUniform<number>) {
  const lantern=model();
  lantern.add(new T.SphereGeometry(.218,10,7).scale(.87,1.25,.87),"#ffb656",[0,.278,0]);
  lantern.add(new T.CylinderGeometry(.073,.104,.1,10),"#fcde83",[0,.063,0]);
  for(let j=-1;j<=1;j++) {
    const y=.278+j*.178;
    lantern.add(new T.CylinderGeometry(j ? .153:.194,j ? .153:.194,.009,10),"#e5752b",[0,y,0]);
  }
  lantern.add(new T.CylinderGeometry(.072,.086,.041,10),"#772e16",[0,.538,0]);
  lantern.box("#bd3621",[0,-.033,0],.021,.141,.027);
  const rand=seeded(1247),count=26;
  const shape=lantern.finish();
  const silk=instances(h.room,shape,count,new T.MeshBasicMaterial({vertexColors:true}));
  silk.name=lanterns;
  silk.boundingSphere=new T.Sphere(new T.Vector3(35,7,22),21);
  const row=Array.from({length:count},(_,i)=>{
    silk.setColorAt(i,new T.Color(["#ffdd9e","#fffbe1","#ff9069","#ffd88c"][i%4]));
    return {x:arch.x+((i*11)%count-12.5)*.239,z:arch.z-(1.593+rand()*.502),
      phase:rand()*6.28,speed:1+rand()*.53,spread:rand()*6.95-3.51};
  });
  let started:number|undefined;
  silk.visible=false;
  h.action(arch.x-1.137,arch.z,2.668,"Lotus bridge","Launch lanterns","Recall lanterns",on=>{
    festival.value=on ? 1:0;
    started=undefined;
    silk.visible=on;
    return on ? "The lanterns are rising over Lake Alder.":"The lanterns are stowed.";
  },arch.rise);
  const matrix=new T.Matrix4();
  return (time:number,near:boolean)=>{
    silk.visible=near && festival.value>0;
    if(!silk.visible)return;
    started??=time;
    for(const [i,item] of row.entries()){
      const age=(time-started-i*.61)%16;
      const d=Math.max(0,age);
      const drift=.069*d*d;
      const x=item.x+drift+.23*Math.sin(item.phase+d*.77);
      const y=pond.surface+.212+.053*Math.cos(item.phase+time*2.1)+item.speed*(.123*d+.033*d*d);
      const v=item.z+item.spread*drift*.066+.19*Math.sin(item.phase+d*.98);
      const scale=T.MathUtils.smoothstep(age,0,.89)*(1-T.MathUtils.smoothstep(d,13.5,16));
      silk.setMatrixAt(i,matrix.makeScale(scale,scale,scale).setPosition(x,y,v));
    }
    silk.instanceMatrix.needsUpdate=true;
  };
}

function fireflies(h:House,clock:T.IUniform<number>,festival:T.IUniform<number>){
  const rand=seeded(6172);
  const seeds=new T.BufferGeometry();
  const positions=[];
  for(let i=0;i<158;i++)positions.push(arch.x+(rand()-.5)*10.886,.49+rand()*2.68,
    arch.z+(i%2 ? 1:-1)*(1.13+rand()*1.51));
  seeds.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  const particles=new T.Points(seeds,new SceneShader({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{clock,night:h.lamps,festival},
    vertexShader:`
      uniform float clock,night,festival;
      varying float alpha;
      void main(){
        float a=position.x*13.07+position.z*1.68;
        vec3 p=position+vec3(.46*sin(a+.81*clock),.23*sin(a+1.44*clock),.24*cos(a+clock));
        vec4 view=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*view;
        alpha=pow(.5+.5*sin(a*27.+2.98*clock+cos(a+clock)),2.)*max(night,.51*festival);
        gl_PointSize=clamp(127.*length(modelMatrix[0].xyz)/max(.52,-view.z),1.,39.);
      }
    `,
    fragmentShader:`
      varying float alpha;
      void main(){
        vec2 d=gl_PointCoord-.5;
        float s=dot(d,d);
        gl_FragColor=vec4(1.,.91,.424,alpha*(.52*exp(-23.*s)+exp(-329.*s)));
      }
    `,
  }));
  particles.name="Lotus garden / fireflies";
  h.room.add(particles);
  return particles;
}

export function lotusGarden(h:House) {
  bridge(h);
  banks(h);
  const clock={value:0},festival={value:0};
  cascade(h,clock,festival);
  const glow=fireflies(h,clock,festival),fly=lights(h,festival);
  return (p:Point,time:number)=>{
    const near=Math.hypot(p.x-lodge.x-arch.x,p.z-lodge.z-arch.z)<58;
    clock.value=time;
    glow.visible=near && (h.lamps.value>.06 || festival.value>0);
    fly(time,near);
  };
}
