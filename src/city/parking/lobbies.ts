import * as T from "three";
import type {Block} from "../plan";
import type {City} from "../scenery";
import {downtownWalk} from "../curbRamps";
import {garages,entranceAt,beacon,lane,run} from "./sites";
import {lobbyPrints} from "./salonArt";
import {streetWindows} from "./streetWindows";
import {buildLobbyDecor,entrancePlate,lobbyStyles as styles} from "./salon";
import {collection,display} from "./arrival/collection";
import {stoneFloors} from "./arrival/stone";
import {driveway} from "./arrival/paving";
import {streetCar} from "./arrival/car";
import {lobbyFace} from "./cabPlan";
import {teaRoom,coffeeX,serviceX,houses,tableSeat} from "./arrival/lounge";
import type {hotels} from "./hotels";
import {arcadeBays,carts} from "./portico";
import {podium} from "./valet";
import {penthouse} from "../hotels/suite";
import {offices} from "../offices";
import {studios} from "../offices/plan";
import type {Pose} from "../plan";

export function paving(city:City,{x,z,length:l,width:w}:Block) {
  const g=garages.find(a=>!a.private && Math.abs(a.x-x)<l/2 && Math.abs(a.z-z)<w/2);
  const a=x-l/2,c=x+l/2,b=z-w/2,d=z+w/2;
  function slab(left:number,right:number,front:number,back:number) {
    downtownWalk(city,left,right,front,back);
  }
  if(!g)return slab(a,c,b,d);
  slab(a,g.x-lane,b,d);
  slab(g.x+lane,c,b,d);
  // Keep the ticket lane flush with the road all the way to the ramp.
  if(b<g.z-10)slab(g.x-lane,g.x+lane,b,g.z-10);
  slab(g.x-lane,g.x+lane,g.z+run,d);
}

