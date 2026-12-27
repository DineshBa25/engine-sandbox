import { bayOffsetAt, bayProgress, lanes, turnSign, usesBay, type Lane } from "./junctions";
import { forecourt, station as fuelStation } from "./fuel";
import { laneCenter, soundPier, type Point, type Pose } from "./plan";
import { ranks, routesFrom } from "./taxi/routes";
import { railStops } from "./rail/line";
import { club } from "./harbor/course";
import { shopParking, returnParking } from "./books/plan";
import { roadName } from "./streetNames";
import { parkingAt } from "./architecture/trail";
import { course, edge, gateway, stops, trailStart } from "./highlands/route";
import {garageStops,terraceStops} from "./parking/sites";
import {arrivals} from "./parking/hotels";

type Driver=Pick<Pose,"x"|"z"|"heading">;
export type Guidance={
  destination:string; points:Point[]; metres:number;
  instruction:"Turn left"|"Turn right"|"Continue"|"Arrive"|"Arrived"|"Rejoin road";
  next:number; street?:string; stage?:number;
};
const distance=(a:Point,b:Point)=>Math.hypot(b.x-a.x,b.z-a.z);
const onLane=(lane:Lane,d:number,offset=lane.offset)=>({
  x:lane.from.x+lane.dx*d-lane.dz*offset,
  z:lane.from.z+lane.dz*d+lane.dx*offset,
});
const along=(lane:Lane,p:Point)=>Math.max(0,Math.min(lane.length,
  (p.x-lane.from.x)*lane.dx+(p.z-lane.from.z)*lane.dz));

// Match position AND bearing, especially while cutting across an intersection.
// Bias the planned next lane just enough to avoid oscillating during a turn.
function match(p:Driver,route:Lane[]) {
  const vx=-Math.cos(p.heading),vz=-Math.sin(p.heading);
  let score=Infinity,matched=lanes[0];
  for(const lane of lanes) {
    const d=along(lane,p);
    const cost=distance(p,onLane(lane,d))+9*(1-vx*lane.dx-vz*lane.dz)
      -(lane===route[1] ? 1.5:0);
    if(cost<score) {score=cost;matched=lane;}
  }
  return matched;
}

function plan(start:Lane,d:number,target:Point,goal:Lane) {
  // Either side of the destination block works. Never instruct drivers to
  // make a U-turn mid-block if they overshoot the destination.
  const opposite=goal.to.exits.find(l=>l.to===goal.from)!;
  if(start===goal || start===opposite) {
    if(d<=along(start,target)) return [start];
  }
  const route=routesFrom(start,new Set());
  const options=[route(goal),route(opposite)].filter((path):path is Lane[]=>!!path);
  function cost(path:Lane[]) {
    return path.reduce((sum,lane,i)=>sum+(i===path.length-1 ? along(lane,target):lane.length)+
      (i && turnSign(path[i-1],lane) ? 22:0),0);
  }
  return options.sort((a,b)=>cost(a)-cost(b))[0];
}

export function directions(name:string,stop?:Driver & {name:string}) {
  const garage=garageStops.find(d=>d.name===name)??terraceStops.find(d=>d.name===name)??arrivals.find(d=>d.name===name);
  const target=garage && garage.z>=edge ? garage:stops.find(d=>d.name===name);
  const city=streetDirections(target ? gateway.name:name,target ? gateway:garage??stop);
  const {state}=city;
  if(target) state.destination=name;
  let last:Driver|undefined;
  function update(p:Driver) {
    if(last && distance(p,last)<.65 && Math.abs(last.heading-p.heading)<.13) return;
    last={...p};
    const uphill=p.z>gateway.z-6 && Math.abs(p.x-gateway.x)<35 || p.z>=edge;
    if(!uphill && (!target || target.z<edge) || !target && p.z<edge) return city.update(p);
    const goal=target??gateway;
    if(target && distance(p,goal)<(goal.name==="Glasshouse" ? 6:12)) {
      state.instruction="Arrived";
      state.points=[];
      state.metres=state.next=0;
      state.street=undefined;
      return;
    }
    const path=course(uphill ? p.z:gateway.z,goal.z);
    let length=0;
    for(let i=1;i<path.length;i++) length+=distance(path[i-1],path[i]);
    if(!uphill) {
      city.update(p);
      state.points.push(...path,goal);
      state.metres+=Math.round(length);
      if(state.instruction==="Arrive" || state.instruction==="Arrived") {
        state.instruction="Continue";
        state.street=gateway.name;
      }
      return;
    }
    state.points=[p,...path,goal];
    const drive=goal.name==="Glasshouse" || goal===garage;
    const gap=distance(path[path.length-1],goal);
    state.metres=Math.round(length+gap);
    state.next=Math.round(length);
    state.street=drive ? "Glasshouse drive":p.z>=trailStart ? "Cedar Pass":gateway.name;
    state.instruction=drive && length<180 ? (goal.z>=p.z ? "Turn left":"Turn right"):"Continue";
    if(length<8) {
      state.points=[p,goal];
      state.instruction="Arrive";
      state.metres=state.next=Math.round(distance(p,goal));
    }
  }
  return {state,update};
}

function onForecourt(p:Point) {
  return Math.abs(p.x-fuelStation.x)<47 && Math.abs(p.z-fuelStation.z)<16;
}

