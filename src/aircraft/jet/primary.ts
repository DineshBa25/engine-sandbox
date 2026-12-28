import {degrees,feet} from "../flight";
import {vRef,type Jet} from "./flight";
import {clamp,rad} from "./engines";
import {ink,white,amber,green,rose,label,line,type Brush} from "./glass";
import {commands} from "./commandBars";
import type {Pilot} from "./ranges";
import {modeState} from "./modePanel";
import {direction,navigationData} from "./navigation";
import {landingSignal} from "./ils";

// Express the ground vector in the moving pitch ladder's coordinates.
// Both the vector and the navigation display use the same wind and slip.
export function flightPathAngles(s:Jet){
  const {track,ground}=navigationData(s),offset=track-s.heading;
  return {drift:Math.atan2(Math.sin(offset),Math.cos(offset))*degrees,
    path:Math.atan2(s.climb,ground)*degrees};
}

function vector(c:Brush,s:Jet){
  const {drift,path}=flightPathAngles(s);
  const x=3.4*drift,y=3.4*(s.pitch*degrees-path);
  c.save();c.rotate(-s.bank);c.translate(x,y);
  c.beginPath();
  c.arc(0,0,4.6,0,2*Math.PI);
  c.moveTo(-11,0);c.lineTo(-5,0);
  c.moveTo(5,0);c.lineTo(11,0);
  c.moveTo(0,-5);c.lineTo(0,-10);
  c.lineWidth=3.5;c.strokeStyle=ink;c.stroke();
  c.lineWidth=1.7;c.strokeStyle=white;c.stroke();
  c.restore();
}

function risingRunway(c:Brush,loc:number,heightFt:number){
  if(Math.abs(loc)>1 || heightFt>=2500)return;
  const x=48*loc,y=7+41*clamp(heightFt/200);
  c.beginPath();
  c.moveTo(x-5,y);c.lineTo(x+5,y);c.lineTo(x+11,y+10);c.lineTo(x-11,y+10);c.closePath();
  c.fillStyle=ink;c.fill();c.strokeStyle=green;c.lineWidth=2;c.stroke();
  line(c,x,y+1,x,y+16,rose,2.5);
}

function bars(c:Brush,target:NonNullable<ReturnType<typeof commands>>){
  const x=target.roll*1.65,y=-target.pitch*3.4;
  for(const [colour,width] of [[ink,5],[rose,3]] as const){
    line(c,x,-42,x,42,colour,width);
    line(c,-45,y,45,y,colour,width);
  }
}

function horizon(c:Brush,s:Jet,target:ReturnType<typeof commands>,loc?:number){
  c.save();
  c.translate(122,115);
  c.beginPath();c.rect(-71,-86,142,154);c.clip();
  c.save();
  c.rotate(-s.bank);
  c.translate(0,s.pitch*degrees*3.4);
  c.fillStyle="#197ccc";c.fillRect(-400,-720,800,720);
  c.fillStyle="#96532f";c.fillRect(-400,0,800,720);
  line(c,-180,0,180,0,white,2);
  c.beginPath();c.rect(-49,-48-s.pitch*degrees*3.4,98,104);c.clip();
  for(let i=-40;i<=40;i+=2.5){
    if(!i || Math.abs(i-s.pitch*degrees)>12)continue;
    const y=-3.4*i,w=i%10===0 ? 24:i%5===0 ? 12:6;
    line(c,-w,y,w,y,white,1.5);
    if(w===24)for(const side of [-1,1])label(c,String(Math.abs(i)),36*side,y+4,12);
  }
  c.restore();
  // During flare the runway rises behind the velocity marker.
  if(loc!==undefined)risingRunway(c,loc,s.height*feet);
  if(s.flightPathVector && s.height>0)vector(c,s);
  // Stationary bank scale. The sky pointer and slip bar move together.
  for(const bank of [-45,-30,-20,-10,0,10,20,30,45]){
    c.save();c.rotate(bank*rad);
    line(c,0,-79,0,bank%30===0 ? -68:-74,white,bank%30===0 ? 3:2);
    c.restore();
  }
  c.save();c.rotate(-s.bank);
  c.beginPath();c.moveTo(0,-68);c.lineTo(-6,-57);c.lineTo(6,-57);c.closePath();
  c.fillStyle=white;c.fill();
  const slip=clamp(s.slip*degrees*2,-24,24);
  line(c,slip-6,-53,slip+6,-53,white,4);
  c.restore();
  if(target)bars(c,target);
  for(const side of [-1,1]){
    c.beginPath();c.moveTo(56*side,0);c.lineTo(21*side,0);c.lineTo(21*side,8);
    c.strokeStyle=white;c.lineWidth=7;c.stroke();
    c.strokeStyle=ink;c.lineWidth=4;c.stroke();
  }
  c.fillStyle=ink;c.fillRect(-4,-4,8,8);
  c.strokeStyle=white;c.lineWidth=1.5;c.strokeRect(-4,-4,8,8);
  c.restore();
}

