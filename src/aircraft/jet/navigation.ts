import {homeRoute} from "./homeCourse";
import {atBay,bay} from "../gannet";
import {degrees,knots,runwayTrack,strip} from "../flight";
import {gravity,type Jet} from "./flight";
import {baseTurn,harborTurn,turnRadius} from "./guidance";

const mile=1852;
export const direction=(a:number)=>String((Math.round(a*degrees)%360+360)%360).padStart(3,"0");

export const tunedForGannet=(s:Jet)=>!s.returning && (s.gannet || atBay(s));

// Use the same horizontal travel and crosswind as the flight step.
// Track is undefined at rest. Keep the compass on heading until rolling.
export function navigationData(s:Jet){
  const gannet=tunedForGannet(s);
  const north=s.x-(gannet ? bay.x:strip.start),east=s.z-(gannet ? bay.z:0);
  const range=Math.hypot(north,east)/mile;
  const horizontal=Math.sqrt(Math.max(0,s.speed*s.speed-s.climb*s.climb));
  const path=s.heading-s.slip;
  const ground=Math.hypot(horizontal*Math.cos(path),horizontal*Math.sin(path)-s.windZ);
  const track=ground*knots<1 ? s.heading:runwayTrack(s,horizontal);
  // On the wheels speed follows the pavement. Both fields are at the
  // model's sea-level density, so the airspeed tape also reads TAS.
  const tas=s.height===0 ? s.ias:s.speed*knots;
  return {
    range,gannet,bearing:range<.001 ? "---":direction(Math.atan2(east,north)),
    track,ground,gs:Math.round(ground*knots),tas:Math.round(tas)
  };
}

// Expanded map. Rotate the local metre grid around ownship. Runway 36
// points along -X in Port Alder. East on the map is -Z in the world.
export const mapRange=5;
const radius=138;
export const mapScale=radius/(mapRange*mile);
type Brush=CanvasRenderingContext2D;
const white="#ebf6ff",green="#63f7b1",magenta="#f477ea",paper="#080e18";
function mark(c:Brush,text:string,x:number,y:number,size=12,color=white){
  c.fillStyle=color;
  c.font="bold "+size+"px monospace";
  c.textAlign="center";
  c.fillText(text,x,y);
}

function circuit(c:Brush,active:boolean){
  const r=turnRadius*mapScale,top=harborTurn*mapScale,bottom=baseTurn*mapScale;
  c.strokeStyle=active ? magenta:"#648a9f";
  c.lineWidth=active ? 2.5:1.3;
  if(!active)c.setLineDash([4,4]);
  c.beginPath();
  c.moveTo(0,top);
  c.arc(r,top,r,Math.PI,2*Math.PI);
  c.lineTo(r*2,bottom);
  c.arc(r,bottom,r,0,Math.PI);
  c.closePath();
  c.stroke();
  c.setLineDash([]);
  // Give the runway a minimum width of five pixels at this range.
  const w=Math.max(2.5,strip.halfWidth*mapScale);
  const y=strip.end*mapScale,h=(strip.start-strip.end)*mapScale;
  c.fillStyle=paper;
  c.fillRect(-w,y,w*2,h);
  c.strokeStyle=white;
  c.lineWidth=1.3;
  c.strokeRect(-w,y,w*2,h);
}

// One 30-second segment at short map ranges. The constant-bank arc
// starts along track. Its straight-line limit avoids a singular radius.
export function trendPoint(speed:number,bank:number,seconds:number){
  const angle=speed>0 ? gravity*Math.tan(bank)*seconds/speed:0;
  const half=angle/2;
  const chord=speed*seconds*(Math.abs(half)<1e-6 ? 1:Math.sin(half)/half);
  return [chord*Math.sin(half),-chord*Math.cos(half)];
}

function trend(c:Brush,s:Jet,speed:number){
  if(s.height<=0 || speed<30 || Math.abs(s.bank)>Math.PI*.42)return;
  c.beginPath();
  c.moveTo(0,0);
  for(let t=2;t<=30;t+=2){
    const [x,y]=trendPoint(speed,s.bank,t);
    c.lineTo(x*mapScale,y*mapScale);
  }
  c.lineWidth=1.6;c.strokeStyle=white;
  c.setLineDash([5,3]);c.stroke();c.setLineDash([]);
}

function compass(c:Brush,track:number){
  c.strokeStyle=white;
  c.lineWidth=1.4;
  c.beginPath();
  c.arc(0,0,radius,Math.PI*1.15,Math.PI*1.85);
  c.stroke();
  // Rotate the tick positions while keeping the numbers upright.
  c.beginPath();
  const tick=Math.PI/36;
  const center=Math.round(track/tick);
  for(let j=center-12;j<=center+12;j++){
    const a=j*tick-track;
    if(Math.abs(a)>1.08)continue;
    const x=Math.sin(a),y=-Math.cos(a);
    const r=radius-(j%2===0 ? 10:5);
    c.moveTo(x*radius,y*radius);c.lineTo(x*r,y*r);
    if(j%6===0)mark(c,String((j%72+72)%72/2).padStart(2,"0"),x*117,y*117+4);
  }
  c.stroke();
  c.beginPath();
  c.moveTo(0,-radius-4);c.lineTo(0,-radius+12);
  c.lineWidth=2;c.stroke();
}

