import type {PerspectiveCamera} from "three";
import {unitsPerMetre as scale,vehicleLayout} from "../../components/powertrain/layout";
import type {StreetSession} from "../walk";
import type {createCity} from "../world";
import {pitch} from "../ballpark/shootout";
import {deckHeight,walkableShore,type Pose} from "../plan";
import {approach,local,type Address,type Registry} from "./addresses";
import {layout,landingPoint,radius,type Layout} from "./layout";
import {homeAction,loungeSeat,slide,windowAction} from "./residence";
import type {HomeAction} from "../architecture/homeAccess";
import {advance,byField,byFerry,cabins,pierHeight,stadiumHeight,type Cabin,type Trip} from "./paths";

type Room={address:Address;index:number;plan:Layout;exit:Pose;standing?:Pose};
type World=ReturnType<typeof createCity>;
type Request={floor:number}|{travel:Trip}|"return"|"leave"|"stadium";
export type Explorer={
  near?:Address;all?:Address[];room?:Room;request?:Request;
  interaction?:HomeAction;preview?:Address;atPatio?:boolean;
  seating?:HomeAction;window?:HomeAction;
  menu?:"floors"|"places"|"shuttle";
  shore?:{cabin:Cabin;home:Pose};stands?:Pose;
};

function free(s:StreetSession){
  return !s.seat && !s.trip && !s.chat && !s.taxiMenu && !s.waitBus && !s.waitFerry && !s.brewing &&
    !s.loan.quiz && !s.loan.reading && !s.ride && !s.match && !s.tower && !s.bus && !s.cycle && !s.fetch &&
    !s.transit && !s.sailing && !s.launch && !s.swimming && !s.gondola && !s.balloon && !s.spotter &&
    !s.spectator && !s.valet.transfer && s.album.reviewing===undefined && !s.encounter?.scope;
}

export function shortcut(s:StreetSession,e:KeyboardEvent){
  const v=s.explore;
  if(v.menu)return true;
  if(!s.pose || !v.all)return false;
  if(e.code==="KeyU" && !v.stands){
    v.menu=v.room || v.near && !v.near.entrance?.garage ? "floors":byFerry(s.pose) ? "shuttle":"places";
    s.keys.clear();
    return true;
  }
  if(!v.room && !v.shore && !v.stands){
    if(e.code==="KeyE" && v.interaction){v.interaction.use();return true;}
    const eDoor=v.atPatio ? v.near?.patio:v.near?.entrance;
    if(e.code!=="KeyO" || !eDoor || eDoor.garage)return false;
    eDoor.set(!eDoor.open);
    return true;
  }
  if(e.key==="Escape"){
    if(v.room?.standing)v.seating?.use();
    else v.request=v.room ? "leave":"return";
    return true;
  }
  if(v.room){
    if(e.code==="BracketLeft" || e.code==="BracketRight"){
      const i=v.room.index+(e.code==="BracketRight" ? 1:-1);
      if(v.room.address.levels[i])v.request={floor:i};
    }else if(e.code==="KeyE"){
      if(v.interaction)v.interaction.use();
      else v.menu="floors";
    }else if(e.code==="KeyX" && v.seating)v.seating.use();
    else if(e.code==="KeyV" && v.window)v.window.use();
    else if(e.code==="KeyL" && v.room.plan.controls){
      const state=v.room.plan.controls;
      state.lit=!state.lit;
    }
  }
  return e.code!=="KeyF";
}

export function moveInRoom(p:Pose,room:Room,keys:Set<string>,dt:number){
  const {address}=room;
  let exit=false;
  advance(p,keys,dt,(x,z)=>{
    const {floor,stair,clear,d}=room.plan;
    const q=local(address,floor,{x,z});
    const canExit=!room.index && (address.entrance?.travel??0)>.94;
    // Walk continuously across the recess between the room and the street.
    // Hand movement back outside the building collider and the safety beam.
    if(floor.frontage && canExit && Math.abs(q.x)<.57 && q.z>d-radius){
      if(q.z>floor.depth/2+.52)exit=true;
      return floor.y;
    }
    const lift=(room.plan.controls?.exit.travel??0)>.94 && Math.abs(q.x-(floor.frontage?.liftX??0))<.57;
    if(!floor.roof && !stair?.upper && q.z>d-radius &&
        (floor.use==="house" ? canExit && Math.abs(q.x)<.57:lift)){
      if(address.patio)room.exit=address.entry;
      exit=true;
    }
    if(!room.index && address.patio && address.patio.travel>.94 && q.z< -d+radius &&
      Math.abs(q.x+4*address.patio.side)<.49){
      room.exit=address.doors[1];
      exit=true;
    }
    if(stair && Math.abs(q.x-stair.x)<stair.half-radius && q.z>=stair.top-radius && q.z<=stair.foot+radius){
      const f=Math.max(0,Math.min(1,(stair.foot-q.z)/(stair.foot-stair.top)));
      const y=stair.low+f*(stair.high-stair.low);
      if(Math.abs(y-p.height)>.13)return;
      if(stair.upper!==(f>=.5)){
        room.index=f>=.5 ? 1:0;
        room.plan=layout(address,room.index);
      }
      return y;
    }
    return clear(q.x,q.z) ? floor.y:undefined;
  });
  return exit;
}

