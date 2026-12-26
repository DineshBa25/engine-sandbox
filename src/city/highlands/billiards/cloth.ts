import * as T from "three";
import {canvasMap} from "../../../aircraft/geometry";
import {seeded} from "../../plan";
import type {House} from "../houseKit";
import {upper as y} from "../floors";
import {tableX,tableZ} from "./match";

export function baize(h:House){
  const cloth=new T.Mesh(new T.PlaneGeometry(3.357,1.796).rotateX(-Math.PI/2),new T.MeshBasicMaterial());
  cloth.name="Billiards / combed baize";
  cloth.position.set(tableX,y+.873,tableZ);
  h.artwork.add(cloth,1024,512,function* (c){
    c.fillStyle="#075245";c.fillRect(0,0,1024,512);
    const rng=seeded(94);
    for(const x of [202,512,822]){
      const glow=c.createRadialGradient(x,256,20,x,256,329);
      glow.addColorStop(0,"#3bb998aa");glow.addColorStop(.7,"#21a78260");glow.addColorStop(1,"#20917300");
      c.fillStyle=glow;c.fillRect(0,0,1024,512);
    }
    for(let i=0;i<56000;i++){
      if(i%4096===0)yield;
      c.fillStyle=i%2 ? "#00231419":"#ffffff0f";
      c.fillRect(rng()*1024,rng()*512,.86,2);
    }
    c.strokeStyle="#c6edce88";c.lineWidth=1.4;
    c.beginPath();c.arc(194,256,82,Math.PI*.5,Math.PI*1.5);
    c.moveTo(194,0);c.lineTo(194,512);c.stroke();
    for(const x of [194,512,660]){
      c.beginPath();c.arc(x,256,4,0,2*Math.PI);c.stroke();
    }
    c.strokeStyle="#11372e22";
    for(let i=0;i<14;i++)c.strokeRect(i*1.87,i*1.87,1024-i*3.74,512-i*3.74);
  });
}

export function contacts(h:House){
  const shade=canvasMap(64,64,c=>{
    const g=c.createRadialGradient(32,32,3,32,32,32);
    g.addColorStop(0,"#081d1afa");g.addColorStop(.39,"#052024aa");g.addColorStop(1,"#05202400");
    c.fillStyle=g;c.fillRect(0,0,64,64);
  });
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(.168,.168).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}),16);
  mesh.name="Billiards / shadows";
  h.room.add(mesh);
  return mesh;
}
