import * as T from "three";
import {canvasMap} from "../geometry";
import {feet,degrees} from "../flight";
import {finish,type V} from "./shape";
import {detents,leadingTarget,type Jet} from "./flight";
import {hangarReadout} from "./hangarReadout";

const ink="#080e18",white="#e3f6fd",green="#63f7b1",amber="#ffbc5a",rose="#ea7bec";
type Brush=CanvasRenderingContext2D;
function label(c:Brush,s:string,x:number,y:number,size=14,colour=white){
  c.fillStyle=colour;c.font="bold "+size+"px monospace";c.textAlign="center";c.fillText(s,x,y);
}
function line(c:Brush,x:number,y:number,u:number,v:number,colour=white,w=2){
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=colour;c.lineWidth=w;c.stroke();
}
function dial(c:Brush,x:number,y:number,r:number,start:number,end:number,color:string,w:number){
  c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.arc(x,y,r,start,end);c.stroke();
}
const heading=(s:Jet)=>(Math.round(s.heading*degrees)%360+360)%360;
function attitude(c:Brush,s:Jet){
  c.save();
  c.translate(128,118);
  c.beginPath();c.rect(-71,-83,142,169);c.clip();
  c.save();c.rotate(-s.bank);c.translate(0,s.pitch*degrees*3.2);
  c.fillStyle="#3787d1";c.fillRect(-400,-550,800,550);
  c.fillStyle="#91543b";c.fillRect(-400,0,800,550);
  for(let i=-40;i<=40;i+=5){
    const w=i===0 ? 235:i%10===0 ? 24:11;
    const y=-3.2*i;
    line(c,-w,y,w,y,white,1.3);
    if(i && i%10===0)label(c,String(Math.abs(i)),36,y+4,11);
  }
  c.restore();
  for(const d of [-1,1]){
    line(c,22*d,0,53*d,0,ink,7);
    line(c,22*d,0,53*d,0,white,3);
    line(c,22*d,1,22*d,9,white,3);
  }
  line(c,-4,0,4,0,"#effe57",6);
  dial(c,0,0,73,3.98,5.43,white,2);
  line(c,0,-73,0,-63,white,6);c.restore();
  const ft=s.height*feet;
  for(const [x,v,d] of [[28,s.ias,10],[226,ft,100]]){
    c.fillStyle="#344856";c.fillRect(x-23,34,46,174);
    for(let j=Math.floor(v/d)-3;j<Math.floor(v/d)+5;j++){
      const u=118+26*(v/d-j);
      if(u>42 && u<205 && j>=0)label(c,String(j*d),x,u+4,12);
    }
    c.fillStyle=ink;c.fillRect(x-25,104,51,27);
    label(c,String(Math.round(v)),x,124,v<1000 ? 19:15,white);
  }
  label(c,s.auto ? "LNAV   CMD   VNAV":"   FD    MANUAL   ",128,18,16,green);
  label(c,s.stalled ? "STALL":s.overspeed ? "OVERSPEED":String(heading(s)).padStart(3,"0")+" MAG",128,229,17,s.warning || s.overspeed ? amber:white);
  label(c,"KT",28,229,14,green);label(c,"FT",226,229,14,green);
  label(c,"V/S  "+Math.round(s.climb*feet*6)*10,128,249,13);
}

function nav(c:Brush,s:Jet){
  c.save();c.translate(128,178);
  for(const r of [47,91,135])dial(c,0,0,r,Math.PI,2*Math.PI,"#64707c",1);
  c.save();c.rotate(-s.heading);
  for(let j=0;j<72;j++){
    line(c,0,-134,0,j%6 ? -129:-123,white,1.1);
    if(j%6===0)label(c,String(j*5),0,-106,11);
    c.rotate(Math.PI/36);
  }
  // Map projectors use -X as north and -Z as east.
  c.translate(s.z*.022,-s.x*.022);
  c.strokeStyle=green;c.lineWidth=2;c.strokeRect(4.7,-60,27,76);
  line(c,0,-34,0,1,white,4);
  c.beginPath();c.moveTo(0,0);c.lineTo(0,-48);
  c.bezierCurveTo(0,-89,50,-89,50,-48);c.lineTo(50,74);
  c.bezierCurveTo(50,110,0,110,0,74);c.lineTo(0,0);
  c.strokeStyle=rose;c.lineWidth=2.5;c.stroke();
  c.restore();
  line(c,-10,3,10,3);line(c,0,-11,0,15);line(c,-4,14,4,14);
  c.restore();
  label(c,"TRK   "+String(heading(s)).padStart(3,"0")+" M",128,20,16,green);
  label(c,"P. ALDER   /   RW 36",128,235,15,rose);
}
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
  label(c,"FLIGHT CONTROLS",128,25,17,white);
  for(const [i,name] of ["AIL","ELEV","RUD","TRIM"].entries()){
    const v=[s.aileron,s.elevator,s.rudder,s.trim/10][i];
    const y=55+i*27;
    label(c,name,38,y+5,14);
    line(c,79,y,226,y,"#708595",2);
    line(c,152,y-5,152,y+5,white,2);
    const x=152+70*Math.max(-1,Math.min(1,v));
    line(c,x,y-7,x,y+7,green,5);
  }
  label(c,"FLAPS   "+s.flapAngle.toFixed(1),74,175,16,green);
  label(c,"SPLR "+Math.round(100*s.spoilers)+"%",192,175,15);
  label(c,s.gear===1 ? "GEAR DOWN":s.gear===0 ? "GEAR UP":"GEAR TRANSIT",128,205,15,s.gear===1 ? green:amber);
  label(c,"FUEL   "+Math.round(s.fuel)+" KG",128,234,17,white);
}

