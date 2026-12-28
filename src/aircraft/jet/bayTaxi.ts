import {bay,bayPoint,gatePath,gateProgress,gateStation,nextBend} from "../gannet";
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