export function navigation(c:Brush,s:Jet){
  const {track,range,gannet,ground,gs,tas}=navigationData(s);
  const active=s.auto && !s.failed;
  c.save();
  c.translate(128,183);
  c.save();
  c.beginPath();c.rect(-128,-141,256,172);c.clip();
  c.beginPath();c.arc(0,0,radius,0,Math.PI*2);c.clip();
  c.strokeStyle="#64717e";c.lineWidth=1;
  c.setLineDash([5,4]);
  c.beginPath();c.arc(0,0,radius/2,Math.PI,2*Math.PI);c.stroke();
  c.setLineDash([]);
  c.beginPath();c.moveTo(0,-radius);c.lineTo(0,-15);c.stroke();
  c.save();
  c.rotate(-track);
  c.translate(s.z*mapScale,-s.x*mapScale);
  if(gannet || s.returning){
    c.strokeStyle=active ? magenta:"#648a9f";c.lineWidth=2.5;
    c.beginPath();
    if(s.returning){
      for(const [x,z] of homeRoute)c.lineTo(-z*mapScale,x*mapScale);
    }else{
      c.moveTo(0,0);c.lineTo(0,harborTurn*mapScale);
      c.quadraticCurveTo(0,bay.x*mapScale,2100*mapScale,bay.x*mapScale);
      c.lineTo(-bay.z*mapScale,bay.x*mapScale);
    }
    c.stroke();
    if(s.returning){
      c.fillStyle=paper;c.strokeStyle=white;c.lineWidth=1.3;
      c.fillRect(-2.5,strip.end*mapScale,5,(strip.start-strip.end)*mapScale);
      c.strokeRect(-2.5,strip.end*mapScale,5,(strip.start-strip.end)*mapScale);
    }
    for(const offset of [0,bay.separation]){
      c.fillStyle=paper;c.strokeStyle=white;c.lineWidth=1.3;
      const x=-bay.z*mapScale,y=(bay.x+offset)*mapScale-2.5;
      c.fillRect(x,y,bay.length*mapScale,5);
      c.strokeRect(x,y,bay.length*mapScale,5);
    }
  }else circuit(c,active);
  c.restore();
  trend(c,s,ground);
  c.restore();
  compass(c,track);
  c.fillStyle=paper;c.fillRect(-72,-45,22,12);
  mark(c,String(mapRange/2),-61,-35,11);
  // Heading and track differ in a crab. The pointer and aircraft both
  // follow the nose. The grey line ahead shows the direction of travel.
  c.save();
  c.rotate(s.heading-track);
  c.strokeStyle=white;c.lineWidth=2;
  c.beginPath();
  c.moveTo(-6,-radius-1);c.lineTo(0,-radius+8);c.lineTo(6,-radius-1);
  c.stroke();
  c.beginPath();
  c.moveTo(0,-12);c.lineTo(9,9);c.lineTo(-9,9);c.closePath();
  c.fillStyle=paper;c.fill();c.stroke();
  c.restore();
  // The wind is a signed world-Z velocity. Show the direction it blows.
  const wind=Math.round(Math.abs(s.windZ)*knots);
  if(wind){
    c.save();
    c.translate(-106,0);
    c.rotate((s.windZ<0 ? 1:-1)*Math.PI/2-track);
    c.strokeStyle=white;c.lineWidth=1.7;
    c.beginPath();c.moveTo(0,10);c.lineTo(0,-10);
    c.moveTo(-5,-4);c.lineTo(0,-10);c.lineTo(5,-4);
    c.stroke();c.restore();
    mark(c,wind+" KT",-106,25,11);
  }
  c.restore();
  mark(c,"GS "+gs,31,15,13);
  mark(c,"TAS "+tas,31,30,12);
  mark(c,"TRK",84,24,12,green);
  mark(c,direction(track),128,25,18);
  mark(c,"MAG",172,24,12,green);
  c.strokeStyle=white;c.lineWidth=1.3;c.strokeRect(104,6,48,26);
  mark(c,gannet ? "RW09L":"RW36",222,15,13,active ? magenta:white);
  mark(c,range.toFixed(range<10 ? 2:1)+" NM",222,30,12);
  mark(c,"HDG "+direction(s.heading),39,240,13);
  mark(c,active ? s.leg.toUpperCase():s.failed ? "STOPPED":"MANUAL",137,240,13,active ? magenta:white);
  mark(c,mapRange+" NM",231,240,12,green);
}
