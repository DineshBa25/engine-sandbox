import type {Dimmer} from "./dimmers";
import * as T from "three";
import {model} from "../../city/harbor/model";
import {canvasMap} from "../geometry";
import {finish,place,steel,silver} from "./shape";
import {circuits,inhibited,lightSwitches} from "./lightSwitches";
import type {Jet} from "./flight";

// The close inspection view uses the same face, switches and illumination
// as the normal pilot camera. Keep five finger-sized targets across at 320px.
export type Overhead="Lights"|"Wipers";
export type DeckPanel=Overhead|Dimmer;
export const width=.642,height=width/3;
export function boardPixels(w:number,h:number){
  return Math.min(w-24,Math.max(222,(h-130)*3),900);
}
const rotation=new T.Euler(Math.PI/2,Math.PI/2,0,"YXZ");
const normal=new T.Quaternion().setFromEuler(rotation);
export function overheadPlate(root:T.Group,x:number,name:string){
  const panel=place(root,[x,4.73,0],"Forward overhead / "+name);
  panel.quaternion.copy(normal);
  return panel;
}
export function boardCamera(cam:T.PerspectiveCamera,plane:T.Group,w:number,h:number,position:T.Vector3){
  const distance=.84;
  plane.updateMatrix();
  cam.position.copy(position);
  cam.position.y-=distance;
  cam.position.applyMatrix4(plane.matrix);
  cam.quaternion.copy(plane.quaternion).multiply(normal);
  cam.aspect=w/h;
  cam.fov=2*Math.atan(width*h/(2*distance*boardPixels(w,h)))*180/Math.PI;
  cam.updateProjectionMatrix();
}

function face(c:CanvasRenderingContext2D,lit:number,held:number,locked:number){
  const bg=c.createLinearGradient(0,0,0,480);
  bg.addColorStop(0,"#475362");bg.addColorStop(1,"#323d4b");
  c.fillStyle=bg;c.fillRect(0,0,1440,480);
  c.textAlign="center";
  for(const [i,[,label]] of circuits.entries()){
    const bit=1<<i,on=!!(lit&bit),fixed=held&bit,disabled=locked&bit;
    const left=i%5*288,top=i<5 ? 0:240;
    c.save();c.translate(left,top);
    c.lineWidth=3;c.strokeStyle="#131b26";c.strokeRect(1,1,286,238);
    c.strokeStyle=fixed ? "#ffb95b":"#96a4a4";c.strokeRect(7,7,274,226);
    c.fillStyle=disabled ? "#a6b1bd":fixed ? "#ffce81":"#fff0ce";
    c.font="bold 51px monospace";
    c.fillText(label,144,62);
    // Recess, toggle slot and raised engraved end stops.
    c.fillStyle="#141d27";c.beginPath();c.roundRect(39,78,96,139,28);c.fill();
    c.fillStyle="#0a1018";c.fillRect(71,89,32,116);
    c.fillStyle="#17212c";c.fillRect(152,110,114,71);
    c.fillStyle=disabled ? "#b2bfd0":on ? "#76ffc1":"#d6deea";
    c.font="bold 50px monospace";
    c.fillText(disabled ? "–":on ? "ON":"OFF",209,164);
    for(const x of [23,265]){
      c.fillStyle="#202b38";c.beginPath();c.arc(x,23,7,0,2*Math.PI);c.fill();
      c.fillStyle="#8693a4";c.fillRect(x-5,22,10,2);
    }
    c.restore();
  }
}

// Bake a soft overhead reflection into the hardware, so the chrome is
// readable in the dark without adding a light to the entire city.
export function hardware(b:ReturnType<typeof model>){
  const g=b.finish(),color=g.getAttribute("color"),n=g.getAttribute("normal");
  for(let i=0;i<n.count;i++){
    const gain=.23+.5*Math.max(0,n.getZ(i))+.8*Math.max(0,n.getY(i)-n.getX(i)*.33);
    color.setXYZ(i,color.getX(i)*gain,color.getY(i)*gain,color.getZ(i)*gain);
  }
  return g;
}

export function lightBoard(root:T.Group){
  const panel=overheadPlate(root,-15.582,"exterior lights");
  const map=canvasMap(1440,480,()=>{});
  const ctx=map.image.getContext("2d")!;
  const plate=new T.MeshBasicMaterial({map,toneMapped:false});
  finish(panel,new T.PlaneGeometry(width,height),plate,"Engraved lighting panel");
  const mat=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  const sockets=model(),toggle=model();
  const drum=(r:number,h:number,n:number)=>new T.CylinderGeometry(r,r,h,n).rotateX(Math.PI/2);
  toggle.addOwned(drum(.006,.024,12),steel,[0,0,.012]);
  toggle.addOwned(drum(.011,.017,16),"#efeadc",[0,0,.026]);
  toggle.addOwned(drum(.010,.003,16),"#fffcec",[0,0,.036]);
  const handles=new T.InstancedMesh(hardware(toggle),mat,circuits.length);
  handles.name="Exterior light switches";
  handles.boundingSphere=new T.Sphere(new T.Vector3(),.37);
  panel.add(handles);
  const bases=circuits.map((_,i)=>{
    const x=width*((i%5+87/288)/5-.5);
    const y=height*((i<5 ? .5:0)-147/480);
    sockets.addOwned(drum(.021,.003,18),"#111d27",[x,y,.002]);
    sockets.addOwned(drum(.018,.006,6),silver,[x,y,.006]);
    sockets.addOwned(drum(.012,.005,14),"#29313c",[x,y,.01]);
    sockets.addOwned(new T.TorusGeometry(.012,.002,6,16),steel,[x,y,.013]);
    return new T.Vector3(x,y,.013);
  });
  // Fasteners and recessed ventilation slots on either side of the plate.
  for(const side of [-1,1]){
    sockets.box("#303b48",[side*.417,0,-.003],.184,.214,.006);
    for(const dx of [-.068,.068])for(const y of [-.083,.083])
      sockets.addOwned(drum(.007,.004,12),steel,[side*.417+dx,y,.002]);
    for(let j=-4;j<=4;j++)sockets.box("#111a23",[side*.417,j*.015,.002],.128,.006,.005);
  }
  finish(panel,hardware(sockets),mat,"Switch collars");
  const matrix=new T.Matrix4();
  let prior=-1;
  function update(s:Jet){
    const values=lightSwitches(s);
    let on=0,held=0,locked=0;
    for(let i=0;i<circuits.length;i++){
      const key=circuits[i][0];
      if(values[key])on|=1<<i;
      if(key in s.lights)held|=1<<i;
      if(inhibited(s,key))locked|=1<<i;
    }
    const code=on|(held<<10)|(locked<<20);
    if(code===prior)return;
    prior=code;
    face(ctx,on,held,locked);
    map.needsUpdate=true;
    for(const [i,base] of bases.entries()){
      matrix.makeRotationX(on&(1<<i) ? .55:-.55);
      handles.setMatrixAt(i,matrix.setPosition(base));
    }
    handles.instanceMatrix.needsUpdate=true;
  }
  return {panel,update};
}
