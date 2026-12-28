import {causeway,island as terminal} from "./causeway";
import {harbor,river,roads} from "../../city/plan";
import {feet,strip} from "../flight";
import {bay,islands} from "../gannet";
import {atmosphere} from "./engines";
import type {Jet} from "./flight";
import {baseTurn,harborTurn,hubTurn,turnRadius} from "./guidance";
import {homeRoute} from "./homeCourse";
import {direction,navigationData} from "./navigation";
import {forecast,outboundRoute,routePosition} from "./progress";

type Brush=CanvasRenderingContext2D;
const ink="#081e32",white="#f4faff",sea="#104763",foam="#93f1d9",gold="#ffcc79";
const alder="Port Alder",gannet="Gannet Bay";

// Keep passenger estimates subject to the same validity checks as PROG.
// A diversion, a local flight or a go-around gets a map without an ETA.
export function cabinData(s:Jet){
  const nav=navigationData(s);
  const progress=routePosition(s);
  const predictions=progress && forecast(s,progress);
  const seconds=predictions && predictions[predictions.length-1].seconds;
  const crossing=(s.returning || s.gannet) && !s.missed;
  const arrival=nav.gannet ? gannet:alder;
  const title=crossing ? (s.returning ? gannet:alder)+"   →   "+arrival:
    s.start==="hangar" ? alder+"   /   Hangar 07":
    arrival+(s.missed && s.landingTime<0 ? "   /   Go-around":s.fd.flyover ? "   /   Flyover":"");
  return {title,crossing,east:nav.gannet,seconds,
    remaining:progress && progress.remaining/1000,
    altitude:Math.round(s.height*feet),speed:Math.round(nav.ground*3.6),
    air:Math.round(Math.abs(s.speed)*3.6),track:direction(nav.track),temperature:Math.round(atmosphere(s.height).temperature)};
}
type Data=ReturnType<typeof cabinData>;

function text(c:Brush,label:string,x:number,y:number,size:number,colour=white,weight=600){
  c.fillStyle=colour;
  c.font=weight+" "+size+"px Arial, sans-serif";
  c.fillText(label,x,y);
}
function coastline(c:Brush,path:Path2D){
  c.lineJoin="round";
  for(const [width,color] of [[15,"#145572"],[7,"#317e8a"],[2,"#8ec4af"]] as const){
    c.lineWidth=width;c.strokeStyle=color;c.stroke(path);
  }
  c.fillStyle="#337565";c.fill(path);
  c.save();c.clip(path);
  for(const [width,color] of [[14,"#438970"],[6,"#60a181"]] as const){
    c.lineWidth=width;c.strokeStyle=color;c.stroke(path);
  }
  c.restore();
}

// North up. The coastline is schematic. Project the actual island centres,
// runway ends, plan vertices and moving aircraft in a common metre grid.
function passage(c:Brush,s:Jet,k:number){
  const land=new Path2D("M-500 -220L18 -220 25 -136 10 -101 23 -69 9 -42 8 23 29 58 19 91 32 122 8 148 0 230H-500Z");
  const east=-bay.z*k;
  land.addPath(new Path2D("M"+(east-16)+" -230h410v445h-390l-9 -87 -25 -49 17 -32 -7 -33 -17 -12 6 -29 -8 -91Z"));
  coastline(c,land);
  for(const [km,v,a,r] of islands){
    const island=new Path2D();
    for(let i=0;i<=20;i++){
      const t=Math.PI*i/10;
      const edge=1+.13*Math.sin(km+5*t)+.09*Math.cos(7*t);
      island.lineTo((km*1000+a*edge*Math.cos(t))*k,(bay.x+v+r*edge*Math.sin(t))*k);
    }
    island.closePath();
    coastline(c,island);
  }
  const line=new Path2D();
  for(const [x,z] of s.returning ? homeRoute:outboundRoute)line.lineTo(-z*k,x*k);
  return line;
}

