import * as T from "three";
import type {model} from "../../city/harbor/model";
import {soft} from "../../city/highlands/interiors/decor";
import {canvasMap,loft} from "../geometry";
import {degrees,feet,knots,strip} from "../flight";
import {dispatchFuel,type Jet} from "./flight";
import {finish,steel,type V} from "./shape";

type Builder=ReturnType<typeof model>;
type Brush=CanvasRenderingContext2D;
const black="#101821",panel="#404d5a",ink="#f7e7bc";
const direction=(a:number)=>String((Math.round(a*degrees)%360+360)%360).padStart(3,"0");

// The local circuit has no FMC flight plan. Give the captain a live
// runway reference and the first officer a performance summary.
export function flightPages(s:Jet){
  const north=s.x-strip.start,east=s.z;
  const nm=Math.hypot(north,east)/1852;
  const horizontal=Math.sqrt(Math.max(0,s.speed*s.speed-s.climb*s.climb));
  const track=s.heading-s.slip;
  const ground=Math.hypot(horizontal*Math.cos(track),horizontal*Math.sin(track)-s.windZ);
  const [a,b]=s.engines;
  const mode=s.failed ? "STOPPED":s.start==="hangar" ? "HANGAR":s.auto ? s.leg.toUpperCase():"MANUAL";
  return [
    ["NAV STATUS",mode,"PORT ALDER 36",direction(s.heading),
      nm<.001 ? "---":direction(Math.atan2(east,north)),nm.toFixed(2)+" NM",Math.round(ground*knots)+" KT"],
    ["PROGRESS",Math.round(s.fuel)+" KG",Math.max(0,Math.round(dispatchFuel-s.fuel))+" KG",
      Math.round(a.flow+b.flow)+" KG/H",Math.round(s.height*feet)+" FT",
      Math.round(s.ias)+" KT",a.n1.toFixed(1)+" / "+b.n1.toFixed(1)]
  ];
}
const fields=[
  ["FLIGHT","RUNWAY","HEADING","BRG TO THR","RANGE TO THR","GND SPEED"],
  ["FUEL","FUEL USED","FUEL FLOW","ABOVE FIELD","IAS","N1 L / R"]
];

function page(c:Brush,side:number,lines:string[]){
  const x=side*256;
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

// Local u runs from the instrument panel towards the pilots. Both
// keyboards share one set of legends. The LCD regions update separately.
export function flightComputers(root:T.Group,b:Builder){
  const angle=.407,cos=Math.cos(angle),sin=Math.sin(angle);
  const vertices:number[]=[],uv:number[]=[],indices:number[]=[];
  let ctx!:Brush;
  const map=canvasMap(512,448,c=>{
    ctx=c;c.fillStyle=black;c.fillRect(0,224,512,224);
  });
  for(const side of [1,-1]){
    const z=.262*side;
    const at=(u:number,h:number,v:number):V=>[-15.759+u*cos+h*sin,3.407-u*sin+h*cos,z+v];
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
    box(black,.078,.005,0,.144,.01,.163);
    tile(.078,0,.0107,.15,.131,side>0 ? 0:256,0,256,224);
    for(const d of [-1,1]){
      for(const u of [.011,.333]){
        b.addOwned(new T.CylinderGeometry(.003,.003,.003,8).rotateZ(-angle),steel,at(u,.003,d*.098));
      }
      for(let j=0;j<6;j++){
        const u=.042+j*.018;
        box(black,u,.005,d*.093,.011,.007,.022);
        box(steel,u,.0088,d*.093,.0015,.001,.01);
      }
    }
    // Physical key bodies are in the fixed cockpit batch. Only the
    // faces need UVs, so both sets of keys share the LCD draw call.
    const legend=(name:string,u:number,v:number,x:number,y:number,size:number,w:number,l:number)=>{
      const width=y>=320 ? 32:80;
      if(side>0){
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
      box(black,u,.006,v,.017,.008,.029);
      legend(name,u,v,i%6*80,224+32*Math.floor(i/6),name.length>5 ? 13:16,.028,.015);
    });
    box(black,.163,.004,-.08,.009,.004,.023);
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
  finish(root,g,new T.MeshBasicMaterial({map,toneMapped:false,side:T.DoubleSide}),"Flight management displays");
  let last=-1,flight:Jet|undefined;
  const previous=["",""];
  return (s:Jet)=>{
    if(s===flight && s.elapsed>=last && s.elapsed-last<.5)return;
    last=s.elapsed;
    flight=s;
    let dirty=false;
    for(const [i,lines] of flightPages(s).entries()){
      const key=lines.join("|");
      if(key===previous[i])continue;
      previous[i]=key;
      page(ctx,i,lines);
      dirty=true;
    }
    if(dirty)map.needsUpdate=true;
  };
}
