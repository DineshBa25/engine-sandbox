import * as T from "three";
import {model} from "../../harbor/model";
import {seeded} from "../../plan";
import {brass,oak,slate,walnut,linen,ink,type House} from "../houseKit";
import {leaf} from "../interiors/decor";
import {groundAt,lodge} from "../route";
import {stair,flightStart,terraceHeight} from "./plan";

const trim="#dad1b8",glow="#ffdc98";
export function staircase(h:House){
  const b=model(),lamps=model(),border=model(),random=seeded(8374);
  const {half,z,steps,flights,length,rest}=stair;
  const dx=length/steps,dy=stair.fall/steps;
  const ground=groundAt(lodge.x,lodge.z);
  const support=(x:number,v:number,y:number)=>{
    const base=groundAt(lodge.x+x,lodge.z+v)-ground-.46;
    b.box(slate,[x,(y+base)/2,v],.226,y-base,.23);
    b.box(linen,[x,base+.279,v],.528,.604,.47);
  };
  function path(x:number,end:number,y:number){
    const n=Math.ceil((end-x)/.489);
    for(let j=0;j<n;j++){
      const u=x+(j+.5)*(end-x)/n;
      b.box(j%2 ? "#a06b48":oak,[u,y-.051,z],(end-x)/n-.006,.186,half*2);
    }
  }
  path(39.22,stair.start,0);
  for(let i=0;i<flights;i++){
    const from=flightStart(i),to=from+length,y=-i*stair.fall;
    for(let j=0;j<steps;j++) {
      const u=from+dx*j,t=y-dy*j;
      b.box(j%4 ? "#d7c5a7":trim,[u+dx/2,t-.059,z],dx+.005,.198,half*2);
      b.box(walnut,[u+dx-.063,t+.041,z],.049,.006,2.806);
      if(!(j%2))lamps.box(glow,[u+dx+.004,t-.068,z],.015,.033,.957);
    }
    const bottom=terraceHeight(to);
    if(i<flights-1)path(to,to+rest,bottom);
    for(const s of [-1,1]){
      const v=z+s*half;
      h.solid((from+to)/2,v,length+.06,.147,y+1.31,bottom-2.7);
      const lower=bottom-.096;
      b.span(walnut,[from,y-.096,v],[to,lower,v],.269);
      for(let j=0;j<=5;j++) {
        const u=from+length*j/5,t=terraceHeight(u);
        b.box(ink,[u,t+.435,v],.109,1.37,.108);
        if(j===0 || j===5){
          b.box(brass,[u,t+1.19,v],.186,.209,.186);
          lamps.box(glow,[u,t+1.374,v],.157,.23,.157);
          b.box(ink,[u,t+1.496,v],.199,.034,.199);
          support(u,v,t);
        }
        if(j===2)support(u,v,t);
      }
      for(const a of [.306,.59,.849,1.093]) {
        const c=a>1 ? oak:ink,w=a>1 ? .086:.026;
        b.span(c,[from,y+a,v],[to,bottom+a,v],w);
        if(i<flights-1)b.box(c,[to+rest/2,bottom+a,v],rest,w,w);
      }
      if(i<flights-1){
        b.box(walnut,[to+rest/2,lower,v],rest,.281,.276);
        h.solid(to+rest/2,v,rest,.143,bottom+1.275,bottom-2.7);
      }
      for(let j=0;j<15;j++){
        const u=from+(length+rest)*random(),d=v+s*(.841+2.711*random());
        const base=groundAt(lodge.x+u,lodge.z+d)-ground;
        if(base< -17.68)continue;
        const r=.291+.663*random();
        border.add(new T.DodecahedronGeometry(r).scale(1.11,.761,.981),
          ["#3a5b46","#789044","#5d6c52","#7b7362","#556343"][j%5],[u,base+.134,d]);
        if(j%2) {
          for(let k=0;k<9;k++)leaf(border,[u,base+.4*r,d],k*2.4,.91*r,1.074*r*(.42+.066*k),r*.141,k%2 ? "#548349":"#305534");
          for(let k=0;k<6;k++){
            const a=k*2.4;
            border.add(new T.IcosahedronGeometry(.111),i%2 ? "#fca98d":"#d0abdd",
              [u+.243*r*Math.sin(a),base+r*(1.04+.29*random()),d+.243*r*Math.cos(a)]);
          }
        }
      }
    }
  }
  for(const s of [-1,1]){
    const x=43.889,v=z+s*half;
    b.box(walnut,[x,.721,v],.263,1.751,.256);
    b.box(brass,[x,1.616,v],.295,.123,.292);
    lamps.box(glow,[x,1.891,v],.236,.477,.235);
    b.box(ink,[x,2.137,v],.307,.043,.313);
    b.box(slate,[x+.996,.132,v],1.993,.366,.376);
    h.solid(x+1.381,v,3.041,.338,2.14);
  }
  h.movable(h.root,b,"Lake walk / five flights");
  h.decor(border,"Lake walk / alpine border");
  h.decor(lamps,"Lake walk / lights",new T.MeshBasicMaterial({vertexColors:true}));
}
