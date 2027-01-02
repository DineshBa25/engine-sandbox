import * as T from "three";
import {canvasMap,mesh,paint} from "./geometry";
import {pavedHalfWidth} from "./flight";
import {arrivalExit,elbow,returnLane,taxi} from "./taxiways";
import type {WeatherFront} from "../city/weather/conditions";
import {airfieldSurface} from "./airfieldSurface";

// One strip from the edge of runway 36 through the bend to the apron.
// UVs follow distance along the line, so the paint never cuts the corner.
export function returnSurface(){
  const positions:number[]=[],uv:number[]=[],index:number[]=[];
  const {cx,cz}=returnLane;
  const h=taxi.halfWidth,lead=-pavedHalfWidth-cz;
  function section(x:number,z:number,u:number,v:number,distance:number){
    const i=positions.length/3;
    positions.push(x,-z,0,u,-v,0);
    uv.push(distance/24,1,distance/24,0);
    if(i)index.push(i-2,i-1,i,i,i-1,i+1);
  }
  section(arrivalExit.x-h,-pavedHalfWidth,arrivalExit.x+h,-pavedHalfWidth,0);
  for(let j=0;j<=24;j++){
    const angle=j*Math.PI/48;
    const a=elbow(angle,h),b=elbow(angle,-h);
    section(a.x,a.z,b.x,b.z,lead+taxi.radius*angle);
  }
  section(taxi.minX,returnLane.lower,taxi.minX,returnLane.upper,lead+taxi.radius*Math.PI/2+taxi.minX-cx);
  const g=new T.BufferGeometry();
  g.setIndex(index);
  g.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();
  return g;
}

export function returnTaxiway(world:T.Group,front:WeatherFront){
  const material=paint("#ffffff",0,.96);
  material.map=canvasMap(256,256,c=>{
    c.scale(256/24,256/(taxi.halfWidth*2));
    c.translate(0,taxi.halfWidth);
    c.fillStyle="#4c515a";
    c.fillRect(0,-taxi.halfWidth,24,taxi.halfWidth*2);
    for(let x=0;x<24;x+=8){
      c.fillStyle="#24283459";
      c.fillRect(x,-10,.09,20);
    }
    for(const side of [-1,1]){
      c.fillStyle="#21273630";
      c.fillRect(0,side*2.86-.36,24,.72);
      c.fillStyle="#21273666";
      c.fillRect(0,side*5,24,.086);
      c.fillStyle="#ffca51";
      for(const edge of [.42,.76])c.fillRect(0,side*(taxi.halfWidth-edge)-.08,24,.16);
    }
    c.fillStyle="#382c1d";c.fillRect(0,-.265,24,.53);
    c.fillStyle="#ffbf33";c.fillRect(0,-.14,24,.28);
  });
  material.map.wrapS=T.RepeatWrapping;
  airfieldSurface(material,front,"runway");
  const road=mesh(world,returnSurface(),material,[0,-.003,0]);
  road.rotation.x=-Math.PI/2;
  road.name="C to Port Alder apron";
  road.receiveShadow=true;
}
