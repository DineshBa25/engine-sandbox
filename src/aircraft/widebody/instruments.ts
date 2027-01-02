import * as T from "three";
import {stopway,strip} from "../flight";
import {release18,wideStand} from "../alderStand";
import {exits,taxi} from "../taxiways";
import {canvasMap} from "../geometry";
import {bay,departurePath,e4,lineupStation,taxiExits} from "../gannet";
import {b3} from "./dimensions";
import {fuelLoads,referenceMass,zeroFuel} from "./fuel";
import {groundTrack,knot} from "./wind";
import {elevatorDegrees,rudderDegrees} from "./actuators";
import {captions,circuitExtent,routePose,type Circuit} from "./circuit";
import {arrival,exitArc,inbound} from "./taxiPath";
import {courseU} from "./circuitPath";
import {approachSignal} from "./ils";

const white="#e4f4ff",blue="#43deff",green="#63ff98",yellow="#ffdd37",orange="#ffa432",grey="#394753";
const rad=Math.PI/180,deg=1/rad;
const course=(angle:number)=>String((Math.round(angle*deg)%360+360)%360).padStart(3,"0");
type Pen=CanvasRenderingContext2D;

export function readings(s:Circuit){
  return {
    knots:Math.round(s.airspeed*1.94384),feet:Math.round(s.height*3.28084),
    fpm:Math.round(s.climbRate*196.85/10)*10,
    heading:course(-s.yaw),
    gear:s.gear===0 ? "UP":s.gear===1 ? "DOWN":"TRANSIT",
    flap:Math.round(s.highLift.flap),slat:Math.round(s.highLift.slat),
  };
}