function load(s:StreetSession,city:World,a:Address,i:number,walking=false){
  const v=s.explore,p=s.pose!,f=a.levels[i];
  // Garage bays use the actual street geometry, including a parked player car.
  if(a.entrance?.garage){s.garageDoor?.use();return;}
  if(!f || v.room?.index===i)return;
  const garden=!v.room && !i && v.atPatio && a.patio;
  const crossing=walking && f.frontage;
  if(!crossing)a.entrance?.set(false);
  a.patio?.set(false);
  v.window=v.seating=v.interaction=undefined;
  if(f.landing){
    city.rooms.clear();
    v.room=undefined;
    Object.assign(p,f.landing);
  }else{
    // Keep the actual approach (including a side entrance) across floor
    // changes. Native upper lifts are not valid street exits.
    const door=city.addresses.near(p)?.pose;
    const outside=door && door.height===a.entry.height && !a.levels.some(level=>level.landing===door);
    const plan=layout(a,i),exit=v.room?.exit??(outside ? {...p,heading:door.heading,pitch:0}:{...a.entry});
    if(v.preview!==a || i!==0)city.rooms.show(a,plan);
    else city.rooms.setInside(true);
    v.preview=undefined;
    v.room={address:a,index:i,plan,exit};
    if(!crossing)Object.assign(p,landingPoint(a,f,plan.spawn));
    if(f.roof){p.heading+=Math.PI-.73;p.pitch=-.21;}
    if(garden){
      Object.assign(p,landingPoint(a,f,{x:-4*garden.side,z:-plan.d+.515}));
      p.heading+=Math.PI;
    }else if((f.use==="house"||f.use==="villa") && i===0){
      const focus=plan.bays.find(b=>b.kind==="sofa")!;
      p.heading+=Math.sign(focus.x)*.63;
      p.pitch=-.154;
    }
  }
  city.ding();
}

function leave(v:Explorer,p:Pose,city:World,crossing=false){
  if(!v.room)return;
  v.room.address.entrance?.set(false);
  v.room.address.patio?.set(false);
  v.window=v.seating=v.interaction=undefined;
  if(crossing){
    v.preview=v.room.address;
    city.rooms.setInside(false);
  }else{
    city.rooms.clear();
    Object.assign(p,v.room.exit,{heading:v.room.exit.heading+Math.PI});
  }
  v.room=undefined;
}

function trip(v:Explorer,p:Pose,to:Trip,city:World){
  const cabin=cabins.find(c=>c.x===to.address?.x && c.z===to.address.z);
  if(cabin){
    const home=v.shore?.home??{...p};
    v.shore={cabin,home};
    Object.assign(p,approach(cabin.tip-.34,cabin.z,-Math.PI/2,9.448));
  }else{
    v.shore=undefined;
    Object.assign(p,to.entry);
    // Arrive facing the whole doorway rather than a close-up of the handle.
    // Don't jump over parked vehicles, sea walls or neighbouring entrances.
    if(to.address && !p.height){
      for(let i=0;i<9;i++){
        const x=p.x+.4*Math.cos(p.heading),z=p.z+.4*Math.sin(p.heading);
        if(!walkableShore(x,z) || city.blocked(x,z,p.height,.39) ||
          city.addresses.near({...p,x,z})?.address!==to.address)break;
        p.x=x;p.z=z;
      }
      p.pitch=.085;
    }
  }
  v.stands=undefined;
}

function find(v:Explorer,r:Registry,p:Pose){
  v.all=r.all;
  const nearest=v.room ? undefined:r.near(p);
  v.near=v.room?.address??nearest?.address;
  v.atPatio=!!nearest?.address.patio && nearest.pose!==nearest.address.entry;
}

function livingRoom(s:StreetSession,room:Room,p:Pose){
  const {address,plan}=room,q=local(address,plan.floor,p);
  const v=s.explore;
  v.interaction=homeAction(address,plan,q,!!room.standing);
  const exit=plan.controls?.exit;
  if(exit?.open && exit.travel>.94 && plan.floor.use!=="house" && !room.standing &&
      Math.hypot(q.x-(plan.floor.frontage?.liftX??0),q.z-plan.d)<1.79){
    const levels=address.levels.length>1;
    v.interaction={title:levels ? "Choose floor":"Exit building",use(){
      exit.open=false;
      if(levels)v.menu="floors";
      else v.request="leave";
    }};
  }
  v.window=room.standing ? undefined:windowAction(plan,q);
  const seat=room.standing ? undefined:loungeSeat(address,plan,q);
  v.seating=room.standing || seat ? {
    title:room.standing ? "Stand up":"Sit down",
    use(){
      s.keys.clear();
      if(room.standing){
        Object.assign(p,room.standing);
        room.standing=undefined;
      }else if(seat){
        room.standing={...p};
        Object.assign(p,seat);
      }
    },
  }:undefined;
}

