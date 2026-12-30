import { canvasMap } from "../../aircraft/geometry";
import { birchLane } from "../central";
import { lamp } from "../libraryLights";
import { reflectiveSigns } from "../routeSigns";
import type { City } from "../scenery";
import { airportRoad, depotRoad } from "./fieldWalks";

// A driver coming north on Birch needs two successive right turns.
// The same pair of signs faces each approach, behind the public walk.
function destinations(){
  return canvasMap(512,192,c=>{
    const white="#fbfff7";
    c.lineJoin="round";
    for(const [i,name] of ["Crown Center","Airport"].entries()){
      const y=i*98;
      c.beginPath();
      c.roundRect(1,y+1,510,92,11);
      c.fillStyle=i ? "#134f80":"#0a6149";
      c.fill();
      c.lineWidth=5;
      c.strokeStyle=c.fillStyle=white;
      c.beginPath();
      c.roundRect(7,y+7,498,80,8);
      c.stroke();
      c.font="bold 57px sans-serif";
      c.textBaseline="middle";
      c.fillText(name,i ? 108:24,y+50,i ? 291:379);
      c.beginPath();
      for(const [u,v] of [[0,8],[36,8],[28,24],[41,24],[68,0],[41,-24],[28,-24],[36,-8],[0,-8]])
        c.lineTo(420+u,y+47+v);
      c.fill();
    }
    // White aircraft symbol on the lower panel.
    c.translate(62,144);
    c.rotate(.69);
    c.beginPath();
    for(const sign of [1,-1]){
      const side=[[0,-37],[5,-30],[6,-9],[34,7],[34,13],[6,6],[5,25],[15,32],[15,36],[0,32]];
      for(const [u,v] of sign===1 ? side:side.reverse())c.lineTo(sign*u,v);
    }
    c.fill();
  });
}

export function depotGuide(city:City){
  const positions:number[]=[],uv:number[]=[],indices:number[]=[];
  function pair(x:number,z:number,dx:number,dz:number){
    for(const d of [-1.28,1.28]){
      const u=x+dz*d,v=z-dx*d;
      city.box("#6a7476",u,1.77,v,.109,3.54,.109,true);
      city.box("#4c595c",u,.174,v,.181,.348,.181,true);
      city.solids.add(u,v,.18,.18,3.54);
    }
    const w=4.04,h=w*192/512;
    const i=positions.length/3;
    for(const b of [0,1])for(const a of [0,1]){
      const d=(a-.5)*w;
      positions.push(x+dz*d+dx*.076,2.26+h*b,z-dx*d+dz*.076);
      uv.push(a,b);
    }
    indices.push(i,i+1,i+2,i+2,i+1,i+3);
    city.solids.add(x,z,dx ? .16:w,dx ? w:.16,2.26+h,2.26);
  }
  pair(depotRoad+56,birchLane-12.32,1,0);
  pair(depotRoad+12.32,airportRoad+51,0,1);
  const signs=reflectiveSigns(city,destinations(),positions,uv,indices);
  signs.name="Crown Center and airport via Depot Road";
  city.world.add(signs);

  // Keep the centre of the approach free of poles. The small reflectors
  // in the kerb band are part of the road finish, at pavement level.
  for(const z of [-197,-149,-106,-65,65,89])lamp(city,depotRoad+10.68,z,1,true);
}
