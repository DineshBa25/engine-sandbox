import {bay} from "../../aircraft/gannet";
import * as T from "three";
import {hall,columns,type Passenger} from "../../aircraft/jet/arrivals";
import {canvasMap} from "../../aircraft/geometry";
import {model} from "../harbor/model";
import {surface,type Batch} from "./bayPavement";
import {boardingBridge,luminous,windows} from "./boardingBridge";
import {b3Arrivals} from "./b3Arrivals";
import {concourse} from "./concourse";

const steel="#9caeb3",white="#e2e5df",navy="#223747",teal="#087c80",brass="#e8ae44";
function forecourt(b:Batch,light:Batch){
  // The arrivals level meets an elevated pickup road. End ramps land in
  // the space between the two concourses, clear of both runways.
  b.box("#9ba4a2",[401.5,-.46,0],7,.92,374);
  b.box("#484f56",[412,-.63,0],14,1.02,374);
  for(const s of [-1,1]){
    b.box(white,[401.4,6.47,16*s],7,.25,6);
  }
  for(let i=-11;i<=11;i++){
    const z=16*i;
    b.box(steel,[409,-2.03,z],2,2.06,2);
    b.box(white,[419.1,.48,z],.23,1.15,1);
    b.box("#79968f",[420,.38,z],2,1,15.9);
    b.box("#9cabaa",[401.35,6.61,z],7.4,.38,15.97);
    light.box("#fff0cd",[402,6.396,z],.23,.025,13);
    if(Math.abs(z)>16)b.box(steel,[403.7,3.25,z],.39,6.5,.39);
    b.box(brass,[405,-.049,z],.08,.12,16);
    b.box(white,[405.29,-.112,z],.108,.01,16);
    for(const x of [408.8,412.2,415.6])for(const d of [-4,4])b.box(white,[x,-.112,z+d],.13,.01,3.1);
  }
  for(const z of [-13,-6,6,13]){
    b.box(steel,[403.7,3.25,z],.48,6.5,.48);
    b.span(steel,[403.7,4.73,z],[401.2,6.4,z],.22);
    b.box(navy,[403.7,1.06,z],.52,1.92,.52);
    light.box("#ffc645",[403.7,1.78,z],.54,.15,.54);
  }
  for(let i=-6;i<=6;i++){
    const z=i*6;
    b.box("#3b4851",[419,.38,z],.35,.97,6);
    for(let j=0;j<4;j++)b.box("#869a9f",[419,1+j*.13,z],.08,.065,6);
  }
}

function automaticDoors(root:T.Group){
  return [-1,1].map(s=>{
    const panel=new T.Group();
    root.add(panel);
    const b=model(),glazing=model();
    glazing.box("#b1dfea",[0,1.51,0],.025,3,2.04);
    for(const side of [-1,1])b.box(navy,[0,1.52,side*.99],.108,3.04,.067);
    b.box(steel,[0,.1,0],.12,.2,2);
    for(const h of [1.04,1.12])b.box(teal,[0,h,0],.06,.039,2);
    for(let i=-3;i<=3;i++)b.box(brass,[0,1.47,i*.24],.057,.065,.14);
    surface(panel,b);windows(panel,glazing);
    return (amount:number)=>panel.position.set(397.85,0,s*(1+amount*2));
  });
}

function terrazzo(root:T.Group){
  const map=canvasMap(512,512,c=>{
    c.fillStyle="#b7c4c5";c.fillRect(0,0,512,512);
    for(let x=0;x<4;x++)for(let y=0;y<4;y++){
      const u=186+(x*19+y*113)%9;
      c.fillStyle="rgb("+u+","+(u+8)+","+(u+7)+")";
      c.fillRect(128*x+1,128*y+1,126,126);
      c.fillStyle="#667a81";c.fillRect(128*x,128*y,3,3);
    }
    for(let i=0;i<11000;i++){
      c.fillStyle=i%2 ? "#69748147":"#ffffff66";
      c.fillRect(i*73.63%512,(i*i*2.81)%512,1.8,1.8);
    }
  });
  map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(18.75,8);map.anisotropy=4;
  const floor=new T.Mesh(new T.PlaneGeometry(75,32),new T.MeshStandardMaterial({
    map,emissiveMap:map,emissive:"#636463",roughness:.42,metalness:.05}));
  floor.rotation.x=-Math.PI/2;
  floor.position.set(367.5,.002,0);root.add(floor);
}

export function terminalHall(parent:T.Group){
  const root=new T.Group();
  root.name="B2 · Arrivals";
  root.position.set(0,hall.floor,hall.z-bay.z);
  parent.add(root);
  const bridge=boardingBridge(root),b=model(),glass=model(),light=model();
  forecourt(b,light);
  // Clad both ends of the opening. The original 738 gate board remains
  // outside the glass, with a clear doorway on the left for the gallery.
  b.box(navy,[364,-1.55,0],68,3.09,32);
  const partition=model();
  partition.box("#adbdbf",[364,6.4,-16],68,12.9,.1);
  const wall=surface(root,partition);
  b.box("#adbdbf",[364,6.4,16],68,12.9,.1);
  for(const s of [-1,1]){
    for(const x of [330.12,397.99]){
      glass.box("#93cbdd",[x,5.49,s*9],.036,11,13.94);
      b.box(steel,[x,.39,s*9],.14,.78,14);
      for(let j=0;j<=7;j++)b.box(steel,[x,5.82,(2+j*2)*s],.16,11.64,.085);
      for(const h of [3.31,6.8,9.7])b.box(steel,[x,h,s*9],.15,.12,14);
    }
    b.box(navy,[330,1.45,s*1.68],.3,3,.62);
  }
  for(const x of [330,398]){
    b.box(navy,[x,3.31,0],.43,.64,4.3);
    glass.box("#9edadf",[x,7.7,0],.04,8,4);
    b.box(teal,[x,11.87,0],.31,1.83,31.9);
  }
  b.box(white,[364,12.6,0],68,.69,32);
  for(const col of columns){
    b.box(steel,[col.x,5.3,col.z],.92,10.6,.92);
    b.box(navy,[col.x,.43,col.z],1.03,.86,1.03);
  }
  for(let x=332;x<398;x+=6){
    b.box(white,[x,11.56,0],.35,1.25,32);
    b.box("#506877",[x,10.09,0],.21,.19,32);
    for(let i=-8;i<8;i++)
      b.span(steel,[x,i%2 ? 10.09:11.54,2*i],[x,i%2 ? 11.54:10.09,2*i+2],.12);
    for(const z of [-11,-5,0,5,11])light.box("#fff6e6",[x,9.98,z],.25,.09,3.6);
  }
  for(const z of [-2.27,2.27]){
    b.box("#355d68",[363.9,.007,z],67.5,.009,.26);
    b.box("#c79b51",[363.9,.008,z+.21],67.5,.012,.045);
  }
  surface(root,b);windows(root,glass);luminous(root,light);
  const doors=automaticDoors(root);
  const detail=new T.Group();
  root.add(detail);
  let inside:ReturnType<typeof concourse>|undefined;
  let galleries:T.Group|undefined;
  return (p:Passenger|undefined,time:number)=>{
    bridge(p);
    for(const move of doors)move(p?.panels??0);
    detail.visible=!!p && Math.hypot(p.x-364,p.z)<365;
    if(detail.visible && !inside){
      terrazzo(detail);
      inside=concourse(detail);
    }
    if(detail.visible)inside?.(p,time);
    const open=detail.visible && !!p?.gallery;
    wall.visible=!open;
    if(open)galleries??=b3Arrivals(root);
    if(galleries)galleries.visible=open;
  };
}