// Stream only one furnished interior, even when looking in from the porch.
function porch(v:Explorer,city:World,dt:number){
  const e=v.atPatio ? v.near?.patio:v.near?.entrance;
  // The street-facing glass is transparent even with both leaves shut.
  const glass=v.near?.levels[0].frontage;
  const preview=e && !e.garage && (glass || e.open || e.travel>0) ? v.near:undefined;
  if(v.preview!==preview){
    v.preview?.entrance?.set(false);
    v.preview?.patio?.set(false);
    if(preview)city.rooms.show(preview,layout(preview,0),true);
    else city.rooms.clear();
    v.preview=preview;
  }
  if(preview)city.rooms.tick(dt);
}

export function explore(s:StreetSession,city:World,camera:PerspectiveCamera,dt:number){
  if(!city.addresses)return false;
  const v=s.explore,p=s.pose!;
  if(!free(s) && !v.room && !v.shore && !v.stands){
    v.interaction=undefined;
    v.near=v.all=v.request=v.menu=undefined;
    if(v.preview)porch(v,city,dt);
    return false;
  }
  find(v,city.addresses,p);
  const request=v.request;
  v.request=undefined;
  if(request){
    if(request==="leave")leave(v,p,city);
    else if(request==="return"){
      Object.assign(p,v.stands??v.shore?.home);
      v.stands=v.shore=undefined;
    }else if(request==="stadium"){
      if(byField(p)){
        v.stands={...p};
        Object.assign(p,approach(pitch.x+33,pitch.z+21,0,pitch.y),{heading:.55});
      }
    }else if("travel" in request){
      leave(v,p,city);
      trip(v,p,request.travel,city);
    }else if(v.near)load(s,city,v.near,request.floor);
    v.menu=undefined;
    s.inspection={};
    s.keys.clear();
    s.rank=s.crossing=s.reply=s.office=s.encounter=undefined;
    s.action=s.toggleStool=s.changeSeat=false;
    find(v,city.addresses,p);
  }
  if(v.menu)s.keys.clear();
  if(!v.room){
    v.interaction=v.menu || v.near || v.stands || v.shore ? undefined:city.homes?.gateAction(p);
    if(v.interaction && s.action){v.interaction.use();s.action=false;}
    porch(v,city,dt);
    const preview=v.preview,e=v.atPatio ? preview?.patio:preview?.entrance;
    if(preview && e && e.open && e.travel>.94 && Math.abs(p.x-e.x)<.48 && (p.z-e.z)*e.side<.52 &&
      (s.keys.has("w") || s.keys.has("arrowup")) && Math.sin(p.heading)*e.side>.6){
      load(s,city,preview,0,true);
    }
  }
  // Preserve E for real shops, lifts and people. U opens the directory.
  if(!request && !v.menu && !v.room && v.near && s.action && !s.carrying && !s.inspection.reach && !s.encounter){
    s.action=false;
    s.keys.clear();
    if(v.near.levels[0].landing)v.menu="floors";
    else load(s,city,v.near,0);
  }
  if(v.room){
    const room=v.room,state=room.plan.controls;
    if(state)slide(state,dt,local(room.address,room.plan.floor,p));
    city.rooms.tick(dt);
    if(room.standing){
      p.heading+=dt*1.8*(Number(s.keys.has("arrowright"))-Number(s.keys.has("arrowleft")));
    }else if(moveInRoom(p,room,s.keys,dt)){
      const {floor}=room.plan;
      const street=!!floor.frontage && Math.abs(local(room.address,floor,p).x)<1;
      if(!street && room.address.levels.length>1 && floor.use!=="house"){
        state!.exit.open=false;
        v.menu="floors";
        s.keys.clear();
      }else leave(v,p,city,street);
    }
    if(state && v.room)livingRoom(s,room,p);
  }else if(v.shore){
    const {cabin}=v.shore;
    advance(p,s.keys,dt,(x,z)=>pierHeight(cabin,x,z));
  }else if(v.stands)advance(p,s.keys,dt,stadiumHeight);
  else if(!request && !v.menu)return false;
  s.action=false;
  s.encounter=undefined;
  if(camera.fov!==72){camera.fov=72;camera.updateProjectionMatrix();}
  const y=p.height||deckHeight(p.x,p.z);
  const eye=v.room?.standing ? 1.26:1.682;
  camera.position.set(p.x*scale,vehicleLayout.wheelCenterY-vehicleLayout.rollingRadius+scale*(y+eye),p.z*scale);
  const shop=v.room && city.rooms.shop;
  if(shop && v.room){
    const {address,plan}=v.room;
    const action=shop.update(local(address,plan.floor,p),p.heading+address.yaw,p.pitch,camera.aspect,dt,city.ding,s.purchases);
    if(!v.room.standing)v.interaction??=action;
  }
  camera.rotation.set(p.pitch-(shop?.tilt??0),Math.PI/2-p.heading,0,"YXZ");
  return true;
}
