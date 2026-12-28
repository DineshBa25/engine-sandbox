import {displayKeys,displayGain} from "./dimmers";
import {spoilerMix,speedBrakeCaution} from "./spoilerMix";
import * as T from "three";
import {canvasMap} from "../geometry";
import {feet,degrees} from "../flight";
import {finish,type V} from "./shape";
import type {Jet} from "./flight";
import {mapRange} from "./ranges";
import {navigation} from "./navigation";
import {attitude} from "./primary";
import {ink,white,amber,green,dial,line,label,type Brush} from "./glass";
import {hangarReadout} from "./hangarReadout";

const heading=(s:Jet)=>(Math.round(s.heading*degrees)%360+360)%360;
function instruments(c:Brush,s:Jet){
  for(const [j,e] of s.engines.entries()){
    for(const [i,value,max] of [[0,e.n1,104],[1,e.egt,950]]){
      const x=61+j*133,y=i*103+48,a=3.9+4.628*value/max;
      dial(c,x,y,35,3.9,8.53,"#506678",6);
      dial(c,x,y,35,3.9,a,white,4);
      dial(c,x,y,38,8.13,8.55,"#ef5d47",4);
      line(c,x,y,x+31*Math.cos(a),y+31*Math.sin(a),green,2);
      c.fillStyle=ink;c.fillRect(x-17,y-11,54,23);
      label(c,i ? value.toFixed(0):value.toFixed(1),x+10,y+6,16);
    }
    label(c,e.n2.toFixed(1),60+j*133,208,18);
    label(c,e.flow.toFixed(0),60+j*133,236,16);
  }
  for(const [i,text] of ["N1","EGT","N2","KG/H"].entries())label(c,text,128,[52,151,208,236][i],16,green);
}

// One shared atlas. The lower centre display sits below the engine readout.
export const screenLocations:[number,number][]=[
  [0,.668],[0,.373],[0,0],[0,-.373],[0,-.668],[-.287,0]
];

function systems(c:Brush,s:Jet){
  label(c,"FLIGHT CONTROLS",128,22,17,white);
  for(const [i,name] of ["AIL","ELEV","RUD","TRIM"].entries()){
    const v=[s.aileron,s.elevator,s.rudder,s.trim/10][i];
    const y=43+i*22;
    label(c,name,38,y+5,14);
    line(c,79,y,226,y,"#708595",2);
    line(c,152,y-5,152,y+5,white,2);
    const x=152+70*Math.max(-1,Math.min(1,v));
    line(c,x,y-7,x,y+7,green,5);
  }
  // Pilot's view, looking forward. The two outside panels of each
  // bank are ground spoilers. Roll alone only moves the inner four.
  const {left,right,ground}=spoilerMix(s);
  const caution=speedBrakeCaution(s);
  for(const [i,flight] of [left,right].entries()){
    const edge=8+i*154;
    for(let j=0;j<6;j++){
      const x=edge+16*j,travel=j===0 || j===5 ? ground:flight;
      c.fillStyle="#23323e";c.fillRect(x,128,13,36);
      const h=Math.round(travel*34);
      c.fillStyle=caution ? amber:green;
      c.fillRect(x,162-h,13,h+2);
    }
  }
  label(c,"SPLR",128,151,16,caution ? amber:white);
  const gear=flightReadouts(s)[0];
  label(c,"FLAP "+s.flapAngle.toFixed(1),62,191,17,green);
  label(c,"GEAR "+gear,189,191,17,s.gear===1 ? green:amber);
  label(c,"FUEL "+Math.round(s.fuel)+" KG",128,215,17);
  if(caution)label(c,"SPEEDBRAKES EXTENDED",128,241,17,amber);
  else if(s.speedBrakeMode==="armed")label(c,"SPEED BRAKE ARMED",128,241,17,green);
}

const glassX=.028,glassWidth=.244,glassHeight=.239;
export function hitGlass(board:T.Group,ray:T.Ray){
  const local=ray.clone().applyMatrix4(board.matrixWorld.clone().invert());
  if(local.direction.x>=0 || local.origin.x<=glassX)return;
  const {y,z}=local.at((glassX-local.origin.x)/local.direction.x,new T.Vector3());
  const seat=z>0 ? 0:1;
  for(const primary of [false,true]){
    const [cy,cz]=screenLocations[primary ? seat ? 4:0:seat ? 3:1];
    const across=(cz-z)/glassWidth;
    if(Math.abs(y-cy)<glassHeight/2 && Math.abs(across)<.5)return {seat,across,primary} as const;
  }
}

