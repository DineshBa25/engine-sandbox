import * as T from "three";
import {seeded,type obstacles} from "../plan";
import {fieldRise,growers} from "./farmGround";
import type {Tree} from "./foliage";
import {sprays} from "./foliage";
import type {Batch} from "./bayPavement";
import type {Lamp} from "./bayLights";
import type {cityView} from "../visibility";

type Grower=typeof growers[number];
export function entrance(g:Grower){
  const s=Math.sign(g.d),x=g.x+6.58,z=g.z-g.d+14*s;
  return {x,z,y:fieldRise(x,z)-.09,s};
}

// Pick up the original gateway posts. Leave a full turning head at each
// end of the double line of rails. Every corner samples the road bank.
export function growerLane(b:Batch,g:Grower,solids:ReturnType<typeof obstacles>,trees:Tree[],lamp:Lamp){
  const {x,y,z,s}=entrance(g);
  const random=seeded(g.x);
  const pine="#834a27",cap="#cdb182",forest="#204936";
  for(const side of [-1,1]){
    const post=x+1.43*side,bottom=fieldRise(post,z)-.09;
    b.box(pine,[post,(bottom+y+2.3)/2,z],.192,y+2.42-bottom,.192);
    b.box(cap,[post,y+2.32,z],.235,.098,.235);
  }
  b.box(forest,[x,y+1.72,z],3.49,.987,.264);
  for(const h of [1.274,2.154])b.box(cap,[x,y+h,z],3.56,.092,.317);
  b.box(forest,[x,y+2.335,z-s*.21],.082,.07,.65);
  b.box(forest,[x,y+2.32,z-s*.49],.504,.099,.198);
  lamp(-z+s*.49,x,y+2.25,"#ffcf8d",.63);
  solids.add(x,z,3.49,.34,y+2.38);
  for(const side of [-1,1]){
    const u=g.x+4.31*side;
    const n=Math.max(3,Math.floor((Math.abs(g.d)-65)/3.2));
    let last=fieldRise(u,z)-.09;
    for(let i=1;i<=n;i++){
      const v=z+i*s*3.2,h=fieldRise(u,v)-.09;
      b.box(i%2 ? "#794c30":"#886342",[u,h+.566,v],.16,1.393,.16);
      b.box("#bbc1b2",[u,h+1.264,v],.181,.058,.181);
      for(const a of [.417,.955]){
        b.span("#b4885d",[u,last+a,v-s*3.2],[u,h+a,v],.128);
      }
      solids.add(u,v-s*1.6,.165,3.2,Math.max(last,h)+1.3);
      last=h;
      if(i%4!==2)continue;
      const dx=g.x+side*(7.85+random()*1.75),dz=v+random(),height=6.46+3.2*random();
      const foot=fieldRise(dx,dz)-.09;
      trees.push({x:dx,y:foot,z:dz,r:height*.39,h:height,tint:i%3 ? "#d1db97":"#ffdf89",turn:random()*4});
      solids.add(dx,dz,.42,.42,foot+height);
    }
  }
}

export function driveBorders(area:T.Group,leaves:T.Material,queue:(()=>void)[],view?:ReturnType<typeof cityView>){
  for(const g of growers){
    const brush=sprays(),random=seeded(g.x);
    const {z,s}=entrance(g);
    for(const side of [-1,1]){
      for(let i=0;i<270;i++){
        const q=random(),atSign=i<44 && side>0;
        const v=z+s*(atSign ? -1.18+.68*q: q*(Math.abs(g.d)-61)-1.1);
        const u=g.x+side*(atSign ? 4.74+3.66*random():3.68+1.75*random());
        const h=.19+random()*(atSign ? .62:.38);
        const flower=atSign || i%9===0;
        brush.tuft(flower ? 5:4,u,fieldRise(u,v)-.121,v,h*1.19,h,random()*4,
          flower ? "#ffdcb6":i%4 ? "#d3e6ab":"#f5e393",2);
      }
    }
    const bed=new T.Mesh(brush.finish(),leaves);
    bed.name="Alder Valley / field margin";
    area.add(bed);
    if(view){
      const sphere=bed.geometry.boundingSphere!;
      const near=(eye:T.Vector3)=>eye.distanceToSquared(sphere.center)<154**2;
      queue.push(()=>{bed.visible=view.fromCamera(near) && view.sees(
        sphere.center.x,sphere.center.y,sphere.center.z,sphere.radius+1);});
    }
  }
}
