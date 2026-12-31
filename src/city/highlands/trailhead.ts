import * as T from "three";
import {canvasMap} from "../../aircraft/geometry";
import {model} from "../harbor/model";
import type {Pose} from "../plan";
import type {Encounter} from "../sidewalks";
import type {City} from "../scenery";
import {reflectiveFace} from "../routeSigns";
import type {ForestFloor} from "./forestFloor";
import {passBay} from "./highway";
import {center,groundAt} from "./route";
import {trailMap} from "./trailMap";

const x=center(passBay.z)-13.36,z=passBay.z+3,y=groundAt(x,z);
const seat={x:x+.32,z:passBay.z-4.36},tray={x:seat.x-.88,y:y+.673,z:seat.z+.12};
const name="Cedar Pass";
export function atTrailhead(p:Pose):Encounter|undefined{
  if(Math.abs(p.z-passBay.z)>6 || Math.abs(p.height-y)>.22)return;
  if(p.x>x && p.x<x+2.78 && Math.abs(p.z-z)<1.58)
    return {x,z,name,line:"Forest Road 8",action:"Read trail guide",
      reply:"Cross Alder Creek one at a time. Rest at Pine Camp or climb to Eagle Lookout at 307 m."};
  if(Math.abs(p.x-seat.x)<1.39 && p.z>seat.z && p.z<seat.z+1.91)
    return {...seat,name,line:"Overlook",action:"Sit on bench",reply:"",
      place:{name,stool:seat,heading:-1.89,pitch:.024,picnic:true,cup:tray}};
}

