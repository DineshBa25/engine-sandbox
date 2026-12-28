import {bay,bayPoint,departurePath,departureProgress,e4,lineupStation,gatePath,gateProgress,gateStation,nextBend} from "../gannet";
import {mainStation,wheelbase} from "./taxi";
import type {Jet} from "./flight";

export function canReachGate(s:Jet){
  const u=bay.z-s.z;
  return u>=0 && u<bay.exit-bay.radius-5 && Math.abs(s.x-bay.x)<3 && Math.sin(s.heading)>.998;
}
export function bayTaxi(s:Jet){
  const d=gateProgress(bay.z-s.z-mainStation*Math.sin(s.heading),s.x+mainStation*Math.cos(s.heading)-bay.x);
  if(d>=gateProgress(bay.exit+bay.radius,bay.parallel)){
    s.flaps=0;
    s.leg=d>gateStation-135 ? "Stand B2":"Taxi B2";
  }
  function aim(station:number){
    const [u,v]=gatePath(station);
    return [...bayPoint(u,v)];
  }
  return {d,aim,toTurn:nextBend(d),remaining:gateStation-wheelbase-d};
}

export function onDepartureLane(s:Jet){
  const u=bay.z-s.z;
  return u>bay.gate-50 && u<e4.u-bay.radius-15 && Math.abs(s.x-bay.x-bay.parallel)<1 && Math.sin(s.heading)>.998;
}

// Stop early enough to see the signs and both solid bars from the pilot seat.
const hold=departureProgress(e4.u,e4.hold+29+wheelbase);
const bend=lineupStation-bay.radius*Math.PI/2;
export function departBay(s:Jet){
  const d=departureProgress(bay.z-s.z-mainStation*Math.sin(s.heading),s.x+mainStation*Math.cos(s.heading)-bay.x);
  function aim(station:number){
    const [u,v]=departurePath(station);
    return [...bayPoint(u,v)];
  }
  if(d>lineupStation+24){
    s.heading=Math.atan2(Math.sin(s.heading),Math.cos(s.heading));
    s.leg="Departure";
  }
  return {d,aim,toTurn:d<0 ? -d:d>bay.radius*Math.PI/2 ? bend-d:0,
    remaining:s.leg==="Taxi E4" ? hold-d:Infinity};
}
