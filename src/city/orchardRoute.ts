import {orchardLane,visitorBay,yards} from "./aviation/farmGround";
import type {Guidance} from "./navigation";
import {localOffset,type Point,type Pose} from "./plan";
import {orchardJunction} from "./junctions";

type Driver=Pick<Pose,"x"|"z"|"heading">;
const farm=yards[0];
export const southport={x:orchardJunction.x,z:orchardJunction.z+localOffset,heading:Math.PI,name:visitorBay.name};
const inbound={x:southport.x,z:orchardJunction.z-localOffset,heading:0};
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z);
const yard=(x:number,z:number)=>({x:farm.x+x,z:farm.z+z});
const way=(side:number)=>Array.from({length:51},(_,i)=>{
  const x=southport.x+i*8;
  return {x,z:orchardLane(x)+side*1.64};
});
const lane=way(1),back=way(-1).reverse();
const gate=yard(-1.6,-109);
export const toOrchard=[...lane,gate,yard(-1.6,-16),yard(.4,-9),yard(5,-5.8),yard(10,-5),visitorBay];
const through=[visitorBay,yard(22,-5),yard(28.4,-7.6),yard(31,-14),yard(28.4,-20.4),
  yard(22,-23),yard(11,-23),yard(4.4,-25.6),yard(1.6,-32)];
const homeward=[...through,yard(1.6,-107),yard(-1,-112),yard(-6,-114),...back];
const inter=through.length;

// Project onto the actual segment rather than counting remaining points.
// A long driveway and a short bend should each lose a metre per metre driven.
function remaining(p:Point,points:Point[]){
  let best=Infinity,index=0,start=p;
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],dx=b.x-a.x,dz=b.z-a.z;
    const t=Math.min(1,Math.max(0,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz)));
    const on={x:a.x+t*dx,z:a.z+t*dz},gap=distance(p,on);
    if(gap<best){best=gap;index=i;start=on;}
  }
  const path=[start,...points.slice(index)];
  let length=best;
  for(let i=1;i<path.length;i++)length+=distance(path[i-1],path[i]);
  return {length,index,path,gap:best};
}

export function viaOrchard(network:{state:Guidance;update:(p:Driver)=>void},out:boolean){
  const state={...network.state};
  const length=remaining(southport,toOrchard).length;
  const driveway=remaining(gate,toOrchard).length;
  const road=remaining(homeward[inter],homeward).length;
  function update(p:Driver){
    if(p.x<southport.x || p.x<780 && Math.abs(p.z+1150)>10){
      network.update(p);
      Object.assign(state,network.state);
      if(!out)return;
      if(state.instruction==="Arrive" || state.instruction==="Arrived"){
        state.instruction="Turn right";state.street="Farm entrance";
        state.next=Math.round(state.metres+length-driveway);
      }
      state.metres+=Math.round(length);
      state.points=state.points.concat(toOrchard);
      return;
    }
    if(out && distance(p,visitorBay)<3.25){
      Object.assign(state,{instruction:"Arrived",next:0,metres:0,street:undefined,points:[]});
      return;
    }
    const r=remaining(p,out ? toOrchard:homeward);
    state.points=[p,...r.path];
    state.metres=Math.round(r.length);
    if(out){
      const turn=r.index<=lane.length;
      state.street=turn ? "Farm entrance":"Visitor parking";
      state.instruction=turn ? "Turn right":"Arrive";
      state.next=turn ? Math.max(0,Math.round(r.length-driveway)):state.metres;
    }else{
      network.update(inbound);
      const city=network.state;
      state.points.push(...city.points);
      state.metres+=city.metres;
      const turn=r.index<=inter;
      state.instruction=turn ? "Turn left":city.instruction;
      state.street=turn ? "Orchard Walk":city.street;
      state.next=turn ? Math.max(0,Math.round(r.length-road)):Math.round(r.length)+city.next;
    }
    if(r.gap>12){
      state.instruction="Rejoin road";
      state.street="Orchard Walk";
      state.next=Math.round(r.gap);
    }
  }
  return {state,update};
}
