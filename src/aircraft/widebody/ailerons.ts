import * as T from "three";
import type {model} from "../../city/harbor/model";
import {loft} from "../geometry";
import {shadow,silver,steel,wing,type V} from "../jet/shape";
import {section,sections,skin} from "./wingPlan";

type Batch=ReturnType<typeof model>;
const origin:V=[0,0,0];
// A380 ATA 51, outer wing, trailing edge devices. Hinge stations and
// section profiles are fitted to this wing. Each range ends before the
// next panel so opposite roll deflections leave a clean end gap.
const four=[.077,.314,.669,.923],five=[.077,.289,.5,.711,.923];
export const ailerons=[[26.07,30.39,four],[30.46,34.66,four],[34.73,38.78,five]] as const;
export function hingeAxis(z:number,side=1):V{
  const s=section(z),p=skin(s,.72,side,0);
  p[0]+=.68*s[4];
  return p;
}

function cap(b:Batch,color:string,points:V[]){
  const triangles=T.ShapeUtils.triangulateShape(points.map(([x,y])=>new T.Vector2(x,y)),[]);
  b.faces(color,triangles.flat().map(i=>points[i]));
}

export function aileron(fixed:Batch,moving:Batch,side:number,index:number){
  const [a,b,fittings]=ailerons[index];
  const slots=fittings.map(f=>{
    const z=a+(b-a)*f,w=.056+.109*section(z)[4];
    return [z-w,z+w];
  });
  const breaks=sections.map(s=>s[0]).filter(z=>a<z && z<b && !slots.some(([l,r])=>l<=z && z<=r));
  const stations=[a,...breaks,...slots.flat(),b].sort((x,y)=>x-y);
  const profile=(z:number)=>{
    const s=section(z),[x,y,w]=hingeAxis(z,side);
    const at=(u:number,v:number):V=>[x+u*s[4],y+v*s[4],w];
    const arc=(width:number,height:number)=>Array.from({length:9},(_,i)=>{
      const angle=Math.PI*i/8;
      return at(width*Math.sin(angle),height*Math.cos(angle));
    });
    // Leave a shoulder above and below the pin. Without this return the
    // inside of the notch grazes the skin when seen at a shallow angle.
    const edge=(face:number)=>[at(0,.553*face),...[.806,.912,.983,1].map(u=>skin(s,u,side,face))];
    const cut=[at(0,.553),...arc(.39,.418),at(0,-.553)];
    return {at,top:edge(1),bottom:edge(-1),nose:arc(-.553,.553),cut};
  };
  const rows=stations.map(profile);
  for(const key of ["top","bottom"] as const){
    const flip=(key==="top")===(side>0);
    const strips=rows.map(r=>r[key]);
    moving.addOwned(loft(strips.map(p=>p.slice(0,4)),undefined,flip),"#adbccc",origin);
    moving.addOwned(loft(strips.map(p=>p.slice(3)),undefined,flip),silver,origin);
  }
  for(const r of [rows[0],rows[rows.length-1]]){
    cap(moving,steel,[...r.top,...r.bottom.slice().reverse(),...r.nose.slice(1,-1).reverse()]);
  }
  // Straight dischargers along the trailing edges. Attach the shoes
  // and wicks to the rotating skin, including the delayed middle panel.
  for(const f of index===2 ? [.15,.46,.72,.914]:[.22,.78]){
    const [x,y,z]=skin(section(a+(b-a)*f),1,side,0);
    moving.span(steel,[x-.104,y+.006,z],[x+.027,y,z],.034);
    moving.span(shadow,[x+.027,y,z],[x+.309,y-.014,z],.014);
  }
  for(let i=1;i<rows.length;i++){
    const pair=[rows[i-1],rows[i]];
    const slot=slots.some(([start])=>stations[i-1]===start);
    moving.addOwned(loft(pair.map(r=>slot ? r.cut:r.nose),undefined,side<0),slot ? shadow:steel,origin);
    if(!slot){
      // The fixed lip ends short of the rotating edge, including when
      // the inboard panel is down at full flap and full opposite roll.
      const lip=pair.map(r=>[r.at(-.68,.634),...Array.from({length:9},(_,i)=>{
        const angle=.21+(Math.PI-.42)*i/8;
        return r.at(-.645*Math.sin(angle),.645*Math.cos(angle));
      }),r.at(-.68,-.634)]);
      fixed.addOwned(loft(lip.map(p=>p.slice(1,-1)),undefined,side>0),"#576879",origin);
      for(const n of [0,9])fixed.addOwned(loft(lip.map(p=>p.slice(n,n+2)),undefined,side>0),wing,origin);
      if(!breaks.includes(stations[i-1]))cap(fixed,steel,lip[0]);
      if(!breaks.includes(stations[i]))cap(fixed,steel,lip[1]);
      continue;
    }
    for(const r of pair)cap(moving,steel,[...r.nose,...r.cut.slice(1,-1).reverse()]);
    // Each end of the through pin bears on a rotating rib. The centre
    // knuckle is part of the spar, with a shoulder around the shaft.
    const z0=stations[i-1],z1=stations[i];
    const pin=[pair[0],profile(.69*z0+.31*z1),profile(.31*z0+.69*z1),pair[1]];
    const ring=(r:typeof pin[number])=>Array.from({length:11},(_,j)=>
      r.at(.156*Math.sin(j*Math.PI/5),.156*Math.cos(j*Math.PI/5)));
    for(const n of [0,2])fixed.addOwned(loft(pin.slice(n,n+2).map(ring),undefined,side>0),"#b18c50",origin);
    const fork=pin.slice(1,3).map(r=>[r.at(-.68,.218),r.at(0,.264),r.at(.19,.19),r.at(.27,0),
      r.at(.19,-.19),r.at(0,-.264),r.at(-.68,-.364)]);
    fixed.addOwned(loft(fork,undefined,side>0),steel,origin);
    for(let j=0;j<2;j++){
      const rim=fork[j],hole=ring(pin[j+1]).slice(0,-1);
      const map=([x,y]:V)=>new T.Vector2(x,y);
      const triangles=T.ShapeUtils.triangulateShape(rim.map(map),[hole.map(map)]);
      const points=rim.concat(hole);
      fixed.faces(steel,triangles.flat().map(k=>points[k]));
    }
  }
}
