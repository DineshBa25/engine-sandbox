import {soundWater} from "./aviation/soundWater";
import * as T from "three";
import { harbor, pier, pierWalk, river, soundPier,wharves,hasWarehouse,warehouseBay,type Pose } from "./plan";
import {approach,level} from "./inside/addresses";
import { concert } from "./festival/stage";
import { setAt } from "./festival/show";
import type { City } from "./scenery";
import { observationWheel } from "./harbor/wheel";
import { boardwalk } from "./harbor/boardwalk";
import { pierReflections } from "./harbor/glints";
import { nearLanding, promenade } from "./harbor/promenade";
import { bay } from "./harbor/bay";
import { riverTraffic } from "./harbor/river";
import { clubhouse } from "./harbor/club";

export function waterfront(city: City) {
  const { world, part, box, tree, beam } = city;
  const {tide,sea,offshore}=soundWater(world);
  // Long triangles spanning the entire ocean lose depth precision when
  // clipped near the camera. Keep a fine grid through the boating lanes.
  const x=[-100000,-16000,-8192,...Array.from({length:129},(_,i)=>-5120+i*64),6144,16000,100000];
  const y=[...Array.from({length:33},(_,i)=>-harbor+i*64),5000,8192];
  const water=new T.PlaneGeometry(1,1,x.length-1,y.length-1);
  const p=water.attributes.position;
  for(let i=0;i<p.count;i++) p.setXY(i,x[i%x.length],y[y.length-1-Math.floor(i/x.length)]);
  const seas=[offshore];
  for(const geometry of [water,new T.PlaneGeometry(river.south-river.north,river.end-harbor,2,20)
    .translate((river.south+river.north)/2,-(river.end+harbor)/2,0)]) {
    const mesh=new T.Mesh(geometry,sea);
    mesh.name="Port Alder water";
    mesh.rotation.x=-Math.PI/2;
    mesh.position.y=-2;
    seas.push(mesh);
    world.add(mesh);
  }
  // A bounding sphere for the offshore plane reaches well inland. Check
  // each actual horizontal rectangle in city coordinates before drawing it.
  const limits=seas.map(mesh=>{
    mesh.updateMatrix();
    mesh.geometry.computeBoundingBox();
    return mesh.geometry.boundingBox!.clone().applyMatrix4(mesh.matrix).expandByScalar(.01);
  });
  function showWater(){
    for(let i=0;i<seas.length;i++)seas[i].visible=city.view.intersects(limits[i]);
  }
  for(const [a,b] of [[-50000,river.north],[river.south,50000]]) {
    box("#667687",(a+b)/2,-1.3,harbor+1,b-a,2.4,2);
    const end=b===pierWalk.end ? pierWalk.start:b;
    box("#b4aa97",(a+end)/2,-.08,harbor+3,end-a,.32,6);
  }
  for (const x of [river.north,river.south]) box("#7f8382",x,-1.2,-841,1.5,2.4,1226);
  box("#7f8382",-705,-1.2,river.end,126,2.4,1.5);
  const showPromenade=promenade(city);
  for(let x=-2700;x<710;x+=18) {
    if((x>river.north-10 && x<river.south+10) || Math.abs(x-pier.x)<pier.width/2) continue;
    if(Math.abs(x-soundPier.x)<=8)continue;
    // Move the entire two metre surround clear of the flared landing.
    const u=nearLanding(x,1.1) ? x+3.8:x,z=harbor+3;
    const bed=city.planting.surround(u,z,city.pavingTops.height(u,z));
    tree(u,z,bed ? 7.6+Math.sin(x*1.65)*.79:7.6);
  }
  for(const x of wharves) {
    box("#856f61",x,-.32,harbor-49,65,1.6,100);
    for(const dx of [-28,28]) box("#bfa885",x+dx,.5,harbor-48,1,1.2,94);
    if (!hasWarehouse(x)) {
      for (const dx of [-18,18]) {
        for (const dz of [-30,-70]) beam("#c46525",[x+dx,0,harbor+dz],[x+dx,54,harbor-48],3.1);
        box("#d67523",x+dx,39,harbor-82,3,3,144);
        beam("#91532e",[x+dx,53,harbor-48],[x+dx,39,harbor-145],1.1);
      }
    } else {
      const {z,width,depth}=warehouseBay;
      part("wall","#aa5844",x,5,z,width,10,depth);
      part("roof","#555e62",x,12,z,width+1,5,depth+1);
      city.solids.add(x,z,width,depth,14.5);
      const name=x===-1380 ? "Sailmakers Hall":x===-80 ? "Customs House":"The Net Loft";
      const face=z+depth/2;
      box("#184549",x,2.26,face+.11,4,3.6,.24);
      box("#e7d6b1",x,4.21,face+.61,5,.22,1.33);
      for(const s of [-1,1])box("#cba970",x+s*.19,2.05,face+.263,.081,1.11,.082,true);
      city.addresses.add({name,x,z,yaw:0,entry:approach(x,face+1.64,0),accent:"#914631",
        levels:[level("warehouse",.54,3.02,width,depth),level("studio",3.78,2.96,width,depth,"Workrooms"),
          level(x===-80 ? "gallery":"restaurant",6.96,2.92,width,depth,"Harbor loft")]});
    }
  }
  boardwalk(city);
  const reflect=pierReflections(city);
  const play=concert(city);
  clubhouse(city);
  const rotate=observationWheel(city);
  const sail=bay(world,city.view);
  const paddle=riverTraffic(world,city.view);
  return (seconds:number,broadcast=setAt(seconds),eye?:Pose)=>{
    if(!city.view.waitForCamera(showWater))showWater();
    showPromenade(eye);
    reflect();
    play(broadcast);
    tide.value=seconds;
    rotate(seconds);
    paddle(seconds);
    return sail(seconds);
  };
}
