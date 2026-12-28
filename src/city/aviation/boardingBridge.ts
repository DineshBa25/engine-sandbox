import * as T from "three";
import {bridgePosition,hall,type Passenger} from "../../aircraft/jet/arrivals";
import {model} from "../harbor/model";
import {surface,type Batch} from "./bayPavement";

const steel="#8da0ae",rubber="#242d35",ivory="#d4dadd";
export function luminous(root:T.Group,parts:Batch){
  const mesh=new T.Mesh(parts.finish(),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false}));
  root.add(mesh);
  return mesh;
}
export function windows(root:T.Group,parts:Batch){
  const mesh=new T.Mesh(parts.finish(),new T.MeshBasicMaterial({vertexColors:true,
    transparent:true,opacity:.15,side:T.DoubleSide,depthWrite:false,forceSinglePass:true}));
  root.add(mesh);
  return mesh;
}

// A unit section with a clear 2.8 m passage. Scale only along the
// direction of travel so the floor, rails and roof stay aligned.
function tunnel(root:T.Group,openCorner:boolean){
  const section=new T.Group();
  root.add(section);
  const b=model(),glass=model(),lamps=model();
  b.box(steel,[.5,-.22,0],1,.4,3.04);
  b.box("#415667",[.5,-.021,0],1,.042,2.95);
  b.box(ivory,[.5,2.87,0],1,.24,3.06);
  for(const s of [-1,1]){
    b.box("#edbd4c",[.5,.006,1.19*s],1,.008,.044);
    lamps.box("#fff7e4",[.5,2.735,.91*s],1,.04,.10);
    if(openCorner && s===1)continue;
    const z=s*1.43;
    b.box(steel,[.5,.29,z],1,.58,.13);
    b.box(ivory,[.5,2.46,z],1,.58,.14);
    b.box("#314553",[.5,1.03,s*1.295],1,.073,.065);
    b.box("#486071",[.5,.06,s*1.354],1,.12,.06);
    glass.box("#9bdee8",[.5,1.38,z],1,1.64,.024);
    for(let i=0;i<7;i++)b.box(ivory,[i/7,1.38,z],.007,1.68,.166);
  }
  surface(section,b);luminous(section,lamps);windows(section,glass);
  return section;
}

export function boardingBridge(root:T.Group){
  const across=tunnel(root,false),arm=tunnel(root,false);
  arm.rotation.y=-Math.PI/2;
  const elbow=tunnel(root,true);
  elbow.scale.x=2.8;
  const side=model();
  side.box(steel,[0,1.38,0],.18,2.77,2.93);
  for(let i=0;i<6;i++)side.box(ivory,[.098,.27+i*.44,0],.04,.05,2.92);
  const wall=surface(root,side);
  const sill=model(),truck=model(),pier=model();
  for(let i=0;i<5;i++){
    const z=-.12-i*.115;
    for(const s of [-1,1])sill.box(rubber,[s*1.32,1.32,z],.26,2.79,.09);
    sill.box(rubber,[0,2.72,z],2.87,.26,.09);
  }
  sill.box("#efbe50",[0,.012,-.47],2.44,.018,.12);
  for(const s of [-1,1]){
    truck.box(steel,[s*.89,-1.5,0],.3,2.16,.31);
    truck.box("#2e4859",[s*.89,-2,0],.43,1.46,.44);
    truck.addOwned(new T.CylinderGeometry(.44,.44,.38,18).rotateZ(Math.PI/2),rubber,[s*1.17,.44-hall.floor,0]);
    truck.addOwned(new T.CylinderGeometry(.24,.24,.4,16).rotateZ(Math.PI/2),steel,[s*1.18,.44-hall.floor,0]);
  }
  truck.box(steel,[0,-2.45,0],2.32,.23,.28);
  pier.box(steel,[317.6,-1.63,0],.95,2.79,.95);
  pier.box("#3c5569",[317.6,-.66,0],1.52,.47,1.6);
  surface(root,pier);
  const bogie=surface(root,truck),seal=surface(root,sill);
  return (p?:Passenger)=>{
    const {x,z}=bridgePosition(p);
    across.position.x=x+1.4;
    across.scale.x=hall.front-x-1.4;
    elbow.position.x=x-1.4;
    wall.position.x=x-1.4;
    arm.position.set(x,0,1.4);
    arm.scale.x=z-1.4;
    bogie.position.set(x,0,z-2.7);
    seal.position.set(x,0,z);
  };
}
