import * as T from "three";
import {model,instances} from "../harbor/model";
import {throat,doorTrack} from "./cabPlan";

const brass="#f1ce89";
export const leafName="Lift / sliding bronze leaves";

function leaves(root:T.Group,u:number,v:number) {
  const b=model();
  b.box("#8b6148",[0,1.29,0],throat,2.58,.063);
  b.box("#b08c65",[0,1.29,-.033],.73,2.524,.009);
  b.box("#604334",[0,1.29,-.041],.661,2.23,.009);
  b.box("#987453",[0,1.29,-.046],.632,2.203,.008);
  for(const s of [-1,1]){
    b.box(brass,[s*.341,1.29,-.044],.015,2.254,.013);
    for(const a of [-1,1]){
      b.span(brass,[0,1.29+s*.612,-.056],[a*.24,1.29,-.056],.016);
      b.span("#47382d",[0,1.29+s*.439,-.055],[a*.161,1.29,-.055],.024);
    }
  }
  b.box(brass,[0,1.29,-.057],.023,2.204,.017);
  const doors=instances(root,b.finish(),2,new T.MeshStandardMaterial({
    vertexColors:true,roughness:.35,metalness:.3,emissive:"#3e2413",
  }));
  doors.name=leafName;
  doors.position.set(u,0,v+doorTrack);
  const m=new T.Matrix4();
  return (gap:number)=>{
    const x=throat/2+gap;
    doors.setMatrixAt(0,m.makeTranslation(-x,0,0));
    doors.setMatrixAt(1,m.makeTranslation(x,0,0));
    doors.instanceMatrix.needsUpdate=true;
    doors.computeBoundingSphere();
  };
}

// A single eased travel value drives both door instances and the gap
// pedestrians can pass through. Local +z always points into the car.
export function slidingDoors(root:T.Group,u=0,v=0,arrived?:(open:boolean)=>void) {
  const slide=leaves(root,u,v);
  let t=0,gap=0;
  slide(0);
  function update(walking:boolean,x:number,z:number,dt:number) {
    const near=walking && Math.hypot(x-u,z-v)<3.36;
    const next=T.MathUtils.clamp(t+dt*(near ? 1.54:-.95),0,1);
    if(t===next)return;
    if((t===1)!==(next===1)) {
      arrived?.(next===1);
    }
    t=next;
    gap=(throat+.016)*t*t*(3-2*t);
    slide(gap);
  }
  function blocked(x:number,z:number,r:number) {
    return Math.abs(z-v-doorTrack)<.066+r && Math.abs(x-u)<1.568+r && Math.abs(x-u)+r>gap;
  }
  return {update,blocked};
}
