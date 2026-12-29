import * as T from "three";
import {canvasMap} from "../geometry";
import type {Circuit} from "./circuit";
import {wakeLife,wakeSamples} from "./wingWake";
import {wingCloud} from "./wingCloud";
import type {ExteriorLights} from "./signals";
import {engines} from "./dimensions";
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
  const capacity=(4*wakeSamples+streams.length*strakeSamples)*2;
  const points=new T.BufferAttribute(new Float32Array(3*capacity),3).setUsage(T.DynamicDrawUsage);
  const colors=new T.BufferAttribute(new Float32Array(4*capacity),4).setUsage(T.DynamicDrawUsage);
  const uv=new T.BufferAttribute(new Float32Array(capacity*2),2);
  const faces=new T.BufferAttribute(new Uint16Array(3*capacity),1).setUsage(T.DynamicDrawUsage);
  for(let i=0;i<capacity;i++)uv.setXY(i,i%2,.5);
  const geometry=new T.BufferGeometry().setAttribute("position",points).setAttribute("color",colors)
    .setAttribute("uv",uv).setIndex(faces);
  const mesh=new T.Mesh(geometry,material);
  mesh.name="Strake, flap and wingtip condensation";
  mesh.frustumCulled=false;
  scene.add(mesh);
  const size=Math.max(wakeSamples,strakeSamples);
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
  return (s:Circuit,camera:T.Camera,lamps:ExteriorLights)=>{
    const wake=s.wingWake;
    if(root.visible && wake.cloud)cloud??=wingCloud(root);
    cloud?.(s,camera,lamps);
    mesh.visible=false;
    if(!root.visible || (!wake.strakes && s.elapsed>=wake.until))return;
    const tint=.94-.74*lamps.night;
    first=count=0;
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
