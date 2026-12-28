import {atBay} from "../gannet";
import {degrees,feet} from "../flight";
import {clamp} from "./engines";
import {vRef,type Jet} from "./flight";
import {director,type ControlDemand,type Leg} from "./guidance";
import type {Pilot} from "./ranges";
import {taxiLeg} from "./taxiGuide";

export function flightDirectors(switches:readonly [boolean,boolean]=[true,true]){
  return {
    on:[...switches] as [boolean,boolean],flyover:false,
    leg:undefined as Leg|undefined,turnBias:0,next:0,pitch:0,bank:0,knots:0
  };
}

// Keep the flight plan advancing when the pilot disconnects CMD. The
// director normally writes lever, trim and flap selections to the jet.
// For hand flight run it on an isolated set of scalar inputs at 20 Hz.
// No actuator, engine, gear or taxi command is passed back to the pilot.
export function sampleCommands(s:Jet,guided:ControlDemand|undefined,q:number,mass:number){
  const fd=s.fd;
  if(s.landingTime>=0 || s.start==="hangar" || fd.flyover ||
    (!s.height && (s.brake || s.throttle<.65 || (s.auto && taxiLeg(s))))){
    fd.leg=undefined;
    fd.next=0;
    return;
  }
  let profile=s,request=guided;
  if(!request){
    if(s.elapsed+1e-6<fd.next)return;
    fd.next=s.elapsed+.05;
    const leg=s.leg==="Final" ? "Final":fd.leg??(taxiLeg(s) ? "Departure":s.leg);
    // A manual taxi may have gone through north several times. Circuit
    // turns expect a heading that increases through east to the south.
    const axis=atBay(s) ? (s.returning ? -Math.PI/2:Math.PI/2):0;
    const reference=leg==="Base turn" ? Math.PI*1.5:leg==="City" ? Math.PI:
      leg==="Harbor turn" ? Math.PI/2:0;
    const angle=axis+reference;
    const heading=angle+Math.atan2(Math.sin(s.heading-angle),Math.cos(s.heading-angle));
    profile={...s,heading,leg,turnBias:fd.turnBias,recoveryWind:!!s.windZ};
    request=director(profile,q,mass,0);
  }
  if(request.pitchTarget===undefined || request.bankTarget===undefined){
    fd.leg=undefined;
    return;
  }
  fd.leg=profile.leg;
  fd.turnBias=profile.turnBias;
  // Retain the selected speed on a missed approach disconnect. For a
  // hand-flown final, Vref is an indicated speed at every altitude.
  fd.knots=!guided && profile.leg==="Go-around" ? s.referenceKnots:
    !guided && (profile.leg==="Final" || profile.leg==="Flare") ? vRef:profile.referenceKnots;
  fd.pitch=request.pitchTarget;
  fd.bank=request.bankTarget;
}

// Split-axis cues are fly-to errors. An upright magenta bar to the right
// requests more right bank. A horizontal bar above the wings requests pitch up.
export function commands(s:Jet,seat:Pilot){
  const fd=s.fd;
  if(!fd.on[seat] || !fd.leg || s.failed || s.stalled || s.warning || s.overspeed ||
    Math.abs(s.bank)>Math.PI/3 || s.landingTime>=0 ||
    fd.leg==="Flare" || (fd.leg==="Final" && s.height*feet<50))return;
  return {
    leg:fd.leg,speed:Math.round(fd.knots),
    roll:clamp((fd.bank-s.bank)*degrees,-25,25),
    pitch:clamp((fd.pitch-s.pitch)*degrees,-12,12)
  };
}
