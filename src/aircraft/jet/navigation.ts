import {homeRoute} from "./homeCourse";
import {crossings,outboundRoute,routePosition,type Position} from "./progress";
import {mapRange,type RangeNM} from "./ranges";
import {atBay,bay} from "../gannet";
import {degrees,knots,runwayTrack,strip} from "../flight";
import {gravity,type Jet} from "./flight";
import {missedLeg} from "./missed";
import {baseTurn,harborTurn,hubTurn,turnRadius} from "./guidance";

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
const radius=138;
type Brush=CanvasRenderingContext2D;
const white="#ebf6ff",green="#63f7b1",magenta="#f477ea",paper="#080e18";
function mark(c:Brush,text:string,x:number,y:number,size=12,color=white){
  c.fillStyle=color;
  c.font="bold "+size+"px monospace";
  c.textAlign="center";
  c.fillText(text,x,y);
}

function circuit(c:Brush,active:boolean,mapScale:number,east=false){
  if(east){
    // Rotation maps the Port Alder runway axis to east along 09L.
    c.translate((strip.start-bay.z)*mapScale,bay.x*mapScale);
    c.rotate(Math.PI/2);
  }
  const r=turnRadius*mapScale,top=(east ? hubTurn:harborTurn)*mapScale,bottom=baseTurn*mapScale;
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
  if(east)return;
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

export const trendSeconds=(nm:RangeNM)=>nm<=10 ? 30:nm===20 ? 60:90;
function trend(c:Brush,s:Jet,speed:number,nm:RangeNM,mapScale:number){
  if(s.height<=0 || speed<30 || Math.abs(s.bank)>Math.PI*.42)return;
  // Split at 30-second intervals in simulated time, not at fixed pixels.
  const gap=Math.min(10,2.5/(speed*mapScale));
  c.beginPath();
  for(let start=0;start<trendSeconds(nm);start+=30){
    const from=start ? start+gap:0;
    for(let i=0;i<=15;i++){
      const [x,y]=trendPoint(speed,s.bank,from+(30+start-from)*i/15);
      if(i)c.lineTo(x*mapScale,y*mapScale);
      else c.moveTo(x*mapScale,y*mapScale);
    }
  }
  c.lineWidth=1.7;c.strokeStyle=white;c.stroke();
}

// Station the two vertical-profile changes on the same legs as guidance.
// Keep text upright in track-up mode and give the airport priority when
// compressed. At close range its actual runway outlines replace the ring.
function routeMarks(c:Brush,s:Jet,track:number,nm:RangeNM,scale:number,position?:Position|ReturnType<typeof missedLeg>){
  const home=s.returning;
  const airport=home || !s.gannet ? {x:strip.start,z:0}:bay;
  const ink="#68defc";
  const cos=Math.cos(track),sin=Math.sin(track);
  // Reserve the aircraft symbol and range text. Draw the active fix first
  // so the next turn cannot cover its diamond or the end of its name.
  const used=[[0,0,12,11],[-61,-39,13,7]];
  function overlaps(x:number,y:number,w:number,h:number){
    return used.some(([u,v,a,b])=>Math.abs(u-x)<w+a+2 && Math.abs(v-y)<h+b+2);
  }
  function fix(point:{x:number;z:number},name:string,color:string,approach=false){
    const east=(s.z-point.z)*scale,north=(s.x-point.x)*scale;
    const x=cos*east-sin*north,y=-sin*east-cos*north;
    const d=Math.hypot(x,y);
    if(y>18 || Math.abs(x)>120 || d>radius-5 || d<8 || (y> -7 && Math.abs(x)<15))return;
    if(overlaps(x,y,6,6))return;
    used.push([x,y,6,6]);
    c.beginPath();
    if(approach){
      c.moveTo(x,y-5);c.lineTo(x+4,y);c.lineTo(x,y+5);c.lineTo(x-4,y);c.closePath();
    }else c.arc(x,y,5,0,Math.PI*2);
    c.fillStyle=paper;c.fill();c.strokeStyle=color;c.lineWidth=2;c.stroke();
    const w=name.length*8+4;
    // The compass numbers sit 117 pixels from the tip of the triangle.
    // Keep long names inside that band, on opposite sides of the route.
    const first=(Math.abs(x)<16 ? approach:x>0) ? -1:1;
    for(const side of [first,-first]){
      const tx=x+side*(9+w/2);
      const edge=Math.abs(tx)+w/2;
      if(edge>108)continue;
      const ty=Math.max(8-Math.sqrt(109**2-edge**2),y);
      if(ty-y>34 || overlaps(tx,ty,w/2,8))continue;
      used.push([tx,ty,w/2,8]);
      if(ty-y>6){
        c.beginPath();c.moveTo(x+side*4,y+3);c.lineTo(x+side*11,ty);
        c.lineWidth=1;c.stroke();
      }
      c.fillRect(tx-w/2,ty-8,w,15);
      mark(c,name,tx,ty+4,13,color);
      return;
    }
  }
  if(nm>10)fix(airport,home || !s.gannet ? "ALDER":"GANNET",ink);
  const route=position??(home ? crossings.home:crossings.outbound);
  // The active leg is already sequenced by the flight computer. Don't
  // redraw the passed intercept behind the aircraft on the turn to 36.
  for(let i=position?.index??0;i<route.fixes.length;i++){
    const point=route.fixes[i];
    const name=point.name;
    if(name.startsWith("RW"))continue;
    const range=name==="T/D" ? 160:name==="INTC" ? 40:20;
    if(nm<=range)fix(point,name,name===position?.to.name ? magenta:name==="T/D" ? green:white,name!=="T/D");
  }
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

export function navigation(c:Brush,s:Jet,nm=mapRange(s,0)){
  const mapScale=radius/(nm*mile);
  const {track,range,gannet,ground,gs,tas}=navigationData(s);
  const active=s.auto && !s.failed;
  const missed=missedLeg(s),position=missed??routePosition(s);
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
  if(missed){
    c.save();circuit(c,true,mapScale,gannet);c.restore();
  }else if(gannet || s.returning){
    if(!s.missed){
      c.strokeStyle=position ? magenta:"#648a9f";c.lineWidth=2.5;
      c.beginPath();
      for(const [x,z] of s.returning ? homeRoute:outboundRoute)c.lineTo(-z*mapScale,x*mapScale);
      c.stroke();
    }
  }else circuit(c,active && !s.missed,mapScale);
  if(nm<=10 && (gannet || s.returning)){
    if(s.returning){
      c.fillStyle=paper;c.strokeStyle=white;c.lineWidth=1.3;
      c.fillRect(-2.5,strip.end*mapScale,5,(strip.start-strip.end)*mapScale);
      c.strokeRect(-2.5,strip.end*mapScale,5,(strip.start-strip.end)*mapScale);
    }
    if(gannet)for(const offset of [0,bay.separation]){
      c.fillStyle=paper;c.strokeStyle=white;c.lineWidth=1.3;
      const x=-bay.z*mapScale,y=(bay.x+offset)*mapScale-2.5;
      c.fillRect(x,y,bay.length*mapScale,5);
      c.strokeRect(x,y,bay.length*mapScale,5);
    }
  }
  c.restore();
  trend(c,s,ground,nm,mapScale);
  if(missed || (!s.missed && (gannet || s.returning)))routeMarks(c,s,track,nm,mapScale,position);
  c.restore();
  compass(c,track);
  c.fillStyle=paper;c.fillRect(-72,-45,22,12);
  mark(c,String(nm/2),-61,-35,11);
  // Heading and track differ in a crab. The pointer and aircraft both
  // follow the nose. The grey line ahead shows the direction of travel.
  c.save();
  c.rotate(s.heading-track);
  c.strokeStyle=white;c.lineWidth=2;
  c.beginPath();
  c.moveTo(-6,-radius-1);c.lineTo(0,-radius+8);c.lineTo(6,-radius-1);
  c.stroke();
  c.beginPath();
  // On the triangular symbol the tip is the present position. Keep
  // even short trend arcs ahead of the nose at the longer ranges.
  c.moveTo(0,0);c.lineTo(8,17);c.lineTo(-8,17);c.closePath();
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
  const nmToFix=position ? position.distance/mile:range;
  mark(c,position?.to.name??(gannet ? "RW09L":"RW36"),222,15,13,position || active ? magenta:white);
  mark(c,nmToFix.toFixed(nmToFix<10 ? 2:1)+" NM",222,30,12);
  mark(c,"HDG "+direction(s.heading),39,240,13);
  mark(c,active ? s.leg.toUpperCase():s.failed ? "STOPPED":"MANUAL",137,240,13,active ? magenta:white);
  mark(c,nm+" NM",231,240,12,green);
}
