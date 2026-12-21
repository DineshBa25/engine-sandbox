import type {Group,InstancedMesh} from "three";
import type {Pose} from "../../plan";
import type {Encounter} from "../../sidewalks";
import {floorY,cellar,villa,worldPoint} from "../sites";
import {collectionName,grilleName} from "./plan";
import {poseDoor} from "./gate";
import {reserve,wines} from "./vault";

export function wineRoom(){
  const threshold=worldPoint(villa,cellar.entry,cellar.centre);
  const height=floorY(villa,1);
  let open=false,travel=0,year=0;
  function update(gallery:Group,p:Pose,dt:number){
    const x=p.x-threshold.x,z=p.z-threshold.z;
    const inside=x>0 && Math.abs(z)<=cellar.half && Math.abs(p.height-height)<.5;
    // Safety beam keeps the heavy sliding doors from pinching a walker.
    const occupied=travel>0 && Math.abs(x)<.88 && Math.abs(z)<cellar.door+.2;
    const next=Math.max(0,Math.min(1,travel+(open || occupied ? 1:-1)*dt*1.16));
    const door=gallery.getObjectByName(grilleName) as InstancedMesh;
    if(!door)return;
    if(travel!==next || door.userData.travel!==next){
      travel=next;
      poseDoor(door,travel);
      door.userData.travel=travel;
    }
    let room=gallery.getObjectByName(collectionName);
    if(!room && (inside || travel>0)){
      room=reserve();
      gallery.add(room);
    }
    if(room)room.visible=inside || travel>0;
  }
  function blocked(x:number,z:number,y:number,r:number){
    return Math.abs(y-height)<.42 && Math.abs(x-threshold.x)<.161+r &&
      Math.abs(z-threshold.z)<cellar.door+r && Math.abs(z-threshold.z)+r>travel*(cellar.door+.23);
  }
  function prompt(p:Pose):Encounter|undefined {
    if(Math.abs(p.height-height)>.3)return;
    const x=p.x-threshold.x,z=p.z-threshold.z;
    if(Math.abs(x)<2.93 && Math.abs(z)<2.06){
      return {...threshold,name:"Glasshouse / The cellar",line:"Private reserve",
        action:open ? "Close cellar":"Open cellar",reply:"",use:()=>{
          open=!open;
          return open ? "The tasting room is open":"Doors close once the threshold is clear";
        }};
    }
    if(x>=7.63 && Math.abs(z)<1.46){
      const wine=wines[year];
      return {...worldPoint(villa,cellar.entry+9.35,cellar.centre),name:"Glasshouse / Vintage library",
        line:wine.name,action:"Read "+wine.year+" notes",reply:"",use:()=>{
          year=(year+1)%wines.length;
          return wine.year+" "+wine.name+" / "+wine.note;
        }};
    }
  }
  return {update,blocked,prompt};
}
