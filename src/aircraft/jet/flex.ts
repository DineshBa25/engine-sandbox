import {lightReceiver} from "./exteriorLights";
import * as T from "three";
import {model} from "../../city/harbor/model";
import {alloy,finish,place} from "./shape";
import {main} from "./wing";
import {rad} from "./engines";
import type {Jet} from "./flight";

type Mount={parent:T.Group;fixed:ReturnType<typeof model>};
export type Spar=(station:number)=>Mount;

// The pylon stays on the inner box. Each outer bay changes its slope,
// keeping the two chord sections at every joint coincident. Deflections
// are relative to the parked shape, which already includes dihedral.
export function wingSpar(parent:T.Group,fixed:Mount["fixed"],side:number){
  const base={parent,fixed};
  const bays=[2,3,4,5].map(k=>{
    const root=place(parent,[0,0,0],k===5 ? "Winglet":"Wing bay "+k);
    root.matrixAutoUpdate=false;
    return {parent:root,fixed:model()};
  });
  const at:Spar=k=>k<2 ? base:bays[k-2];
  const [span,height]=main[5];
  // Estimated shares of tip rotation at the three bay midpoints.
  const slope=[.12,.48,.87];
  const mat=alloy(.354,.29);
  function assemble(){
    for(const bay of bays.slice(0,3))lightReceiver(finish(bay.parent,bay.fixed.finish(),mat,"Wing box"),"wing");
    const tip=at(5).parent;
    const geometry=at(5).fixed.finish();
    lightReceiver(finish(tip,geometry,mat,"Blended winglet"),"wing");
    // The winglet rotates as a rigid part. Its first ring shares the
    // outer bay's upright face. Only this short transition needs to move
    // in the mesh, keeping the upper and lower skins closed at the bend.
    const position=geometry.getAttribute("position") as T.BufferAttribute;
    const seam:{index:number;point:T.Vector3}[]=[];
    for(let i=0;i<position.count;i++){
      if(Math.abs(position.getZ(i)-side*span)<1e-5)
        seam.push({index:i,point:new T.Vector3().fromBufferAttribute(position,i)});
    }
    const vertex=new T.Vector3(),relative=new T.Matrix4();
    let last=NaN;
    return (s:Jet)=>{
      const bend=side>0 ? s.leftWing.bend:s.rightWing.bend;
      if(last===bend)return;
      last=bend;
      // Boeing's blended 737NG winglet cants out by ~15 degrees on
      // the ramp and ~6 at one g. The response between them is fitted.
      const angle=bend*9*rad;
      let rise=0,reach=0;
      for(let i=0;i<3;i++){
        const [z,y]=main[i+2],[nextZ,nextY]=main[i+3];
        const length=nextZ-z,dihedral=(nextY-y)/length;
        const a=angle*slope[i],sn=Math.sin(a),cs=Math.cos(a);
        const up=sn+dihedral*(cs-1),out=cs-dihedral*sn;
        const root=bays[i].parent;
        root.matrix.set(1,0,0,0,
          0,1,side*up,rise-z*up,
          0,0,out,side*(reach+z*(1-out)),
          0,0,0,1);
        root.matrixWorldNeedsUpdate=true;
        rise+=length*up;
        reach+=length*(out-1);
      }
      const sn=Math.sin(angle),cs=Math.cos(angle);
      tip.matrix.makeRotationX(-side*angle);
      tip.matrix.setPosition(0,rise+height*(1-cs)-span*sn,side*(reach+span*(1-cs)+height*sn));
      tip.matrixWorldNeedsUpdate=true;
      relative.copy(tip.matrix).invert().multiply(at(4).parent.matrix);
      for(const {point,index} of seam){
        vertex.copy(point).applyMatrix4(relative);
        position.setXYZ(index,vertex.x,vertex.y,vertex.z);
      }
      if(seam.length){
        const first=seam[0].index;
        position.clearUpdateRanges();
        position.addUpdateRange(first*3,(seam[seam.length-1].index-first+1)*3);
        position.needsUpdate=true;
      }
    };
  }
  return {at,assemble};
}
