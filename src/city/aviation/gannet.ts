import {airportCab} from "../taxi/dashboard";
import {quay,wharf} from "./wharf";
import {buildCauseway,roadLighting} from "./causeway";
import {island} from "../../aircraft/jet/causeway";
import {terminalHall} from "./terminalHall";
import type {Passenger} from "../../aircraft/jet/arrivals";
import {fishingHarbor} from "./inlet";
import * as T from "three";
import {bay} from "../../aircraft/gannet";
import {CityLayer} from "../cityLayer";
import {model} from "../harbor/model";
import type {Lighting} from "../lighting";
import {seeded} from "../plan";
import {lenses,type Lamp} from "./bayLights";
import {bayPavement,surface,type Batch} from "./bayPavement";
import {terminal} from "./gannetTerminal";
import {seaPassage} from "./soundIslands";

// The hub sits on reclaimed land with a separate waterfront to the north.
// The first layer of the city supplies the skyline and ferry basin on final.
function waterfront(b:Batch,lamp:Lamp){
  const rand=seeded(73809);
  b.box("#4f7460",[-2130,-1.8,-1610],2480,5,5400);
  b.box("#87877d",[-902,1,-1610],42,1.1,5400);
  b.box("#66736f",[-913,1,-1610],14,1.38,5400);
  const colors=["#5c8087","#527188","#404f65","#bbaca0","#789aa7","#657a7c"];
  for(let i=-5;i<23;i++){
    const u=i*178;
    const focus=Math.exp(-(((i-8)/5)**2));
    b.box("#515e68",[-2080,.74,-u],2310,.28,13);
    if(i!==3 && !(i%3))b.box("#847f71",[-819,.3,-u],143,3,35);
    for(let j=0;j<7;j++){
      const x=-1010-j*168;
      const w=42+rand()*54;
      const h=13+rand()*45+focus*(.28+rand())*182*(1-Math.abs(2-j)*.18);
      const color=colors[Math.floor(rand()*colors.length)];
      b.box(color,[x,h/2,-u-73],w,h,81);
      b.box("#818985",[x,h+2,-u-73],w*.71,4,54);
      for(let y=11;y<h;y+=16){
        b.box("#344e60",[x,y,-u-73],w+1,6,82);
        if(rand()>.35)lamp(u+73,x+w/2+1,y,"#ffe6b9",1.6);
      }
      if(h>180)lamp(u+73,x,h+6,"#ff3b2a",1.5);
      lamp(u+12,x,8,"#ffd29a",1.6);
    }
  }
  // The pair of staggered spires overlooks the basin.
  for(const u of [1410,1510]){
    const h=u===1410 ? 331:272;
    for(let j=0;j<6;j++){
      const w=60-j*6;
      b.box("#347484",[-971,(j+.5)*h/6,-u],w,h/6,w);
      b.box("#bed0c8",[-971,(j+1)*h/6,-u],w+2,3,w+2);
    }
    b.box("#e3e3d2",[-971,h+19,-u],2.5,39,2.5);
    lamp(u,-971,h+39,"#ff413b",2);
  }
  for(let i=0;i<28;i++){
    const u=-820+i*178;
    const h=100+rand()*350;
    b.addOwned(new T.ConeGeometry(500+rand()*370,h,9),"#517566",[-3000-rand()*500,h/2-2,-u]);
  }
}

function* international(root:T.Group,light:Lighting,beams:ReturnType<typeof roadLighting>){
  const {lamp,finish}=lenses(root,light);
  const platform=model();
  platform.box("#718054",[800,-1.59,-1900],2380,3,4600);
  for(let i=0;i<56;i++){
    const u=i*80-330;
    for(const v of [-218,1818])platform.box(i%3 ? "#747d55":"#838655",[v,-.095,-u],265,.026,72);
  }
  for(const x of [-388,1988])platform.box("#7e8884",[x,-1.15,-1900],5,2.5,4600);
  surface(root,platform);
  yield;
  bayPavement(root,light,0,lamp);
  yield;
  bayPavement(root,light,bay.separation,lamp);
  yield;
  terminal(root,lamp);
  yield;
  const city=model();
  waterfront(city,lamp);
  surface(root,city);
  yield;
  const transport=new T.Group();
  transport.position.z=-island;
  root.add(transport);
  const detail=buildCauseway(transport,light,beams);
  yield;
  quay(transport);
  finish();
  return detail;
}

export function coast(parent:T.Group,light:Lighting){
  const passage=seaPassage(parent,light);
  const farms=new CityLayer();
  const hub=new CityLayer();
  hub.position.set(bay.x,0,bay.z);
  hub.name="Gannet Bay International";
  const beams=roadLighting(light);
  const build=international(hub,light,beams);
  let ready:ReturnType<typeof buildCauseway>|undefined;
  let consoleView:ReturnType<typeof airportCab>|undefined;
  let shoreline:ReturnType<typeof wharf>|undefined;
  let hall:ReturnType<typeof terminalHall>|undefined;
  return (x:number,z:number,passenger?:Passenger,elapsed=0)=>{
    passage(x,z);
    // No extra construction for a local departure or road traffic.
    const south=Math.hypot(x-5200,z+900);
    if(!farms.parent && x>1750 && south<12500){
      farms.name="South Inlet";
      fishingHarbor(farms,light);
      parent.add(farms);
    }
    farms.visible=south<10400 && x>1550;
    const distance=Math.hypot(x-bay.x,z-bay.z);
    if(!ready && distance<26500){
      // Stage the airport in the distance, before it reaches the far plane.
      do {
        const stage=build.next();
        if(stage.done)ready=stage.value;
      } while(!ready && distance<18000);
      if(ready)parent.add(hub);
    }
    hub.visible=distance<19000;
    if(ready){
      beams.update(passenger?.ride);
      ready(x-bay.x,z-bay.z+island);
    }
    if(passenger?.ride?.inside)consoleView??=airportCab(hub,island);
    consoleView?.(passenger?.ride,elapsed);
    if(ready && passenger?.phase==="walking" && passenger.x<0)shoreline??=wharf(hub,light);
    if(shoreline)shoreline(passenger);
    if(ready && distance<12000){
      hall??=terminalHall(hub);
      hall(passenger,elapsed);
    }
  };
}
