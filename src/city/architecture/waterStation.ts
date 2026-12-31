import * as T from "three";
import { model } from "../harbor/model";
import { trailPocket } from "../central";
import { curbHeight } from "../paving";
import { greenTaps } from "../park/marketWalks";
import type { Point } from "../plan";
import type { TrailGate } from "./greenway";
import type { City } from "../scenery";

// Heights above the level pad. Each outlet is 115 mm from the leading
// edge of its basin and 390 mm ahead of the column face (ADA §602).
export const outlets=[{z:-.53,height:.899},{z:.53,height:1.042}];
const paint="#14665f",light="#2c8d79",dark="#133836",steel="#9aafb6",silver="#e2ece6";
const blue="#1c94cf",gold="#dcad57";
export const nozzle={x:-.49,z:-.119};
export type Source=Point & {side:number;height:number};
export function stationSite(gate:TrailGate){
  const {side}=gate,point=trailPocket(gate.z,side,-side);
  return {x:point.x+.38*side,z:point.z,side};
}

function station(){
  const m=model();
  function round(color:string,r:number,h:number,x:number,y:number,z:number,n=16,button=false){
    const piece=new T.CylinderGeometry(r,r,h,n);
    if(button)piece.rotateZ(Math.PI/2);
    m.addOwned(piece,color,[x,y,z]);
  }
  for(const {height:y,z} of outlets){
    const lip=y-.076;
    round(dark,.187,.033,0,.0165,z);
    round(paint,.148,.044,0,.053,z);
    round(paint,.1,lip-.111,0,(lip+.021)/2,z);
    round(gold,.106,.013,0,.106,z);
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3;
      round(steel,.011,.012,.166*Math.cos(a),.039,z+.166*Math.sin(a),6);
    }
    // Cast-iron bowl and rolled rim, with a separate dished steel liner.
    const section=(color:string,pairs:number[][])=>{
      const shape=new T.LatheGeometry(pairs.map(([r,h])=>new T.Vector2(r,h)),24);
      m.addOwned(shape,color,[-.34,lip,z]);
    };
    m.box(paint,[-.115,lip-.096,z],.26,.058,.154);
    section(paint,[[0,-.129],[.146,-.121],[.24,-.09],[.265,-.059],[.265,-.018]]);
    section(light,[[.265,-.018],[.265,-.009]]);
    section(silver,[[.265,-.009],[.264,-.002],[.256,.002],[.239,.001],[.232,-.011]]);
    section(steel,[[.232,-.011],[.197,-.044],[.114,-.06],[.032,-.065],[0,-.065]]);
    round(dark,.033,.005,-.34,lip-.064,z);
    for(let j=-2;j<=2;j++)m.box(silver,[-.34,lip-.06,z+j*.01],.052-.004*j*j,.003,.004);
    // Recessed push plate facing the open side of the pad.
    for(const [i,color] of [dark,silver,blue].entries())
      round(color,.044-.009*i,.014,-.6-.011*i,lip-.055,z,16,true);
    const x=nozzle.x,v=z+nozzle.z;
    round(dark,.046,.056,x,lip-.021,v);
    round(silver,.04,.049,x,lip+.031,v);
    round(steel,.039,.023,x,y-.0095,v);
    round(dark,.014,.004,x,y+.003,v);
    // Raised guard sits behind the stream.
    m.box(paint,[x,y-.008,v-.046],.087,.094,.027);
    m.box(light,[x,y+.041,v-.046],.084,.008,.025);
  }
  // The water-drop emblem rises between the basins, clear of the spouts.
  round(dark,.098,.029,0,.0145,0);
  round(paint,.055,1.265,0,.6525,0);
  round(dark,.229,.061,0,1.48,0,32,true);
  round(gold,.212,.015,-.036,1.48,0,32,true);
  round("#115450",.197,.012,-.048,1.48,0,32,true);
  round(silver,.089,.011,-.059,1.435,0,24,true);
  m.faces(silver,[[-.064,1.475,.08],[-.064,1.642,0],[-.064,1.475,-.08]]);
  round(blue,.058,.012,-.069,1.433,0,24,true);
  return m.finish();
}

export function waterStations(city:City,gates:TrailGate[]){
  const sites=[...gates.map(g=>({...stationSite(g),floor:curbHeight,name:"Pine Hills"})),...greenTaps];
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.48,metalness:.14});
  city.shade.receive(material);
  const units=new T.InstancedMesh(station(),material,sites.length);
  units.name="Port Alder / drinking fountains";
  units.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const visible=city.view.batch(units);
  const channels:(Source & {name:string})[]=[];
  for(const {x,z,side,floor,name} of sites){
    const pose=new T.Matrix4().makeRotationY(side>0 ? 0:Math.PI).setPosition(x,floor,z);
    visible.candidates.push(pose);
    for(const basin of outlets){
      const v=z+side*basin.z;
      city.solids.add(x-.22*side,v,.83,.54,floor+basin.height+.046);
      channels.push({x:x+side*nozzle.x,z:v+side*nozzle.z,height:floor+basin.height,side,name});
    }
    city.solids.add(x,z,.19,.19,floor+1.71);
  }
  city.world.add(units);
  return {channels,show(near:boolean){
    units.visible=near;
    if(near)visible.draw(false);
  }};
}