export const lobbyHeight=5.45;
export function lobbies(city:City) {
  const artwork=lobbyPrints();
  type Prepare=(all:boolean)=>boolean;
  const templates=new Map<string,{decor:T.Group;prepare:Prepare}>();
  const lounges=new Map<number,T.Group>();
  const install=collection();
  const towers=offices(city);
  const tiles=stoneFloors();
  const windows=streetWindows(city.front);
  const rooms:{room:T.Group;lounge:T.Group;prepare:Prepare;exhibit:ReturnType<typeof install>}[]=[];
  const suites:ReturnType<typeof penthouse>[]=[];
  const lifts:ReturnType<typeof streetCar>[]=[];
  const roofs:{roof:T.Vector4;canopy:T.Vector4}[]=[];
  const H=lobbyHeight;
  const glass="#243f4b",gold="#ba905d",light="#ffe8ab";
  function* build(cx:number,face:number,side:number,len:number,wid:number,canopy:string,drive?:typeof hotels[number],officeFloor?:number,corner?:{street:string;end:-1|1;name:string}) {
    const streetEnd=corner?.end;
    const g=entranceAt(cx,face);
    const style=drive?.style??Math.floor(Math.abs(Math.sin(cx*12.26+face)*713))%4;
    const {wood,wall,detail}=styles[style];
    const office=officeFloor!==undefined ? studios[style]:undefined;
    const hasLift=drive||g||office;
    if(officeFloor!==undefined)towers.add({x:cx,face,side,floor:officeFloor,half:len/2,style});
    const mid=g || drive ? -6:0;
    const span=g || drive ? 16:Math.min(26,len-1);
    const left=mid-span/2,right=mid+span/2;
    const Z=(d:number)=>face-side*d;
    if(g)for(const sign of [-1,1])city.solids.add(cx+mid+sign*5.062,Z(-.78),2.87,1.276,3.86,0);
    function box(col:string,u:number,y:number,d:number,l:number,h:number,w:number,solid=false){
      city.box(col,cx+u,y,Z(d),l,h,w,true);
      if(solid)city.solids.add(cx+u,Z(d),l,w,y+h/2,y-h/2-.08);
    }
    function glow(u:number,y:number,d:number,l:number,h:number,w:number){
      city.part("light",light,cx+u,y,Z(d),l,h,w,true);
    }
    box(wood,0,H-.132,wid/2,len,.264,wid);
    const half=len/2;
    const canopyWidth=span*.81,canopyDepth=2.633,canopyCentre=1.052;
    // One cover spans both identical entrance canopies and the room
    // between them. Garage and hotel entrances sit off the tower axis.
    roofs.push({
      roof:new T.Vector4(cx,Z(wid/2),half,wid/2),
      canopy:new T.Vector4(cx+mid,Z(wid/2),canopyWidth/2,wid/2-.12+canopyCentre+canopyDepth/2),
    });
    if(streetEnd!==-1)box(wall,(-half+left)/2,H/2,wid/2,left+half,H,wid,true);
    if(g || drive){
      if(!drive)box(wood,3.25,H/2,wid/2,2.5,H,wid,true);
      // Beacon's sample window sits inside the wall, clear of both
      // the descending ramp and the pedestrian path on Library Street.
      const end=g===beacon ? half-1.1:half;
      if(g===beacon)city.studio.front={x:cx+half,z:face,depth:half-13.56};
      box(wall,(13.56+end)/2,H/2,wid/2,end-13.56,H,wid);
      city.solids.add(cx+(13.56+half)/2,Z(wid/2),half-13.56,wid,H,-.08);
      if(drive){
        box(wall,3,.124,wid/2,3.09,.025,wid);
        box("#434950",9,.131,wid/2,8.986,.018,wid);
        for(const i of arcadeBays){
          for(const u of [4.57,13.2])city.solids.add(cx+u,Z(i),.94,1.001,H,0);
        }
        for(const i of carts)city.solids.add(cx+3.276,Z(i),.82,1.45,2,.02);
        city.solids.add(cx+mid+podium.u,Z(podium.d),.856,1.948,1.41,.02);
        city.solids.add(cx+mid+podium.u-1.57,Z(podium.d),.406,1.895,2.74,.02);
        for(const u of [4.57,13.2])city.solids.add(cx+u,Z(-2.64),.93,.94,2.92,.02);
        box(wood,9,4.521,-1.56,10.26,1.026,3.288);
        glow(9,3.977,-3.08,9.68,.061,.125);
      }
    } else if(streetEnd!==1)box(wall,(right+half)/2,H/2,wid/2,half-right,H,wid,true);
    for(const s of [-1,1]){
      const u=mid+s*(span/2-.17);
      if(s!==streetEnd && (!drive || s<0))box(wood,u,H/2,wid/2,.34,H,wid,true);
      const d=s<0 ? .12:wid-.12;
      box(wood,mid,4.77,d,span,1.35,.4);
      const opening=2.12;
      const width=span/2-opening;
      for(const sign of [-1,1]){
        const v=mid+sign*(opening+width/2);
        if(streetEnd && s<0)city.solids.add(cx+v,Z(d),width,.184,4.152,0);
        else box(glass,v,2.087,d,width,4.13,.184,true);
        box(wood,v,.43,d,width,.68,.399);
        for(let j=0;j<=3;j++){
          const a=mid+sign*(opening+width*j/3);
          box(wood,a,2.152,d,.16,4.11,.48);
          box(gold,a,2.103,d+s*.254,.069,3.97,.052);
        }
        glow(v,3.933,d+s*.128,width,.094,.059);
      }
      box(canopy,mid,4.012,d+s*canopyCentre,canopyWidth,.274,canopyDepth);
      glow(mid,3.847,d+s*2.224,span*.78,.034,.111);
      box(wood,mid,.123,d+s*1.287,4.17,.026,2.428);
    }
    // Preserve the axis through both street doors and the service alley.
    for(const d of [7.4,wid-6]) {
      const sign=d===7.4 ? 1:-1;
      const arm=mid+sign*5.63;
      box(detail,arm,2.594,d,1.376,5.13,1.373);
      city.solids.add(cx+arm,Z(d),1.79,1.76,H,0);
      box(wood,arm,.367,d,1.79,.52,1.76);
      for(const a of [-1,1]) {
        const seat=mid-sign*5.418;
        box(wood,seat,.416,d+a*1.94,3.21,.57,.881,true);
        box(wall,seat,.774,d+a*1.94,3.23,.219,.871);
        box(wall,seat,1.069,d+a*2.309,3.27,.717,.236);
      }
    }
    box(wood,mid+5.131,.722,13.526,4.356,1.188,1.258,true);
    city.solids.add(cx+mid+5.131,Z(15.72),4.37,.254,5,.02);
    city.solids.add(cx+mid-5.39,Z(7.4),1.644,1.644,.78,.02);
    city.solids.add(cx+mid+display.u,Z(display.d),2*display.r,2*display.r,4.5,.04);
    for(const s of [-1,1]){
      city.solids.add(cx+mid+s*3.14,Z(1.257),.804,.804,1.93,.02);
      city.solids.add(cx+mid+s*3.28,Z(17.57),.761,.761,1.93,.02);
    }
    box(wall,mid+5.131,1.337,13.526,4.59,.127,1.384);
    glow(mid+5.131,.49,12.855,4.092,.051,.034);
    for(const d of [-2.018,2.018])box(gold,mid+5.131+d,.917,12.874,.043,.61,.079);
    if(hasLift){
      box(wood,mid,4.119,12.071,3.571,2.027,1.122);
      box(wood,mid,1.582,12.685,3.571,2.904,.085);
    }
    if(drive && side<0) {
      suites.push(penthouse(city,drive,len,wid,artwork.print));
      yield;
    }
    for(let j=0;j<wid-2;j+=4.8) {
      for(const s of [-1,1]){
        if((!drive || s<0) && !(s<0 && j>8 && j<17.4)) {
          box(detail,mid+s*(span/2-.49),2.631,j+.81,.419,5.054,.502);
          glow(mid+s*(span/2-.261),2.524,j+1.086,.085,3.574,.092);
        }
        glow(mid+2.51*s,5.152,j+1.73,.097,.073,4.28);
      }
    }
    box(wall,mid,.122,wid*.5,span-.673,.025,wid-.74);

    const key=style+"-"+span+"-"+(g?.name??drive?.name??office);
    let original=templates.get(key);
    // Building a style for the first time involves substantially more work
    // than placing the subsequent copies of the same room.
    if(!original) {
      const {print,prepare}=artwork.forRoom();
      const decor=yield* buildLobbyDecor(styles[style],style,span,g,drive,office,print);
      original={decor,prepare};
      templates.set(key,original);
      yield;
    }
    const room=original.decor.clone();
    room.name="Lobby / "+(g?.name??drive?.name??styles[style].name);
    room.position.set(cx+mid,0,face);
    room.scale.z=-side;
    let prepare=original.prepare;
    if(corner && streetEnd){
      const name=office??corner.name;
      const sign=room.children.find(m=>m.userData.entrance) as T.Mesh<T.PlaneGeometry>;
      const panel=artwork.forRoom();
      sign.material=entrancePlate(panel.print,name,wood);
      // From the near sidewalk the awning hides the old wall sign.
      // Hang a brass-edged board below it, between the entrance jambs.
      const centre=3.31;
      box(gold,0,centre,0,4.09,.676,.198);
      box(wood,0,centre,0,4.031,.615,.218);
      for(const u of [-1.68,1.68])box(gold,u,3.762,0,.046,.241,.071);
      sign.position.set(0,centre,-.118);
      const {width,height}=sign.geometry.parameters;
      sign.scale.set(3.94/width,.594/height,1);
      room.name="Lobby / "+name;
      const base=prepare;
      prepare=all=>base(all) || panel.prepare(all);
      const inset=span/2-.34;
      city.solids.add(cx+streetEnd*(half+inset)/2,Z(wid/2),half-inset,wid,H,0);
      windows(room,corner.street,streetEnd,half,span,wid,H,styles[style],box,glow);
      // Carry the warm sill light out to the footway at night. Reuse
      // the baked pools so longer lobbies need no extra scene lights.
      if(corner.street==="Union Square")for(let d=4;d<wid;d+=9){
        city.shade.pool(cx+streetEnd*(half+1.44),Z(d),6.15,false,.67);
      }
    }
    if(hasLift)lifts.push(streetCar(room,city,cx+mid,Z(lobbyFace),lobbyFace,.14,detail,wood,g?.levels??1));
    room.add(tiles(span,wid,wall,wood,!!hasLift));
    if(drive){
      room.add(driveway(style,wid));
      city.pavingTops.add(cx+mid+15,Z(wid/2),8.576,wid,.151);
    }
    const back=wid-6;
    if(!lounges.has(style)) {
      lounges.set(style,teaRoom(styles[style],style));
      yield;
    }
    const lounge=lounges.get(style)!.clone();
    lounge.position.z=back;
    room.add(lounge);
    city.salons.push({x:cx+mid+serviceX,z:Z(back),side,drink:houses[style].drink,name:houses[style].title});
    city.solids.add(cx+mid+coffeeX,Z(back),.907,5.065,1.27,0);
    city.solids.add(cx+mid-5.181,Z(back),.743,5.075,4.88,0);
    city.solids.add(cx+mid+5.418,Z(back),1.98,1.137,.809,0);
    for(const s of [-1,1])city.solids.add(cx+mid-4.106,Z(back+s*3.468),.803,.798,1.626,0);
    city.solids.add(cx+mid+6.491,Z(back+3.84),.887,.887,1.73,0);
    if(side>0)room.traverse(o=>{
      if(o.name==="Lettering")o.scale.x*=-1;
      if(o.name==="Valet sign")o.scale.x=-1;
    });
    room.visible=false;
    city.world.add(room);
    rooms.push({room,lounge,prepare,exhibit:install(room,style)});
  }
  let last=0;
  function update(x:number,z:number,y:number,time:number){
    const dt=Math.max(0,Math.min(.15,time-last));
    last=time;
    towers.update(x,z,y,dt);
    for(const lift of lifts)lift(x,z,y,dt);
    for(const suite of suites)suite.update(x,z,y,time);
    let prepared=false;
    for(const {room,lounge,exhibit,prepare} of rooms) {
      const p=room.position;
      room.visible=y>=-.5 && y<55 && Math.abs(x-p.x)<73 && Math.abs(z-p.z)<81;
      // Paint one image per update on approach. A teleport can skip the
      // approach entirely, so finish every visible room before drawing it.
      if(room.visible) {
        prepare(true);
        lounge.visible=Math.abs(x-p.x)<38 && Math.abs(z-p.z-lounge.position.z*room.scale.z)<43 && y<14;
        exhibit.update(time);
      } else if(!prepared && y>=-.5 && y<95 && Math.abs(x-p.x)<136 && Math.abs(z-p.z)<144) {
        prepared=prepare(false);
      }
    }
  }
  function encounter(p:Pose){
    const office=towers.encounter(p);
    if(office)return office;
    for(const suite of suites){
      const e=suite.prompt(p);
      if(e)return e;
    }
    if(Math.abs(p.height)>.34)return;
    for(const {exhibit} of rooms){
      const e=exhibit.prompt(p);
      if(e)return e;
    }
    for(const salon of city.salons){
      const e=tableSeat(salon,p);
      if(e)return e;
    }
  }
  return {build,update,encounter,officeAt:towers.at,roofs};
}
