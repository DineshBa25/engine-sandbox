import { buildNow } from "../entry";
import * as T from "three";
import {canvasMap} from "../../aircraft/geometry";
import type {City} from "../scenery";
import type {Point} from "../plan";
import {lodge} from "./route";
import {houseKit,ink,slate,oak,white,linen,walnut,brass,type House} from "./houseKit";
import {courtyard} from "./courtyard";
import {gatewayGarden} from "./gateway";
import {buildAmenities} from "./leisure";
import {lakeTerrace} from "./terrace";
import {observatoryDeck} from "./observatory";
import {buildGardenBalcony} from "./veranda";
import {balloonField} from "./balloons";
import {estateDesk} from "./desk";
import {buildSkyLounge} from "./skyLounge";
import {garden} from "./garden";
import {lotusGarden} from "./lotus";
import {conservatory} from "./orchid";
import {buildLake} from "./lake";
import {pavilion} from "./landing/pavilion";
import {gallery} from "./interiors/gallery";
import {kitchen} from "./interiors/kitchen";
import {dining} from "./interiors/dining";
import {suite} from "./interiors/suite";
import {timepieces} from "./timepieces";
import {doors} from "./interiors/doors";
import {lookingGlass} from "./interiors/mirrors";
import {foyerLift} from "./interiors/foyerLift";
import {theatre} from "./interiors/theatre";
import type {Screening} from "./cinema/soundtrack";

function shell(h:House) {
  const {outside:b,inside,solid,glass,glow}=h;
  b.box(linen,[12,.011,0],24.7,.101,30.7);
  // Open gallery: no collision across the entry or the terrace thresholds.
  function wall(x:number,z:number,l:number,w:number,c=white) {
    b.box(c,[x,1.985,z],l,3.968,w);
    solid(x,z,l,w,4);
  }
  function window(x:number,z:number,l:number,w:number,sharedEnd?:"first"|"last") {
    glass.box("#91c1c9",[x,2.02,z],l,3.79,w);
    solid(x,z,l,w,3.94);
    const count=Math.ceil(Math.max(l,w)/2.66);
    for(let j=sharedEnd==="first" ? 1:0;j<=(sharedEnd==="last" ? count-1:count);j++) {
      const f=j/count-.5;
      b.box(ink,[x+f*(l>.2 ? l:0),2,z+f*(w>.2 ? w:0)],.094,4,.094);
    }
    for(const y of [.146,3.83]) b.box(ink,[x,y,z],Math.max(l,.147),.086,Math.max(w,.147));
  }
  for(const s of [-1,1]) {
    window(0,s*9.5,.053,11);
    wall(0,s*2.8,.32,2.4,walnut);
    wall(4,s*15,8,.26,linen);
    window(16,s*15,16,.053);
    // The long facade already owns the corner mullion at z = ±15.
    window(24,s*8.42,.053,13.16,s<0 ? "first":"last");
    wall(5,s*5.1,10,.19,white);
    wall(19,s*5.1,10,.19,white);
    wall(12,s*11.85,.24,6.3,oak);
    for(let j=0;j<16;j++) b.box(oak,[-.213,1.96,s*(1.66+j*.149)],.117,3.92,.067);
    inside.box(brass,[15.98,3.726,s*14.63],15.95,.059,.06);
    for(const x of [9.6,22.34]) for(let i=0;i<14;i++)
      inside.add(new T.CylinderGeometry(.069,.104,3.585,10),i%2 ? "#baaa93":linen,[x+i*.106,1.942,s*(14.64+.093*(i%2))]);
    b.box(slate,[-2.96,1.964,s*3.81],.36,3.928,.36);
    solid(-2.96,s*3.81,.36,.36,3.93);
    for(let j=0;j<3;j++) {
      const z=s*(7+j*2.95);
      b.box(slate,[-5.7,.19,z],3.06,.38,2.614);
      b.box(walnut,[-5.7,.386,z],2.88,.032,2.45);
      for(let i=-1;i<=1;i++) for(let k=-1;k<=1;k++)
        inside.add(new T.DodecahedronGeometry(.53).scale(1,.87,.88),
          ["#456337","#709149","#385938"][i+1],[-5.7+.901*i,.696+.15*Math.cos(k*3+i),z+.734*k]);
      solid(-5.7,z,3.06,2.614,1.17);
    }
    b.box(ink,[24.4,2,s*2.87],.185,4,.184);
    solid(24.4,s*2.87,.185,.184,4);
    for(let j=0;j<5;j++) {
      const z=s*(5.7+1.928*j);
      b.box(linen,[24.76,.245,z],.77,.49,1.26);
      solid(24.76,z,.77,1.26,1.02);
    }
    for(let j=0;j<4;j++) b.box(ink,[-12-j*3,.33,s*5.68],.16,.66,.16);
    for(let j=0;j<4;j++) glow.box("#ffdc8a",[-12-j*3,.679,s*5.68],.16,.061,.16);
  }
  b.box(ink,[-2.01,3.978,0],4.4,.252,8.01);
  b.box("#afaba0",[-13,.005,0],26,.05,10.8);
  for(let i=0;i<13;i++) b.box("#ded6c4",[-.286-.694*i,.044,0],.64,.029,3.31);
  for(let i=0;i<28;i++) inside.box("#af9c83",[12,.063,-14.76+1.07*i],24,.003,.011);
  for(let i=0;i<14;i++) inside.box("#af9c83",[1+i*1.691,.063,0],.011,.003,30);
  const name=new T.Mesh(new T.PlaneGeometry(2.104,.665),new T.MeshBasicMaterial({map:canvasMap(640,210,c=>{
    c.fillStyle=ink;c.fillRect(0,0,640,210);
    c.fillStyle="#f2c989";c.font="52px sans-serif";c.fillText("G L A S S H O U S E",51,104);
    c.font="29px sans-serif";c.fillText("08    /    ALDER HEIGHTS",54,162);
  })}));
  name.rotation.y=-Math.PI/2;
  name.position.set(-.312,3.09,2.84);
  h.root.add(name);
}

