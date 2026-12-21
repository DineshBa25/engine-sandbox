import {center,roadWidth} from "../../highlands/route";
import {worldPoint} from "../sites";
import {gold,charcoal,cedar,ivory,type Kit} from "../kit";
import type {City} from "../../scenery";

export function estateApproach({g,b,lit,sign}:Kit,city:City) {
  // The villa faces Ridge Highway, not a downtown block. End the apron
  // at the actual road edge and leave both travel lanes untouched.
  const kerb=center(g.z)+roadWidth(g.z)-g.x;
  b.box("#574e47",[0,.01,0],.15,.014,7.92);
  b.box("#695f56",[kerb/2,.009,0],-kerb,.018,8.053);
  for(let j=0;j<12;j++){
    const d=-kerb/12;
    for(let i=-4;i<=4;i++){
      const tone=["#968879","#a39482","#a89c8e"][(i+4+j*2)%3];
      b.box(tone,[kerb+d*(j+.5),.024,i*.886],d-.016,.015,.873);
    }
  }
  for(const s of [-1,1]){
    const v=s*4.62;
    for(const offset of [0,.18])b.box(gold,[kerb/2,.036,s*(3.66+offset)],-kerb,.008,.052);
    for(const x of [-7.977,-5.287]){
      b.box(charcoal,[x,.58,v],.667,1.154,.71);
      lit.box(ivory,[x,1.091,v],.713,.117,.742);
      b.box(charcoal,[x,1.198,v],.763,.108,.769);
      for(let j=0;j<5;j++)b.box(cedar,[x,.356+.12*j,v],.684,.062,.747);
      const p=worldPoint(g,x,v);
      city.solids.add(p.x,p.z,.763,.77,g.base+1.26,g.base-.1);
    }
    // The wing signs are double-sided, with no back board on the road.
    const u=-6.629;
    b.box(charcoal,[u,.502,v],2.68,.969,.37);
    b.box(gold,[u,.613,v],2.338,.557,.386);
    for(const dir of [-1,1])
      sign(u,.613,v+dir*.201*s,2.248,.473,dir*s===1 ? 0:Math.PI,
        dir===1 ? "08    /    GLASSHOUSE":"MOTOR GALLERY","",gold);
    const p=worldPoint(g,u,v);
    city.solids.add(p.x,p.z,2.68,.389,g.base+.992,g.base-.1);
  }
  for(const d of [kerb+.361,-.293]) {
    b.box(charcoal,[d,.039,0],.191,.01,7.21);
    for(let k=-29;k<=29;k++)b.box("#afb0a7",[d,.047,k*.12],.197,.011,.042);
  }
}