function local(c:Brush,k:number,east:boolean){
  const course=new Path2D();
  const r=turnRadius*k,top=(east ? hubTurn:harborTurn)*k,bottom=baseTurn*k;
  course.moveTo(0,top);course.arc(r,top,r,Math.PI,Math.PI*2);
  course.lineTo(r*2,bottom);course.arc(r,bottom,r,0,Math.PI);course.closePath();
  if(east){
    coastline(c,new Path2D("M-84 -410H660V150H300L260 124 40 154 -34 134 -54 63 -38 8Z"));
    c.fillStyle="#a8c2ba";
    for(const axis of [0,bay.separation]){
      const parallel=axis ? axis-bay.parallel:bay.parallel;
      c.fillRect(0,parallel*k-1,k*bay.length,2);
      for(const lane of [60,bay.exit,2900,bay.length-60])
        c.fillRect(lane*k-1,k*Math.min(axis,parallel),2,k*bay.parallel);
      c.fillRect(0,k*axis-3,k*bay.length,6);
    }
    c.fillStyle="#e4c484";
    c.fillRect(k*1690,k*bay.parallel,k*840,k*260);
    const road=new Path2D();
    for(const p of causeway().points)road.lineTo((terminal-p.z)*k,p.x*k);
    c.lineWidth=2;c.strokeStyle="#90b5ab";c.stroke(road);
    const path=new Path2D();
    path.addPath(course,new DOMMatrix([0,1,-1,0,strip.start*k,0]));
    return path;
  }
  const edge=-harbor*k;
  const land=new Path2D();
  // Preserve the straight working harbour along the street grid.
  land.moveTo(-660,-410);
  for(const [x,z] of [[-7200,-4100],[-5600,-3650],[-4940,-2210],[-3900,-2600],
    [-3100,harbor],[930,harbor],[1860,-980],[2540,-1620],[3900,-900],[4500,-1370],[7000,-1240]])
    land.lineTo(-z*k,x*k);
  land.lineTo(edge,410);land.lineTo(-660,410);land.closePath();
  coastline(c,land);
  // Show the islands at the eastern edge of the same chart.
  for(const [km,v,a,r] of islands){
    if(km>18)continue;
    const isle=new Path2D();
    isle.ellipse(km*1000*k,(bay.x+v)*k,a*k,r*k,0,0,2*Math.PI);
    coastline(c,isle);
  }
  c.fillStyle=sea;c.fillRect(-river.end*k,river.north*k,(river.end-harbor)*k,(river.south-river.north)*k);
  c.fillStyle="#82a994";
  for(const {x,z,length,alongX} of roads){
    const w=alongX ? 1:length*k,h=alongX ? length*k:1;
    c.fillRect(-z*k-w/2,x*k-h/2,w,h);
  }
  c.fillStyle="#d7f0d0";c.fillRect(-3,k*strip.end,6,k*(strip.start-strip.end));
  return course;
}

export function passengerProjection(s:Jet,data:Data){
  const {crossing,east}=data;
  const cx=crossing ? -1000:east ? bay.x+turnRadius:620;
  const cz=crossing ? -38000:east ? bay.z-650:-turnRadius;
  // Expand the chart for hand flight outside the usual route.
  const k=Math.min(crossing ? .0078:east ? .043:.025,338/Math.max(1,Math.abs(s.z-cz)),102/Math.max(1,Math.abs(s.x-cx)));
  return {k,u:384+(cz-s.z)*k,v:202+(s.x-cx)*k};
}

