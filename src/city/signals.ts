import * as T from "three";
import { hasRamps, marketStreet, type Junction } from "./junctions";
import { exchange } from "./architecture/trail";
import { activeLens, lensHeights, mastOffset as mast, signalCount, signalLayout } from "./signalLayout";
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
  const beacons=markedWalks(city);
  const faces: { node:Junction; alongX:boolean; centre:T.Vector3; lenses:T.Matrix4[] }[]=[];
  const o = new T.Object3D();
  const palette = ["#ff3022","#ffbb19","#26ff8a","#4c2527","#473417","#193f36"].map(s=>new T.Color(s));

  let blade=0;
  for (const {node,arms} of signalLayout) for (const {exit,heads} of arms) {
    const {dx,dz}=exit;
    // Local coordinates: u points back towards the approaching driver,
    // v runs from the street centre towards the driver's right curb.
    function at(u:number,v:number) {
      return [node.x+dx*u+dz*v,node.z+dz*u-dx*v];
    }
    function block(color:string,u:number,v:number,y:number,l:number,w:number,h:number) {
      const [x,z]=at(u,v);
      box(color,x,y,z,dx ? l:w,h,dx ? w:l,true);
    }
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
      const lenses:T.Matrix4[]=[];
      faces.push({node,alongX:!!dx,centre:new T.Vector3(x,lensHeights[1],z),lenses});
      block("#ddac52",mast+.17,v,6.13,.07,.91,2.04);
      block("#182129",mast+.04,v,6.13,.43,.79,1.9);
      for (let i=0;i<3;i++) {
        o.position.set(x,lensHeights[i],z);
        o.updateMatrix();
        lenses.push(o.matrix.clone());
        block("#17202a",mast+.36,v,lensHeights[i]+.24,.32,.5,.065);
      }
    }
  }
  lamps.name="Port Alder traffic lights";
  lamps.frustumCulled=false;
  lamps.instanceMatrix.setUsage(T.DynamicDrawUsage);
  world.add(lamps);
  // Pack the three lenses together. A hidden head has no draw slot,
  // so recompute its phase immediately when it comes back into view.
  const selected=new Int16Array(faces.length).fill(-1);
  const last=new Int8Array(faces.length).fill(-1);
  let time=0,stops:Set<number>|undefined,queued=false;
  function draw(){
    queued=false;
    let count=0,changed=false,tinted=false;
    const rangeSq=city.view.streetRange()**2;
    const nearby=(eye:T.Vector3)=>eye.distanceToSquared(centre)<rangeSq;
    let centre:T.Vector3;
    for(let index=0;index<faces.length;index++){
      const {node,alongX,lenses}=faces[index];
      centre=faces[index].centre;
      if(!city.view.fromCamera(nearby) || !city.view.sees(centre.x,centre.y,centre.z,.81))continue;
      const slot=count++,base=slot*3;
      if(selected[slot]!==index){
        selected[slot]=index;
        for(let i=0;i<3;i++)lamps.setMatrixAt(base+i,lenses[i]);
        changed=true;
      }
      const active=activeLens(node,alongX,time,stops);
      if(active!==last[slot]){
        last[slot]=active;
        for(let i=0;i<3;i++)lamps.setColorAt(base+i,palette[i===active ? i : i+3]);
        tinted=true;
      }
    }
    lamps.count=count*3;
    lamps.visible=count>0;
    if(changed)lamps.instanceMatrix.needsUpdate=true;
    if(tinted)lamps.instanceColor!.needsUpdate=true;
  }
  function update(seconds:number,people?:Crosswalks,held=people?.held) {
    walk.update(seconds,people);
    beacons(people);
    time=seconds;
    stops=held;
    if(queued)return;
    queued=city.view.waitForCamera(draw);
    if(!queued)draw();
  }
  update(0);
  return update;
}
