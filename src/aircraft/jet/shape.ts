import * as T from "three";
import {loft} from "../geometry";

export type V=[number,number,number];
export const paint="#ecf3f5",navy="#0c2541",teal="#0b888b",mint="#65ecd0",signal="#fa643f";
export const steel="#96a4b4",shadow="#233544",tire="#181e26";
export const silver="#c8d3db",wing="#c2cdd3";
export const fanX=-4.47,fanY=1.50;
export {engineOffset as fanZ} from "./engines";
export const forwardDoor=-13.128,aftDoor=13.952;
export const pivot=3.46;
export const pilotEye:V=[-14.986,4.349,.57];

export function place(parent:T.Object3D,at:V,name=""){
  const g=new T.Group();
  g.name=name;g.position.set(...at);
  parent.add(g);
  return g;
}
export function finish<M extends T.Material>(parent:T.Object3D,g:T.BufferGeometry,m:M,name=""){
  const mesh=new T.Mesh(g,m);
  mesh.name=name;
  mesh.castShadow=mesh.receiveShadow=true;
  parent.add(mesh);
  return mesh;
}
export function coat(colour:string,roughness=.39,metalness=.19){
  return new T.MeshStandardMaterial({color:colour,roughness,metalness,side:T.DoubleSide});
}
export function alloy(roughness=.42,metalness=.36){
  return new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness,metalness});
}
export function axis(profile:[number,number][],segments=48,start=0,span=2*Math.PI){
  return new T.LatheGeometry(profile.map(([x,r])=>new T.Vector2(r,x)),segments,start,span).rotateZ(-Math.PI/2);
}
export function ellipse(rows:[number,number,number,number][],n=40){
  return loft(rows.map(([x,y,ry,rz])=>Array.from({length:n+1},(_,i):V=>{
    const a=i*2*Math.PI/n;
    return [x,y+ry*Math.cos(a),-rz*Math.sin(a)];
  })),undefined,true);
}
export function ringX(radius:number,width:number,n=44){
  return new T.TorusGeometry(radius,width,6,n).rotateY(Math.PI/2);
}
export const cabinRows=Array.from({length:32},(_,i)=>-12.22+i*.809);
// Keep the two aft pairs of apertures behind the service partitions.
export const seatRows=cabinRows.slice(0,30);
export const windowX=(row:number)=>cabinRows[row];
export const windowArc=2.43;
export const windowY=pivot+2.03*Math.cos(windowArc/1.94);
export const nose=-18.7,tail=20.77;
export const arcs=Math.PI*1.94;