export const glasshouse=buildNow(buildGlasshouse);

export function* buildGlasshouse(city:City) {
  const house=houseKit(city);
  const origin=house.root.position;
  city.pavingTops.add(origin.x-13,origin.z,26,10.8,origin.y+.03);
  city.pavingTops.add(origin.x-4.45,origin.z,8.9,3.31,origin.y+.0585);
  shell(house);
  yield;
  courtyard(house);
  yield;
  const entrance=gatewayGarden(house);
  yield;
  const slide=doors(house);
  yield;
  const car=foyerLift(house,city);
  yield;
  const piano=gallery(house);
  yield;
  const pantry=kitchen(house);
  yield;
  const supper=dining(house);
  yield;
  const privateWing=suite(house);
  yield;
  const collection=timepieces(house);
  yield;
  const deck=yield* buildAmenities(house);
  yield;
  const cinema=theatre(house);
  yield;
  const upstairs=yield* buildSkyLounge(house);
  yield;
  yield* house.artwork.paint();
  const balcony=lakeTerrace(house);
  yield;
  const meridian=observatoryDeck(house);
  yield;
  const veranda=yield* buildGardenBalcony(house);
  yield;
  const balloons=balloonField(house);
  yield;
  const grounds=garden(house);
  yield "Lakeside";
  const panorama=yield* buildLake(house);
  yield;
  const lotus=lotusGarden(house);
  yield;
  const orchids=conservatory(house);
  yield;
  pavilion(house);
  yield;
  house.finish();
  yield;
  const desk=estateDesk(house);
  lookingGlass(house);
  let music:number|undefined,vinyl:number|undefined;
  let film:Screening|undefined;
  return {...house,prompt:(p:Point & {height?:number})=>cinema.seating(p)??house.prompt(p)??supper.seating(p)??
      balcony.seating(p)??veranda.seating(p)??meridian.seating(p)??desk.seating(p)??upstairs.rack.seating(p)??collection.seating(p)??deck.seating(p),
    get meridian(){return meridian.elapsed();},
    get billiards(){return house.room.visible ? upstairs.rack.sound:undefined;},
    get spaJets(){return deck.bubbling;},get fountain(){return grounds.spraying;},
    get barbecue(){return deck.sizzling;},
    get film(){return film;},
    get birds(){return house.room.visible ? balcony.song:undefined;},
    moveBoat:panorama.moveBoat,liftCar:panorama.liftCar,flyBalloon:balloons.position,
    gateBlocked:grounds.blocked,applianceBlocked:pantry.blocked,
    get music(){return music;},get vinyl(){return vinyl;},update(p:Point & {height?:number},time:number,walking=false) {
    const d=Math.hypot(p.x-lodge.x-12,p.z-lodge.z);
    house.root.visible=d<1150;
    house.room.visible=d<136;
    if(house.root.visible)balloons.update(time,d);
    if(house.root.visible)meridian.update(time);
    panorama.update(time,d,p);
    if(house.root.visible && !walking)panorama.moveBoat(time);
    music=house.room.visible ? piano(time):undefined;
    film=house.room.visible ? cinema.update(time,p):undefined;
    vinyl=house.room.visible ? upstairs.update(time):undefined;
    if(house.room.visible) {
      balcony.update(p,time);
      veranda.update(p,time);
      desk.update(p);
      slide(p);
      car(p,time);
      supper.update(time);
      pantry.update(p,time);
      privateWing(time);
      collection.update(p,time);
      deck.update(time,p);
      grounds.update(p);
      grounds.animate(time);
      lotus(p,time);
      entrance(time);
      orchids(p,time);
    }
  }};
}
