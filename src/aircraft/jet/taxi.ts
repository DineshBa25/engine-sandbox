import {atBay,bay,bayPaved,e4,grassAt,onAirportIsland} from "../gannet";
import {inWater} from "../../city/plan";
import {knots,onStopway,strip} from "../flight";
import {bayGrassCue,runwayBearing,stopwayCue} from "../runwayRecovery";
import {arrivalExit,exits,jetStand,paved,taxi,taxiPavement} from "../taxiways";
import {clamp,rad} from "./engines";
import type {Jet} from "./flight";

// Axle stations in the rendered 738. Positive X is aft, positive Z is port.
export const mainStation=1.67,noseStation=-13.93,mainOffset=2.855;
export const wheelbase=mainStation-noseStation;
export const maxSteer=78*rad;
export const maxCurvature=Math.tan(maxSteer)/wheelbase;

// The simulator has one shared ground steering axis. Small commands stay
// on the pedals. Larger commands blend in the tiller at taxi speeds.
// Speed scheduling is an assistance model for touch, key and pad users.
export function taxiSteering(command:number,speed:number){
  // Retain the fine correction around center used to counter split thrust.
  const pedal=clamp(command*.584/(1+(speed/9)**2),-7*rad,7*rad);
  const kts=speed*knots;
  const fade=clamp((25-kts)/15);
  const authority=(maxSteer-7*rad)*fade*fade*(3-2*fade)/(1+(kts/6)**2);
  const hand=clamp((Math.abs(command)-.2)/.8);
  return pedal+Math.sign(command)*authority*hand*hand;
}

export function atGate(s:Jet){
  if(s.height || s.speed>.1 || !s.brake || Math.cos(s.heading)>-.995)return false;
  return Math.abs(s.x+noseStation*Math.cos(s.heading)-bay.x-bay.stop)<1.5 &&
    Math.abs(bay.z-s.z-noseStation*Math.sin(s.heading)-bay.gate)<2;
}

function clearOfStands(x:number,z:number){
  return x<taxi.minX || x>taxi.maxX || z>=-92 || (Math.abs(x-jetStand.x)<=jetStand.halfWidth && z>=-115);
}

function hitsStands(s:Jet,cos:number,sin:number){
  if(s.z>=-70 || s.z< -136)return false;
  // The swept wingtips pass behind the main axle on the turn to J1.
  const tipX=s.x+5.3*cos,tipZ=s.z+5.3*sin;
  return !clearOfStands(tipX+17.9*sin,tipZ-17.9*cos) ||
    !clearOfStands(tipX-17.9*sin,tipZ+17.9*cos) ||
    !clearOfStands(s.x-18.7*cos,s.z-18.7*sin) ||
    !clearOfStands(s.x+20.77*cos,s.z+20.77*sin);
}

function contact(s:Jet,remote:boolean,x:number,z:number,share:number){
  if(remote ? grassAt(bay.z-z,x-bay.x):!paved(x,z,0))s.grass+=share;
  else if(!remote && onStopway(x,z))s.stopway=true;
}

// Approximate static load shares. A nose wheel reaching the edge should
// not put both main trucks on grass, or take control away from the pilot.
export function wheelSurface(s:Jet){
  s.grass=0;
  s.stopway=false;
  if(s.height || s.failed)return;
  const remote=atBay(s);
  if(remote ? !onAirportIsland(bay.z-s.z,s.x-bay.x):inWater(s.x,s.z)){
    s.failed="Water contact";
    return;
  }
  const cos=Math.cos(s.heading),sin=Math.sin(s.heading);
  if(!remote && hitsStands(s,cos,sin)){
    s.failed="Stand collision";
    return;
  }
  const x=s.x+mainStation*cos,z=s.z+mainStation*sin;
  contact(s,remote,x-mainOffset*sin,z+mainOffset*cos,.44);
  contact(s,remote,x+mainOffset*sin,z-mainOffset*cos,.44);
  contact(s,remote,s.x+noseStation*cos,s.z+noseStation*sin,.12);
}

