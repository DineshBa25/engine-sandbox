import * as T from "three";
import {model} from "../../city/harbor/model";
import {soft} from "../../city/highlands/interiors/decor";
import {canvasMap,loft} from "../geometry";
import {feet} from "../flight";
import {direction,navigationData} from "./navigation";
import {dispatchFuel,type Jet} from "./flight";
import {angle,computerPoint,seatZ} from "./computerLens";
import type {Computer} from "./dispatch";
import {forecast,routePosition,type Position} from "./progress";
import {drawRoute} from "./routePage";
import {finish,place,steel,type V} from "./shape";

type Brush=CanvasRenderingContext2D;
const black="#101821",panel="#404d5a",ink="#f7e7bc";

// When the keyboard is stowed, keep the captain on live navigation
// and the first officer on performance for a quick check in the cockpit.
export function flightPages(s:Jet){
  const {range,bearing,gannet,gs}=navigationData(s);
  const [a,b]=s.engines;
  const mode=s.failed ? "STOPPED":s.start==="hangar" ? "HANGAR":s.auto ? s.leg.toUpperCase():"MANUAL";
  return [
    ["NAV STATUS",mode,gannet ? "GANNET 09L":"PORT ALDER 36",direction(s.heading),
      bearing,range.toFixed(2)+" NM",gs+" KT"],
    ["PROGRESS",Math.round(s.fuel)+" KG",Math.max(0,Math.round(dispatchFuel-s.fuel))+" KG",
      Math.round(a.flow+b.flow)+" KG/H",Math.round(s.height*feet)+" FT",
      Math.round(s.ias)+" KT",a.n1.toFixed(1)+" / "+b.n1.toFixed(1)]
  ];
}
const fields=[
  ["FLIGHT","RUNWAY","HEADING","BRG TO THR","RANGE TO THR","GND SPEED"],
  ["FUEL","FUEL USED","FUEL FLOW","ABOVE FIELD","IAS","N1 L / R"]
];

function page(c:Brush,side:number,lines:string[],screen:number){
  const x=screen*256;
  c.textAlign="center";
  c.fillStyle="#080f17";c.fillRect(x,0,256,224);
  c.fillStyle="#f1f8ff";c.font="bold 16px monospace";c.fillText(lines[0],x+128,20);
  for(let j=0;j<6;j++){
    const y=44+31*j;
    c.fillStyle="#96cfeb";c.font="bold 12px monospace";c.textAlign="left";
    c.fillText(fields[side][j],x+8,y);
    c.fillStyle=side===0 && j===0 ? "#ff91e4":"#ebf7f7";
    c.font="bold 16px monospace";c.textAlign="right";c.fillText(lines[j+1],x+248,y+7);
  }
}

function clock(seconds:number){
  const t=Math.round(seconds);
  const two=(value:number)=>String(Math.floor(value)%60).padStart(2,"0");
  return t>=3600 ? Math.floor(t/3600)+":"+two(t/60)+":"+two(t):two(t/60)+":"+two(t);
}

function drawProgress(c:Brush,screen:number,s:Jet,p:Position){
  const legs=forecast(s,p),dest=legs[legs.length-1];
  const cyan="#96cfeb",white="#ebf7f7",magenta="#ff91e4";
  c.save();c.translate(screen*256,0);
  c.fillStyle="#080f17";c.fillRect(0,0,256,224);
  function text(label:string,x:number,y:number,color=white,size=16){
    c.textAlign=x===128 ? "center":x===7 ? "left":"right";
    c.fillStyle=color;c.font="bold "+size+"px monospace";c.fillText(label,x,y);
  }
  function row(f:typeof dest,y:number,active:boolean){
    const ink=active ? magenta:white;
    text(f.name,7,y,ink);
    text(f.nm.toFixed(1),114,y,ink);
    text(f.seconds===undefined ? "--:--":clock(f.seconds),186,y,ink);
    text(f.fuel===undefined ? "----":String(Math.round(f.fuel)),249,y,f.fuel===0 ? "#ffc670":ink);
  }
  text("PROGRESS",128,20);text("1/2",249,19,cyan,13);
  const from=p.index ? p.fixes[p.index-1].name:s.returning ? "RW27R":"RW36";
  text("FROM "+from,7,45,white,15);text("FOB "+Math.round(s.fuel)+" KG",249,45,white,15);
  text("TO",7,68,cyan,13);text("DTG NM",114,68,cyan,13);text("ETE",186,68,cyan,13);text("KG",249,68,cyan,13);
  if(legs.length>1)row(legs[0],88,true);
  else text("FINAL LEG",7,88,magenta);
  if(legs.length>2)row(legs[1],116,false);
  else {
    const {gs,track}=navigationData(s);
    text("GS "+gs+" KT",7,116,white,14);text("TRK "+direction(track)+"°",249,116,white,14);
  }
  c.fillStyle="#587387";c.fillRect(8,129,240,1);
  text(s.returning ? "PORT ALDER":"GANNET BAY",7,150,cyan,14);
  text("ETA "+(dest.seconds===undefined ? "--:--":clock(s.elapsed+dest.seconds)),249,150,cyan,14);
  row(dest,174,legs.length===1);
  text("<LEGS",7,210,cyan);text("ENGINES>",249,210,cyan);
  c.restore();
}

