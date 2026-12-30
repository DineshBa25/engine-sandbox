import * as T from "three";
import { crossingCenter, crossingDepth, hasRamps, marketStreet, stopBar, type Junction } from "./junctions";
import { exchange } from "./architecture/trail";
import { activeLens, lensHeights, mastOffset as mast, signalCount, signalLayout } from "./signalLayout";
import { travelWidth } from "./plan";
import type { City } from "./scenery";
import { walkSignals } from "./walkSignals";
import { stopSigns } from "./stopSigns";
import { markedWalks } from "./markedWalks";
import { routeSigns } from "./routeSigns";
import { streetBlades, streetSigns } from "./streetSigns";
import type { Crosswalks } from "./crosswalks";

export function trafficLights(city: City) {
  const { box, solids, world } = city;
  const lamps = new T.InstancedMesh(new T.CylinderGeometry(.19,.19,.08,12),
    new T.MeshBasicMaterial({ toneMapped:false }),signalCount*3);
  const walk=walkSignals(world);
  const blades=streetBlades(world);
  const street=streetSigns(blades);
  stopSigns(city,blades);
  routeSigns(city);
  markedWalks(city);
  const faces: { node:Junction; alongX:boolean }[]=[];
  const o = new T.Object3D();
  const palette = ["#ff3022","#ffbb19","#26ff8a","#4c2527","#473417","#193f36"].map(s=>new T.Color(s));

  let blade=0;
  for (const {node,arms} of signalLayout) for (const {exit,bay,heads} of arms) {
    const {dx,dz,offset:laneOffset}=exit;
    // Local coordinates: u points back towards the approaching driver,
    // v runs from the street centre towards the driver's right curb.
    function at(u:number,v:number) {
      return [node.x+dx*u+dz*v,node.z+dz*u-dx*v];
    }
    function block(color:string,u:number,v:number,y:number,l:number,w:number,h:number) {
      const [x,z]=at(u,v);
      box(color,x,y,z,dx ? l:w,h,dx ? w:l,true);
    }
    const inner=bay ? 0:laneOffset;
    block("#f4efe2",stopBar,(laneOffset+inner)/2,.013,.4,travelWidth+laneOffset-inner,.023);
    for (let i=-7;i<=7;i+=2) block("#e7e6db",crossingCenter,i,.013,crossingDepth,.87,.022);
    // Tuck the shaft onto the flat corner island. A short return at
    // the top preserves the arm and signal lenses over their lanes.
    const ramp=hasRamps(node);
    // Leave the continuous mural walk on Exchange clear. Extend the
    // arm past the landing without moving the heads above the road.
    const mural=node.x===exchange && node.z===marketStreet;
    const pole=mural && dz===1 ? 11.94:ramp ? 8.48:10.2;
    const shaft=mural && dx===-1 ? -11.94:ramp ? -8.48:mast,plate=ramp ? 6.24:6.68;
    block("#394957",shaft,pole,3.67,.24,.24,7.34);
    block("#6f7b80",shaft,pole,.4,.48,.48,.8);
    if(ramp)block("#354451",(mast+shaft)/2,pole,7.08,Math.abs(shaft-mast)+.22,.24,.26);
    const lastHead=heads[heads.length-1].v;
    block("#354451",mast,(pole+lastHead)/2,7.08,.22,pole-lastHead+.52,.26);
    block("#203641",mast,plate,6.63,.15,4.39,.638);
    const [sx,sz]=at(mast+.087,plate);
    street(blade++,exit,sx,sz);
    block("#253545",shaft,pole,2.55,.68,.68,.56);
    // A rain hood projects above both outward faces. Its mount wraps the
    // shaft below the housing and leaves the landing clear at foot level.
    block("#1a2530",shaft+.07,pole-.07,2.845,.85,.85,.034);
    block("#60707d",shaft,pole,2.22,.32,.32,.09);
    const [px,pz]=at(shaft,pole);
    if(ramp)city.anchor(px,pz);
    const base=ramp ? .48:.3;
    solids.add(px,pz,base,base,7.3);
    const [headX,headZ]=at(mast,6.6);
    city.part("light","#d6ebff",headX,6.954,headZ,dx ? .48:1,.095,dx ? 1:.48,true);
    city.shade.pool(headX,headZ,13,true,.68);
    walk.corner(node,px,pz,dx,dz);
    o.rotation.set(dx ? 0 : Math.PI/2,0,dx ? Math.PI/2:0);
    // Both circular heads share the phase. Left turns still yield on green.
    for(const {v,x,z} of heads) {
      const index=faces.push({node,alongX:!!dx})-1;
      block("#ddac52",mast+.17,v,6.13,.07,.91,2.04);
      block("#182129",mast+.04,v,6.13,.43,.79,1.9);
      for (let i=0;i<3;i++) {
        o.position.set(x,lensHeights[i],z);
        o.updateMatrix();
        lamps.setMatrixAt(index*3+i,o.matrix);
        block("#17202a",mast+.36,v,lensHeights[i]+.24,.32,.5,.065);
      }
    }
  }
  world.add(lamps);
  const last=new Int8Array(faces.length).fill(-1);
  function update(seconds:number,people?:Crosswalks,held=people?.held) {
    walk.update(seconds,people);
    faces.forEach(({node,alongX},index)=>{
      const active=activeLens(node,alongX,seconds,held);
      if(active===last[index]) return;
      last[index]=active;
      for (let i=0;i<3;i++) lamps.setColorAt(index*3+i,palette[i===active ? i : i+3]);
      lamps.instanceColor!.needsUpdate=true;
    });
  }
  update(0);
  return update;
}
