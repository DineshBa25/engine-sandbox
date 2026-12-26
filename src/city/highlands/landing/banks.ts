import * as T from "three";
import {model} from "../../harbor/model";
import {seeded} from "../../plan";
import {groundAt,lodge} from "../route";
import type {House} from "../houseKit";
import {leaf} from "../interiors/decor";
import {stair} from "./plan";

const stone=["#7a776e","#7a674f","#988875","#a0937b","#857d70","#555453"];
const moss=["#608344","#556936","#3a5534","#729048","#576846"];
const fir=["#163d35","#1e5144","#285b44","#386240","#426e42"];
const alder=["#557932","#7e943c","#526537","#a8ad4a","#80943a"];
const copper=["#9d4430","#b6482d","#d76936","#c85b21","#e59740"];
type V=[number,number,number];

// Work from the actual hillside rather than a projected shoreline. The
// west shore moves by more than ten metres in front of the house alone.
export function* buildBanks(h:Pick<House,"root"|"solid"|"movable">) {
  const rand=seeded(49302),pick=(colors:string[])=>colors[Math.floor(rand()*colors.length)];
  const b=model(),near=model();
  // Cloning a Three polyhedron runs its constructor before copying the
  // attributes. Keep plain templates for the many transformed shoreline parts.
  const rocks=new T.BufferGeometry().copy(new T.DodecahedronGeometry(1)).deleteAttribute("uv");
  const crown=new T.BufferGeometry().copy(new T.IcosahedronGeometry(1)).deleteAttribute("uv");
  const cattail=new T.CylinderGeometry(.038,.043,.286,6);
  const pollen=crown.clone().scale(.043,.075,.043);
  const base=h.root.position.y,water=9-base;
  const ground=(x:number,z:number)=>groundAt(x+lodge.x,z+lodge.z)-base;
  const tread=(x:number,z:number)=>Math.abs(z-stair.z)<(x>94 ? 7.8:5.1);
  function shore(z:number){
    let left=76,right=109;
    for(let j=0;j<10;j++){
      const x=(left+right)*.5;
      if(ground(x,z)>water)left=x;else right=x;
    }
    return (left+right)*.5;
  }
  function crag(x:number,z:number,r:number,shrub:boolean){
    if(tread(x,z))return;
    const y=ground(x,z);
    const rise=r*(.51+rand()*.49);
    b.addOwned((shrub ? crown:rocks).clone().scale(r,rise,r*1.33).rotateY(rand()*2).rotateZ(-rand()*.48),
      pick(shrub ? moss:stone),[x,y+(shrub ? .36:.083)*r,z]);
    if(x<81 && r>1.13)h.solid(x,z,r*1.29,r*1.62,y+rise,y-r);
  }
  function grove(x:number,z:number,t:number,leafy:boolean) {
    const y=ground(x,z);
    if(tread(x,z) || y<water+1.89 || Math.abs(z-stair.z)<7.7)return;
    // Keep the full crown below the infinity edge, including branches
    // reaching back into the view from the lake-facing summer counter.
    const reach=leafy ? .47:.21;
    if(Math.abs(z)<14.5+reach*t && y+1.07*t>-.6)return;
    const wood=leafy ? "#68503d":"#4c3928";
    b.addOwned(new T.CylinderGeometry(.006*t,.023*t,t*.85,7),wood,[x,y+.35*t,z]);
    if(x<81)h.solid(x,z,t*.047,t*.047,y+t*.736,y-1);
    if(leafy){
      const colors=rand()<.27 ? copper:alder;
      for(let i=0;i<8;i++){
        const a=i*2.4,d=t*(.235-i*.023);
        const u=x+Math.sin(a)*d,v=z+Math.cos(a)*d,l=y+t*(.437+.061*i);
        b.span(wood,[x,y+.28*t,z],[u,l,v],t*.018);
        b.addOwned(rocks.clone().scale(.219*t,.186*t,.235*t).rotateY(a),pick(colors),[u,l,v]);
      }
    }else{
      for(let j=0;j<5;j++){
        const r=t*(.203-.028*j);
        b.addOwned(new T.ConeGeometry(r,t*.32,8).rotateY(j),fir[j],[x,y+t*(.322+j*.132),z]);
      }
    }
  }
  // A single tree can add considerably more work than a row of stones.
  // Give the city loader a budget check by vertex count without splitting
  // either mesh or interrupting the seeded sequence inside a grove.
  let start=0;
  function batchReady() {
    const total=b.vertices+near.vertices;
    if(total-start<2048)return false;
    start=total;
    return true;
  }
  // Staggered contours with open glades looking out from the pool and terrace.
  for(let i=0;i<5;i++){
    for(let z=-76;z<74;z+=.83+rand()*1.6) {
      if(batchReady())yield;
      const d=Math.sin(z*.156+i*2.4);
      if(rand()<.18-.295*d)continue;
      const x=49.85+i*9.97+d*3.186+Math.cos(z*.31+i)+rand()*1.77;
      const r=.823+rand()*1.41;
      crag(x,z,r,false);
      for(let j=0;j<3;j++)crag(x+(rand()-.6)*5.1,z+(rand()-.5)*4.19,r*(.38+.43*rand()),true);
      if(rand()<.49)grove(x-1.76,z+rand()*2.05,4.212+rand()*7.93,rand()<.48);
    }
  }
  for(let z=-76;z<74;z+=.518+rand()*.591){
    if(batchReady())yield;
    const x=shore(z);
    if(Math.abs(z-stair.z)<3.95)continue;
    for(let j=0;j<5;j++)crag(x-2.34+rand()*3.05,z+.581*rand(),.189+rand()*(j===0 ? 1.83:.68),false);
    if(rand()<.41)continue;
    const v=x+.176+rand()*.41;
    for(let k=0;k<10;k++) {
      const u=v+rand()*.5,a=z+.73*rand(),l=.53+.75*rand();
      const p:V=[u,water-.11,a];
      leaf(near,p,k*2.4,.12+.39*rand(),l,.067,pick(moss));
      if(k%4===0) {
        const top:V=[u+.12,water+l+.054,a];
        near.span("#a39a4d",p,top,.016);
        near.add(cattail,"#81472c",top);
      }
    }
    if(rand()<.67)continue;
    for(let k=0;k<15;k++){
      const u=x+1.56+rand()*3.14,a=z+2.45*rand(),r=.087+rand()*.233;
      if(tread(u,a))continue;
      const y=water+.019+.016*rand();
      near.addOwned(new T.CircleGeometry(r,10,rand()*6,5.76).rotateX(-Math.PI/2),pick(moss),[u,y,a]);
      if(k%6===0) {
        for(let j=0;j<9;j++)leaf(near,[u,y,a],j*2.4,.48*r,r*(.29+.05*j),r*.166,j%2 ? "#f5ddcb":"#eca599");
        near.add(pollen,"#edaf55",[u,y+.049,a]);
      }
    }
  }
  yield;
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const crest=h.movable(h.root,b,"Lake walk / granite and alder",material);
  const sedges=h.movable(h.root,near,"Lake walk / water lilies and cattails",material);
  return (d:number)=>{
    crest.visible=d<708;
    sedges.visible=d<195;
  };
}