function text(c:Pen,label:string,x:number,y:number,size=17,color=white,align:CanvasTextAlign="center"){
  c.textAlign=align;c.textBaseline="middle";
  c.fillStyle=color;c.font="bold "+size+"px monospace";
  c.fillText(label,x,y);
}
function path(c:Pen,color:string,width:number,...p:number[]){
  c.beginPath();c.moveTo(p[0],p[1]);
  for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function arc(c:Pen,x:number,y:number,r:number,color:string,a=0,b=360,w=2){
  c.beginPath();c.arc(x,y,r,a*rad,b*rad);
  c.lineWidth=w;c.strokeStyle=color;c.stroke();
}
function fill(c:Pen,col:string,x:number,y:number,w:number,h:number){
  c.fillStyle=col;c.fillRect(x,y,w,h);
}

// Positive values are fly-right / fly-up. Rotate the same two-dot scale
// onto the altitude side of the attitude display for vertical guidance.
function deviation(c:Pen,value:number,vertical=false){
  c.save();
  if(vertical){c.translate(206,142);c.rotate(-Math.PI/2);}
  else c.translate(139,243);
  fill(c,"#07121cdb",-65,-10,130,20);
  for(const x of [-54,-27,27,54])arc(c,x,0,3.4,white);
  path(c,yellow,2.5,0,-9,0,9);
  const x=Math.max(-1,Math.min(1,value))*54;
  const magenta="#ff79fa";
  if(value<=1)path(c,magenta,3,x,-8,x+7,0,x,8);
  if(value>=-1)path(c,magenta,3,x,-8,x-7,0,x,8);
  c.restore();
}

function primary(c:Pen,s:Circuit){
  const {knots,feet,fpm,heading,gear,flap,slat}=readings(s);
  const signal=approachSignal(s);
  const auto=s.brakes.target>0;
  const plan=s.manual?.vacate;
  if(s.guide){
    const mode=s.guide.initial ? "GO AROUND":!s.height ? "BTV "+s.exitName:s.manual?.flareActive ? "FLARE":
      signal ? "ILS "+signal.runway:"NAV";
    text(c,(s.manual?.throttle===1 ? "TOGA":"GUIDED")+"  |  "+mode,144,18,16,green);
  }else if(s.manual?.flareActive)text(c,plan?.exit ? "FLARE ASSIST | BTV "+plan.name:"FLARE ASSIST",144,18,16,green);
  else if(plan?.exit)text(c,"MANUAL   |   BTV "+plan.name,144,18,16,plan.late ? orange:plan.active ? green:blue);
  else if(signal)text(c,(s.manual ? "MANUAL":"GUIDED")+"  |  "+(signal.glide===undefined ? "LOC ":"ILS ")+signal.runway,144,18,16,green);
  else text(c,s.manual ? "MANUAL   |   A380":auto ? "GROUND   |   BRK AUTO":s.height ? "GUIDED   |   NAV   |   AP 1":
    "GROUND   |   "+s.landingRunway+"   |   A380",144,18,16,green);
  path(c,white,1,0,34,288,34);
  c.save();c.translate(139,142);
  c.beginPath();c.arc(0,0,93,0,2*Math.PI);c.clip();
  c.rotate(s.bank);c.translate(0,4.6*s.pitch*deg);
  fill(c,"#2476c4",-152,-168,304,168);fill(c,"#926032",-152,0,304,168);
  for(let a=-20;a<=20;a+=5){
    const w=!a ? 132:a%10 ? 15:29;
    path(c,white,2,-w,-4.6*a,w,-4.6*a);
    if(a && !(a%10))text(c,String(Math.abs(a)),42,-4.6*a,13);
  }
  c.restore();
  if(signal){
    deviation(c,signal.loc);
    if(signal.glide!==undefined)deviation(c,signal.glide,true);
  }
  for(let k=-3;k<=3;k++){
    const a=k*10*rad;
    path(c,white,2,139+94*Math.sin(a),142-94*Math.cos(a),139+101*Math.sin(a),142-101*Math.cos(a));
  }
  for(const side of [-1,1]){
    for(const [col,w] of [[yellow,7],["#101417",3]] as const)
      path(c,col,w,139+side*(signal?.glide===undefined ? 66:52),142,139+side*30,142,139+side*30,151);
  }
  fill(c,yellow,135,138,8,8);
  if(feet<=500 && s.height && s.gear===1){
    // The tapes are relative to the airport. Give the pilot a larger
    // near-ground reading in the scan below the attitude reference.
    const height=feet<50 ? feet:Math.round(feet/5)*5;
    fill(c,"#121921",111,196,56,25);
    text(c,String(height),139,209,22,green);
  }
  for(const speed of [true,false]){
    const x=speed ? 2:218,value=speed ? knots:feet,unit=speed ? 10:100;
    const w=speed ? 53:68;
    fill(c,grey,x,57,w,170);
    for(let i=Math.floor(value/unit)-3;i<=Math.ceil(value/unit)+3;i++){
      const y=142+(value/unit-i)*26;
      if(y<63 || y>222 || i<0)continue;
      text(c,String(i*unit),x+w/2,y,15);
      fill(c,white,speed ? x+w-6:x,y,6,1.5);
    }
    fill(c,yellow,x,125,w,34);fill(c,"#00080b",x+2,127,w-4,30);
    text(c,String(value),x+w/2,143,22,green);
    if(speed && s.brakes.achieved)text(c,"DECEL",x+w/2,242,16,green);
    else text(c,speed ? "KT":"FT AAL",x+w/2,242,14,blue);
  }
  fill(c,grey,53,258,182,28);
  text(c,"HDG "+heading+"°",144,273,21,green);
  text(c,(fpm>0 ? "+":"")+fpm+" FPM",144,308,18,green);
  path(c,grey,2,0,327,288,327);
  text(c,"GEAR",64,342,14);text(c,gear,64,366,20,gear==="TRANSIT" ? orange:green);
  const lift=s.highLift;
  text(c,lift.locked ? "A. LOCK":lift.relief ? "F RELIEF":"CONF "+lift.label,204,342,15,
    lift.locked || lift.relief ? orange:white);
  text(c,"S "+slat+"°",164,366,18,green);text(c,"F "+flap+"°",244,366,18,green);
}

// Heading-up airport plan. u increases eastwards, v southwards. The
// map and the guided aircraft use the same runway and turn coordinates.
export function relative(s:Circuit,u:number,v:number){
  const a=Math.cos(s.yaw),b=Math.sin(s.yaw);
  return [(u-s.u)*a-(v-s.v)*b,(u-s.u)*b+(v-s.v)*a];
}
function navigation(c:Pen,s:Circuit){
  const {heading}=readings(s),{drift,speed,track}=groundTrack(s);
  const signal=approachSignal(s);
  text(c,"GS "+Math.round(speed/knot),8,17,17,green,"left");text(c,heading+"°",144,17,22,white);
  const wind=s.motion;
  if(wind.active){
    // Wind is reported FROM a compass bearing. The arrow on the
    // heading-up display points downstream, like the windsock.
    const from=Math.atan2(-wind.east,wind.south);
    text(c,course(from)+"°/"+Math.round(Math.hypot(wind.east,wind.south)),8,39,16,green,"left");
    c.save();c.translate(29,62);c.rotate(from+s.yaw);
    path(c,green,2.5,0,-13,0,12,-6,4,0,12,6,4);
    c.restore();
  }
  const runway=signal?.runway??s.landingRunway;
  const stand=s.alder ? "W1":"B3";
  text(c,s.phase==="inbound" || s.phase==="parking" ? stand:s.taxiingIn ? s.exitName:runway,274,17,18,blue,"right");
  const nm=s.height>90 ? 8:s.height>0 || s.speed>31 ? 2:.5;
  const scale=123/(1852*nm);
  c.save();c.translate(144,174);c.beginPath();c.arc(0,0,123,0,2*Math.PI);c.clip();
  arc(c,0,0,61,"#4b6a86");
  const p=(u:number,v:number)=>relative(s,u,v).map(n=>n*scale);
  if(s.alder){
    if(nm<=2)path(c,orange,Math.max(3,strip.halfWidth*2*scale),...p(0,stopway.south),...p(0,stopway.north));
    path(c,"#e3e2de",Math.max(3,strip.halfWidth*2*scale),...p(0,strip.start),...p(0,strip.end));
    if(nm<=2){
      path(c,"#899ab2",3,...p(-taxi.parallel,exits[0].x),...p(-taxi.parallel,exits[2].x));
      for(const exit of exits)path(c,"#899ab2",3,...p(0,exit.x),...p(-taxi.parallel,exit.x));
      path(c,"#899ab2",3,...p(0,wideStand.x),...p(wideStand.stop,wideStand.x));
      const [x,y]=p(wideStand.stop,wideStand.x);
      text(c,"W1",x+12,y,13,yellow,"left");
    }else{
      for(const [u,v,label] of [[548,-1055,"CITY"],[356,1850,"INLET"],[1440,-1200,"PIER"]] as const){
        const [x,y]=p(u,v);
        text(c,label,x+22,y,10,blue,"left");
      }
    }
  }else for(const v of [0,bay.separation]){
    const a=p(0,v),b=p(bay.length,v);
    path(c,"#e3e2de",Math.max(3,bay.width*scale),...a,...b);
    if(nm<=2){
      const taxi=v ? v-bay.parallel:bay.parallel;
      path(c,"#899ab2",3,...p(60,taxi),...p(e4.u,taxi));
      for(const u of taxiExits)path(c,"#899ab2",3,...p(u,v),...p(u,taxi));
    }
  }
  if(!s.alder){
    path(c,yellow,2,...p(b3.u,bay.parallel),...p(b3.u,b3.stop));
    const [x,y]=p(b3.u,b3.stop);
    text(c,"B3",x,y+10,14,yellow);
  }
  c.strokeStyle=green;c.lineWidth=2;c.beginPath();
  // Trace the actual clearance from the current bogie station, including
  // the pilot's lead-in and the correct side of the stand.
  const mark=(point:{u:number;v:number})=>{
    const [x,y]=p(point.u,point.v);
    c.lineTo(x,y);
  };
  const plan=s.manual?.vacate;
  if(s.taxiingIn || s.towing18){
    for(let d=0;d<s.toStop;d+=12)mark(s.taxiPose(d));
    mark(s.taxiPose(s.toStop));
  }else if(s.alder && runway==="18"){
    mark({u:0,v:s.v});
    mark({u:0,v:strip.start});
  }else if(s.alder){
    c.strokeStyle=signal ? "#ff79fa":blue;
    c.setLineDash([9,5]);
    mark({u:0,v:strip.start});
    mark({u:0,v:strip.start+35000});
  }else if(plan?.exit){
    // Use the same reference as the bogie path, including the radius
    // before the exit centreline. Only highlight the selected turn.
    const route=arrival(plan.exit,plan.west);
    c.strokeStyle=plan.late ? orange:blue;c.lineWidth=3;
    mark(inbound(-Math.max(0,plan.remaining(s)),route));
    for(let d=0;d<=exitArc;d+=4)mark(inbound(d,route));
    mark(inbound(exitArc+95,route));
  }else if(signal && s.manual){
    // Only draw the tuned course. The 27R circuit would lead a pilot
    // on the parallel or reciprocal approach toward the wrong runway.
    const west=signal.runway.startsWith("27"),axis=s.v>bay.separation/2 ? bay.separation:0;
    c.strokeStyle="#ff79fa";
    c.setLineDash([9,5]);
    mark({u:west ? bay.length:0,v:axis});
    mark({u:west ? bay.length+35000:-35000,v:axis});
  }else if(s.phase==="taxi" || s.phase==="hold" || s.phase==="lineup" || s.phase==="idle"){
    const first=s.phase==="idle" ? courseU(s.u,s.eastbound)-e4.u+bay.radius:s.distance;
    for(let d=first;d<=lineupStation+35;d+=5){
      const [u,v]=departurePath(d);
      mark({u:courseU(u,s.eastbound),v});
    }
  }else{
    for(let d=s.guide ? s.distance:circuitExtent[0];d<=circuitExtent[1];d+=160)mark(routePose(d,s.eastbound));
  }
  c.stroke();c.restore();
  arc(c,144,174,124,white);
  for(let i=0;i<36;i++){
    const a=i*10*rad+s.yaw;
    path(c,white,2,144+124*Math.sin(a),174-124*Math.cos(a),144+118*Math.sin(a),174-118*Math.cos(a));
    if(i%3===0)text(c,i ? String(i):"N",144+105*Math.sin(a),174-105*Math.cos(a),14);
  }
  if(speed>1){
    // Point at the course over the ground on the heading-up rose.
    // The fixed yellow symbol remains aligned with the fuselage.
    c.save();c.translate(144,174);c.rotate(drift);
    path(c,green,2,0,-22,0,-91);
    path(c,green,3,0,-132,5,-124,0,-116,-5,-124,0,-132);
    c.restore();
  }
  if(plan?.exit){
    // Label the side opposite the taxiway, clear of the track vector.
    const [x,y]=p(plan.exit,0),side=plan.west ? 1:-1;
    const col=plan.late ? orange:blue;
    if(Math.hypot(x+side*60,y)<120){
      arc(c,x,y,5,col,0,360,3);
      path(c,col,2,x+side*5,y,x+side*24,y);
      text(c,plan.name,x+side*41,y,19,col);
    }
  }
  path(c,yellow,4,144,158,144,190,144,184,137,186,151,186);
  path(c,yellow,4,128,176,144,170,160,176);
  if(speed>1){
    text(c,"TRK "+course(track)+"°",68,322,17,green);
    text(c,nm+" NM",222,322,17,blue);
  }else text(c,"RANGE "+nm+" NM",144,322,17,blue);
  path(c,grey,2,0,342,288,342);
  const route=plan?.exit ? "BTV "+plan.name+"  /  "+Math.max(0,Math.round(plan.remaining(s)))+" M":
    signal && signal.d>0 ? "RWY "+signal.runway+"  /  "+(signal.d/1852).toFixed(1)+" NM":
    s.phase==="exit" || s.phase==="clearRunway" ? runway+"  /  "+s.exitName:
    s.taxiingIn ? stand+"  /  "+Math.round(s.toStop)+" M":
    s.towing18 && s.toStop>0 ? "RWY 18  /  "+Math.round(s.toStop)+" M":
    (s.alder ? "PORT ALDER  /  ":"GANNET BAY  /  ")+runway;
  text(c,route,144,363,18,plan?.late ? orange:green);
}

function engines(c:Pen,s:Circuit){
  const reversing=s.reverseSelected || s.controls.reversers>0;
  const deployed=s.reverseSelected && s.controls.reversers===1;
  text(c,"ENGINES    N1 %",144,15,19);
  path(c,grey,1,144,30,144,298);
  path(c,grey,1,4,163,284,163);
  s.n1.forEach((rpm,i)=>{
    const x=i%2 ? 216:72,y=i>1 ? 222:85;
    const core=s.cores[i],mode=core.mode(rpm);
    const col=mode==="RUN" ? green:mode==="OFF" ? white:orange;
    text(c,"ENG "+(i+1),x-31,y-45,16,blue);
    const stroke=s.controls.sleeve(i)?.position;
    if(stroke!==undefined && (stroke || s.reverseSelected))text(c,"REV",x+27,y-45,16,stroke===1 && s.reverseSelected ? green:orange);
    else text(c,mode,x+27,y-45,16,col);
    arc(c,x,y,32,white,175,362,3);
    arc(c,x,y,32,"#fd5c36",354,365,4);
    const angle=(180+rpm*1.78)*rad;
    path(c,col,4,x,y,x+31*Math.cos(angle),y+31*Math.sin(angle));
    text(c,rpm.toFixed(1),x,y+13,22,col);
    text(c,"N2",x-60,y+36,16,blue,"left");
    text(c,Math.round(core.n2)+"%",x-5,y+36,16,white,"right");
    text(c,"N3",x+5,y+36,16,blue,"left");
    text(c,Math.round(core.n3)+"%",x+60,y+36,16,white,"right");
    text(c,"EGT",x-34,y+58,17,blue);
    text(c,Math.round(core.egt)+"°C",x+17,y+58,18,core.lit ? green:white);
  });
  path(c,grey,2,0,300,288,300);
  const forward=s.parkBrake ? "PARK BRK":s.tow<1 ? "TOW CONNECTED":s.lever ? "THR "+Math.round(s.lever*100)+"%":"THR IDLE";
  const reverse=!s.reverseSelected ? "REV STOW":!deployed ? "REV DEPLOY":
    s.reversePower ? "REV "+Math.round(s.reversePower*100)+"%":"REV IDLE";
  text(c,reversing ? reverse:forward,144,320,19,reversing && !deployed ? orange:green);
  const apu=s.apu;
  if(apu.mode==="OFF")text(c,s.caption.toUpperCase(),144,357,15,blue);
  else{
    text(c,"APU   N1 "+Math.round(apu.n1)+"%   "+apu.mode,144,357,17,apu.available ? green:blue);
  }
}

// Use the existing lower system display for the after-start check.
// Blue is the requested check, green the achieved surface positions.
function controlPage(c:Pen,s:Circuit){
  const a=s.controls,q=s.check;
  text(c,"F/CTL",144,19,21);
  path(c,grey,2,9,37,279,37);
  text(c,q.axis!.toUpperCase()+"   "+q.label.toUpperCase(),144,55,19,q.reached ? green:blue);
  text(c,"SPLR",144,89,15);
  text(c,"AIL",144,175,15);
  text(c,"ELEV",144,253,15);
  const gauge=(x:number,y:number,angle:number)=>{
    const h=y-.92*angle;
    path(c,grey,4,x,y-29,x,y+32);
    for(const dy of [-29,0,32])path(c,white,2,x-6,y+dy,x+6,y+dy);
    path(c,green,3,x+9,h-4,x,h,x+9,h+4);
    text(c,String(Math.round(angle)),x,y+49,16,green);
  };
  for(const side of [-1,1]){
    for(let i=1;i<=8;i++){
      const x=144-side*(22+i*13),y=96+3*i;
      fill(c,white,x-5,y,10,2);
      const h=36*a.spoiler(side,i);
      if(h>.5)fill(c,green,x-3,y-h,6,h);
    }
    for(let i=0;i<3;i++)gauge(144-side*(48+33*i),166,deg*a.aileron(side,i,s.flaps));
    for(let i=0;i<2;i++)gauge(144-side*(49+44*i),258,a.elevators.drives[i].angle);
  }
  path(c,white,2,55,344,55,335,233,335,233,344);
  path(c,white,2,144,330,144,340);
  const x=144+89*a.yaw;
  path(c,green,3,x-6,348,x,338,x+6,348);
  const angle=Math.round(rudderDegrees(a.yaw));
  text(c,"RUD   "+Math.abs(angle)+"°"+(angle ? angle>0 ? " R":" L":""),144,366,18,green);
}

function systems(c:Pen,s:Circuit){
  if(s.check.axis)return controlPage(c,s);
  const {gear,flap,slat}=readings(s);
  text(c,"WHEEL    /    F CTL",144,21,20);
  const b=s.brakes;
  text(c,"BRK °C",65,54,16);
  const mode=s.parkBrake ? "PARK":b.limited ? "A/SKID":b.target ? "AUTO":b.decel>.03 ? "PEDAL":"";
  text(c,mode,65,83,18,mode==="A/SKID" ? orange:green);
  path(c,white,3,144,47,144,180,144,127,16,158,144,116,272,158,144,127);
  // Show the actual eight panel angles per side, including partial
  // deployment when only the aft trucks have reached the pavement.
  const lever=s.controls.brakeLever;
  const state=s.controls.dump ? "GND SPLR":lever ? "BRK "+Math.round(lever*100)+"%":
    s.manual?.armed ? "ARMED":"";
  if(state)text(c,state,66,106,14,green);
  for(const side of [-1,1])for(let i=1;i<=8;i++){
    const x=144-side*(i*14+5),y=110+i*4.6,h=22*s.controls.spoiler(side,i);
    fill(c,white,x-5,y,10,2);
    if(h>.5)fill(c,green,x-3,y-h,6,h);
  }
  const col=gear==="DOWN" ? green:gear==="UP" ? grey:orange;
  // Looking forward. Positive body Z is port. Each number is the
  // hottest indicated axle on that truck, with mean pressure below.
  for(const [x,y,n,i] of [[144,77,1,-1],[37,161,2,4],[251,161,2,0],[106,156,3,6],[182,156,3,2]]){
    for(let j=0;j<n;j++)for(const a of [-11,3])fill(c,col,x+a,y+j*12,8,10);
    if(i<0)continue;
    const first=b.pairs[i],second=b.pairs[i+1];
    const t=Math.round(Math.max(first.indicated,second.indicated));
    text(c,String(t),x,209,20,t>=300 ? orange:green);
    fill(c,grey,x-24,226,48,5);
    fill(c,blue,x-24,226,24*(first.pressure+second.pressure),5);
  }
  text(c,"GEAR "+gear,72,261,17,col===grey ? white:col);
  text(c,"N/W "+Math.round(-s.steering*deg)+"°",216,261,17,green);
  const {stabilizer,pitch,yaw}=s.controls;
  const rudder=Math.round(rudderDegrees(yaw)),pointer=222+44*yaw;
  // Keep the indication above the scale, clear of fully raised spoilers.
  text(c,"RUD",173,54,16,white,"left");
  text(c,Math.abs(rudder)+"°"+(rudder ? rudder>0 ? " R":" L":""),271,54,18,green,"right");
  path(c,white,2,178,82,178,74,266,74,266,82);
  path(c,white,2,222,69,222,79);
  path(c,green,3,pointer-5,87,pointer,77,pointer+5,87);
  function position(label:string,x:number,value:number){
    text(c,label,x,288,15,white,"left");
    text(c,Math.abs(value).toFixed(1)+"°"+(Math.abs(value)<.05 ? "":value>0 ? " UP":" DN"),x+124,288,16,green,"right");
  }
  position("THS",9,stabilizer);
  position("ELEV",152,elevatorDegrees(pitch));
  const h=s.highLift;
  function travel(label:string,x:number,deg:number,amount:number,target:number){
    text(c,label+" "+deg+"°",x+53,329,17,white);
    fill(c,grey,x,352,106,8);fill(c,green,x,352,106*amount,8);
    fill(c,blue,x+106*target-2,347,4,18);
  }
  travel("SLATS",21,slat,s.slats,h.slatTarget/23);
  travel("FLAPS",161,flap,s.flaps,h.flapTarget/33);
}
function flightPlan(c:Pen,s:Circuit){
  if(s.alder){
    const south=s.landingRunway==="18";
    text(c,"F-PLN   PORT ALDER",144,21,20);
    fill(c,grey,0,45,288,30);text(c,s.taxiingIn ? "TAXI    D → W1":s.towing18 ? "W1 → D → 18":"MANUAL    RWY "+s.landingRunway,144,61,18,green);
    text(c,south ? "DEPARTURE":"SOUTH INLET",144,117,18);
    text(c,south ? "180°     VR "+s.fuel.rotation:"360°     3.0°",144,155,18,green);
    text(c,south ? "AVAILABLE  "+(strip.start-release18)+" M":"LENGTH  "+(strip.start-strip.end)+" M",144,211,18);
    text(c,"WIDTH     "+strip.halfWidth*2+" M",144,248,18);
    const extra=south ? stopway.south-strip.start:strip.end-stopway.north;
    text(c,"STOPWAY   "+extra+" M",144,285,18,orange);
    if(s.taxiingIn)text(c,Math.round(s.toStop)+" M TO W1",144,356,16,green);
    else text(c,"SHORT FIELD",144,356,16,orange);
    return;
  }
  text(c,"F-PLN   GANNET BAY",144,21,20);
  fill(c,grey,0,45,288,30);text(c,"FROM B3    RWY "+s.runway,144,61,18,green);
  const legs=s.eastbound ?
    ["E1         HOLD","09L        T/O","STRAIT    CLB","EAST      TURN","BAY       WEST","SOUND     APP"]:
    ["E4         HOLD","27R        T/O","SOUND     CLB","RIDGE     TURN","BAY       EAST","LANTERN   APP"];
  legs.push(s.landingRunway+"       LAND",s.exitName+"     B3 IN");
  const names=["taxi","roll","climb","ridge","coast","turn","flare","exit"];
  const phase=Object.keys(captions).indexOf(s.guide?.leg??s.phase);
  const current=s.manual?.vacate.exit ? (s.height ? 6:7):s.pilot ? -1:
    Math.max(0,names.filter(name=>Object.keys(captions).indexOf(name)<=phase).length-1);
  legs.forEach((leg,i)=>{
    if(i===current)fill(c,"#163d44",0,87+i*30,288,30);
    text(c,leg,144,103+i*30,18,i===current ? green:white);
  });
  text(c,s.phase==="parking" ? s.toStop.toFixed(1)+" M TO B3":s.caption.toUpperCase(),144,356,15,blue);
}

// Each touch goes through the cockpit camera and the actual screen UV.
// Keep the load keys in the middle, clear of the throttle on short phones.
const keyTop=132,keyHeight=84;
export function fuelKey(x:number,y:number){
  if(y>=keyTop && y<keyTop+keyHeight && x>=0 && x<288)return Math.floor(x/96);
}

function fuel(c:Pen,s:Circuit){
  const tank=s.fuel,loading=s.canLoad;
  const mass=(kg:number)=>Math.round(kg).toString();
  text(c,"FUEL",12,19,21,white,"left");
  text(c,"KG",276,19,17,blue,"right");
  path(c,grey,2,10,36,278,36);
  text(c,"FOB",72,53,17);
  text(c,"GROSS WT",216,53,17);
  text(c,mass(tank.remaining),72,80,26,tank.remaining ? green:orange);
  text(c,mass(tank.gross),216,80,26,green);
  const heavy=tank.gross>referenceMass;
  text(c,"VR "+tank.rotation+" KT",72,111,17,blue);
  text(c,heavy ? "ABOVE MLW":"ZFW "+mass(zeroFuel),216,111,17,heavy ? orange:white);
  if(loading){
    for(const [i,kg] of fuelLoads.entries()){
      const x=i*96,selected=tank.block===kg;
      fill(c,selected ? green:blue,x+4,keyTop+3,88,keyHeight-6);
      fill(c,selected ? "#0b3726":"#102433",x+6,keyTop+5,84,keyHeight-10);
      text(c,"LOAD",x+48,keyTop+24,16,selected ? green:blue);
      text(c,kg/1000+" T",x+48,keyTop+53,22,selected ? green:white);
    }
  }else{
    // Schematic left and right feeds with their actual engine valves.
    for(const d of [-1,1]){
      const x=144+d*8;
      path(c,white,2,x,136,x+d*120,173,x+d*120,193,x+d*78,195,x+d*40,182,x,182,x,136);
      for(const n of [0,1]){
        const at=x+d*(45+52*n),i=d<0 ? 1-n:2+n;
        const open=tank.flow[i]>0,col=open ? green:white;
        path(c,col,2,at,171,at,202);
        fill(c,"#03090f",at-9,172,18,18);
        arc(c,at,181,9,col);
        path(c,col,2,at-(open ? 0:9),181-(open ? 9:0),at+(open ? 0:9),181+(open ? 9:0));
      }
    }
    text(c,"USED "+mass(tank.used),144,201,15,green);
  }
  text(c,"FUEL FLOW  KG/H",144,236,17,blue);
  for(let i=0;i<4;i++){
    const x=36+i*72;
    text(c,"ENG "+(i+1),x,262,15);
    text(c,mass(tank.flow[i]*3600),x,284,20,tank.flow[i] ? green:white);
  }
  path(c,grey,2,10,305,278,305);
  text(c,"APU",52,325,16);text(c,"TOTAL",189,325,16);
  text(c,mass(tank.auxiliary*3600),52,353,21,green);
  text(c,mass(tank.flow.reduce((sum,v)=>sum+v,tank.auxiliary)*3600),189,353,21,green);
}

// Eight physical displays share six canvases. Changing a camera never
// creates another texture. Stop rewriting pages when the aircraft is idle.
export function instruments(){
  const screens=[primary,navigation,engines,flightPlan,systems,fuel].map(draw=>{
    const map=canvasMap(288,384,()=>{});
    const pen=map.image.getContext("2d")!;
    const material=new T.MeshBasicMaterial({map,toneMapped:false});
    return {material,paint(s:Circuit){
      fill(pen,"#03090f",0,0,288,384);draw(pen,s);map.needsUpdate=true;
    }};
  });
  let last=-Infinity,key="";
  return {screens,update(s:Circuit,night:number){
    for(const {material} of screens)material.color.setScalar(1-.27*night);
    if(s.elapsed-last<.085 && s.elapsed>=last)return;
    last=s.elapsed;
    const next=[s.runway,s.phase,s.guide?.leg,s.u,s.v,s.height,s.yaw,s.motion.east,s.motion.south,
      s.pitch,s.bank,s.gear,s.flaps,s.slats,s.highLift.label,s.highLift.locked,s.highLift.relief,s.steering,s.airspeed,s.climbRate,s.lever,
      s.controls.sleeve(1)?.position,s.controls.sleeve(2)?.position,s.controls.pitch,s.controls.stabilizer,s.controls.yaw,s.reverseSelected,s.reversePower,
      s.check.axis,s.check.target,s.check.reached,s.controls.roll,s.controls.middleRoll,
      s.controls.spoilerRevision,s.controls.brakeLever,s.controls.dump,s.manual?.armed,
      s.manual?.vacate.exit,s.manual?.vacate.active,s.manual?.vacate.late,
      s.parkBrake,s.brakes.limited,s.brakes.achieved,s.brakes.target,
      ...s.brakes.pairs.map(p=>Math.round(p.indicated)*100+Math.round(48*p.pressure)),
      s.apu.mode,Math.round(s.apu.n1),...s.n1,s.canLoad,s.fuel.block,Math.round(s.fuel.remaining),
      ...s.fuel.flow.map(rate=>Math.round(rate*3600)),Math.round(s.fuel.auxiliary*3600),
      ...s.cores.map((core,i)=>[core.mode(s.n1[i]),Math.round(core.n2),Math.round(core.n3),Math.round(core.egt)])].join("/");
    if(next===key)return;
    key=next;
    for(const page of screens)page.paint(s);
  }};
}