export function onJetPavement(s:Jet,taxiing:boolean){
  if(atBay(s)){
    if(!taxiing || s.speed*knots>25)return bayPaved(s.x,s.z,3.6,false);
    const cos=Math.cos(s.heading),sin=Math.sin(s.heading);
    const x=s.x+mainStation*cos,z=s.z+mainStation*sin;
    return bayPaved(x-mainOffset*sin,z+mainOffset*cos,.44,true)
      && bayPaved(x+mainOffset*sin,z-mainOffset*cos,.44,true)
      && bayPaved(s.x+noseStation*cos,s.z+noseStation*sin,.31,true);
  }
  // Strict clearance for planned operations. Free rolling uses wheelSurface.
  if(!taxiing || s.speed*knots>25)
    return s.x>=strip.end && s.x<=strip.start && Math.abs(s.z)<=strip.halfWidth-3.6;
  const cos=Math.cos(s.heading),sin=Math.sin(s.heading);
  if(hitsStands(s,cos,sin))return false;
  const x=s.x+mainStation*cos,z=s.z+mainStation*sin;
  return taxiPavement(x-mainOffset*sin,z+mainOffset*cos,.44)
    && taxiPavement(x+mainOffset*sin,z-mainOffset*cos,.44)
    && taxiPavement(s.x+noseStation*cos,s.z+noseStation*sin,.31);
}

// Cross-track error is positive to the pilot's right on the J1 lead-in.
// Use the same nose wheel reference for the stand display, the parking
// message and the interlock on the tractor call.
export function standPosition(s:Jet){
  const dx=s.x-jetStand.x;
  if(s.height>0 || Math.abs(dx)>=jetStand.halfWidth || s.z>=taxi.parallel-2 || Math.sin(s.heading)<=.77)return;
  const remaining=s.z+noseStation*Math.sin(s.heading)-jetStand.stop;
  const offset=dx+noseStation*Math.cos(s.heading);
  const aligned=Math.abs(offset)<=2 && Math.abs(Math.cos(s.heading))<=.13;
  const parked=aligned && Math.abs(remaining)<=1.5 && s.brake && s.speed<.1;
  return {remaining,offset,aligned,parked};
}

export function taxiCue(s:Jet){
  if(!s.height && !s.failed && s.stopway && !s.grass)return stopwayCue(s.speed);
  if(!s.height && !s.failed && s.grass){
    if(atBay(s))return bayGrassCue(bay.z-s.z,s.x-bay.x,s.heading);
    return runwayBearing(s.z,Math.min(strip.start,Math.max(strip.end,s.x))-s.x,s.heading);
  }
  if(s.height>0 || s.auto || s.failed || s.speed*knots>25)return;
  if(atBay(s)){
    if(atGate(s))return "B2 · Parked";
    if(s.returning && s.landingTime<0){
      if(Math.abs(s.x-bay.x)<bay.width/2)return "Gannet · 27R";
      const toExit=e4.u-(bay.z-s.z);
      if(Math.abs(toExit)<16)return "E4 · Hold 27R";
      if(toExit>0)return "E4 · "+Math.round(toExit)+" m";
    }
    if(Math.abs(s.x-bay.x)<bay.width/2)return "Gannet · 09L";
    if(Math.abs(s.x-bay.x-bay.separation)<bay.width/2)return "Gannet · 09R";
    return "Gannet Bay";
  }
  if(s.z>-4){
    if(s.landingTime>=0 && s.x<exits[1].x && s.x>arrivalExit.x-10 && Math.cos(s.heading)>.8){
      const distance=s.x-arrivalExit.x-taxi.radius;
      return distance<3 ? "Taxi C →":"Exit C · "+Math.round(distance)+" m";
    }
    return;
  }
  if(s.tug?.phase==="clear" && s.landingTime<0){
    const a=exits[0];
    if(s.z<taxi.apron && s.x<a.x-16)return "Taxi A · "+Math.round(a.x-s.x)+" m";
    if(Math.abs(s.x-a.x)<18 && s.z< -16 && Math.sin(s.heading)<-.5){
      const gap=taxi.hold-(s.z-18.7*Math.sin(s.heading));
      return gap>10 ? "Hold line · "+Math.round(gap)+" m":gap>=0 ? "Hold short":"Runway 36";
    }
  }
  if(s.z>taxi.apron){
    const exit=exits.find(e=>Math.abs(e.x-s.x)<16);
    if(exit)return "Taxi "+exit.name;
  }
  if(s.z>-42)return;
  const stand=standPosition(s);
  if(stand){
    if(stand.remaining< -1.5)return "J1 · Past stop";
    if(stand.remaining<=1.5){
      if(!stand.aligned)return "J1 · Align";
      return stand.parked ? "J1 · Parked":"J1 · Stop";
    }
    return "J1 · "+Math.round(stand.remaining)+" m";
  }
  return "J1 · "+Math.round(Math.abs(s.x-jetStand.x))+" m";
}
