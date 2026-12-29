import * as T from "three";
import {seeded} from "../../city/plan";
import {canvasMap} from "../geometry";
import type {Circuit} from "./circuit";
import type {ExteriorLights} from "./signals";
import {section,skin,spoilerPanels,WingBend} from "./wingPlan";

const smooth=T.MathUtils.smoothstep;

// Sample the suction region more finely towards the narrow outer wing.
// Keep the centres on the bent ribs. A rising spoiler relieves pressure
// on its own strip of wing, including during an asymmetric roll demand.
function pressureCells(){
  const rand=seeded(380);
  const cells=[];
  for(const side of [-1,1]){
    for(let span=6;span<37;span+=.72+.034*(37-span)){
      const [,lead,end]=section(span);
      const count=Math.ceil((end-lead)*.46);
      for(let j=0;j<count;j++){
        const z=span+(rand()-.5)*1.1,rib=section(z);
        const u=.076+.58*(j+.15+.7*rand())/count;
        const [x,y]=skin(rib,u,side),chord=rib[2]-rib[1];
        const pressure=smooth(z,5.5,11)*(1-smooth(z,27,38))*
          smooth(u,.065,.238)*(1-smooth(u,.31,.68));
        const panel=spoilerPanels.find(p=>z<=p.b)?.index;
        const radius=(.9+chord*.143)*(.76+.42*rand());
        const outer=smooth(z,20,38);
        cells.push({x,y,z:side*z,panel,pressure,radius,outer,bend:new WingBend(side*z),phase:rand()*6.28});
      }
    }
  }
  return cells;
}

// Project flattened volumes onto the eye plane. Their apparent thickness
// narrows at a passenger window without exposing a stack of flat sheets.
export function wingCloud(root:T.Group){
  const cells=pressureCells();
  const map=canvasMap(64,64,c=>{
    const g=c.createRadialGradient(32,32,0,32,32,32);
    for(let i=0;i<=16;i++){
      const r=i/16;
      g.addColorStop(r,"rgba(255,255,255,"+Math.exp(-5*r*r)*(1-r**4)+")");
    }
    c.fillStyle=g;c.fillRect(0,0,64,64);
  });
  const material=new T.MeshBasicMaterial({map,vertexColors:true,transparent:true,depthWrite:false});
  const points=new T.BufferAttribute(new Float32Array(cells.length*12),3).setUsage(T.DynamicDrawUsage);
  const colors=new T.BufferAttribute(new Float32Array(cells.length*16),4).setUsage(T.DynamicDrawUsage);
  const uv=new T.BufferAttribute(new Float32Array(cells.length*8),2);
  const faces=[];
  for(let i=0;i<cells.length*4;i+=4){
    uv.setXY(i,0,0);uv.setXY(i+1,1,0);uv.setXY(i+2,1,1);uv.setXY(i+3,0,1);
    faces.push(i,i+1,i+2,i,i+2,i+3);
  }
  const geometry=new T.BufferGeometry().setAttribute("position",points).setAttribute("color",colors)
    .setAttribute("uv",uv).setIndex(faces);
  const mesh=new T.Mesh(geometry,material);
  mesh.name="Upper wing condensation";
  mesh.frustumCulled=false;
  root.add(mesh);
  const eye=new T.Vector3(),normal=new T.Vector3(),toEye=new T.Vector3(),width=new T.Vector3(),up=new T.Vector3();
  return (s:Circuit,camera:T.Camera,lamps:ExteriorLights)=>{
    mesh.visible=false;
    const {cloud,distance}=s.wingWake;
    if(!root.visible || !cloud)return;
    root.worldToLocal(eye.copy(camera.position));
    const {night,scan,wing}=lamps;
    let used=0;
    for(const {x,y,z,bend,panel,pressure,radius,phase,outer} of cells){
      const tip=s.controls.tip(z);
      const load=smooth(tip,.35,1.9)*(1-smooth(panel ? s.controls.spoiler(z,panel):0,0,.68));
      // Large moisture patches and faster, smaller eddies both travel
      // with the air. No random sampling or wall clock in the draw loop.
      const air=x-distance;
      const billow=.62+.21*Math.sin(air*.103+z*.47)+.19*Math.cos(air*.229-z*.81)+
        .095*Math.sin(air*.51+phase);
      const water=load*pressure*cloud*billow;
      if(water<.015)continue;
      bend.set(tip,s.controls.twist(z),s.controls.outerBend(z));
      const cy=y+.09+radius*(.056+.23*water),h=bend.height(x,cy);
      const a=bend.x(x,cy),b=bend.y(h),c=bend.z(h);
      toEye.set(eye.x-a,eye.y-b,eye.z-c);
      const fade=smooth(toEye.lengthSq(),radius*radius,5*radius*radius);
      if(!fade)continue;
      toEye.normalize();
      normal.set(-bend.twistSin,bend.cos*bend.twistCos,bend.sin*bend.twistCos);
      const cosine=normal.dot(toEye);
      width.crossVectors(normal,toEye);
      if(width.lengthSq()<1e-8)width.set(1,0,0);
      width.normalize();
      const ratio=.12+.215*water;
      const thickness=Math.sqrt(ratio*ratio+(1-ratio*ratio)*cosine*cosine);
      up.crossVectors(toEye,width).multiplyScalar(radius*thickness);
      width.multiplyScalar(radius);
      const opacity=fade*water*.54/(.62+.38*thickness);
      // The scan lights pick up the inboard mist. Only the tip end
      // catches much of the double flash from the wing fence.
      const tint=.99+night*(.18*outer*wing+.067*(1-outer)*scan-.933);
      for(let i=0;i<4;i++){
        const dx=i===1 || i===2 ? 1:-1,dy=i<2 ? -1:1;
        points.setXYZ(used,a+dx*width.x+dy*up.x,b+dx*width.y+dy*up.y,c+dx*width.z+dy*up.z);
        colors.setXYZW(used++,tint*.89,tint*.956,tint,opacity);
      }
    }
    mesh.visible=used>0;
    geometry.setDrawRange(0,used*1.5);
    points.needsUpdate=colors.needsUpdate=true;
  };
}
