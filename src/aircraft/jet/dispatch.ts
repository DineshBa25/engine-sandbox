import {atBay} from "../gannet";
import {crossFuel} from "./crossing";
import type {Jet} from "./flight";
import type {Pilot} from "./ranges";
import {atGate,standPosition} from "./taxi";

export type Route="circuit"|"outbound"|"home";
export type Computer={
  seat:Pilot;
  page:"RTE"|"LEGS"|"PROG"|"NAV";
  draft?:Route;
  armed?:boolean;
  engines?:boolean;
};
export type ComputerKey=Computer["page"]|"PREV"|"NEXT"|"EXEC"|"ACTIVATE"|"ERASE"|"CIRCUIT"|"CROSSING";

export function activeRoute(s:Jet):Route{
  return s.returning ? "home":s.gannet ? "outbound":"circuit";
}

export function routeLock(s:Jet){
  if(s.start==="hangar")return "Start at a stand or on the runway";
  if(s.failed || s.height>0)return "View only in flight";
  if(s.auto && s.leg!=="Hold short")return "Guidance active";
  if(!s.brake || s.speed>=.08)return "Stop and set Park to change route";
  if(s.landingTime>=0 && !standPosition(s)?.parked && !atGate(s))return "Park at the stand for a new route";
}

export function openComputer(s:Jet,seat:Pilot):Computer{
  return {seat,page:seat ? "PROG":routeLock(s) ? "NAV":"RTE"};
}

// A review belongs to the open CDU. Only EXEC writes to the aircraft.
// Recheck the departure field and dispatch fuel on every commit.
function canSelect(s:Jet,route:Route){
  return !routeLock(s) && atBay(s)===(route==="home") &&
    (route==="circuit" ? s.fuel>600:s.fuel>=crossFuel);
}

export function computerKey(s:Jet,c:Computer,key:ComputerKey){
  switch(key){
    case "RTE":case "LEGS":case "PROG":case "NAV":
      c.page=key;
      c.engines=false;
      break;
    case "PREV":case "NEXT":
      if(c.page==="PROG")c.engines=!c.engines;
      break;
    case "CROSSING":case "CIRCUIT":{
      const route=key==="CIRCUIT" ? "circuit":atBay(s) ? "home":"outbound";
      if(c.page!=="RTE" || !canSelect(s,route))return;
      c.draft=route===activeRoute(s) ? undefined:route;
      c.armed=false;
      break;
    }
    case "ACTIVATE":
      if(c.draft && canSelect(s,c.draft))c.armed=true;
      break;
    case "EXEC":
      if(!c.armed || !c.draft || !canSelect(s,c.draft))return;
      s.missed=false;
      s.gannet=c.draft==="outbound";
      s.returning=c.draft==="home";
      c.page="RTE";
      c.draft=undefined;c.armed=false;
      break;
    case "ERASE":
      c.page="RTE";
      c.draft=undefined;c.armed=false;
      break;
  }
}

export function routeOptions(s:Jet){
  const crossing=atBay(s) ? "home":"outbound";
  return {local:canSelect(s,"circuit"),crossing:canSelect(s,crossing)};
}
