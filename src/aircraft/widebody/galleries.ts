import {island} from "../jet/causeway";
import {b3,mainDoor,parkingNose,upperDoor} from "./dimensions";

// Coordinates of Terminal B, measured from the arrivals hall. The two
// passenger paths cross the facade at the actual bridge rotundas.
export const arrivalsLevel=3.04;
export const hallEdge=-16;
const centre=island-b3.u;
export function gallery(upper:boolean){
  const sill=upper ? upperDoor:mainDoor;
  const door={x:parkingNose-sill.x,z:centre-sill.z};
  const reach=upper ? 17.4:10.7;
  const corner={x:door.x,z:centre-reach};
  const turn={x:upper ? 347.5:337.5,z:corner.z};
  const threshold={x:door.x,z:door.z-1.94};
  const aisle={x:turn.x,z:0};
  // Level landings between runs. The upper deck needs seven runs to
  // descend to arrivals without exceeding 0.76 m of rise per flight.
  const runs=upper ? 7:4,landing=1.96,start=turn.z+3.25,end=hallEdge-2.4;
  const drop=(sill.y-arrivalsLevel)/runs;
  const run=(end-start-(runs-1)*landing)/runs;
  const joints=[turn.z+1.48];
  for(let i=0;i<runs;i++)joints.push(start+i*(run+landing),start+i*(run+landing)+run);
  joints.push(hallEdge);
  function floor(z:number,x=turn.x){
    if(x<turn.x-1.48 || z<=start)return sill.y;
    if(z>=end)return arrivalsLevel;
    const i=Math.floor((z-start)/(run+landing));
    return sill.y-drop*(i+Math.min(1,(z-start-i*(run+landing))/run));
  }
  function allows(x:number,z:number){
    const side=Math.abs(x-door.x);
    return (side<=1.02 && z<=door.z-.93 && z>=corner.z-1.05) ||
      (side<=.29 && z>=door.z-1 && z<=door.z+1.82) ||
      (Math.abs(z-corner.z)<=1.05 && x>=corner.x && x<=turn.x+1.07) ||
      (Math.abs(x-turn.x)<=1.07 && z>=turn.z && z<hallEdge+.45);
  }
  return {upper,reach,door,corner,turn,threshold,aisle,joints,floor,allows};
}
export type Gallery=ReturnType<typeof gallery>;
export const galleries=[gallery(false),gallery(true)];
export const onGallery=(x:number,z:number)=>z<hallEdge+.45 ? galleries.find(g=>g.allows(x,z)):undefined;