function streetDirections(name:string,stop?:Driver & {name:string}) {
  // Use the drivable airport entrance rather than sending cars down runway 36.
  const fuel=name===fuelStation.name;
  const station=stop??[...railStops,club,{...forecourt,x:-1000,heading:-Math.PI/2},soundPier,shopParking,returnParking,parkingAt(0)].find(s=>s.name===name);
  const goal=station ? {...station,lane:match(station,[])}:
    ranks.find(r=>r.name===(name==="Airfield" ? "Airfield gate":name))!;
  const destination=goal.name;
  const state:Guidance={destination,points:[],metres:0,instruction:"Continue",next:0};
  let route:Lane[]=[];
  function update(p:Driver) {
    const road=match(p,route);
    const d=along(road,p);
    state.street=undefined;
    // Route to the actual curb cut, then onto the forecourt. Off-road
    // matching would otherwise send a driver at a pump back to the grid.
    const inside=fuel && onForecourt(p);
    if(inside || (!fuel && distance(goal,p)<(station ? 3:18))) {
      state.instruction="Arrived";
      state.metres=state.next=0;
      state.points=[];
      return;
    }
    // Keep the cue on the near edge of the inbound pump lane through
    // the turn. Small overshoots are still inside the curb cut.
    const east=Math.sin(p.heading)>0;
    const ahead=(p.z-forecourt.z)*(east ? 1:-1);
    if(fuel && Math.abs(p.x-goal.x)<12 && ahead>=-5 && ahead<18) {
      const entered=Math.abs(Math.sin(p.heading))<.5;
      const turn={x:p.x,z:forecourt.z};
      state.points=entered ? [p,forecourt]:[p,turn,forecourt];
      state.instruction=entered ? "Arrive":east ? "Turn left":"Turn right";
      state.street=entered ? undefined:forecourt.name;
      state.metres=Math.round(entered ? distance(p,forecourt):Math.max(0,ahead)+distance(turn,forecourt));
      state.next=entered ? state.metres:Math.round(Math.max(0,ahead));
      return;
    }
    if(road===route[1]) route.shift();
    if(road!==route[0] || (route.length===1 && d>along(road,goal))) route=plan(road,d,goal,goal.lane);
    const end=route[route.length-1];
    const bay=route[1] && usesBay(road,route[1]);
    const snapped=onLane(road,d,bay ? bayOffsetAt(road,bayProgress(road,d)):road.offset);
    const gap=distance(snapped,p);
    state.points=[snapped];
    if(bay) for(let i=0;i<=4;i++) {
      const u=road.length-road.leftBay!.entry+road.leftBay!.taper*i/4;
      if(u>d)state.points.push(onLane(road,u,bayOffsetAt(road,i/4)));
    }
    state.points.push(...route.slice(1).map(l=>l.from),onLane(end,along(end,goal)));
    if(fuel)state.points.push(forecourt);
    state.instruction="Arrive";
    let metres=0;
    for(const [i,lane] of route.entries()) {
      const next=route[i+1];
      metres+=(next ? lane.length:along(lane,goal))-(i ? 0:d);
      if(!next) break;
      const turn=turnSign(lane,next);
      if(turn && state.instruction==="Arrive") {
        state.street=roadName(next);
        state.next=Math.round(metres);
        state.instruction=turn>0 ? "Turn right":"Turn left";
      }
    }
    const driveway=fuel ? distance(onLane(end,along(end,goal)),forecourt):0;
    state.metres=Math.round(metres+gap+driveway);
    if(state.instruction==="Arrive") {
      // Library Street is the final public road. Give the driver the
      // driveway turn as soon as it is the next manoeuvre.
      if(fuel) {
        state.instruction=end.dz>0 ? "Turn right":"Turn left";
        state.street=forecourt.name;
        state.next=Math.round(metres+gap);
      }else state.next=state.metres;
    }
    if(gap>12) {
      state.points.unshift({x:p.x,z:p.z});
      state.instruction="Rejoin road";
      state.street=roadName(road);
      state.next=Math.round(gap);
    }
  }
  return {state,update};
}
// The map, dash screen and standalone destinations share one lane planner.
// Intermediate arrivals advance the trip without pausing or moving the car.
export const scenicStops=["Pine Hills","Crown Center",fuelStation.name,"Harbor Pier",gateway.name];
export function harborDrive() {
  let index=0;
  let leg=directions(scenicStops[index]);
  let exit:{north:boolean;turn:Driver;remaining:number;path:Point[]}|undefined;
  const state:Guidance={...leg.state,stage:1};

  function leaveStation(p:Driver) {
    // Drive out of the opposite driveway. Until the driver is back on the
    // street, a nearest-lane match can cross the pump islands or the store.
    const north=Math.cos(p.heading)>0;
    if(!exit || north!==exit.north) {
      const axis=north ? -1110:-1000;
      const turn={x:axis+laneCenter(false,axis),z:p.z,heading:Math.PI/2};
      const onward=directions(scenicStops[index]);
      onward.update(turn);
      exit={north,turn,remaining:onward.state.metres,path:onward.state.points};
    }
    const next=Math.round(Math.abs(exit.turn.x-p.x));
    state.street=north ? "Union Sq":"Library St";
    state.instruction=north ? "Turn right":"Turn left";
    state.next=next;
    state.metres=next+exit.remaining;
    state.points=[{x:p.x,z:p.z},...exit.path];
  }

  function update(p:Driver) {
    if(state.instruction==="Arrived")return;
    if(scenicStops[index-1]===fuelStation.name && onForecourt(p)) {
      leaveStation(p);
      return;
    }
    leg.update(p);
    if(leg.state.instruction==="Arrived" && index<scenicStops.length-1) {
      leg=directions(scenicStops[++index]);
      state.destination=leg.state.destination;
      state.stage=index+1;
      if(scenicStops[index-1]===fuelStation.name && onForecourt(p)) {
        leaveStation(p);
        return;
      }
      leg.update(p);
    }
    Object.assign(state,leg.state);
  }
  return {state,update};
}

export const metric=(m:number)=>m>=1000 ? (m/1000).toFixed(1)+" km" : m+" m";
