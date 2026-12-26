import * as T from "three";
import { crossings, crossingCenter, crossingDepth, signalColor, stopBar, type Junction } from "./junctions";
import { travelWidth } from "./plan";
import type { City } from "./scenery";
import { walkSignals } from "./walkSignals";
import { stopSigns } from "./stopSigns";
import { streetBlades, streetSigns } from "./streetSigns";
import type { Crosswalks } from "./crosswalks";

export function trafficLights(city: City) {
  const { box, solids, world } = city;
  const lamps = new T.InstancedMesh(new T.CylinderGeometry(.19,.19,.08,12),
    new T.MeshBasicMaterial({ toneMapped:false }),crossings.length*4*3);
  const walk=walkSignals(world);
  const blades=streetBlades(world);
  const street=streetSigns(blades);
  stopSigns(city,blades);
  const faces: { node:Junction; alongX:boolean }[]=[];
  const o = new T.Object3D();
  const palette = ["#ff3022","#ffbb19","#26ff8a","#4c2527","#473417","#193f36"].map(s=>new T.Color(s));

  for (const node of crossings) for (const exit of node.exits) {
    const {dx,dz,offset:laneOffset}=exit;
    const index=faces.push({node,alongX:!!dx})-1;
    // Local coordinates: u points back towards the approaching driver,
    // v runs from the street centre towards the driver's right curb.
    function at(u:number,v:number) {
      return [node.x+dx*u+dz*v,node.z+dz*u-dx*v];
    }
    function block(color:string,u:number,v:number,y:number,l:number,w:number,h:number) {
      const [x,z]=at(u,v);
      box(color,x,y,z,dx ? l:w,h,dx ? w:l,true);
    }
    block("#f4efe2",stopBar,laneOffset,.013,.4,travelWidth,.023);
    for (let i=-7;i<=7;i+=2) block("#e7e6db",crossingCenter,i,.013,crossingDepth,.87,.022);
    const mast=-9.05, pole=10.2;
    block("#394957",mast,pole,3.67,.24,.24,7.34);
    block("#6f7b80",mast,pole,.4,.48,.48,.8);
    block("#354451",mast,(pole+laneOffset)/2,7.08,.22,pole-laneOffset+.52,.26);
    block("#203641",mast,6.68,6.63,.15,4.39,.638);
    const [sx,sz]=at(mast+.087,6.68);
    street(index,exit,sx,sz);
    block("#ddac52",mast,laneOffset,6.13,.39,.91,2.04);
    block("#182129",mast+.04,laneOffset,6.13,.43,.79,1.9);
    block("#253545",mast,pole,2.55,.68,.68,.56);
    const [px,pz]=at(mast,pole);
    solids.add(px,pz,.3,.3,7.3);
    const [headX,headZ]=at(mast,6.6);
    city.part("light","#d6ebff",headX,6.954,headZ,dx ? .48:1,.095,dx ? 1:.48,true);
    city.shade.pool(headX,headZ,13,true,.68);
    walk.corner(node,px,pz,dx,dz);
    o.rotation.set(dx ? 0 : Math.PI/2,0,dx ? Math.PI/2:0);
    for (let i=0;i<3;i++) {
      const [x,z]=at(mast+.29,laneOffset);
      o.position.set(x,6.71-i*.58,z);
      o.updateMatrix();
      lamps.setMatrixAt(index*3+i,o.matrix);
      block("#17202a",mast+.36,laneOffset,6.95-i*.58,.32,.5,.065);
    }
  }
  world.add(lamps);
  const last=new Int8Array(faces.length).fill(-1);
  function update(seconds:number,people?:Crosswalks) {
    walk.update(seconds,people);
    faces.forEach(({node,alongX},index)=>{
      const phase=people?.held.has(node.index) ? "red":signalColor(node,alongX,seconds);
      const active=phase==="red" ? 0 : phase==="amber" ? 1 : 2;
      if(active===last[index]) return;
      last[index]=active;
      for (let i=0;i<3;i++) lamps.setColorAt(index*3+i,palette[i===active ? i : i+3]);
      lamps.instanceColor!.needsUpdate=true;
    });
  }
  update(0);
  return update;
}
