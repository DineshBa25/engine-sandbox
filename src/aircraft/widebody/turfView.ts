import * as T from "three";
import {seeded} from "../../city/plan";
import {canvasMap} from "../geometry";
import {airportIsland} from "../gannet";
import type {Circuit} from "./circuit";
import {trucks} from "./dimensions";
import {trailLength,type TurfTracks} from "./turf";

// One strip per tire on each trailing axle. A ragged margin and darker
// tread ribs leave some of the grass and landing light visible through it.
function ribbons(scene:T.Scene){
  const map=canvasMap(64,128,c=>{
    const random=seeded(21508);
    c.fillStyle="#fff";
    for(let y=0;y<128;y++)for(let x=0;x<64;x++){
      const edge=Math.max(0,Math.min(1,(Math.min(x,63-x)-random()*6)/10));
      const rib=Math.abs(x-31.5)%11<2 ? .57:1;
      c.globalAlpha=edge*rib*(.54+.46*random());
      c.fillRect(x,y,1,1);
    }
  });
  map.wrapT=T.RepeatWrapping;map.anisotropy=4;
  const material=new T.MeshBasicMaterial({map,color:0x0e0a04,vertexColors:true,transparent:true,
    toneMapped:false,side:T.DoubleSide,depthWrite:false});
  material.forceSinglePass=true;
  const size=trailLength*trucks.length*4;
  const positions=new T.BufferAttribute(new Float32Array(size*3),3);
  const uv=new T.BufferAttribute(new Float32Array(size*2),2);
  const rgba=new T.BufferAttribute(new Float32Array(size*4).fill(1),4);
  const indices=new T.BufferAttribute(new Uint16Array(size*3),1);
  const geometry=new T.BufferGeometry().setAttribute("position",positions).setAttribute("uv",uv)
    .setAttribute("color",rgba).setIndex(indices);
  const mesh=new T.Mesh(geometry,material);
  mesh.name="Pressed grass";
  mesh.renderOrder=-1;
  scene.add(mesh);
  function update(turf:TurfTracks){
    let n=0,k=0;
    for(let i=0;i<turf.trails.length;i++){
      const {count,rows}=turf.trails[i],truck=trucks[i];
      const half=truck.width*.64,offset=truck.track[truck.track.length-1]*.5;
      const first=Math.max(0,count-trailLength);
      for(let j=first;j<count;j++){
        const {u,v,angle,strength,distance,start}=rows[j%trailLength];
        const sn=Math.sin(angle),cs=Math.cos(angle);
        const alpha=strength*Math.min(1,(j-first)/8,distance*.9);
        for(let side=-1;side<=1;side+=2){
          if(j>first && !start){
            indices.setXYZ(k,n-4,n,n-3);k+=3;
            indices.setXYZ(k,n-3,n,n+1);k+=3;
          }
          for(let edge=0;edge<=1;edge++){
            const cross=side*offset+(edge*2-1)*half;
            positions.setXYZ(n,v+cross*sn,0,-u+cross*cs);
            uv.setXY(n,edge,distance/2.7+.17*i+.33*side);
            rgba.setW(n++,alpha);
          }
        }
      }
    }
    geometry.setDrawRange(0,k);
    positions.needsUpdate=uv.needsUpdate=rgba.needsUpdate=indices.needsUpdate=true;
    geometry.computeBoundingSphere();
  }
  return {mesh,update};
}

export function turfView(scene:T.Scene){
  let view:ReturnType<typeof ribbons>|undefined,last:TurfTracks|undefined,revision=-1;
  return (s:Circuit)=>{
    const {turf}=s.gearState;
    if(!turf.trails.length || s.height>350){
      if(view)view.mesh.visible=false;
      return;
    }
    view??=ribbons(scene);
    if(last!==turf || revision!==turf.revision){
      view.update(turf);
      last=turf;revision=turf.revision;
    }
    // Below the pavement, just above the island surface.
    view.mesh.position.set(-s.v,airportIsland.turf+.009-s.height,s.u);
    view.mesh.visible=true;
  };
}
