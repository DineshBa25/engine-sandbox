import * as T from "three";
import {seeded} from "../../city/plan";
import {canvasMap} from "../geometry";
import type {Circuit} from "./circuit";
import {capacity} from "./tireWake";

// A single soft-edged batch for spin-up smoke, soil and runway spray.
export function tireMist(scene:T.Scene){
  const map=canvasMap(128,128,c=>{
    const rand=seeded(1517);
    for(let i=0;i<92;i++){
      const angle=rand()*Math.PI*2,d=rand()*39;
      const x=64+d*Math.cos(angle),y=64+d*Math.sin(angle);
      const radius=Math.min(64-d,7+rand()*32);
      const gradient=c.createRadialGradient(x,y,0,x,y,radius);
      gradient.addColorStop(0,"#ffffff72");gradient.addColorStop(1,"#ffffff00");
      c.fillStyle=gradient;c.fillRect(x-radius,y-radius,2*radius,2*radius);
    }
  });
  const material=new T.MeshBasicMaterial({map,vertexColors:true,transparent:true,depthWrite:false});
  const points=new T.BufferAttribute(new Float32Array(capacity*12),3).setUsage(T.DynamicDrawUsage);
  const colors=new T.BufferAttribute(new Float32Array(capacity*16),4).setUsage(T.DynamicDrawUsage);
  const uv=new T.BufferAttribute(new Float32Array(capacity*8),2);
  const indices=[];
  for(let i=0;i<capacity*4;i+=4){
    uv.setXY(i,0,0);uv.setXY(i+1,1,0);uv.setXY(i+2,1,1);uv.setXY(i+3,0,1);
    indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  const g=new T.BufferGeometry().setAttribute("position",points).setAttribute("color",colors)
    .setAttribute("uv",uv).setIndex(indices);
  const cloud=new T.Mesh(g,material);
  cloud.name="Tire smoke, dust, spray and reverser wash";
  cloud.frustumCulled=false;
  scene.add(cloud);
  const right=new T.Vector3(),up=new T.Vector3();
  return (s:Circuit,camera:T.Camera,night:number)=>{
    const {wake}=s.gearState;
    cloud.visible=s.elapsed<wake.until;
    if(!cloud.visible)return;
    right.set(1,0,0).applyQuaternion(camera.quaternion);
    up.set(0,1,0).applyQuaternion(camera.quaternion);
    const tint=.71-.61*night;
    let used=0;
    for(const p of wake.particles){
      const t=s.elapsed-p.time;
      if(t>=p.life)continue;
      const drift=p.rise ? -.29*Math.expm1(-t/.29):t;
      const x=p.v-s.v+p.dv*drift,z=s.u-p.u-p.du*drift;
      // Spread fast near the contact patch, then dissipate. Make room
      // around close inspection cameras as they pass through the cloud.
      const remaining=1-t/p.life;
      const dx=x-camera.position.x,dz=z-camera.position.z;
      const build=p.rise ? .45+.55*Math.min(1,t/.053):1;
      const alpha=p.opacity*build*remaining*remaining*Math.min(1,(dx*dx+dz*dz)/21);
      if(alpha<.002)continue;
      const radius=p.size*(1-remaining*remaining);
      const width=p.rise ? 2.4+7*radius:p.dust ? 1.84+4.2*radius:2.7+5*radius;
      // Keep the soft lower edge just above the pavement at low
      // viewing angles. Looking down reveals more of the footprint.
      const high=p.rise ? .23+p.rise*drift:.38+radius*(p.dust ? 1.64:p.water ? 2.7:3.97);
      const y=(p.rise ? high:.13+.56*high)-s.height;
      const h=high+(1-Math.abs(up.y))*(width-high);
      for(let i=0;i<4;i++){
        const a=i===1 || i===2 ? width:-width,b=i>=2 ? h:-h;
        points.setXYZ(used,x+right.x*a+up.x*b,y+right.y*a+up.y*b,z+right.z*a+up.z*b);
        if(p.dust)colors.setXYZW(used++,tint*.79,tint*.57,tint*.31,alpha);
        else colors.setXYZW(used++,tint*.9,tint*.94,tint,alpha);
      }
    }
    cloud.visible=used>0;
    g.setDrawRange(0,used*1.5);
    points.needsUpdate=colors.needsUpdate=true;
  };
}