function tape(c:Brush,value:number,speed:boolean,target?:number){
  const x=speed ? 24:230,delta=speed ? 10:100;
  const edge=speed ? 47:205;
  c.save();
  c.beginPath();c.rect(x-24,29,49,173);c.clip();
  c.fillStyle="#354653";c.fillRect(x-24,29,49,173);
  const first=Math.floor(value/delta);
  for(let i=Math.max(first-3,0);i<=first+4;i++){
    const y=115+29*(value/delta-i);
    if(Math.abs(y-115)>20)label(c,String(i*delta),x+(speed ? -3:3),y+5,speed ? 14:13);
    line(c,edge,y,edge+(speed ? -6:6),y,white,1.7);
    line(c,edge,y-14.5,edge+(speed ? -3:3),y-14.5,white,1.5);
  }
  c.restore();
  // White outlined windows cover the moving tapes. A speed bug just
  // outside this frame stays visible even when exactly on target.
  const left=speed ? 1:204;
  c.fillStyle=ink;c.fillRect(left,100,51,30);
  c.strokeStyle=white;c.lineWidth=1.8;c.strokeRect(left,100,51,30);
  label(c,String(Math.round(value)),left+25.5,122,value<1000 ? 21:value<10000 ? 18:15);
  if(target!==undefined){
    const y=clamp(115+(value-target)*2.9,36,195);
    c.beginPath();c.moveTo(49,y);c.lineTo(58,y-6);c.lineTo(58,y+6);c.closePath();
    c.fillStyle=rose;c.fill();
  }
}

function deviation(c:Brush,value:number,vertical=false){
  c.save();
  if(vertical){c.translate(194,115);c.rotate(-Math.PI/2);}
  else c.translate(122,193);
  c.fillStyle=ink;c.fillRect(-59,-9,118,18);
  for(const x of [-48,-24,24,48]){
    c.beginPath();c.arc(x,0,3,0,2*Math.PI);
    c.strokeStyle=white;c.lineWidth=1.6;c.stroke();
  }
  line(c,0,-8,0,8);
  c.translate(48*clamp(value,-1,1),0);
  c.beginPath();c.moveTo(-6,0);c.lineTo(0,-7);c.lineTo(6,0);c.lineTo(0,7);c.closePath();
  c.lineWidth=2;c.strokeStyle=rose;c.stroke();
  if(Math.abs(value)<=1){c.fillStyle=rose;c.fill();}
  c.restore();
}

export function attitude(c:Brush,s:Jet,seat:Pilot=0){
  const modes=modeState(s),signal=landingSignal(s),target=commands(s,seat);
  const mode=modes.toga ? "TO/GA":modes.approach ? "APP":"LNAV VNAV";
  // The localizer can be received well before the aircraft slows for final.
  const landing=signal && (s.leg==="Final" || s.leg==="Flare" || s.fd.leg==="Final");
  const reference=modes.active ? Math.round(s.referenceKnots):target?.speed??(landing ? vRef:undefined);
  horizon(c,s,target,signal?.loc);
  tape(c,s.ias,true,reference);
  tape(c,s.height*feet,false);
  if(signal){
    deviation(c,signal.loc);
    if(signal.glide!==undefined)deviation(c,signal.glide,true);
  }
  if(reference!==undefined)label(c,String(reference),24,19,17,modes.active || target ? rose:green);
  // The flight modes disengage on touchdown. Automatic rollout and
  // taxi can still be steering and braking until the pilot takes over.
  const status=modes.active ? mode+" CMD":target ? mode+" FD":s.auto && !s.failed ? "AUTO "+s.leg.toUpperCase():"MANUAL";
  label(c,status,128,19,15,green);
  if(modes.active || target)label(c,modes.altitude,230,19,13,rose);
  label(c,"KT",25,221,13,green);label(c,"FT",230,221,13,green);
  const warning=s.stalled ? "STALL":s.overspeed ? "OVERSPEED":s.warning ? "HIGH AOA":"";
  const source=signal ? (signal.glide===undefined ? "LOC ":"ILS ")+signal.runway:"";
  label(c,warning || source,127,221,16,warning ? amber:white);
  label(c,direction(s.heading)+" MAG",54,247,17);
  label(c,"V/S",145,246,13,green);
  label(c,String(Math.round(s.climb*feet*6)*10),208,247,18);
}
