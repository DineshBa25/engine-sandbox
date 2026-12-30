import * as T from "three";
import { identity } from "./retail/identity";
import { crownMarket } from "./retail/library";
import { fruitStand } from "./retail/fruitStand";
import { windowJamb } from "./inside/showcase";
import { shopWindows } from "./retail/displays";
import { buildNow } from "./entry";
import { buildSideStreets } from "./architecture/corners";
import { isBooks,store } from "./books/plan";
import { seeded, type Point, type Pose } from "./plan";
import type { City } from "./scenery";
import { isFlagship, room } from "./cafe/plan";

export type Shop = City["storefronts"][number];
export type Meeting = Point & { seated:boolean; shop:Shop; offset:number };
function patio(city:City,shop:Shop,center:number,meetings:Meeting[]) {
  const {box,part,solids}=city;
  const z=shop.z+shop.side*3;
  const iron="#284342";
  const wood="#af6338";
  const cream="#fff0cd";
  part("column",iron,center,.49,z,.09,.85,.09,true);
  part("column",wood,center,.91,z,1.12,.095,1.12,true);
  part("column",iron,center,1.7,z,.047,1.6,.047,true);
  part("pine",shop.side>0 ? "#d96332" : "#236354",center,2.61,z,3.35,.63,3.35,true);
  part("column",cream,center,2.31,z,3.24,.09,3.24,true);
  part("column",iron,center,2.94,z,.08,.1,.08,true);
  for (const s of [-1,1]) {
    const x=center+s*.85;
    box(wood,x,.56,z,.52,.09,.5,true);
    for (const dz of [-.2,.2]) {
      box(iron,x,.33,z+dz,.38,.46,.044,true);
      box(iron,x+.2*s,.82,z+dz,.045,.53,.045,true);
    }
    box(wood,x+.235*s,1,z,.07,.25,.5,true);
  }
  city.shade.foliage(center,z,3.6);
  solids.add(center,z,2.22,.6,1.2);
  meetings.push({x:center,z,seated:true,shop,offset:meetings.length});
}

export const market=buildNow(buildMarket);