// Space the detents around the dial and interpolate between them using
// measured trailing-edge travel. The flap selector can move ahead of it.
export function flapNeedle(deg:number){
  const index=detents.findIndex(v=>v>=deg);
  if(index<0)return detents.length-1;
  if(index===0)return 0;
  const start=detents[index-1];
  return index-1+(deg-start)/(detents[index]-start);
}

export function leadingLight(s:Jet){
  if(s.leading!==leadingTarget(s.flapAngle))return "TRANSIT";
  return s.leading===0 ? "OFF":"EXT";
}

// The narrow panel sits between the engine display and the right ND.
function highLift(c:Brush,s:Jet){
  const bearing=(index:number)=>-Math.PI*.78+index*Math.PI*.195;
  const mark=(a:number,r:number)=>[48+Math.cos(a)*r,47+Math.sin(a)*r];
  dial(c,48,47,44,0,Math.PI*2,"#69727d",3);
  for(const [i,angle] of detents.entries()){
    const a=bearing(i);
    const [x,y]=mark(a,34),[u,v]=mark(a,24),[m,n]=mark(a,28);
    line(c,u,v,m,n,white,1.5);
    label(c,angle ? String(angle):"UP",x,y+3,10);
  }
  label(c,"FLAPS",48,81,10);
  const [x,y]=mark(bearing(flapNeedle(s.flapAngle)),23);
  line(c,48,47,x,y,white,3);
  dial(c,48,47,3,0,Math.PI*2,white,2);
  const state=leadingLight(s);
  const lamp=(text:string,x:number,y:number,w:number,colour:string)=>{
    c.fillStyle="#202933";c.fillRect(x-w/2,y-10,w,21);
    label(c,text,x,y+4,11,colour);
  };
  const off="#59616c";
  lamp("LE TRANSIT",48,107,90,state==="TRANSIT" ? amber:off);
  lamp("LE FLAPS EXT",48,131,90,state==="EXT" ? green:off);
  const gear=s.gear===1 ? green:s.gear===0 ? off:"#ff725c";
  label(c,"LANDING GEAR",48,165,11);
  lamp("NOSE",48,185,44,gear);
  lamp("LEFT",24,210,43,gear);
  lamp("RIGHT",72,210,43,gear);
  label(c,"UP",48,247,11);
}

export function panelScreens(root:T.Group){
  const display=hangarReadout();
  let ctx!:Brush,last=-1,lastFuel=-1,lastFlap=-1,lastLeading=-1,lastSpoilers=-1;
  const draws=[attitude,nav,instruments,systems,highLift];
  const size=4*256+96;
  const texture=canvasMap(size,256,c=>ctx=c);
  const material=new T.MeshBasicMaterial({map:texture,toneMapped:false});
  // Both pilots share the same PFD and ND. The adjacent flap and gear
  // indications occupy the final 96 pixels of this same draw and upload.
  const positions:number[]=[],uv:number[]=[],indices:number[]=[];
  function face(y:number,z:number,w:number,h:number,tile:number,pixels:number){
    const k=positions.length/3;
    for(const row of [1,-1])for(const col of [0,1]){
      positions.push(.028,y+row*h/2,z+(.5-col)*w);
      uv.push((tile*256+col*pixels)/size,(row+1)/2);
    }
    indices.push(k,k+2,k+1,k+2,k+3,k+1);
  }
  for(const [i,[y,z]] of screenLocations.entries()){
    face(y,z,.244,.239,[0,1,2,1,0,3][i],256);
  }
  face(.021,-.1865,.078,.208,4,96);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);
  finish(root,geometry,material,"Flight display");
  return (s:Jet)=>{
    if(Math.abs(s.elapsed-last)<.068)return;
    last=s.elapsed;
    if(!display.changed(s) && lastFuel===Math.round(s.fuel) && lastFlap===s.flapAngle &&
      lastLeading===s.leading && lastSpoilers===s.spoilers)return;
    lastFlap=s.flapAngle;
    lastLeading=s.leading;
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

export function placard(root:T.Group,at:V,w:number,h:number,labels:string[],overhead=false){
  let ctx!:Brush,last=-1;
  const width=1024/labels.length;
  const previous:string[]=[];
  const map=canvasMap(1024,256,c=>{
    ctx=c;
    c.fillStyle="#414a56";c.fillRect(0,0,1024,256);
    labels.forEach((name,i)=>{
      const x=i*width;
      c.strokeStyle="#bbc2bb";c.lineWidth=3;c.strokeRect(x+5,8,width-10,240);
      label(c,name,x+width/2,42,overhead ? 22:26);
      if(overhead)label(c,"OFF     ON",x+width/2,95,21);
      for(const s of [-1,1]){
        c.fillStyle="#252c32";c.fillRect(x+width/2+s*34-17,135,34,69);
        c.fillStyle=s>0 ? green:amber;c.fillRect(x+width/2+s*34-10,146,20,13);
      }
    });
  });
  const m=finish(root,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));
  m.position.set(...at);
  if(overhead)m.rotation.set(Math.PI/2,Math.PI/2,0,"YXZ");
  else m.rotation.y=Math.PI/2;
  return (s:Jet)=>{
    if(Math.abs(s.elapsed-last)<.1)return;
    last=s.elapsed;
    flightReadouts(s).forEach((value,i)=>{
      if(previous[i]===value)return;
      previous[i]=value;
      ctx.fillStyle=ink;ctx.fillRect(i*width+8,53,width-16,69);
      label(ctx,value,(i+.5)*width,102,value.length>4 ? 28:34,amber);
      map.needsUpdate=true;
    });
  };
}