export function trailhead(city:City,group:T.Group,wood:T.Material,floor?:ForestFloor){
  const frame=model();
  const cedar="#925936",light="#cb9057",steel="#303e3c",cap="#225051",bolt="#cbc1a2";
  const pin=new T.CylinderGeometry(.028,.023,.027,6).rotateZ(Math.PI/2);
  for(const side of [-1,1]){
    const v=z+side*1.377;
    frame.box(cedar,[x,y+1.256,v],.237,2.48,.205);
    frame.box("#827568",[x,y+.124,v],.357,.337,.333);
    frame.box(steel,[x,y+.324,v],.266,.114,.235);
    for(const h of [.548,1.017,1.952,2.305]){
      frame.add(pin,steel,[x+.127,y+h,v]);
      frame.box(light,[x+.12,y+h+.09,v-.064],.009,.12,.016);
    }
    frame.box(cedar,[x,y+2.281,v],1.073,.106,.112);
    frame.span(cedar,[x+.01,y+1.923,v],[x+.427,y+2.281,v],.089);
    frame.span(cedar,[x-.02,y+1.923,v],[x-.427,y+2.281,v],.089);
    floor?.shade(x,v,2.45,.68,false);
    // Folded metal canopy with raised seams and copper flashing.
    const tilt=.283*side;
    frame.addOwned(new T.BoxGeometry(.697,.073,3.42).rotateZ(-tilt),cap,[x+.329*side,y+2.413,z]);
    for(let j=-5;j<=5;j++)
      frame.span("#426e67",[x,y+2.555,z+j*.331],[x+.664*side,y+2.362,z+j*.331],.028);
    frame.box("#be8155",[x+.661*side,y+2.31,z],.043,.105,3.469);
  }
  pin.dispose();
  frame.box(steel,[x,y+2.557,z],.144,.062,3.49);
  frame.box(cedar,[x,y+1.494,z],.148,1.426,2.569);
  for(const h of [.816,2.167])frame.box(light,[x+.012,y+h,z],.229,.101,2.689);
  frame.box(steel,[x+.208,y+2.204,z],.228,.061,2.25);
  frame.box("#ffe7a3",[x+.241,y+2.166,z],.093,.024,2.19);
  city.solids.add(x,z,.304,2.956,y+2.53);

  const map=trailMap();
  map.anisotropy=4;
  const paper=new T.MeshLambertMaterial({map,emissiveMap:map,emissive:"#ffe2b6"});
  const panel=new T.Mesh(new T.PlaneGeometry(2.518,1.259),paper);
  panel.name="Cedar Pass / Forest Road 8 guide";
  panel.position.set(x+.083,y+1.492,z);
  panel.rotation.y=Math.PI/2;
  group.add(panel);

  const u=seat.x,v=seat.z;
  for(let i=0;i<6;i++){
    frame.box(i%3 ? light:cedar,[u,y+.43,v+(i-2.5)*.092],2.112,.051,.083);
    frame.box(i%2 ? cedar:light,[u,y+.528+i*.091,v-.231-i*.015],2.112,.081,.048);
  }
  for(const s of [-1,1]){
    const a=u+s*.874;
    for(const d of [-1,1]){
      frame.box(steel,[a,y+.184,v+.204*d],.088,.421,.084);
      frame.box("#857665",[a,y+.035,v+.204*d],.165,.106,.159);
    }
    frame.box(steel,[a,y+.374,v],.083,.087,.582);
    frame.span(steel,[a,y+.347,v-.234],[a,y+1.019,v-.355],.068);
    frame.box(steel,[a,y+.514,v+.183],.051,.259,.05);
    frame.box(steel,[a,y+.629,v],.065,.041,.597);
    frame.box(cedar,[a,y+.658,v],.114,.031,.569);
    for(let j=0;j<3;j++)frame.box(bolt,[a,y+.528+.182*j,v-.203-j*.03],.023,.022,.014);
    floor?.shade(a,v,1,.76,false);
  }
  frame.box(light,[tray.x,tray.y-.021,tray.z],.336,.042,.364);
  city.solids.add(u,v,2.119,.731,y+1.05);

  const fence=x-1.85;
  for(let i=0;i<=6;i++){
    const at=passBay.z-7.5+2.5*i,level=groundAt(fence,at);
    frame.box(cedar,[fence,level+.446,at],.184,1.112,.171);
    frame.box(steel,[fence,level+1.013,at],.207,.035,.193);
    floor?.shade(fence,at,1,.61,false);
    if(i===0)continue;
    const prev=groundAt(fence,at-2.5);
    for(const height of [.38,.794]){
      frame.span(height>.5 ? "#b08257":"#926445",[fence,prev+height,at-2.5],[fence,level+height,at],.135);
      frame.box(bolt,[fence+.097,level+height,at],.022,.036,.036);
    }
    city.solids.add(fence,at-1.25,.19,2.68,Math.max(prev,level)+1.03);
  }

  const a=x+1.82,b=passBay.z-passBay.halfLength-.93;
  frame.box(steel,[a,y+1.19,b],.089,2.461,.081);
  frame.box("#88816e",[a,y+.111,b],.189,.293,.196);
  frame.box("#a2aaa9",[a,y+1.967,b],.878,1.13,.07);
  const sign=canvasMap(192,248,c=>{
    c.fillStyle="#114378";c.fillRect(0,0,192,248);
    c.lineWidth=6;c.fillStyle=c.strokeStyle="#fffcea";
    c.beginPath();c.roundRect(7,7,178,234,10);c.stroke();
    c.textAlign="center";c.font="bold 174px sans-serif";c.fillText("P",96,166);
    c.font="bold 34px sans-serif";c.fillText("TRAIL",96,217);
  });
  const plate=new T.Mesh(new T.PlaneGeometry(.895,1.156),reflectiveFace(city,sign));
  plate.position.set(a,y+1.967,b-.051);
  plate.rotation.y=Math.PI;
  plate.name="Cedar Pass / trail parking";
  group.add(plate);
  city.solids.add(a,b,.176,.186,y+2.54);
  city.solids.add(a,b,.897,.113,y+2.54,y+1.389);
  floor?.shade(a,b,2.47,.45,false);
  const structure=new T.Mesh(frame.finish(),wood);
  structure.name="Cedar Pass / trailhead";
  group.add(structure);
  return ()=>{if(group.visible)paper.emissiveIntensity=.099+.78*city.lamps.value;};
}
