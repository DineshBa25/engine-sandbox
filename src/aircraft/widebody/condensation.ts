import * as T from "three";
import {canvasMap} from "../geometry";
import type {Circuit} from "./circuit";
import {wakeLife,wakeSamples} from "./wingWake";
import {wingCloud} from "./wingCloud";
import type {ExteriorLights} from "./signals";
import {engines} from "./dimensions";
import {groundIngestion,ingestionPulse} from "./fan";
import {pylonFrame} from "./pylon";
import {strakeSamples,strakeWake} from "./strakeWake";

// One translucent strip per vortex. Give it a narrow core and a diffuse
// edge, then let the older air expand, descend and mix out of sight.
export function condensation(scene:T.Scene,root:T.Group){
  const map=canvasMap(64,1,c=>{
    const g=c.createLinearGradient(0,0,64,0);
    for(const a of [0,.2,.35,.5,.65,.8,1]){
      const d=(a-.5)*2;
      g.addColorStop(a,"rgba(255,255,255,"+(Math.exp(-12*d*d)*.7+Math.exp(-5*d*d)*.3)+")");
    }
    c.fillStyle=g;c.fillRect(0,0,64,1);
  });
  const material=new T.MeshBasicMaterial({map,vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide});
  material.forceSinglePass=true;
  let cloud:ReturnType<typeof wingCloud>|undefined;
  const streams=engines.map(strakeWake);
  const suctionSamples=19;
  const capacity=(4*wakeSamples+streams.length*strakeSamples+engines.length*2*suctionSamples)*2;
  const points=new T.BufferAttribute(new Float32Array(3*capacity),3).setUsage(T.DynamicDrawUsage);
  const colors=new T.BufferAttribute(new Float32Array(4*capacity),4).setUsage(T.DynamicDrawUsage);
  const uv=new T.BufferAttribute(new Float32Array(capacity*2),2);
  const faces=new T.BufferAttribute(new Uint16Array(3*capacity),1).setUsage(T.DynamicDrawUsage);
  for(let i=0;i<capacity;i++)uv.setXY(i,i%2,.5);
  const geometry=new T.BufferGeometry().setAttribute("position",points).setAttribute("color",colors)
    .setAttribute("uv",uv).setIndex(faces);
  const mesh=new T.Mesh(geometry,material);
  mesh.name="Intake, strake, flap and wingtip condensation";
  mesh.frustumCulled=false;
  scene.add(mesh);
  const size=Math.max(wakeSamples,strakeSamples,suctionSamples);
  const centres=Array.from({length:size},()=>new T.Vector3());
  const radii=new Float32Array(size),opacity=new Float32Array(size);
  const width=new T.Vector3(),eye=new T.Vector3();
  let first=0,count=0;
  function strip(n:number,camera:T.Camera,tint:number){
    let previous=0;
    for(let j=0;j<n;j++){
      const c=centres[j],k=first+j*2;
      eye.subVectors(c,camera.position);
      const alpha=opacity[j]*T.MathUtils.smoothstep(eye.lengthSq(),4,36);
      width.subVectors(centres[Math.min(j+1,n-1)],centres[Math.max(0,j-1)]).cross(eye).setLength(radii[j]);
      points.setXYZ(k,c.x-width.x,c.y-width.y,c.z-width.z);
      points.setXYZ(k+1,c.x+width.x,c.y+width.y,c.z+width.z);
      for(let i=k;i<=k+1;i++)colors.setXYZW(i,tint*.9,tint*.96,tint,alpha);
      if(j && previous+alpha>.006){
        faces.setXYZ(count,k-2,k-1,k);
        faces.setXYZ(count+3,k,k-1,k+1);
        count+=6;
      }
      previous=alpha;
    }
    first+=n*2;
  }
  // At low forward speeds the capture streamtube can reach the
  // pavement. Draw the wet cores of the weak counter-rotating pair
  // in front of the lip. The far end stays on the runway as the
  // mount pitches up, and the fan end follows the pylon.
  function ingestion(s:Circuit,camera:T.Camera,tint:number){
    root.updateWorldMatrix(true,false);
    for(let i=0;i<engines.length;i++){
      const {x,y,z}=engines[i];
      const frame=pylonFrame(z,s.controls.tip(z),s.controls.mounts[i].pitch);
      const axis=frame.y(frame.height(x,y));
      const strength=s.wingWake.inlets[i]*groundIngestion(s.n1[i],s.airspeed,axis);
      if(strength<.01)continue;
      const pulse=ingestionPulse(i,s.elapsed),phase=3.51*s.elapsed+2.74*i;
      for(let side=-1;side<=1;side+=2){
        const power=strength*(side===Math.sign(z) ? pulse:.42*(1-pulse));
        if(power<.018)continue;
        for(let j=0;j<suctionSamples;j++){
          const t=j/(suctionSamples-1),end=t*t;
          const spin=phase+8*t+.83*Math.cos(phase*1.7+14*t);
          const wander=t*(.19*Math.sin(phase*.84)+.11*Math.cos(spin));
          const a=x+.72-1.44*(1-(1-t)**4)+end*(.32+.016*s.airspeed+wander);
          const b=y-.92-t*.68-end*(axis-1.6);
          const h=frame.height(a,b),point=centres[j];
          point.set(frame.x(a,b),frame.y(h),frame.z(h)+side*(.46+.19*t+end*.18*Math.sin(phase))+wander);
          point.applyMatrix4(root.matrixWorld);
          point.y=T.MathUtils.lerp(point.y,.012-s.height,end**4);
          radii[j]=.094+.056*t+.14*end**4+.023*Math.sin(spin);
          opacity[j]=power*.48*Math.min(1,4*t,7*(1-t))*(1+.17*Math.cos(spin));
        }
        strip(suctionSamples,camera,tint);
      }
    }
  }
  return (s:Circuit,camera:T.Camera,lamps:ExteriorLights)=>{
    const wake=s.wingWake;
    if(root.visible && wake.cloud)cloud??=wingCloud(root);
    cloud?.(s,camera,lamps);
    mesh.visible=false;
    const suction=!s.height && s.airspeed<42 && wake.inletPeak>.01;
    if(!root.visible || (!suction && !wake.strakes && s.elapsed>=wake.until))return;
    const tint=.94-.74*lamps.night;
    first=count=0;
    if(suction)ingestion(s,camera,tint+.14*lamps.scan);
    if(wake.strakes){
      root.updateWorldMatrix(true,false);
      for(const stream of streams){
        if(!stream.update(s))continue;
        for(let j=0;j<strakeSamples;j++){
          const {point,radius,alpha}=stream.samples[j];
          centres[j].copy(point).applyMatrix4(root.matrixWorld);
          radii[j]=radius;
          opacity[j]=alpha;
        }
        strip(strakeSamples,camera,tint);
      }
    }
    for(const {history,side,flap} of wake.trails){
      let n=0;
      for(;n<wakeSamples;n++){
        const p=history[(wake.head+wakeSamples-n)%wakeSamples];
        const age=s.elapsed-p.time;
        if(age>=wakeLife)break;
        centres[n].set(p.x-s.v+age*p.dx,p.y-s.height+age*p.dy,p.z+s.u+age*p.dz);
        const t=age/wakeLife;
        radii[n]=(flap ? .205:.131)+t*(.65+.15*Math.sin(p.time*21));
        opacity[n]=p.strength*(1-t)**1.52*(.81+.17*Math.sin(p.time*12+side)+.1*Math.cos(p.time*26));
      }
      if(n>=2)strip(n,camera,tint);
    }
    if(!count)return;
    mesh.visible=true;
    geometry.setDrawRange(0,count);
    faces.needsUpdate=colors.needsUpdate=points.needsUpdate=true;
  };
}
