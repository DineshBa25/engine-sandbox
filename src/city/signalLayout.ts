import { crossings, reverseLane, signalColor, type Junction } from "./junctions";

export const mastOffset=-9.05;
export const lensHeights=[6.71,6.13,5.55];
export function activeLens(node:Junction,alongX:boolean,seconds:number,held?:Set<number>) {
  const phase=held?.has(node.index) ? "red":signalColor(node,alongX,seconds);
  return phase==="red" ? 0:phase==="amber" ? 1:2;
}

// Share the actual lenses with the wet pavement pass. Stagger opposing
// heads so the nearer backplate doesn't hide the far green indication.
export const signalLayout=crossings.map(node=>({
  node,
  arms:node.exits.map(exit=>{
    const {dx,dz,offset}=exit;
    const bay=!!reverseLane(exit).leftBay;
    const heads=(bay ? [offset,.72]:[offset]).map(v=>({
      v,
      x:node.x+dx*(mastOffset+.29)+dz*v,
      z:node.z+dz*(mastOffset+.29)-dx*v
    }));
    return {exit,bay,heads};
  })
}));
export const signalCount=signalLayout.reduce((sum,{arms})=>sum+arms.reduce((n,a)=>n+a.heads.length,0),0);