export function* buildMarket(city:City) {
  const {part,box,solids}=city;
  const meetings:Meeting[]=[];
  const random=seeded(129032);
  const windows=shopWindows(city);
  let stand:ReturnType<typeof fruitStand>|undefined;
  for (const shop of city.storefronts) {
    const { x,z,side,kind,length }=shop;
    const {ink:color,stripe,style}=identity(shop);
    const frame="#22353b", trim="#fff2cd";
    const at=(d:number)=>z+d*side;
    const front=(c:string,u:number,y:number,d:number,w:number,h:number,t:number)=>
      box(c,x+u,y,at(d),w,h,t,true);
    const produce=crownMarket(shop);
    const walkIn=isFlagship(shop) || isBooks(shop) || produce;
    for (const sign of [-1,1]) {
      const start=produce ? windowJamb:isBooks(shop) ? store.half:isFlagship(shop) ? sign>0 ? room.right:-room.left:1.51;
      const end=length/2-.21;
      const sections=Math.max(1,Math.round((end-start)/4.12));
      const span=(end-start)/sections;
      for(let i=0;i<sections;i++) {
        const u=sign*(start+(i+.5)*span);
        const display=produce && i===0 ? shop.end===1 ? "flowers":"juice":kind;
        windows.place(x+u,z,side,span-.12,display,i+Number(sign>0));
        front(frame,u+sign*span/2,1.71,-.375,.147,2.74,1.38);
        front(color,u,1.74,.275,.066,2.71,.083);
        front(frame,u,2.272,.275,span,.059,.092);
      }
      const mid=sign*(end+start)*.5,run=end-start;
      front(frame,mid,.219,-.353,run,.436,1.42);
      front(color,mid,3.305,-.353,run,.691,1.42);
      front(trim,mid,.43,.347,run,.069,.128);
      if(!walkIn) {
        front("#345162",sign*.756,1.535,.195,1.511,2.972,.11);
        for(const u of [.03,1.47]) front(frame,sign*u,1.54,.32,.092,2.85,.12);
        front("#ad956d",sign*.22,1.42,.435,.07,.61,.09);
        front(frame,sign*.74,.27,.36,1.5,.31,.16);
      }
      const lengthOfWing=length/2-4.58;
      const pieces=stripe ? Math.ceil(lengthOfWing/.57):sections;
      const w=lengthOfWing/pieces;
      for(let i=0;i<pieces;i++) {
        const u=sign*(4.58+(i+.5)*w);
        const fabric=stripe && i%2 ? trim:color;
        if(style===1 && !stripe) {
          front(fabric,u,3.29,.78,w,.23,1.58);
          front("#c79b62",u,3.25,1.59,w-.08,.037,.065);
          front(trim,u,3.115,.97,.072,.17,1.11);
        } else {
          part("box",fabric,x+u,3.46,at(.98),w,.10,1.93,true,
            new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),side*.265));
          front(fabric,u,3.09,1.88,w,.32,.11);
          if(!stripe) front("#dda95b",u,2.937,1.941,w-.025,.044,.045);
        }
      }
      const pot=sign*(length*.5-1.45);
      front("#805440",pot,.4,2.66,2.5,.69,.94);
      for (let i=-2;i<=2;i++) {
        const u=pot+i*.45;
        part("leaf",i%2 ? "#547737":"#819343",x+u,.95,at(2.66),.9,.68,.89,true);
        part("leaf",sign===1 ? "#ff9959":"#ffedbc",x+u,1.25,at(2.66),.35,.28,.38,true);
      }
      solids.add(x+pot,at(2.66),2.5,.94,1.08);
    }
    if(!produce){
      if(!walkIn) front(color,0,3.298,.111,3.11,.72,.52);
      front(trim,0,3.04,.39,3.31,.12,.18);
      front(color,0,3.4,1,9.32,.14,1.9);
      part("light","#ffe093",x,3.31,at(1.66),8.9,.045,.07,true);
    }
    const bench=length*.32;
    front("#854e37",bench,.55,3.08,2.86,.1,.53);
    for(const sign of [-1,1]) front(frame,bench+sign,.33,3.08,.13,.43,.56);
    for(let i=0;i<3;i++) front("#ad6b3e",bench,.69+i*.15,2.8,2.86,.115,.065);
    solids.add(x+bench,at(3.07),2.88,.57,1.06);
    part("column",frame,x+bench+2.12,.58,at(3),.63,.97,.63,true);
    part("column","#9fafa8",x+bench+2.12,1.08,at(3),.66,.095,.66,true);
    if (kind===0) {
      for(const u of [-4.3,4.3]) patio(city,shop,x+u,meetings);
      if(length>31) patio(city,shop,x+8.8,meetings);
      // Walk-up counter, espresso machine and stacked paper cups.
      front("#885035",0,.64,2.15,3.7,1.14,.76);
      front("#e7d6b4",0,1.22,2.15,3.85,.09,.91);
      front("#ae4230",-.96,1.51,2,1,.48,.55);
      front("#dce1dc",-.96,1.67,2.3,.95,.13,.1);
      for (let i=0;i<4;i++) part("column",trim,x+.65+i*.2,1.41,at(2),.145,.31,.145,true);
      solids.add(x,at(2.15),3.8,.83,1.28);
    } else {
      meetings.push({x:x+3.25,z:at(3),seated:false,shop,offset:meetings.length});
      if(produce && shop.end===1) {
        stand=fruitStand(city,shop);
        // Keep the seed stream of all the other windows and stalls stable.
        for(let j=0;j<18;j++)random();
      } else if(kind===2 || kind===1) {
        for (let i=0;i<3;i++) {
          front("#875032",-3-i*1.38,.56,1.59,1.25,.91,.93);
          for(let j=0;j<6;j++) {
            const u=-3-i*1.38+(j-2.5)*.185;
            const hue=["#df6541","#d8a340","#8fba50"][i];
            if (kind===2) part("leaf",hue,x+u,1.06,at(1.53+random()*.34),.31,.29,.38,true);
            else front(j%2 ? hue:frame,u,1.1,1.6,.15,.29+random()*.21,.42);
          }
        }
        solids.add(x-4.38,at(1.59),4.1,.93,1.22);
      }
    }
    yield;
  }
  const art=yield* buildSideStreets(city,windows);
  yield;
  const displays=yield* windows.finish();
  return {meetings,offer:(eye:Pose)=>stand?.offer(eye),
    update(eye:Point & {height?:number}){ displays(eye); art(eye); stand?.update(eye); }};
}
