import * as T from "three";
import { panels, circle, type M, type P } from "../panels";
import { streetCatalogue } from "./designs";
import type { StreetModel } from "../specs";

export const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export const sample=(n:number,fn:(t:number)=>P)=>Array.from({length:n+1},(_,i)=>fn(i/n));
export const offset=([x,y,z]:P,u:number,v:number,w:number):P=>[x+u,y+v,z+w];

export function coachwork(kind:StreetModel) {
  const spec=streetCatalogue[kind];
  const finish=(name:string,color:number,roughness=.46,metalness=.05)=>
    new T.MeshStandardMaterial({name,color,roughness,metalness,side:T.DoubleSide});
  const glass=finish("glass",0x456479,.14,.2);
  glass.transparent=true;
  glass.opacity=.4;
  glass.depthWrite=false;
  const privacy=glass.clone();
  privacy.name="privacy";
  privacy.color.setHex(0x172938);
  privacy.opacity=.66;
  const light=(name:string,color:number)=>new T.MeshBasicMaterial({name,color,side:T.DoubleSide});
  const m={
    paint:finish("paint",spec.color,.23,.46),alloy:finish("alloy",0xc5ccd2,.25,.65),
    chrome:finish("polished",0xe6ebee,.16,.72),steel:finish("steel",0x717782,.38,.48),
    black:finish("black",0x14191e,.29,.18),dark:finish("grille",0x080b0f,.77),
    rubber:finish("rubber",0x202226,.86),red:finish("ruby",0x90111b,.28,.25),
    glass,mirror:finish("SideMirror",0xb7ccdb,.15,.58),lens:finish("Optics",0x395462,.14,.44),
    ivory:finish("porcelain",0xf6ecdb,.36),oak:finish("veneer",0x985128,.58),
    leather:finish("leather",spec.leather,.68),pad:finish("padding",0x323840,.68),
    led:light("led",0xeaf7ff),brake:light("brake",0xdd1729),signal:light("signal",0xff9a25),
  };
  const skin=panels(),solo=panels();
  solo.single();
  const van=kind==="camper",truck=kind==="express",modern=kind==="electric",classic=kind==="classic";
  const vintage=classic || van;
  const {sections,radius:r,front,base,inset,floor}=spec;
  const rear=front+base;
  const ribs=truck ? sections.slice(0,-1):sections;
  const start=ribs[0][0],end=ribs[ribs.length-1][0];
  const rise=ribs.findIndex(p=>p[2]>p[1]),fall=ribs.length-1-ribs.slice().reverse().findIndex(p=>p[2]>p[1]);
  const from=ribs[rise-1][0],to=ribs[fall+1][0];
  function at(x:number,j:number) {
    let i=1;
    while(i<ribs.length-1 && x>ribs[i][0]) i++;
    const a=ribs[i-1],b=ribs[i];
    return mix(a[j],b[j],T.MathUtils.clamp((x-a[0])/(b[0]-a[0]),0,1));
  }
  const width=(x:number)=>at(x,3), waist=(x:number)=>at(x,1);
  const arch=r+(truck ? .113:van ? .077:.055);
  function sill(x:number) {
    const d=Math.min(Math.abs(front-x),Math.abs(rear-x));
    return d>arch+.00001 ? floor:r+Math.sqrt(Math.max(0,arch*arch-d*d));
  }
  function panel(x:number,t:number):P {
    const y=mix(sill(x),waist(x)-.024,t);
    const tuck=(truck || van ? .038:.068)*(1-t)**4;
    return [x,y,width(x)-tuck-.025*t**8];
  }
  // The bonnet, windshield, roof and rear glass form a single continuous
  // crowned surface. The end rails sweep forward, following the side glazing.
  function top(x:number,u:number):P {
    const h=at(x,2),fraction=T.MathUtils.clamp(Math.min(
      (x-from)/(ribs[rise][0]-from),(to-x)/(to-ribs[fall][0])),0,1);
    const left=Math.min(1,(x-start)/(from-start)),right=Math.min(1,(end-x)/(end-to));
    const bow=(van || truck ? .069:.124)*(right*Math.max(0,1-Math.abs(x-to)/.7)-
      left*Math.max(0,1-Math.abs(x-from)/.93));
    return [x+bow*(1-u*u),h-u*u*(.024+fraction*.014),u*(width(x)-.025-inset*fraction)];
  }
  function window(x:number,t:number):P {
    const a=top(x,1);
    return [x,mix(waist(x)-.024,a[1],t),mix(width(x)-.025,a[2],t)+.01*Math.sin(t*Math.PI)];
  }
  const stations=new Set(ribs.map(row=>row[0]));
  for(const x of [front,rear]) {
    if(truck && x===rear) continue;
    for(let i=0;i<=20;i++) stations.add(x+arch*Math.cos(Math.PI*i/20));
    stations.add(x-arch-.032);stations.add(x+arch+.032);
  }
  for(const x of spec.posts) {stations.add(x-.045);stations.add(x+.045);}
  for(const x of spec.doors) stations.add(x);
  const points=Array.from(stations).sort((a,b)=>a-b);
  const edging=vintage ? m.chrome:m.black;
  const cap=van ? m.ivory:m.paint;
  const contours=[0,.09,.27,.59,.83,.94,1];
  // Wind the side outwards so its shared shoulder normals blend into the hood.
  skin.surface(m.paint,points.map(x=>contours.map(t=>panel(x,t)).reverse()));
  skin.surface(m.dark,points.map(x=>[panel(x,0),offset(panel(x,0),0,.012,-spec.tread-.09)]));
  for(const axle of truck ? [front]:[front,rear]) {
    const line=points.filter(x=>Math.abs(x-axle)<=arch+.033);
    // Close the inboard edge of each wheel tub behind the turning tire.
    const back=width(axle)-spec.tread-.121;
    skin.surface(m.dark,line.map(x=>{
      const lip=panel(x,0);
      return [offset(lip,0,.012,-spec.tread-.09),[x,lip[1]+.012,back],[x,floor,back]];
    }));
    const rim=modern ? .069:truck ? .051:.026;
    skin.surface(modern ? m.steel:truck ? m.black:classic ? m.chrome:m.paint,line.map(x=>{
      const a=panel(x,0),theta=Math.atan2(a[1]-r,x-axle);
      return [offset(a,0,0,.003),offset(a,.01*Math.cos(theta),.012,.023),
        offset(a,rim*Math.cos(theta),rim*Math.max(0,Math.sin(theta)),.024)];
    }));
  }
  const glazed=points.filter(x=>x>=from && x<=to);
  for(let i=1;i<points.length;i++) {
    const a=points[i-1],b=points[i],x=(a+b)/2;
    const cabin=x>from && x<to;
    const windshield=cabin && (x<ribs[rise][0] || x>ribs[fall][0]);
    const post=spec.posts.some(p=>Math.abs(p-x)<.045);
    const solid=(classic && x>.878) || (truck && x>-1.65) || (van && x>1.48 && x<1.95) ||
      (!classic && x>ribs[fall][0]-.01);
    const roof=modern && cabin ? m.black:cap;
    const tint=(modern || kind==="estate") && x>spec.posts[0] ? privacy:m.glass;
    skin.surface(windshield && !(truck && x>ribs[fall][0]) ? tint:roof,
      [a,b].map(x=>[0,.34,.61,.81,.92,1].map(u=>top(x,u))));
    if(cabin) {
      skin.surface(solid ? cap:post ? van ? m.ivory:m.black:tint,
        [a,b].map(x=>[1,.45,0].map(t=>window(x,t))));
    }
  }
  for(const x of [from,to]) {
    const upper=x===from ? ribs[rise][0]:ribs[fall][0];
    const edge=sample(10,t=>offset(top(mix(x,upper,t),1),0,.004,.009));
    skin.surface(cap,edge.map(([x,y,z])=>[[x,y,z],[x+(upper>x ? .062:-.062),y-.025,z+.014]]));
    skin.surface(edging,edge.map(([x,y,z])=>[[x,y,z],[x+(upper>x ? -.018:.018),y-.001,z-.028]]));
  }
  skin.surface(edging,glazed.map(x=>[offset(window(x,0),0,0,.01),offset(window(x,0),0,.022,.012)]));
  skin.surface(cap,glazed.map(x=>[top(x,.96),offset(top(x,1),0,.005,.006),offset(window(x,1),0,-.045,.009)]));
  for(const x of [ribs[rise][0],ribs[fall][0]]) {
    skin.surface(edging,[x-.016,x+.016].map(k=>sample(8,u=>offset(top(k,u),0,.005,0))));
  }
  for(const x of spec.doors) {
    skin.surface(m.black,[x-.005,x+.005].map(k=>contours.map(t=>offset(panel(k,t),0,0,.011))));
  }
  for(const x of spec.doors.slice(1)) {
    const px=x-.151,y=waist(px)-.109,w=width(px);
    skin.box(m.black,px,y,w+.003,.195,.044,.012);
    skin.box(vintage || truck ? m.chrome:m.paint,px,y+.004,w+.017,.148,.028,.023);
  }
  for(let i=1;i<spec.doors.length;i++) {
    const start=spec.doors[i-1],end=spec.doors[i];
    const rail=Array.from({length:9},(_,j)=>mix(start+.025,end-.025,j/8));
    skin.surface(m.pad,rail.map(x=>{
      const w=width(x)-.063,h=waist(x);
      return [[x,h-.038,w+.032],[x,h-.051,w-.021],[x,h-.155,w-.032],
        [x,Math.max(sill(x)+.018,h-.462),w-.017]];
    }));
    skin.surface(vintage ? m.oak:m.alloy,rail.map(x=>[.112,.127].map(d=>
      [x,waist(x)-d,width(x)-.098])));
    const mid=(start+end)/2;
    skin.box(m.leather,mid,waist(mid)-.236,width(mid)-.117,(end-start)*.52,.065,.105);
    skin.box(m.black,mid-.092,waist(mid)-.123,width(mid)-.108,.158,.066,.036);
    skin.box(m.chrome,mid-.091,waist(mid)-.117,width(mid)-.13,.122,.024,.016);
  }
  const rocker=points.filter(x=>x>front+arch && x<rear-arch);
  if(!truck) skin.surface(modern ? m.steel:classic || van ? m.chrome:m.black,
    rocker.map(x=>[offset(panel(x,0),0,0,.009),offset(panel(x,.05),0,0,.02),offset(panel(x,.116),0,0,.007)]));
  for(const x of [start,end]) {
    const edge=contours.map(t=>panel(x,t));
    // Keep the return of the bumper tangent to the side, without welding
    // the hood normals to the near-vertical nose or hatch.
    skin.crease(m.paint);
    skin.surface(m.paint,[0,.34,.61,.81,.92,1].map(u=>{
      const p=top(x,u);
      return edge.map(([a,y,w],i)=>[a,u===1 ? y:mix(floor,p[1],contours[i]),w*u]);
    }));
  }
  solo.box(m.dark,(start+end)/2,floor+.043,0,end-start-.04,.079,spec.tread<.22 ? 1.1:1.21);
  // A shaped mirror housing with rear-facing glass on a separate stem.
  const mx=spec.doors[0]+(van ? .079:truck ? -.073:.175),my=waist(mx)+(truck ? .238:.085);
  const mw=width(mx)+(truck ? .19:.116);
  const mirror=(x:number,w:number,h:number)=>circle(12,(c,s)=>[mx+x,my+h*s,mw+w*c]);
  skin.rod(m.black,[mx,waist(mx)-.045,width(mx)-.042],[mx,my,mw-.039],truck ? .023:.032);
  const w=truck ? .11:.116,h=truck ? .193:van ? .092:.064;
  skin.solid(vintage ? m.chrome:m.black,[mirror(-.087,w*.49,h*.63),mirror(-.045,w,h),mirror(.012,w,h)]);
  skin.face(m.mirror,mirror(.014,w*.89,h*.87));
  return {kind,spec,m,skin,solo,width,waist,panel,top,window,from,to,start,end,front,rear,points};
}

export type Shell=ReturnType<typeof coachwork>;
// Thin brightwork and pinstripes follow the underlying sheet, not a chord.
export function ribbon(s:Shell,m:M,points:P[],dy:number,dz=0) {
  s.skin.surface(m,points.map(p=>[p,offset(p,0,dy,dz)]));
}