export function panelScreens(root:T.Group){
  const display=hangarReadout();
  let ctx!:Brush,last=-1,lastFuel=-1,lastFlap=-1,lastSpoilers=-1;
  let lastMode:Jet["speedBrakeMode"]|undefined;
  const draws=[attitude,navigation,instruments,systems];
  const size=4*256;
  const texture=canvasMap(size,256,c=>ctx=c);
  const material=new T.MeshBasicMaterial({map:texture,toneMapped:false,vertexColors:true});
  // Reuse the captain's instrument textures until the two pilots
  // select different ranges or flight directors. Omit a shared face
  // whenever the right seat has its own texture.
  const positions:number[]=[],uv:number[]=[],indices:number[]=[];
  function face(y:number,z:number,w:number,h:number,tile:number){
    const k=positions.length/3;
    for(const row of [1,-1])for(const col of [0,1]){
      positions.push(glassX,y+row*h/2,z+(.5-col)*w);
      uv.push((tile+col)/4,(row+1)/2);
    }
    indices.push(k,k+2,k+1,k+2,k+3,k+1);
  }
  const order=[0,1,2,5,4,3];
  for(const i of order){
    const [y,z]=screenLocations[i];
    face(y,z,glassWidth,glassHeight,[0,1,2,1,0,3][i]);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);
  // Apply gain to the installed glass independently of its atlas tile.
  // The two sides can share pixels and still have different brightness.
  const colors=new T.Float32BufferAttribute(new Float32Array(positions.length),3);
  geometry.setAttribute("color",colors);
  finish(root,geometry,material,"Flight display");
  function separate(primary:boolean){
    let pen!:Brush;
    const map=canvasMap(256,256,c=>pen=c);
    const [y,z]=screenLocations[primary ? 4:3];
    const face=new T.PlaneGeometry(glassWidth,glassHeight).rotateY(Math.PI/2).translate(glassX,y,z);
    const mesh=finish(root,face,new T.MeshBasicMaterial({map,toneMapped:false}),primary ? "First officer primary display":"First officer navigation display");
    mesh.castShadow=mesh.receiveShadow=false;
    return {mesh,pen,map};
  }
  let other:ReturnType<typeof separate>|undefined,right:ReturnType<typeof separate>|undefined;
  let previous=0,opposite=0,switches=-1;
  return (s:Jet,night:number)=>{
    for(let i=0;i<order.length;i++){
      const value=displayGain(s.dimmers[displayKeys[order[i]]],night);
      if(Math.abs(colors.getX(i*4)-value)<.0001)continue;
      for(let j=0;j<4;j++)colors.setXYZ(i*4+j,value,value,value);
      colors.needsUpdate=true;
    }
    const captain=mapRange(s,0),officer=mapRange(s,1);
    const selection=Number(s.fd.on[0])+2*Number(s.fd.on[1]);
    const moved=previous!==captain || opposite!==officer || switches!==selection;
    if(moved){
      previous=captain;opposite=officer;
      switches=selection;
      const split=captain!==officer,dual=s.fd.on[0]!==s.fd.on[1];
      // The right PFD and map occupy the last two quads. If only the map
      // stays shared, draw its six indices in place of the right PFD.
      const index=geometry.getIndex()!,end=indices.length;
      for(let i=end-12;i<end-6;i++)index.setX(i,indices[dual ? i+6:i]);
      index.needsUpdate=true;
      geometry.setDrawRange(0,end-6*(Number(split)+Number(dual)));
      if(split)other??=separate(false);
      if(dual)right??=separate(true);
      if(other)other.mesh.visible=split;
      if(right)right.mesh.visible=dual;
    }
    // Both extra quads are last in draw order. Update their brightness
    // even if the clock stopped or only a dimmer changed.
    if(right)right.mesh.material.color.setScalar(colors.getX(16));
    if(other)other.mesh.material.color.setScalar(colors.getX(20));
    if(!moved && Math.abs(s.elapsed-last)<.068)return;
    last=s.elapsed;
    if(!display.changed(s) && !moved && lastFuel===Math.round(s.fuel) && lastFlap===s.flapAngle &&
      lastSpoilers===s.spoilers && lastMode===s.speedBrakeMode)return;
    if(right?.mesh.visible){
      right.pen.fillStyle=ink;right.pen.fillRect(0,0,256,256);
      attitude(right.pen,s,1);
      right.map.needsUpdate=true;
    }
    if(other?.mesh.visible){
      other.pen.fillStyle=ink;other.pen.fillRect(0,0,256,256);
      navigation(other.pen,s,officer);
      other.map.needsUpdate=true;
    }
    lastMode=s.speedBrakeMode;
    lastFlap=s.flapAngle;
    lastSpoilers=s.spoilers;
    lastFuel=Math.round(s.fuel);
    ctx.fillStyle=ink;ctx.fillRect(0,0,size,256);
    for(const [i,draw] of draws.entries()){
      ctx.save();ctx.translate(256*i,0);ctx.beginPath();ctx.rect(0,0,256,256);ctx.clip();
      draw(ctx,s);ctx.restore();
    }
    texture.needsUpdate=true;
  };
}

export function flightReadouts(s:Jet){
  const speed=Math.round(s.ias),alt=Math.round(s.height*feet);
  const vertical=Math.round(s.climb*feet*6)*10;
  return [s.gear===1 ? "DOWN":s.gear===0 ? "UP":"TRANS",s.auto ? "AUTO":"MAN",
    String(speed),String(heading(s)).padStart(3,"0"),String(alt),String(vertical),
    s.auto ? "CMD":"OFF",String(Math.round(s.flapAngle))];
}

export function overheadPanel(root:T.Group,at:V,w:number,h:number,labels:string[]){
  const width=1024/labels.length;
  const map=canvasMap(1024,256,c=>{
    c.fillStyle="#414a56";c.fillRect(0,0,1024,256);
    labels.forEach((name,i)=>{
      const x=i*width;
      c.strokeStyle="#bbc2bb";c.lineWidth=3;c.strokeRect(x+5,8,width-10,240);
      label(c,name,x+width/2,42,22);
      label(c,"OFF     ON",x+width/2,95,21);
      for(const s of [-1,1]){
        c.fillStyle="#252c32";c.fillRect(x+width/2+s*34-17,135,34,69);
        c.fillStyle=s>0 ? green:amber;c.fillRect(x+width/2+s*34-10,146,20,13);
      }
    });
  });
  const m=finish(root,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));
  m.position.set(...at);
  m.rotation.set(Math.PI/2,Math.PI/2,0,"YXZ");
}