// Local u runs from the instrument panel towards the pilots. Both
// keyboards share one set of legends. The LCD regions update separately.
export function flightComputers(parent:T.Group){
  const root=place(parent,[0,0,0],"Flight computers");
  const b=model();
  const vertices:number[]=[],uv:number[]=[],indices:number[]=[];
  let ctx!:Brush;
  const map=canvasMap(512,448,c=>{
    ctx=c;c.fillStyle=black;c.fillRect(0,224,512,224);
  });
  for(const side of [1,-1]){
    const z=seatZ*side;
    const at=(u:number,h:number,v:number):V=>computerPoint(u,h,z+v);
    const box=(colour:string,u:number,h:number,v:number,l:number,t:number,w:number)=>{
      b.addOwned(new T.BoxGeometry(l,t,w).rotateZ(-angle),colour,at(u,h,v));
    };
    const tile=(u:number,v:number,h:number,w:number,l:number,x:number,y:number,a:number,d:number)=>{
      const k=vertices.length/3;
      for(const i of [0,1])for(const j of [0,1]){
        vertices.push(...at(u+(i-.5)*l,h,v+(.5-j)*w));
        uv.push((x+j*a)/512,1-(y+i*d)/448);
      }
      indices.push(k,k+2,k+1,k+2,k+3,k+1);
    };
    const end=.345;
    const supports=[-.108,.108].map(v=>{
      const a=at(0,-.009,v),t=at(end,-.009,v);
      const c:V=[t[0],3.17,t[2]],d:V=[a[0],3.17,a[2]];
      b.faces(panel,[a,t,c,c,d,a]);
      return [a,t,c,d,a];
    });
    b.addOwned(loft(supports),panel,[0,0,0]);
    soft(b,panel,at(end/2,-.006,0),end,.016,.214,.006,0,0,-angle);
    box("#1a242f",.078,.004,0,.146,.009,.163);
    box(black,.078,.005,0,.138,.01,.156);
    tile(.078,0,.0107,.15,.131,side>0 ? 0:256,0,256,224);
    for(const d of [-1,1]){
      for(const u of [.011,.333]){
        b.addOwned(new T.CylinderGeometry(.003,.003,.003,8).rotateZ(-angle),steel,at(u,.003,d*.098));
      }
      for(let j=0;j<6;j++){
        const u=.042+j*.018;
        box("#263442",u,.003,d*.093,.014,.003,.024);
        box(black,u,.005,d*.093,.011,.007,.022);
        box(steel,u,.0088,d*.093,.0015,.001,.01);
      }
    }
    // Both keyboards share the legends in the lower half of the LCD
    // atlas. Shade the recessed function keys independently of the labels.
    const legend=(name:string,u:number,v:number,x:number,y:number,size:number,w:number,l:number)=>{
      const width=y>=320 ? 32:80;
      if(side>0){
        if(width===80){
          const shade=ctx.createLinearGradient(x,y,x,y+32);
          shade.addColorStop(0,"#37434f");shade.addColorStop(.13,"#1e2935");
          shade.addColorStop(1,"#0c131c");
          ctx.fillStyle=shade;ctx.fillRect(x,y,width,32);
        }
        ctx.fillStyle=ink;ctx.textAlign="center";ctx.font="bold "+size+"px sans-serif";
        ctx.fillText(name,x+width/2,y+16+size*.34);
      }
      tile(u,v,.0108,w,l,x+1,y+1,width-2,30);
    };
    const fn=["INIT REF","RTE","CLB","CRZ","DES","MENU","LEGS","DEP ARR","HOLD","PROG",
      "N1 LIM","FIX","PREV","NEXT","EXEC"];
    fn.forEach((name,i)=>{
      const j=i<10 ? i%5:i===14 ? 5:i%2;
      const k=i<10 ? Math.floor(i/5):i===14 ? 1:2+Math.floor((i-10)/2);
      const u=.163+.021*k,v=.08-.032*j;
      box("#28323d",u+.001,.003,v,.019,.004,.031);
      box(black,u,.006,v,.017,.008,.029);
      legend(name,u,v,i%6*80,224+32*Math.floor(i/6),name.length>5 ? 13:16,.028,.015);
    });
    box(black,.163,.004,-.08,.010,.005,.025);
    tile(.163,-.08,.007,.021,.006,side>0 ? 330:413,298,44,10);
    const chars=[..."123456789.0-ABCDEFGHIJKLMNOPQRSTUVWXYZ","SP","DEL","/","CLR"];
    chars.forEach((name,i)=>{
      const num=i<12;
      const u=num ? .255+.021*Math.floor(i/3):.205+.022*Math.floor((i-12)/5);
      const v=num ? .086-.021*(i%3):.019-.026*((i-12)%5);
      if(num)b.addOwned(new T.CylinderGeometry(.009,.009,.008,10).rotateZ(-angle),black,at(u,.006,v));
      else box(black,u,.006,v,.018,.008,.021);
      legend(name,u,v,(i%16)*32,320+Math.floor(i/16)*32,name.length>1 ? 12:20,num ? .012:.017,num ? .012:.016);
    });
  }
  const g=new T.BufferGeometry();
  g.setAttribute("position",new T.Float32BufferAttribute(vertices,3));
  g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);
  // Bake relief into this batch so the isolated key panel does not
  // need city lights or a second shadow pass when the dialog is open.
  const hardware=b.finish(),color=hardware.attributes.color,normal=hardware.attributes.normal;
  for(let i=0;i<normal.count;i++){
    const shade=.36+.73*Math.max(0,normal.getY(i))+.47*Math.max(0,normal.getZ(i));
    color.setXYZ(i,color.getX(i)*shade,color.getY(i)*shade,color.getZ(i)*shade);
  }
  finish(root,hardware,new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}),"CDU keys and surrounds");
  finish(root,g,new T.MeshBasicMaterial({map,toneMapped:false,side:T.DoubleSide}),"Flight management displays");
  let last=-1,flight:Jet|undefined;
  const previous=["",""];
  let inspecting=false;
  function update(s:Jet,computer?:Computer){
    if(!computer && !inspecting && s===flight && s.elapsed>=last && s.elapsed-last<.5)return;
    last=s.elapsed;
    flight=s;
    inspecting=!!computer;
    let dirty=false;
    const normal=flightPages(s),position=routePosition(s);
    for(const i of [0,1]){
      const focus=computer?.seat===i ? computer:undefined;
      const side=focus ? focus.page==="NAV" ? 0:1:i;
      const lines=normal[side],route=focus?.page==="RTE" || focus?.page==="LEGS";
      const progress=position && side===1 && !focus?.engines;
      const key=progress ? "route|"+last:lines.join("|");
      if(!focus && key===previous[i])continue;
      previous[i]=focus ? "":key;
      ctx.fillStyle=focus?.armed ? "#fffde3":"#33404b";
      ctx.fillRect(i ? 410:327,296,49,14);
      if(route)drawRoute(ctx,s,focus);
      else if(progress)drawProgress(ctx,i,s,position);
      else {
        page(ctx,side,position && side===1 ? ["ENGINES   2/2",...lines.slice(1)]:lines,i);
      }
      dirty=true;
    }
    if(dirty)map.needsUpdate=true;
  }
  return {root,update};
}