function map(c:Brush,s:Jet,data:Data){
  const {k,u,v}=passengerProjection(s,data);
  const {east,crossing}=data;
  const ox=u+(crossing || !east ? s.z:s.z-bay.z)*k,oy=v-(crossing || !east ? s.x:s.x-bay.x)*k;
  c.save();c.beginPath();c.rect(0,66,768,274);c.clip();
  c.fillStyle=sea;c.fillRect(0,66,768,274);
  c.save();c.translate(ox,oy);
  const path=crossing ? passage(c,s,k):local(c,k,east);
  if(!s.fd.flyover){
    c.strokeStyle="#05233f";c.lineWidth=8;c.stroke(path);
    c.setLineDash([14,7]);c.strokeStyle=gold;c.lineWidth=4;c.stroke(path);
  }
  if(crossing){
    c.fillStyle=gold;c.strokeStyle=ink;c.lineWidth=4;
    for(const [x,z] of [[strip.start,0],[bay.x,bay.z]]){
      c.beginPath();c.arc(-k*z,k*x,8,0,2*Math.PI);c.fill();c.stroke();
    }
  }
  c.restore();
  c.textAlign="center";
  c.shadowColor=ink;c.shadowBlur=6;
  if(crossing){
    text(c,alder,91,288,28);
    text(c,gannet,663,121,28);
    text(c,"A L D E R   S O U N D",373,113,20,"#9fdaeb");
  }else{
    text(c,east ? gannet:alder,137,165,30);
    text(c,east ? "09L   /   27R":"36   /   18",137,200,24,foam);
    text(c,east ? "09R   /   27L":"Alder Sound",626,274,24,"#b6e6f7");
  }
  // North arrow. Rotate only the aircraft symbol, never the map.
  c.fillStyle=white;c.fill(new Path2D("M32 113L40 90 48 113 40 109Z"));
  text(c,"N",40,136,18);
  c.translate(u,v);c.rotate(s.heading);
  const icon=new Path2D("M0 -25Q4 -24 4 -15L4 -9 22 4 22 9 4 4 3 15 10 20 10 23 0 21 -10 23 -10 20 -3 15 -4 4 -22 9 -22 4 -4 -9 -4 -15Q-4 -24 0 -25Z");
  c.strokeStyle=ink;c.lineWidth=4;c.stroke(icon);c.fillStyle=white;c.fill(icon);
  c.restore();
}

function readout(c:Brush,x:number,y:number,title:string,value:string){
  text(c,title,x,y,22,"#99c3d5");
  text(c,value,x,y+37,33,white,700);
}

export function drawPassengerMap(c:Brush,s:Jet,seat:string,details:boolean){
  const data=cabinData(s);
  c.save();c.fillStyle=ink;c.fillRect(0,0,768,432);
  c.textAlign="left";
  text(c,seat,22,44,29,foam,700);
  text(c,data.title,104,44,31);
  c.textAlign="center";
  c.fillStyle="#1c4758";c.beginPath();c.roundRect(598,10,152,46,23);c.fill();
  text(c,details ? "Map  ›":"Details  ›",674,42,25,foam);
  const altitude=data.altitude.toLocaleString("en-US")+" ft",speed=data.speed+" km/h";
  if(details){
    c.fillStyle="#10344a";c.fillRect(0,66,768,274);
    readout(c,128,130,"Altitude",altitude);
    readout(c,384,130,"Ground speed",speed);
    readout(c,640,130,"Air speed",data.air+" km/h");
    readout(c,128,255,"Outside air",data.temperature+" °C");
    readout(c,384,255,"Track",data.track+"°");
    if(data.remaining!==undefined)readout(c,640,255,"To runway",data.remaining.toFixed(1)+" km");
    else readout(c,640,255,"Aircraft","738");
    text(c,"A L D E R   A I R     /     N738PA",384,397,24,foam);
  }else{
    map(c,s,data);
    readout(c,128,368,"Altitude",altitude);
    readout(c,384,368,"Ground speed",speed);
    if(data.seconds!==undefined){
      const time=Math.round(data.seconds);
      readout(c,640,368,"To runway",Math.floor(time/60)+"m "+String(time%60).padStart(2,"0")+"s");
    }else if(data.remaining!==undefined)readout(c,640,368,"To runway",data.remaining.toFixed(1)+" km");
    else readout(c,640,368,"Outside air",data.temperature+" °C");
  }
  c.restore();
}
