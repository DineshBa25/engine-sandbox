import type {model} from "../../city/harbor/model";
import {loft} from "../geometry";
import {axis,type V} from "../jet/shape";
import {lastStageBlades} from "./fan";
import {nozzleStation,plugEnd,rotorStation} from "./pylon";

type Batch=ReturnType<typeof model>;
const polar=(x:number,r:number,a:number):V=>[x,r*Math.sin(a),r*Math.cos(a)];

// AC A380 Fig. 2-12-0-991-009-A01. Fit the stepped fairing, rolled
// primary nozzle and truncated plug to the 2.19 m aft envelope. Internal
// sections, strut spacing and finishes are illustrative.
export function hotSection(b:Batch,at:V){
  const band=(color:string,profile:[number,number][])=>b.addOwned(axis(profile),color,at);
  band("#41454a",[[2.27,1.075],[4.65,1.075]]);
  band("#70747a",[[4.65,1.075],[5.39,1.019]]);
  band("#9f9d93",[[5.39,1.019],[5.737,.966]]);
  band("#676560",[[5.737,.966],[5.754,.963]]);
  band("#c1bcb1",[[5.754,.963],[5.80,.95],[5.80,.862]]);
  band("#776e66",[[5.80,.862],[5.848,.872],[6.052,.811]]);
  band("#d5cec0",[[6.052,.811],[nozzleStation,.804],[nozzleStation,.762]]);
  band("#554e4b",[[nozzleStation,.762],[5.81,.749]]);
  band("#27292a",[[5.81,.749],[5.28,.733],[5.20,.733],[5.20,.453]]);
  band("#433f3c",[[5.20,.453],[5.78,.47],[5.82,.506],[5.93,.506]]);
  band("#80786d",[[5.93,.506],[6.07,.482]]);
  band("#b6aea1",[[6.07,.482],[6.26,.429],[6.9,.25]]);
  band("#817b73",[[6.9,.25],[6.916,.245]]);
  band("#a79f92",[[6.916,.245],[7.38,.108],[7.51,.071]]);
  band("#cec8ba",[[7.51,.071],[plugEnd,.068],[plugEnd,.049]]);
  band("#514e49",[[plugEnd,.049],[7.50,.049]]);
  band("#242527",[[7.50,.049],[7.44,.049],[7.44,0]]);
  // Stationary airfoil sections bridge the exhaust case and tail cone.
  for(let i=0;i<10;i++){
    const rows=[.462,.753].map(r=>{
      const a=i*Math.PI/5+(r-.46)*.21;
      return [[5.55,0],[5.62,-.025],[5.83,-.005],[5.83,.005],[5.62,.025],[5.55,0]]
        .map(([x,w])=>polar(x,r,a+w/r));
    });
    b.addOwned(loft(rows),"#867f76",at);
  }
}

// EASA E.012. The last stage of the LP turbine turns with the fan.
// Use the same pivot, shaft phase, geometry switch and draw call. The
// disc behind the blades becomes the exposed annulus at running speed.
export const stageDisc=5.28-rotorStation;
export function lastStage(b:Batch,detailed:boolean){
  const at:V=[-rotorStation,0,0];
  b.addOwned(axis([[stageDisc,.725],[stageDisc,.46]]),"#1e2123",[0,0,0]);
  if(!detailed)return;
  for(let i=0;i<lastStageBlades;i++){
    const angle=i*Math.PI*2/lastStageBlades;
    const rows=[0,.5,1].map(v=>{
      const r=.466+v*.255,a=angle+.046*v;
      return [polar(5.32,r,a-.032),polar(5.417,r,a+.008),polar(5.49,r,a+.026)];
    });
    b.addOwned(loft(rows),"#8a867d",at);
  }
}
