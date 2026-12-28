import * as T from "three";
import type {model} from "../../city/harbor/model";
import {loft} from "../geometry";
import {ellipse,paint,type V} from "./shape";

type Builder=ReturnType<typeof model>;
type Ring=[number,number,number,number];
const seal="#253241",strip="#84939f",recess="#586573";
const segments=16;

// Triangulate from the rim. The two faces of a fastener need only
// fourteen vertices and ten triangles, without a centre or a UV seam.
function disk(radius:number,n:number){
  const position=[],normal=[],index=[];
  for(let i=0;i<n;i++){
    const a=2*Math.PI*i/n;
    position.push(radius*Math.cos(a),radius*Math.sin(a),0);
    normal.push(0,0,1);
    if(i>1)index.push(0,i-1,i);
  }
  return new T.BufferGeometry().setIndex(index)
    .setAttribute("position",new T.Float32BufferAttribute(position,3))
    .setAttribute("normal",new T.Float32BufferAttribute(normal,3));
}
const fasteners=new Map<number,T.BufferGeometry[]>();

// Use the same facets as the skin. A true circular strip bridging two
// vertices would hover above the panel, especially on the narrow end.
function details(b:Builder,origin:V,rows:Ring[],aft:boolean){
  const first=rows[0][0],last=rows[rows.length-1][0];
  function point(x:number,sector:number,depth:number):V{
    let j=1;
    while(j<rows.length-1 && rows[j][0]<x)j++;
    const a=rows[j-1],c=rows[j],t=(x-a[0])/(c[0]-a[0]);
    const at=(i:number)=>a[i]+(c[i]-a[i])*t;
    const k=Math.floor(sector),u=sector-k,angle=k*Math.PI/8;
    const y=(1-u)*Math.cos(angle)+u*Math.cos(angle+Math.PI/8);
    const z=(1-u)*Math.sin(angle)+u*Math.sin(angle+Math.PI/8);
    return [x,at(1)+(at(2)+depth)*y,(at(3)+depth)*z];
  }
  // Bound a strip by all intervening stations and facets, including
  // the two changes of slope near the tail cap.
  function band(colour:string,x0:number,x1:number,a:number,c:number,d:number){
    const angles=[a];
    for(let i=Math.floor(a)+1;i<c;i++)angles.push(i);
    angles.push(c);
    const cuts=[x0,...rows.map(row=>row[0]).filter(x=>x>x0 && x<x1),x1];
    b.addOwned(loft(cuts.map(x=>angles.map(i=>point(x,i,d)))),colour,origin);
  }
  // Flush screw head and its darker recess share the local skin tangent.
  function screw(x:number,i:number,r=.006){
    const p=point(x,i,.0027),a=(Math.floor(i)+.5)*Math.PI/8;
    const normal=new T.Vector3(0,Math.cos(a),Math.sin(a));
    const axis=new T.Vector3().fromArray(point(x+.002,i,0)).sub(new T.Vector3().fromArray(point(x-.002,i,0)));
    normal.x=-(axis.y*normal.y+axis.z*normal.z)/axis.x;
    const orientation=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),normal.normalize());
    const centre=new T.Vector3(...p).add(new T.Vector3(...origin));
    let faces=fasteners.get(r);
    if(!faces){
      faces=[disk(r,8),disk(.67*r,6)];
      fasteners.set(r,faces);
    }
    b.add(faces[0],recess,centre.toArray(),orientation);
    b.add(faces[1],"#bbc6cc",centre.addScaledVector(normal,.0008).toArray(),orientation);
  }

  const edge=aft ? first:last;
  const collar=(near:number,far:number,colour:string,d:number)=>{
    band(colour,edge+(aft ? near:-far),edge+(aft ? far:-near),0,16,d);
  };
  collar(0,.012,seal,.002);
  collar(.012,.044,"#b0bac1",.0013);
  collar(.044,.049,strip,.0015);
  for(let i=1.5;i<16;i+=2)screw(edge+(aft ? .029:-.029),i);
  const start=aft ? first+.049:-1.18,end=aft ? last:last-.049;
  for(const i of [2.25,13.75]){
    band(strip,start,end,i-.044,i+.044,.0016);
    if(aft)band(seal,start,end,i-.022,i+.022,.002);
    for(let x=start+.065;x<end-.01;x+=.189)screw(x,i<8 ? i+.25:i-.25,.005);
  }

  // Removable lower inspection panel and its two quarter-turn catches.
  const a=aft ? first+.122:last-.437,c=a+.321;
  band("#bac4cc",a,c,4.88,11.12,.0013);
  band("#f6f7f8",a+.006,c-.006,5,11,.0021);
  for(const i of [5.5,10.5]){
    screw(a+.031,i,.009);
    screw(c-.031,i,.009);
  }
  for(const i of [6.5,9.5]){
    band(recess,a+.13,a+.191,i-.36,i+.36,.0029);
    band("#c9d1d5",a+.134,a+.187,i-.28,i+.28,.0035);
    band(seal,a+.144,a+.177,i-.068,i+.068,.0041);
  }
  if(aft){
    band(strip,last-.043,last-.036,0,16,.0015);
    for(let i=2.5;i<15;i+=2)screw(last-.066,i);
  }
}

// The two recessed bulkheads leave an open passage for the carriage.
// Everything after the joint belongs to the flap, including the retainers.
export function fairing(fixed:Builder,moving:Builder,origin:V,r:number,l:number,detailed:boolean){
  const n=detailed ? segments:12;
  const front:Ring[]=[
    [-1.39,.036,0,0],[-1.34,.036,r*.31,r*.325],[-1.17,.048,r*.63,r*.68],
    [-.57,.024,r*1.1,r*1.03],[-.095,0,r,r*1.01]
  ];
  const aft:Ring[]=[
    [-.064,0,r,r*1.01],[l*.46,.005,r*.98,r*1.038],[l*.9,-.012,r*.81,r*.935],
    [l+.105,-.026,r*.713,r*.828],[l+.26,-.035,r*.64,r*.711]
  ];
  const mouth:Ring=[-.094,0,detailed ? r*.85:0,detailed ? r*.85:0];
  const lip:Ring=[-.065,0,detailed ? r*.91:0,detailed ? r*.91:0];
  const joint=aft[aft.length-1],cap:Ring=[l+.272,-.035,r*.64,r*.711];
  fixed.addOwned(ellipse([...front,mouth],n),paint,origin);
  moving.addOwned(ellipse([lip,...aft],n),paint,origin);
  moving.addOwned(ellipse([joint,cap],n),recess,origin);
  moving.addOwned(ellipse([cap,[l+.404,-.042,r*.523,r*.583],[l+.481,-.044,r*.363,r*.406],
    [l+.524,-.045,r*.188,r*.212],[l+.539,-.045,0,0]],n),"#d5dfe5",origin);
  if(!detailed)return;
  fixed.addOwned(ellipse([mouth,[-.21,0,r*.85,r*.85],[-.21,0,0,0]],n),"#475868",origin);
  moving.addOwned(ellipse([[.44,0,0,0],[.44,0,r*.91,r*.91],lip],n),"#475868",origin);
  details(fixed,origin,front,false);
  details(moving,origin,aft,true);
}
