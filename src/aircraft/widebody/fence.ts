import type {model} from "../../city/harbor/model";
import {loft} from "../geometry";
import {mint,navy,paint,shadow,silver,steel,teal,type V} from "../jet/shape";
import {lastRib} from "./wingPlan";

// A380-800 split fence. Stations estimated from the 2009 and 2013
// Le Bourget side views. Each row gives height, nose, tail and half-width.
// AC A380 2-3-0, W1 and W2. The lower fence is slightly shorter.
const profile=[
  [5.70,48.84,49.55,.012],[5.728,48.77,49.59,.028],[5.78,48.67,49.605,.039],
  [6.275,47.78,49.42,.057],[6.521,47.33,49.36,.064],[6.617,47.075,49.34,.072],
  [6.67,46.925,49.33,.08],[6.737,46.87,49.325,.082],[6.80,46.986,49.32,.072],
  [6.93,47.18,49.31,.063],[7.44,47.825,49.48,.054],[7.89,48.42,49.652,.042],
  [7.945,48.52,49.665,.034],[7.98,48.63,49.63,.012],
];
const zero:V=[0,0,0];
export function wingFence(b:ReturnType<typeof model>,side:number){
  const z=side*lastRib;
  // Thin leading-edge shield, tapered skin and a narrow trailing strip.
  // The diagonal livery is part of the loft. Never overlay a decal here.
  const rows=profile.map(([y,x,last,t])=>{
    const chord=last-x;
    const bar=(48.39+.656*Math.abs(y-6.737)-x)/chord;
    const outline=[[0,0],[.008,.34],[.026,.63],[.058,.805],[.115,.936],
      [bar-.092/chord,1],[bar,.982],[bar+.158/chord,.87],[.97,.115],[1,.043]];
    const face=(sign:number)=>outline.map(([u,h]):V=>[x+u*chord,y,z+sign*t*h]);
    return [...face(1),...face(-1).reverse()];
  });
  for(const back of [false,true]){
    const band=(first:number,end:number,color:string)=>{
      b.addOwned(loft(rows.map(row=>back ? row.slice(19-end,20-first):row.slice(first,end+1))),color,zero);
    };
    band(0,3,silver);
    band(3,5,navy);
    band(5,6,paint);
    band(6,7,mint);
    band(7,8,teal);
    band(8,9,steel);
  }
  b.addOwned(loft(rows.map(row=>row.slice(9,11))),steel,zero);
  for(const r of [rows[0],rows[rows.length-1]]){
    b.faces(silver,[r[0],r[1],r[18]]);
    b.addOwned(loft(r.slice(1,10).map((p,j)=>[p,r[18-j]])),silver,zero);
  }
  // Two static dischargers on the upper edge and one below the tip.
  for(const i of [2,10,11]){
    const [y,,x]=profile[i];
    b.span(steel,[x-.08,y,z],[x+.043,y,z],.032);
    b.span(shadow,[x+.043,y,z],[x+.32,y,z],.013);
  }
}
